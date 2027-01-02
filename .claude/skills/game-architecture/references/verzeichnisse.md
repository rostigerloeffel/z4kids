# Verzeichnisse

## `src/`

- `core/`: reines TypeScript. Funktionen bekommen alles als Parameter und geben einen neuen Zustand zurück. Tests liegen daneben.
  - `state.ts`: Typen für Zustand, Befehl, Ereignisse und Startwerte
  - `simulation.ts`: `step()`, ruft die Mechaniken der Reihe nach auf
  - `combat.ts`, `monsters.ts`: Waffen, Treffer, Verhalten der Monster
  - `bosses.ts`: Kniff, hilfloser Zustand und zweite Phase der Bosse
  - `train.ts`: Fahrten der Glutlok zwischen den Tunneln, Bomben auf den Schienen und in ihrem Bauch
  - `heaps.ts`, `flags.ts`: Haufen, in die die Sandburg zerfällt, und ihre Fahnen, die Feuer verbrennt
  - `cups.ts`: Hütchenspiel der Truhenkrabbe
  - `outbursts.ts`: womit sich ein Boss nach jeder Runde losreißt
  - `balls.ts`: Kugeln, die der Haken aus dem Schneemann zieht
  - `parts.ts`: woraus ein Boss gerade besteht, also was man treffen kann
  - `puzzle.ts`: Schalter, Tore, Blöcke, Schlüssel, Truhen
  - `magic.ts`: Zauberstäbe, was sie an Monstern und Gelände bewirken
  - `villagers.ts`: Gespräche, Aufgaben, Mitbringsel
  - `roaming.ts`: Spaziergänge der Bewohner
  - `fixtures.ts`: kleine Orte und Startwerte für Tests
  - `gear.ts`: Waffen und Items besitzen, ausrüsten, tauschen
  - `wardrobe.ts`, `shop.ts`: Kostüm-Teile besitzen, tragen und kaufen
  - `fishing.ts`: Auswerfen, Biss, Einholen
  - `insects.ts`: Insekten in der Szene, ihre Scheu und der Schwung des Köchers
  - `chart.ts`: was der Held schon gesehen hat und die Karte zeigt, in Feldern zu 2 x 2 Kacheln
  - `collecting.ts`: was gefangen wird, Sammlung, Korb und Verkauf, unabhängig vom Werkzeug
  - `save.ts`: Spielstand aus dem Zustand und zurück. Truhen, Tore und Münzen stehen darin als Kachel, nicht als Index, damit alte Stände neue Welten überstehen
  - `story.ts`, `guide.ts`: aktuelles Kapitel des Handlungsfadens und der Weg dorthin durch alle Orte
  - `deeds.ts`: Taten der Geschichte und was sie an Toren und Bewohnern ändern
  - `falling.ts`: Abgründe, brechender Boden, Landung
  - `place.ts`: Ort mit Szenen, Türen und festen Kacheln, Bewegung mit Kollision
  - `fixed-step.ts`: gleich lange Zeitschritte, lange Frames werden gekürzt
- `content/`: Daten ohne Abläufe. Die Typen für Spielwerte stehen in `core`.
  - `balancing.ts`: Geschwindigkeiten, Größen, Dauern
  - `people.ts`: Bewohner mit Namen, Texten und Aufgaben
  - `story.ts`: Handlungsfaden mit Zielen und Texten
  - `species.ts`: fangbare Arten, ihre Gewässer und welche Szene welches Gewässer hat
  - `insects.ts`: Insektenarten, ihre Landschaften und welche Szene welche Landschaft hat
  - `collections.ts`: je Sammlung Buch, Werkzeug, Arten und Symbole der Lebensräume
  - `gear.ts`: feste Plätze im Inventar
  - `world/`: Außenwelt, Regionen, Innenräume und ihre Prüfung (`solver.ts` spielt sie durch), Aufbau in den Skills `world-building` und `dungeon-design`
  - `audio/`: Tondateien, `QUELLE.md` mit Lizenz, `index.ts` mit Zuordnung und Lautstärke
  - `tilesets/<paket>/`: Bilder, `QUELLE.md` mit Lizenz, `index.ts` mit Rastermaßen, `terrain.ts` mit Bodenübergängen, `props.ts` mit Gegenständen
- `game/`: neben `main.ts` die einzige Schicht mit Phaser
  - `scenes/`: Lebenszyklus und Verdrahtung, Schlüssel in `scene-keys.ts`. `BootScene` lädt alle Bilder und Klänge, `TitleScene` ist das Hauptmenü: Panorama (`PanoramaView`), Schriftzug und Spielstände (`TitleView`) im ganzen Fenster, auch mit Tastatur. Sie übergibt den gewählten Platz an `GameScene`.
  - `input/`: übersetzt Geräte in `PlayerCommand`. `Controls` fasst Tastatur, Gamepad und Touch zusammen und weiß, welches Gerät gerade benutzt wird (`Device`). `GamepadInput` entsteht in `main.ts` und überlebt den Wechsel der Szene. Die Touch-Knöpfe sind HTML neben dem Bild
  - `view/`: zeichnet den Zustand, je Spielobjekt eine Klasse mit `render(...)`. Aufteilungen von Menüs liegen ohne Phaser in `*-layout.ts` und sind für Telefongrößen getestet. `outfit.ts` zeichnet die getragenen Kostüm-Teile in die Bilder des Helden
  - `audio/`: Musik und Klänge, Regeln im Skill `game-audio`
- `platform/`: Browser-Dienste, je Dienst ein Interface und eine Umsetzung
  - `saves.ts`: drei Spielstände im Browser, der erste unter dem Namen aus der Zeit, als es nur einen gab. `?scene=` überspringt den Titel, lädt und speichert nie

## Außerhalb von `src/`

- `scripts/`: Hilfsprogramme für Entwicklung und Prüfung, z. B. `render-world.mjs` für Kartenbilder, `draw-costumes.mjs` für die Kostüme und den Helden mit seinen Waffen (`swings.mjs`), `draw-furniture.mjs` für die Einrichtung der Häuser, `draw-village.mjs` für Häuser und Hühner des Dorfs, `draw-street.mjs` für Straßen und Plätze, `draw-hen-sounds.py` für deren Klänge, `draw-title.mjs` für Schriftzug und Symbole des Hauptmenüs, `draw-panorama.mjs` für das Bild dahinter, `draw-map.mjs` für die Zeichen der Karte, `draw-pad.mjs` für die Knöpfe des Gamepads
- `.husky/`: Git-Hooks, eingerichtet durch `npm install`
- `.github/workflows/`: Prüfung auf dem Server
- `.claude/`: Skills und Hooks für Claude Code

## Grenzfälle

| Was | Wohin |
| --- | --- |
| Leben, Punktestand, Abklingzeit | `core` |
| Dauer einer Abklingzeit | `content` |
| Herzleiste | `game/view` |
| Farbe, Dauer eines Aufblitzens | `game/view` |
| Gegnerverhalten, Wegfindung | `core` |
| Welche Kacheln begehbar sind | `content`, ausgewertet in `core` |
| Kamera, Wackeln | `game` |
| Pause | `game`: Die Szene ruft `step()` nicht auf |
| Typ des Spielstands | `core` |
| Lesen, Schreiben, Migrieren | `platform` |
