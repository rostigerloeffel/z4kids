---
name: game-audio
description: Verbindliche Regeln für Musik und Soundeffekte von z4kids - welche Musik zu Biom, Dorf, Höhle, Tempel und Kampf gehört, welcher Klang zu welchem Ereignis, Lautstärke, freie Lizenzen, Suche und Übernahme neuer Stücke. Immer laden, wenn es um Ton geht - Musik, Sound, Geräusch, Jingle, Lautstärke, Stummschalten, Überblenden, Kampfmusik, Creative-Commons-Suche - und auch, wenn ein neues Biom, Dorf, Dungeon, Monster, eine Waffe, ein Gegenstand oder ein neues GameEvent dazukommt, denn die brauchen einen Klang.
---

# Ton

Ton erklärt Kindern, die nicht lesen, was gerade passiert: Die Musik sagt, wo man ist und ob Gefahr droht. Der Klang sagt, ob etwas geklappt hat.

```text
core: GameEvent, isInCombat()  ->  game/audio: Auswahl, Überblenden  ->  Phaser
                                   content/audio: Dateien, Zuordnung, Lautstärke
```

## Musik

- **Ort**: `musicFor(place, scene)` in `content/audio/index.ts`. Ein Land hat ein Stück, abweichende Szenen stehen in `SCENE_MUSIC`. Häuser klingen wie ein Dorf.
- **Dorf** ist überall dasselbe Stück. Es bedeutet Sicherheit, deshalb gibt es dort keine Monster und keine Kampfmusik.
- **Kampf** beginnt, sobald ein Monster die Figur entdeckt, und klingt 3 Sekunden nach. Die Musik des Ortes läuft unverändert weiter, dazu kommt eine leise, schnelle Rassel im selben Takt (`SHAKERS`). Sie vermittelt Tempo, ohne sich vorzudrängen. Beides wurde probiert und verworfen: ein eigenes Kampfstück (zu unruhig) und schnelleres Abspielen mit Trommel (aufdringlich, und das Zurückregeln klingt wie eine leiernde Kassette).
- **Im Hintergrund bleiben**: Musik läuft lange nebenher. Im Zweifel leiser, ruhiger und mit weniger Wechseln.
- **Neue Orte**: erst ein vorhandenes Stück prüfen. Ein neues lohnt sich, wenn der Ort eine eigene Stimmung hat und mehrere Szenen füllt.

## Klänge

- Jedes `GameEvent` ist in `game/audio/event-sounds.ts` eingetragen. Fehlt eines, scheitert die Typprüfung. Eine leere Liste ist erlaubt, wenn Stille gewollt ist.
- Monster melden sich beim Ausholen (`monster-alerted`). Das ist eine Warnung und muss je Art anders klingen.
- Gutes geht in der Tonhöhe nach oben, Schlechtes nach unten. Kampfklänge sind kurz, unter 0,4 Sekunden.
- Was oft hintereinander kommt, braucht Varianten (`VARIANTS` in `SoundPlayer.ts`).
- Kein Schreck: keine Schreie, kein Brüllen, keine plötzliche Lautstärke.
- Kein Hinweis nur über Ton. Es gibt immer auch etwas zu sehen, denn der Ton kann mit M aus sein.

## Neue Stücke

Lizenz CC0 oder CC-BY. Kein CC-BY-SA, NC oder ND, keine Nachbauten von Nintendo-Musik. Suche, Download, Umwandlung und Pegel: [references/uebernahme.md](references/uebernahme.md)

## Prüfen

`npm run check` prüft Zuordnung und Kampfstimmung, nicht den Klang. Du kannst nicht hören: Miss Länge, Pegel und Tonhöhe, prüfe im Browser, dass die Datei spielt, und bitte den Menschen, reinzuhören. Behaupte nie, etwas klinge gut.
