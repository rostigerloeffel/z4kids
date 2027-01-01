# Umsetzung

Alles liegt in `src/content/world/`. Beispiele stehen in den vorhandenen Dateien, zuerst dort nachsehen.

| Ebene | Datei | Inhalt |
| --- | --- | --- |
| 1 Welt | `overworld.ts` | Höhen, Küste, Fluss, Seen, Straßen in Weltkoordinaten. Der Kommentar oben beschreibt die Welt in Worten. |
| 2 Region | `regions/<region>.ts` | Eine Datei je Region, Liste ihrer Szenen mit `area` (Lage in der Welt) und Themensatz |
| 3 Szene | dort: `paths`, `fields`, `props`, `woods`, `clearings`, `figures`, `goods` | Kacheln zählen ab der Ecke der Szene |
| 4 Dekoration | dort: `meadows`, Gruppen aus `groups.ts` | `flowerPatch`, `flowerField`, `flowerRow`, `rockGroup`, `bushGroup` (wechselnde Vorlagen), `bushField` (Büsche zum Ernten, auf einen Acker aus `fields`), `hedgeRing` (Hecke um ein Versteck, hinein kommt man mit dem Schwert) |
| Monster | dort: `monsters` | Gruppen je Art, Regeln in [monster.md](monster.md) |
| Andere Länder | `regions/snow.ts`, `desert.ts`, `autumn.ts` | Eigene Karten mit Gelände und Szenen, eingetragen in `LANDS` in `index.ts` |
| Häuser | `interiors.ts` | Räume als Rechtecke, Wände entstehen von selbst |
| Dungeons | `dungeons.ts` | Räume im Raster mit Verbindungen und Stockwerken, Regeln im Skill `dungeon-design` |
| Türen | `index.ts`, `PASSAGES` | Türkachel außen und Ausgang innen |

Gegenstände stehen in `src/content/tilesets/armm1998/props.ts`. Fehlt einer, dort mit `block(...)` benennen. In variabler Größe gibt es `fence`, `fencedBed` (Beet mit Zaun und Tor im Süden, Büsche und Blumen kommen als eigene Props hinein) und `frontGarden` (Vorgarten, den oben die Hauswand abschließt, eine Reihe unter der Tür ansetzen). Dazu `hedgedBed` (Beet mit Hecke), `longHedge` und `lowWall`. Straßen legt das Feld `streets` der Szene an, Plätze das Feld `squares`, mit Kanten und Ecken von selbst. Eine Kachel Breite genügt, dazu kommt auf jeder Seite eine halbe. Die Steine zeichnet `scripts/draw-street.mjs`. Zwischen zwei Straßen bleiben mindestens zwei Kacheln frei, sonst wächst das Pflaster zusammen. Häuser in drei Formen (Giebelhaus mit und ohne Schornstein, niedrige `purpleCottage`, breite `yellowHall`), Schuppen und bunte Blumen kommen aus `village.png`.

## Ansehen

```bash
npm run render -- <scratchpad>/bild.png                            # ganze Außenwelt
npm run render -- <scratchpad>/bild.png village --grid --scale 2   # eine Szene mit Kachelnummern
npm run render -- <scratchpad>/bild.png mine --solid               # Hindernisse rot
```

Bilder ins Scratchpad legen, nicht ins Projekt. Im Spiel öffnet `http://localhost:5173/?scene=village` eine Szene direkt.

Hat eine Szene ein Ufer, braucht sie eine Gewässerart in `content/species.ts` (`SCENE_WATERS`), sonst beißt dort nichts. Der Test meldet fehlende. Ein Teich neben einem Fluss steht mit seinem Ausschnitt in `SCENE_PONDS`. An einem Steg muss neben dem Geländer offenes Wasser liegen, sonst erreicht die Angel es von dort nicht.

Jede Außenszene außerhalb des Schnees braucht eine Landschaft in `content/insects.ts` (`SCENE_LANDSCAPES`), sonst leben dort keine Insekten. Ihre Rastplätze leitet `perches.ts` aus Blumen, Stämmen, Steinen und Bäumen ab.

## Was von selbst passiert

