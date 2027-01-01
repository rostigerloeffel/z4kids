# Bausteine

Dungeons stehen in `src/content/world/dungeons.ts`, einzelne Höhlen als `cave({ sheet, plan, exits, scenes })` in `interiors.ts`. Räume mit Ausgang (`exits`) liegen in der untersten Reihe des Rasters.

Ein neuer Ort braucht außerdem Musik (Skill `game-audio`) und einen Eingang: `PROPS.caveEntrance` in die obere Wandreihe einer Klippe, `clearings` davor und einen Weg dorthin, die Türkachel in `PASSAGES` eine Reihe tiefer. Vorbild: `autumn-hamlet`.

```ts
// The lever stands on an island in the abyss.
'west-lever': {
  cell: [0, 1],                              // Platz im Raster des Dungeons
  plan: `...`,                               // 16 x 14 Zeichen
  below: { room: 'sand-cellar', at: [7, 7] }, // wohin ein Sturz führt
  meadows: [{ center: [7.5, 11], radiusX: 5, radiusY: 1.8 }],
  props: [...at(PROPS.pillar, [4, 5], [11, 5])],
  levers: { 'sand-west': [6, 4] },
},
```

**Felswände**: In natürlichen Höhlen schrägt `rock.ts` Ecken ab und lässt den Fels hineinwachsen, in Tempeln (`TEMPLES` in `rooms.ts`) bleiben die Wände gerade. Um alles Benutzbare bleibt eine Kachel frei. Soll eine Ecke frei bleiben, etwas hineinstellen.

## Plan

| Zeichen | Bedeutung |
| --- | --- |
| `#` | Fels |
| `w` | Wand. Unter Fels liegen immer zwei Reihen davon |
| `.` `,` `%` | Boden, Pflaster, rissiger Boden |
| `~` `x` | Wasser, Abgrund |
| `=` `H` | Brücke über Abgrund, West-Ost und Nord-Süd, zwei Kacheln breit |
| `-` `\|` | dasselbe über Wasser |
| `^` `m` `S` | Podest, seine Stirnwand (zwei Reihen), Treppe darin |

- Reihe 0 und 13, Spalte 0 und 15 sind Fels. Durchgänge schneidet `links` selbst hinein: oben und unten in Spalte 7 und 8, seitlich in Reihe 7 und 8. Dort muss Boden anschließen, kein Abgrund, kein Podest, keine Einrichtung.
- An beiden Enden einer Brücke liegt eine Reihe Boden für das Auflager. Darauf keine Truhe.
- Der Rand eines Podests ist oben und seitlich gesperrt, wo er nicht an Wand grenzt. Deshalb mindestens drei Reihen tief bauen, nichts Benutzbares auf den Rand stellen und keines direkt unter ein Tor legen.
- Inseln im Abgrund pflastern (`,`). Mit einfachem Boden fransen ihre Ränder aus.
- Umrisse in Stufen von zwei Kacheln führen. Einzelne Kacheln Fels, Boden oder Ufer füllt die Glättung auf.
- Boden am Ufer und am Abgrund ist nur halb zu sehen. Truhen, Münzen und Marken eine Kachel weiter weg setzen.
- `meadows` hält zwei Kacheln Abstand zu Wasser und Abgrund. Bleibt ein Fleck aus, fehlt der Platz.

## Farben

| `sheet` | Ort | Belag (`meadows`) | Wand | Bewohner |
| --- | --- | --- | --- | --- |
| `mine` | Stollen | Kohlengrus | Fels mit Erz | `stoneling`, `bat` |
| `grotto` | Meereshöhle | Sand | Fels mit Algen | `crab`, `bat` |
| `roots` | Wurzelhöhle | Moos | Erde mit Wurzeln | `slime`, `bat` |
| `ice` | Eishöhle | Schnee | Fels mit Eisrand | `frostling`, `bat` |
| `icetemple` | Eistempel | Schnee | Mauer mit Eisrand | `frostling`, `bat` |
| `sandstone` | Sandtempel | Sand | Mauer | `scorpion`, `stoneling`, `bat` |
| `crystal` | Kristallhöhle | türkises Moos | Fels mit Splittern | `bat` |

Ein neuer Ort nimmt zuerst einen vorhandenen Bogen. Ein weiterer braucht dieselben Framenummern wie `cave.png` und die Zusatzkacheln in den Spalten 16 bis 31, einen Eintrag in `CAVE_SHEETS` und in `HABITATS` (`population.test.ts`).

## Gegenstände

Aus `PROPS` in `tilesets/armm1998/props.ts`. Position ist die Ecke oben links, Reihen 1 und 2 sind die Wand. Größe und feste Kacheln stehen dort, `caveIdol` etwa ist drei Kacheln hoch und braucht unten zwei freie.

- **Wand** (1 x 2): `candle`, `relief`, `bannerBlue`, `bannerRed`, `hangingRoots` (2 x 2), `timber` (4 x 2), `goldOre`, `gemOre` (1 x 1)
- **Stehend**: `pillar`, `brokenPillar`, `caveIdol`, `brazier`, `crystalBlue`, `crystalPink`, `glowShrooms`, `glowShroom`, `snowRock`, `sandRock`, `caveRocks`, `caveStone`, `cart`, `crate`, `barrel`, `urn`, `pot`, `coal`, `iceSpikes`, `coral`
- **Flach**: `rail`, `railDown`, `tile`, `starfish`, `cavePebbles`, `lightRay` (Licht von oben, passt unter ein Loch)
- **Im Wasser**: `caveWaterStone`, `seaweed`

