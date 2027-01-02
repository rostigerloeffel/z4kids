# Monster

| Art | Lebensraum | Verhalten |
| --- | --- | --- |
| `slime` | Wiese, Feld, Wurzelhöhle | langsam, erstes Monster in Dorfnähe |
| `log` | Wald | schläft, bis man nahe kommt |
| `crab` | Strand, Meereshöhle | läuft seitwärts |
| `stoneling` | Fuß von Klippen, Mine, Sandtempel, Schloss | stürmt geradeaus |
| `bat` | jede Höhle | flattert, ein Treffer genügt |
| `frostling` | Schnee, Eishöhle | rutscht auf die Figur zu |
| `scorpion` | Wüste, Sandtempel | schnell und seitwärts |
| `ember` | Mine | bleibt auf Abstand, wirft Glut, verbrennt Holzschilde. Feuer schadet ihm nicht |
| `rattler` | Sandtempel | wirft Schlägel, zerfällt nach jedem Treffer und steht wieder auf. Der Hammer besiegt ihn sofort |

- Bosse stehen allein in einem eigenen Raum ohne Hindernis, siehe `dungeon-design/references/bosse.md`.
- Gruppen aus 2 bis 4 einer Art, höchstens zwei Arten je Szene. Abseits der Hauptwege, damit man ihnen ausweichen kann.
- Zwei Kacheln Abstand zum Szenenrand, vier zu Türen. Sonst trifft es Kinder beim Hereinkommen.
- `ember` nur dort, wo ein Metallschild schon zu finden ist, denn er kostet den Holzschild.
- Neue Art: `MonsterKind` in `core/place.ts`, Werte in `balancing.ts`, Frames im Tileset, Lebensraum in `population.test.ts`, Seite im Monsterbuch in `content/bestiary.ts`, Porträt in `scripts/draw-bestiary.mjs`.
