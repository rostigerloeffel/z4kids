# Stücke suchen und übernehmen

## Quellen

| Quelle | Hinweis |
| --- | --- |
| opengameart.org | Lizenz steht je Stück auf der Seite. Sammlungen haben keine eigene Lizenz, immer das einzelne Stück öffnen |
| incompetech.com | Kevin MacLeod, sehr viele gute Stücke, sortiert nach Stimmung, Tempo und Länge. CC-BY: Namensnennung in `QUELLE.md` und im Spiel nötig. Liegt als MP3 vor, selten als nahtlose Schleife |
| itch.io | Lizenz und "AI Disclosure" unten auf der Seite, oft kostenpflichtig |
| freesound.org | Anmeldung nötig, viel CC-BY-NC, genau hinsehen |

Zuerst im Paket suchen, aus dem schon Stücke stammen (siehe `src/content/audio/QUELLE.md`). Ein gemeinsamer Urheber sorgt für einen gemeinsamen Klang. Unbenutzt sind dort noch Titelmusik, Königshof, Feenbrunnen und Bösewicht.

Vor dem Download nennst du Datei, Quelle, Lizenz und Größe und wartest auf ein Ja.

## Dateien

- `src/content/audio/music/`: Ogg in Stereo, benannt nach dem Ort. Höchstens 4 MB, nahtlose Schleife aus ganzen Takten. `beats` und `shaker` in `MUSIC` bestimmen die Rassel im Kampf: Schläge = Dauer x Tempo / 60, das muss eine ganze Zahl ergeben.
- `src/content/audio/sounds/`: WAV in Mono mit 16 Bit oder Ogg, benannt nach dem Ereignis. Stille am Anfang wegschneiden, sonst kommt der Klang zu spät.
- Jede Datei steht mit Urheber, Quelle, Lizenz und Änderung in `QUELLE.md`.

`ffmpeg` ist nicht vorausgesetzt. WAV lässt sich mit dem Modul `wave` von Python bearbeiten, Ogg im Browser mit `decodeAudioData` messen.

## Lautstärke

`volume` gleicht die Aufnahmen aneinander an. Richtwerte für das Ergebnis aus Pegel mal `volume`:

| | Effektivwert | Spitze |
| --- | --- | --- |
| Musik | -27 dB | unter 0,35 |
| Klang | -26 bis -20 dB | unter 0,5 |

Rechnung: `volume = 10 ** ((Ziel - gemessen) / 20)`. Die Spitze hat Vorrang.

## Technik

- Musik lädt `MusicPlayer` erst, wenn sie gebraucht wird, und behält vier Stücke. Eines belegt entpackt rund 40 MB. Klänge lädt `BootScene` vorab.
- Browser geben Ton erst nach dem ersten Klick oder Tastendruck frei. Phaser erledigt das.
- Phaser-API: `node_modules/phaser/skills/audio-and-sound/SKILL.md`.