- Übergänge zwischen Gras, Weg, Wasser, Sand und dunklem Gras. Stellen ohne passende Kachel werden aufgefüllt.
- Berge plant `raise(...)` als Rechteck, `hills.ts` rundet die Ecken und frisst Buchten in die Kanten. Sie werden dabei nur kleiner. Wo ein Gegenstand an der Wand lehnt, etwa ein Höhleneingang, bleibt sie stehen. Hügel ab 8 x 6 Kacheln planen, kleinere bleiben kastig.
- Ufer und Strände bekommen Buchten (`shores.ts`), außer an Straßen, Klippen und Szenengrenzen.
- Die Wegkachel wechselt mit Kieseln und Grasflecken (`variants` in `terrain.ts` des Tilesets).
- Klippenwände: Unter jeder Kante liegen zwei Reihen Wand.
- `woods` hält eine Kachel Abstand zu Wegen und Wasser und weicht Gegenständen aus. Dichte 1 ist undurchdringlich, 0,5 ein lichter Hain. `plateau: true` bewaldet Hochflächen. Der Rand franst aus. Über Dichte 0,5 stehen die Bäume in versetzten Reihen, darunter locker verteilt (`woods.ts`).
- Bei Bäumen sperrt nur der Stamm, unter jeder erreichbaren Krone kann man laufen. Ausnahmen gibt es nicht, denn sie verwirren. Dicht wird ein Wald durch mehrere versetzte Reihen: Neben der Krone des einen Baums steht der Stamm des nächsten, kein Baum verdeckt einen anderen. Dichte Wälder wachsen von selbst so. Entsteht trotzdem ein neuer Weg, pflanzt `crowns.ts` einen versetzten Baum daneben oder rückt einen beiseite. Passt keiner, steht dort ein Fels.
- Waldstreifen, die etwas sperren, deshalb mindestens vier Kacheln breit planen. Verstecke aus einzelnen Bäumen brauchen eine zweite, um eine Reihe versetzte Reihe. Türen kennt `crowns.ts` nicht: Steht ein Baum direkt vor einer, gehören Felsen an seine Seiten.
- Am Kartenrand steht auf jeder Hochfläche eine Reihe Bäume oder Felsen, denn von hinten ist eine Klippe nur eine dünne Linie. An Szenengrenzen bekommt jedes Hindernis ein Gegenstück auf der sichtbaren Seite (`borders.ts`, letztes Argument von `assemble`).
- Schmale Streifen entlang einer Szenengrenze (weniger als drei Kacheln tief, ab drei Kacheln lang) schließt `closeLanes` in `borders.ts` mit Bäumen und Steinen. Offen bleiben sie, wo eine Straße kreuzt oder dahinter sonst etwas unerreichbar würde.
- `meadows` hält zwei Kacheln Abstand zu anderem Boden. Bleibt ein Fleck aus, fehlt der Platz.

## Was man wissen muss