`crates` und `barrels` sind je zwei davon nebeneinander.

## Rätsel

| Baustein | Angabe | Regel |
| --- | --- | --- |
| Hebel | `levers: { name: [x, y] }` | bleibt umgelegt, geht mit Schwert und Pfeil |
| Hebel hinter Wasser oder Abgrund | dazu `~` oder `x` über die ganze Breite | mit dem Bogen, höchstens 9 Kacheln weit, oder mit dem Eisstab zu Fuß. `tile` oder Statue zeigt, von wo |
| Platte und Block | `plates`, `blocks` | Der Block hält das Tor offen, die Figur nur, solange sie darauf steht |
| Hindernis | `obstacles`, Art `boulder` (Bombe), `peg` (Hammer), `notched-tree` (Axt, mit `across` wird er zur Brücke) | bleibt nach dem Räumen für immer offen |
| Loser Schlüssel | `goods` der Art `key` | siehe `pearl-room`, nur der Bumerang holt ihn über Wasser |
| Schlüsseltür | `lock: 'key'`, Schlüssel als `chests` | Schlüssel gelten nur in ihrem Dungeon |
| Kampftor | `lock: 'monsters'` | öffnet, wenn der Raum `from` geräumt ist, mindestens zwei Monster |
| Mehrere Schalter | `lock: ['a', 'b']` | je Schalter ein Licht über dem Tor |
| Feuerschale | `torches: { name: [x, y] }` | zündet nur der Feuerball und brennt weiter. Die Flamme verdeckt die Kachel darüber |
| Dürrgestrüpp, Eiszapfen | `thicket`, `thicketWide`, `iceSpikes` | fest, weichen nur dem Feuer. Nach einer Tür wieder da |
| Beet mit Platte | `soilBed(spalten, reihen)`, Platte darin | Der Erdstab lässt bis zu drei Büsche wachsen, einer hält die Platte. Höchstens zwei Reihen tief |
| Wasser ohne Brücke | `~`, dahinter eine gepflasterte Insel | Der Eisstab legt Schollen, die nach 7 Sekunden tauen. Kurz vorher blinken sie, ein neuer Strahl macht sie wieder fest. Breite höchstens so, dass ein Kind ohne Eile hinüberkommt. Wer einbricht, steht unverletzt wieder am Ufer. Zwei Kacheln am Raumrand bleiben Wasser |
| Dunkler Raum | `isDark`, dazu `footbridges: [{ column, row, columns, rows }]` über `x` | Nur die Laterne zeigt die Stege, ohne sie fällt man. Ohne Monster bauen |
| Ringpfosten | `posts: [[x, y], …]` | Der Haken reicht 6 Kacheln und zieht auf die Kachel davor, dort muss Boden sein. Je Kluft zwei Pfosten in derselben Reihe oder Spalte, sonst fehlt der Rückweg |
| Lichtkristall | `beams: [{ at, direction }]` als Quelle, `crystals: { name: [x, y] }` als Ziel | Nur der Spiegelschild lenkt den Strahl um. Das Ziel steht in gerader Linie über oder unter dem Strahl, dazwischen Boden, Wasser oder Abgrund. Der Strahl selbst trifft es nie. Er endet an etwas Sichtbarem, an Wand, Fels oder Statue, nie vor einer Podestkante |
| Tor im Raum | `gates: [{ tiles, lock: ['name'] }]` | für Nischen ohne eigenen Raum, etwa `sand-vault`. Beide Pfosten stehen direkt an Wand, Klippe oder Mauer. Ein Gitter zwischen losen Felsen wirkt vergessen |
| Item | Truhe mit `gear('fire')` | belegt zwei Kacheln: `at` und die rechts daneben |
| Fallkammer | `below` im Raum darüber | Rückweg als Verbindung mit `from` in der Kammer, offen oder mit Kampftor |

- Ein Tor steht im Raum `from` seiner Verbindung.
- Jeder Dungeon beginnt mit einem Raum ohne Gefahr und endet mit einer Schatzkammer oder einem neuen Land.
- Was Eis- oder Erdstab braucht, ist Zugabe: Münzen, Herzen, eigene Räume. Schlüssel, Aufgaben und der Weg zu einem Stab gehen immer ohne. `population.test.ts` prüft das.
- Andere Items dürfen Wege öffnen, wenn die Etappe davor sie sicher liefert (Skill `inventory`, `references/welt.md`). Der Löser nimmt nur an, was man bis dahin finden kann.
- Wo ein Item liegt, wartet gleich daneben die erste Gelegenheit, ihn auszuprobieren.
- Ein Herz liegt vor dem schwersten Kampf.
- Blöcke mindestens zwei Kacheln von Wand, Abgrund und Rand aufstellen, damit man von allen Seiten schieben kann. Verkantete stehen beim nächsten Betreten wieder am Platz. Blöcke lassen sich auch Treppen hinaufschieben, also Treppen in ihrer Bahn meiden.

## Ansehen

```bash
npm run render -- <scratchpad>/bild.png mine                        # ganzer Dungeon
npm run render -- <scratchpad>/bild.png mine-west --grid --scale 2  # ein Raum mit Kachelnummern
```

Der erste Raum heißt wie sein Dungeon und erscheint deshalb nur im Gesamtbild. Im Spiel öffnet `http://localhost:5173/?scene=mine-west` den Raum direkt.
