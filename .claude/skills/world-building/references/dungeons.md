# Monster und Dungeons

## Monster

| Art | Lebensraum | Verhalten |
| --- | --- | --- |
| `slime` | Wiese, Feld, Höhle | langsam, erstes Monster in Dorfnähe |
| `log` | Wald | schläft, bis man nahe kommt |
| `crab` | Strand, Strandhöhle | läuft seitwärts |
| `stoneling` | Fuß von Klippen, Höhle | stürmt geradeaus |
| `bat` | Höhle | flattert, ein Treffer genügt |
| `frostling` | Schnee, Eishöhle | rutscht auf die Figur zu |
| `scorpion` | Wüste, Sandtempel | schnell und seitwärts |

- Gruppen aus 2 bis 4 einer Art, höchstens zwei Arten je Szene. Abseits der Hauptwege, damit man ihnen ausweichen kann.
- Zwei Kacheln Abstand zum Szenenrand, vier zu Türen. Sonst trifft es Kinder beim Hereinkommen.
- Neue Art: `MonsterKind` in `core/place.ts`, Werte in `balancing.ts`, Frames im Tileset, Lebensraum in `population.test.ts`.

## Rätsel

`dungeon({ rooms, links, exits })` baut Räume von je einem Bildschirm. `cell` ist der Platz im Raster, innen sind die Spalten 1 bis 14 und die Zeilen 3 bis 12 frei. Ein Tor steht im Raum `from` seiner Verbindung.

| Baustein | Angabe | Regel |
| --- | --- | --- |
| Hebel | `levers: { name: [x, y] }` | bleibt umgelegt, geht mit Schwert und Pfeil |
| Hebel hinter Wasser | dazu `water` über die ganze Breite | nur mit dem Bogen, höchstens 9 Kacheln weit |
| Platte und Block | `plates`, `blocks` | Der Block hält das Tor offen, die Figur nur, solange sie darauf steht |
| Schlüsseltür | `lock: 'key'`, Schlüssel als `chests` | Schlüssel gelten nur in ihrem Dungeon |
| Kampftor | `lock: 'monsters'` | öffnet, wenn der Raum `from` geräumt ist |
| Mehrere Schalter | `lock: ['a', 'b']` | je Schalter ein Licht über dem Tor |

- Jeder Dungeon beginnt mit einem Raum ohne Gefahr und endet mit einer Schatzkammer oder einem neuen Land.
- Ein Herz liegt vor dem schwersten Kampf.
- Blöcke mindestens zwei Kacheln von Wand und Rand entfernt aufstellen, damit man von allen Seiten schieben kann. Verkantete stehen beim nächsten Betreten wieder am Platz.
- Statuen zeigen, von wo man über das Wasser schießt.

`population.test.ts` spielt jeden Dungeon in jeder Reihenfolge der Schlüsseltüren durch und nennt, was unerreichbar bleibt.
