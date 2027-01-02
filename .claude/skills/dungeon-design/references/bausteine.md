# Bausteine

Dungeons stehen in `src/content/world/dungeons.ts`, einzelne Höhlen als `cave({ sheet, plan, exits, scenes })` in `interiors.ts`. Unter einem Raum mit Ausgang (`exits`) liegt auf demselben Stockwerk kein weiterer, denn dort geht es hinaus.

Ein neuer Ort braucht außerdem Musik (Skill `game-audio`) und einen Eingang: `PROPS.caveEntrance` in die obere Wandreihe einer Klippe, `clearings` davor und einen Weg dorthin, die Türkachel in `PASSAGES` eine Reihe tiefer. Vorbild: `autumn-hamlet`.

```ts
// An island in the abyss. Its stairs show what lies below: the lever, but beyond a wall.
'sand-chasm': {
  cell: [0, 1],                              // Platz im Raster seines Stockwerks
  plan: `...`,                               // 16 x 14 Zeichen
  meadows: [{ center: [7.5, 11], radiusX: 5, radiusY: 1.8 }],
  props: [...at(PROPS.pillar, [4, 5], [11, 3])],
  coins: [[9, 6], [10, 6], [11, 6]],         // Spur zur richtigen Kante
},
// Right below the abyss, split by a wall.
'sand-cellar': {
  cell: [0, 1],                              // derselbe Platz ...
  storey: -1,                                // ... ein Stockwerk tiefer
  levers: { 'sand-west': [10, 4] },
  // ...
},
// links:
{ from: 'sand-chasm', to: 'sand-cellar', stairs: [5, 2] },
```

## Stockwerke

`storey` ist 0 am Eingang, -1 darunter, 1 darüber. Ohne Angabe gilt 0. `dungeon()` bricht mit einer Meldung ab, wenn etwas nicht übereinander passt.

- **Löcher** (`x`, `%`) führen von selbst in den Raum mit demselben `cell` ein Stockwerk tiefer, auf dieselbe Kachel. Dort steht im Plan `.` oder `,`. Hebel, Truhen, Töpfe und Monster bleiben diesen Kacheln fern. Gibt es den Raum nicht, ist das Loch bodenlos.
- **Treppen**: `stairs` in `links` nennt die linke untere Kachel des Schachts, zwei Kacheln breit. Sie gilt für beide Räume: In beiden Plänen stehen dort zwei Reihen `w` und darunter Boden. Kerzen und Banner dort weglassen. Mit `lock` steht das Gitter im Raum `from`.
- **Treppen behalten alles bei**: Besiegte Monster und Feuerschalen bleiben wie sie sind, nur Blöcke kehren an ihren Platz zurück.
- **Skizze**: Beide Pläne untereinanderschreiben, im unteren zuerst die Löcher von oben als Boden eintragen, dann die Barriere dazwischen.
- **Barriere**: Mit dem Bogen darf man den Hebel nicht von der falschen Seite treffen. Wasser, Abgrund und Gitter genügen dafür nur, wenn in der Schusslinie etwas steht, etwa die Truhe. Haken, Eisstab und Laterne mitdenken: Wasser und Abgrund halten nicht jeden auf.
- **Test**: `storeys.test.ts` prüft alle Löcher und Treppen. Ein Rätsel mit der richtigen Seite kommt dort in die Liste "only the right side of the hole leads to the lever".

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
- In Tempeln fasst eine gemauerte Kante jeden Abgrund ein. Säulen, Krüge und Eiszapfen eine Kachel davon entfernt aufstellen, sonst stehen sie auf der Kante.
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
| `castle` | Schloss | keiner | Mauer | `stoneling`, `bat` |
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
| Dunkler Raum | `isDark`, dazu `footbridges: [{ column, row, columns, rows }]` über `x` | Nur die Laterne zeigt die Stege, ohne sie fällt man. Ihre Steine laufen von selbst auf das Ufer aus. Dafür ist das Ufer an jedem Ende mindestens so breit wie der Steg und an der Seite nicht vom Abgrund angeschnitten, sonst endet er im Dunkeln. Ohne Monster bauen |
| Ringpfosten | `posts: [[x, y], …]` | Der Haken reicht 6 Kacheln und zieht auf die Kachel davor, dort müssen 2 x 2 Kacheln Boden frei sein, damit man sicher landet und weitergehen kann. Der Pfosten steht also mindestens zwei Kacheln hinter der Kante. Je Kluft zwei Pfosten in derselben Reihe oder Spalte, sonst fehlt der Rückweg |
| Lichtkristall | `beams: [{ at, direction }]` als Quelle, `crystals: { name: [x, y] }` als Ziel | Nur der Spiegelschild lenkt den Strahl um. Das Ziel steht in gerader Linie über oder unter dem Strahl, dazwischen Boden, Wasser oder Abgrund. Der Strahl selbst trifft es nie. Er endet an etwas Sichtbarem, an Wand, Fels oder Statue, nie vor einer Podestkante |
| Tor im Raum | `gates: [{ tiles, lock: ['name'] }]` | für Nischen ohne eigenen Raum, etwa `sand-vault`. Beide Pfosten stehen direkt an Wand, Klippe oder Mauer. Ein Gitter zwischen losen Felsen wirkt vergessen |
| Item | Truhe mit `gear('fire')` | belegt zwei Kacheln: `at` und die rechts daneben |
| Raum unter einem Loch | gleicher `cell`, `storey` eins tiefer | Rückweg über `stairs`, offen oder mit Hebel im selben Teil des Raums |
| Richtige Seite des Lochs | dazu Barriere im unteren Plan, Hebel und Schatz dahinter, `gates` als Ausgang | Von der Treppe aus sieht man den Schatz. `mine-cellar`, `ice-vault`, `sand-cellar` |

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

Die Stockwerke liegen im Bild nebeneinander: links das Erdgeschoss, dann nach rechts die Keller, zuletzt die oberen. Gleiche Räume stehen dabei auf gleicher Höhe.

Der erste Raum heißt wie sein Dungeon und erscheint deshalb nur im Gesamtbild. Im Spiel öffnet `http://localhost:5173/?scene=mine-west` den Raum direkt.
