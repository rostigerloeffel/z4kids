# Grafik erzeugen

Selbst gezeichnete Bilder wirken neben `armm1998` schnell flach. Deshalb entsteht eigene Grafik in zwei Schritten: Der **Entwurf** legt nur Umriss, Material und Gesicht fest, das **Malen** (`npm run paint`) gibt ihm Licht, Körnung, Umriss und Schatten, für alle Bilder gleich.

```text
scripts/art/drafts/*.png -> recipes.mjs (Material) -> shade.mjs (Licht) -> src/content/tilesets/z4kids/*.png
```

`monsters`, `bosses`, `shots`, `goods` sowie einzelne Bilder aus `items`, `figures` und `stone` sind so gemalt. Diese nie im Zielbild ändern, der nächste Lauf überschreibt sie.

## So sieht das Paket aus

- **Licht** von links oben. Die helle Seite ist eine große ruhige Fläche, der Glanz sitzt links oben, nie in der Mitte.
- **Drei bis fünf Töne je Material**, vom dunklen zum hellen auch im Farbton verschoben: Schatten Richtung Violett oder Blau, Licht Richtung Gelb. Derselbe Ton nur heller oder dunkler wirkt wie Plastik.
- **Übergänge** aus unregelmäßigen Flecken von 2 bis 4 Pixeln. Keine waagerechten Streifen, kein Schachbrett, kein Rauschen über die ganze Fläche.
- **Umriss** nur im Schatten fast schwarz (`#201729`, unten und rechts). Zum Licht hin ist er der dunkelste Ton des Materials. Reines Schwarz kommt nicht vor.
- **Schatten am Boden**: `#201729` mit Deckkraft 102, flache Ellipse, einen Pixel nach rechts versetzt. Was steht oder liegt, hat einen. Was fliegt, hat einen kleinen weiter unten.
- **Im Zweifel weniger Töne**: Holz im Paket (Baumstumpf, Baumstamm-Gegner in `log.png`) hat drei Brauntöne und den Umriss. Linien innerhalb eines Materials sind ein dunklerer Ton davon, nie die Umrissfarbe.
- **Körnung folgt dem Material**: Rinde senkrecht, Bretter waagerecht, Sand einzelne Körner, Stein Kanten und Kerben, Schnee und Haut weich, Metall und Glas glatt mit starkem Kontrast. Ein Ziegelmuster auf allem war der Fehler der ersten Bosse.

## Zuerst wiederverwenden

Gibt es den Stoff im Paket, nimmt man dessen Pixel statt eines Rezepts. Die Krone des Brummbaums besteht aus Kronen und Büschen der Oberwelt (`treant.mjs`): Ausschnitte überlappen, Zeilen aus der ruhigen Mitte weglassen, umfärben. Nie skalieren oder drehen.

## Neues Bild

1. Die nächstverwandte Kachel in `armm1998` achtfach vergrößert ansehen und ihre Farben auslesen.
2. Entwurf in `drafts/` zeichnen: Flächen in einer Farbe je Material, Teile durch Umrisslinien getrennt (jedes getrennte Teil wird eigens gewölbt), Augen, Zähne und Glanzpunkte in Farben, die kein Material nennt. Sie bleiben, wie sie sind.
3. Rezept in `recipes.mjs`: Töne, die Farben des Entwurfs, Körnung. `contrast` für Glänzendes, `lift` für Helles, `isNested` für Teile, die in einem größeren liegen, etwa ein Kinn im Gesicht, `isColumn` für Stämme und Säulen, die nur von links nach rechts rund sind und unten nicht dunkel werden. `seams` nennt Farben für Linien im Material (Kiefer, Fugen): Sie trennen Teile, werden aber zwei Töne dunkler als ihre Umgebung gemalt statt schwarz.
4. In `paint.mjs` eintragen, Platz für den Schatten lassen (Monster: 24 x 24, Körper höchstens 20 breit, unterste Reihe 19, Flieger höher), `npm run paint`.
5. Prüfen, erst vergrößert, dann im Spiel in Originalgröße neben Baum, Fels und Held: Erkennt man Umriss und Gesicht sofort? Sitzt das Licht links? Fällt es neben den Nachbarn auf?

## Gelernt am Brummbaum

- Erst im Paket nach dem Verwandten suchen und dessen Töne zählen. Der Stamm wurde erst ruhig, als er die drei Töne und die Bretter (`planks`: helle linke Kante, Riss rechts, dazwischen nichts) des Baumstamm-Gegners bekam.
- Was aus mehreren Wülsten besteht, im Entwurf durch Umrisslinien in einzelne Teile trennen. Die Wurzeln sind fünf kleine Teile wie am Baumstumpf, jedes mit eigenem Licht. Eine durchgehende Fläche wird ein flacher Keil.
- Körnung hängt an der Ecke des Teils, nicht am Bild. So wandert sie beim Gehen mit und flimmert nicht.
- Eine Änderung am Maler trifft alle Bilder. Vorher alle Blätter sichern und nebeneinander vergleichen.

## Gelernt an den kleinen Monstern

- Wirkt ein Bild trotz Licht glatt, liegt es am Entwurf, nicht am Maler. Eine einzige Fläche bleibt ein Ball, egal mit welchen Tönen. Erst einzelne Teile geben Form: Scheren, Beine, Flügelhäute, Fäuste, Zacken.
- Ein Merkmal je Monster, das schon der Umriss verrät: Stachelschwanz, Eiszacken, Flammen, Kochtopf. Dazu ein zweites Material als Farbtupfer, etwa Moos auf dem Steinling.
- Reihenfolge beim Zeichnen: Beine, Arme, dann der Körper darüber. Arme vor dem Körper zerschneiden ihn. Zwischen Teilen steht die Fugenfarbe `#301c2a`, außen der Umriss.
- Augen mindestens 2 x 3 Pixel mit Glanzpunkt oben, mit Abstand zueinander. Brauen direkt am Auge wirken wie eine Brille.
- Die zwei Bilder unterscheiden sich in der Haltung (eine Schere hoch, die andere tief), nicht nur in der Höhe.

## Gelernt am Boot

- **Blick von vorn oben**: Man sieht hinein und zugleich auf die nahe Seite, wie bei Bank, Fass und Truhe. Genau von oben gezeichnet wirkt ein Ding wie ein Plan, auch in den richtigen Farben.
- Was im Wasser liegt, hat unten eine weiße Schaumkante mit hellblauen Enden und darunter den Schatten, wie die Felsen im Paket.
- Gewölbte Kanten als Läufe von Hand festlegen (`FAR_RIM` in `draw-village.mjs`). Aus einer Formel gerundet zittern sie.

## Was es nicht kann

- Feine Zeichnung in einer Materialfarbe geht verloren. Rippen, Adern und Risse bekommen eine eigene Farbe, die kein Rezept nennt.
- Ähnliche Farben zweier Materialien mischen sich zu Flecken. Lieber ein Rezept je Zustand (`COLD_ENGINE`).
- Symbole wie Tasten und Häkchen bleiben flach, sie sind keine Gegenstände.

## Wer wen verdeckt

Alles sortiert nach der Unterkante. Was sich bewegt, hat seine Position aber in der Mitte der Trefferfläche. Darum die Tiefe immer über `figureDepth` oder `monsterDepth` aus `game/view/depth.ts` setzen, nie `setDepth(y)`, sonst verschwindet ein Monster hinter dem Busch, vor dem es steht.