- Straßen mit `road(breite, ...)` planen, nie mit `band('p', ...)`. Der Streifen bleibt frei von Bäumen und Gegenständen, sichtbar ist darin nur ein schmaler Trampelpfad (`trails.ts`): geschwungen, mal breiter, mal schmaler, stellenweise zugewachsen. An Enden, Abzweigungen, Brücken und Szenengrenzen ist er immer da. `fadingRoad` läuft am letzten Punkt aus, etwa am Strand.
- `paths` sind Plätze und Höfe mit abgetretenen Rändern, vor Türen bleiben sie ganz. Beete und Äcker mit geraden Kanten gehören in `fields`.
- Fluss und Straßen über mehrere leicht versetzte Punkte führen. Eine lange Gerade wirkt wie ein Kanal.
- Wasser gibt es nur im Gelände der Karte (`overworld.ts` oder `create...()` des Landes), auch ein Teich für eine einzelne Szene. Buchten und Landzungen mindestens drei Kacheln breit anlegen, schmalere füllt die Glättung auf. Inseln deshalb aus zwei überlappenden Rechtecken (`fill`) statt aus einer kleinen `ellipse` bauen.
- Ein Wasserfall beginnt auf der letzten Reihe der Hochfläche, der Fluss läuft darüber weiter. Eine Schlucht ist die Lücke zwischen zwei `raise`.
- Zwischen zwei Böden, etwa Weg und Beet oder Weg und Ufer, mindestens zwei Kacheln Gras lassen. Eine einzelne wird aufgefüllt.
- Büsche, Hecken, Töpfe, Krüge, Topfpflanzen und Holzkisten (`crate`) aus `PROPS` sind überall zerstörbar oder tragbar, das regelt `assemble.ts`. Sie sperren den Weg nur, bis das Kind sie wegräumt, taugen also nicht als Grenze. Zwei Kacheln Abstand zur Szenengrenze, eine zu Türen. Hohes Gras wächst auf dunklem Gras von selbst und sonst in `grass`. Jede Außenszene hat mindestens acht solche Dinge.
- `figures` nennt eine Person aus `content/people.ts`, jede steht genau einmal in der Welt. Wünscht sie sich etwas, liegt es als `goods` an einem Ort, an dem es wächst oder verloren ging und den ihr Text nennt. Die Tests prüfen Menge und Erreichbarkeit. Draußen gehen alle in einem Umkreis von zwei Kacheln umher, außer mit `stays: true` (Wache, Angler). Wer bleibt, dreht sich nach einem Gespräch wieder zu seiner Arbeit. Mit `casts` hält er eine Angel, der Schwimmer liegt so viele Kacheln vor ihm im Wasser. Sie betreten nur Kacheln, um die herum alles frei ist. Wer in einer Ecke steht, bleibt also dort.
- An Brücken muss der Fluss gerade sein. Beide Enden liegen auf dem Ufer und schließen an den Weg an, sonst scheint die Brücke zu schweben. `plankBridge(n, breite)` führt von West nach Ost über n Kacheln Wasser, auf einer Straße mit Breite 3: Prop eine Spalte vor dem Ufer und eine Zeile über dem Weg. Brücken auf Lehmwegen sind aus Holz, heller Stein wirkt dort fremd. `woodenBridge(n)` führt von Nord nach Süd und beginnt und endet auf dem Ufer. `jetty(n)` ist ein Steg, der im Wasser auf Pfosten endet. Seine letzte Reihe ist nur halb gezeichnet, Figuren und Münzen gehören eine Reihe höher.
- Klippenkanten alle 5 bis 12 Kacheln um 1 bis 3 Reihen versetzen, darüber eine zweite Stufe und Bäume.
- `hens` leben, wo sie stehen, und streifen in einem kleinen Umkreis umher. `vanes` sind Wetterhähne und öffnen Tore wie `levers`. Jeder `PROPS.fountain` heilt, wer daneben steht.
- Das Hindernis `boards` vernagelt die Tür von `PROPS.shed` und beginnt auf der oberen Türkachel.
- `house` hat eine offene Tür und braucht einen Innenraum in `PASSAGES`. `closedHouse` ist Kulisse.
- Ein Waldstreifen von nur vier Reihen sieht aus wie eine Hecke. Tiefer pflanzen oder mit `clearings` Lücken lassen.
- Kein Gegenstand ragt über den Szenenrand. Szenen decken jede Karte lückenlos ab, nur in Dungeons darf ein Rasterplatz aus Fels frei bleiben. Wächst die Welt, wachsen Größe in `overworld.ts` und Szenen gemeinsam. Füllen die neuen Szenen nicht die ganze Höhe oder Breite, die Nachbarszenen in den Rest verlängern und dort unbegehbares Gebirge, Wald oder Meer anlegen. Nur dann darf eine Szene größer sein als vorgesehen.
- Ein versteckter Durchgang ist zwei Kacheln breit und liegt abseits der Straße. Auf beiden Seiten der Grenze rahmen ihn feste Bäume in `props`, `clearings` halten Lücke und Ecke frei. Die Ecke dahinter ist mindestens drei Kacheln tief, rundum zu und birgt als Schatz einen Münzhaufen. Eine Truhe passt nur, wenn zusätzlich ein Item nötig ist, denn das gilt für jede Truhe im Freien (`population.test.ts`). Zwei Münzen oder ein Hof in der Nähe locken zur Lücke. Vorbilder: von `hills` nach `cliff-beach`, von `autumn-hamlet` nach `leaf-pond`. Neue kommen in die Liste in `crossings.test.ts`.
- In eine Nische gehören drei Münzen. Eine Truhe braucht dort wie überall im Freien ein Hindernis für ein Item, etwa Eiszapfen am Eingang des Spalts in `ice-peaks`. Der Bereich hinter einem Spalt ist am besten nur durch ihn erreichbar. Ein Busch davor macht aus Münzen ein Versteck (`snow-village`). Vorsprünge, die `hills.ts` von selbst bildet, verschwinden, sobald etwas daneben liegt. Soll der Spalt bleiben, den Vorsprung im Gelände mit `raise` festlegen. Spalten ab drei Kacheln Länge, hinter denen nichts liegt, meldet `clefts.test.ts`.
- Ein geheimes Loch unter etwas Wegräumbarem (Busch, Kiste, Krug) ist ein Eintrag in `SHAFTS` (`world/index.ts`). Die Höhle entsteht als `cave` ohne `exits` in `interiors.ts`, mit `PROPS.stairsUp` als Ausgang und den Landestellen in `landings`. Mehrere Löcher derselben Höhle liegen unten im selben Abstand wie oben. Kommt das Kind zurück, steht der Busch wieder da und das Geheimnis bleibt verborgen.
- Schädel und Grabsteine aus dem Tileset bleiben ungenutzt.

## Wenn ein Test scheitert

`world.test.ts` nennt Kacheln in Weltkoordinaten. Ecke der Szene abziehen, dann im Bild mit `--grid` suchen.

- **Unsichtbare Wand**: Hinter der Szenengrenze steht ein Hindernis, davor sperrt etwas Belegtes (Münze, Figur, Weg) die Lücke. Den Gegenstand verschieben.
- **Streifen an der Szenengrenze** (`crossings.test.ts`): Den Rand mit Wald, Fels oder Wasser schließen oder dahinter mindestens drei Kacheln Platz schaffen. Häufige Ursache ist ein Hügel, der eine Kachel neben der Grenze beginnt.
- **Rand offen**: Wald, Klippe oder Wasser bis an den Rand ziehen.
- **Münze oder Szene nicht erreichbar**: mit `--solid` ansehen, meist versperrt ein Baum oder eine Einzelkachel zwischen Hindernissen.
- **`organic.test.ts`**: Wald, Klippe oder Ufer verläuft zu lange gerade. Den Verlauf im Gelände versetzen, nicht die Grenze anheben.
- **Straße versperrt**: Gegenstand verschieben, nicht die Straße.
- **Dekoration auf falschem Boden**: Blumen liegen im Wasser oder Seerosen auf Land.
