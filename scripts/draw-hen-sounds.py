"""Computes the sounds of the hens and the weathercock: python3 scripts/draw-hen-sounds.py"""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 44100
TARGET = Path(__file__).parent.parent / 'src/content/audio/sounds'


def voice(seconds, pitch, envelope, partials=(1, 0.6, 0.45, 0.25, 0.12), rough=0.0, seed=1):
    """`pitch` and `envelope` are functions of the share of time that has passed."""
    noise = random.Random(seed)
    phase, low, samples = 0.0, 0.0, []
    for index in range(int(seconds * RATE)):
        share = index / (seconds * RATE)
        phase += pitch(share) / RATE
        tone = sum(level * math.sin(2 * math.pi * phase * (number + 1)) for number, level in enumerate(partials))
        low += 0.25 * (noise.uniform(-1, 1) - low)
        samples.append((tone * (1 - rough) + 4 * low * rough) * envelope(share))
    return samples


def pluck(share):
    return min(1, share / 0.08) * (1 - share) ** 1.6


def curve(*points):
    def at(share):
        for (start, left), (end, right) in zip(points, points[1:]):
            if share <= end:
                return left + (right - left) * (share - start) / (end - start)
        return points[-1][1]
    return at


def silence(seconds):
    return [0.0] * int(seconds * RATE)


def write(name, samples):
    peak = max(abs(sample) for sample in samples)
    with wave.open(str(TARGET / f'{name}.wav'), 'wb') as file:
        file.setparams((1, 2, RATE, 0, 'NONE', ''))
        file.writeframes(b''.join(struct.pack('<h', round(sample / peak * 0.8 * 32767)) for sample in samples))


def cluck(base, seed):
    short = voice(0.06, curve((0, base), (0.4, 1.25 * base), (1, 0.8 * base)), pluck, rough=0.25, seed=seed)
    long = voice(0.17, curve((0, base), (0.35, 1.9 * base), (1, 1.2 * base)), pluck, rough=0.2, seed=seed + 1)
    return short + silence(0.04) + long


write('cluck-1', cluck(430, 1))
write('cluck-2', cluck(500, 5))


def warble(share):
    return 1 + 0.02 * math.sin(2 * math.pi * 14 * share)


def call(seconds, *points):
    line = curve(*points)
    hold = curve((0, 0), (0.1, 1), (0.75, 0.9), (1, 0))
    return voice(seconds, lambda share: line(share) * warble(share), hold, rough=0.12)


write('crow', call(0.12, (0, 520), (1, 640)) + silence(0.03) + call(0.1, (0, 700), (1, 720)) + silence(0.03)
      + call(0.14, (0, 760), (1, 900)) + silence(0.02) + call(0.5, (0, 900), (0.3, 1020), (1, 560)))

creaks = []
for number, length in enumerate((0.07, 0.08, 0.1, 0.13, 0.18)):
    top = 1250 - 90 * number
    creaks += voice(length, curve((0, top * 0.8), (0.5, top), (1, top * 0.85)),
                    lambda share, loud=1 - 0.15 * number: loud * math.sin(math.pi * share) ** 2, (1, 0.3, 0.35), 0.3, number)
    creaks += silence(0.05 + 0.025 * number)
write('creak', creaks)
