# Grafik erzeugen

Selbst gezeichnete Bilder wirken neben `armm1998` schnell flach. Deshalb entsteht eigene Grafik in zwei Schritten: Der **Entwurf** legt nur Umriss, Material und Gesicht fest, das **Malen** (`npm run paint`) gibt ihm Licht, Körnung, Umriss und Schatten, für alle Bilder gleich.

```text
scripts/art/drafts/*.png -> recipes.mjs (Material) -> shade.mjs (Licht) -> src/content/tilesets/z4kids/*.png
```

`monsters`, `bosses`, `shots`, `goods` sowie einzelne Bilder aus `items`, `figures` und `stone` sind so gemalt. Diese nie im Zielbild ändern, der nächste Lauf überschreibt sie.

## So sieht das Paket aus

- **Licht** von links oben. Die helle Seite ist eine große ruhige Fläche, der Glanz sitzt links oben, nie in der Mitte.
- **Fünf Töne je Material**, vom dunklen zum hellen auch im Farbton verschoben: Schatten Richtung Violett oder Blau, Licht Richtung Gelb. Derselbe Ton nur heller oder dunkler wirkt wie Plastik.
- **Übergänge** aus unregelmäßigen Flecken von 2 bis 4 Pixeln. Keine waagerechten Streifen, kein Schachbrett, kein Rauschen über die ganze Fläche.
- **Umriss** nur im Schatten fast schwarz (`#201729`, unten und rechts). Zum Licht hin ist er der dunkelste Ton des Materials. Reines Schwarz kommt nicht vor.
- **Schatten am Boden**: `#201729` mit Deckkraft 102, flache Ellipse, einen Pixel nach rechts versetzt. Was steht oder liegt, hat einen. Was fliegt, hat einen kleinen weiter unten.
- **Körnung folgt dem Material**: Rinde senkrecht, Bretter waagerecht, Sand einzelne Körner, Stein Kanten und Kerben, Schnee und Haut weich, Metall und Glas glatt mit starkem Kontrast. Ein Ziegelmuster auf allem war der Fehler der ersten Bosse.

## Zuerst wiederverwenden

Gibt es den Stoff im Paket, nimmt man dessen Pixel statt eines Rezepts. Die Krone des Brummbaums besteht aus Kronen und Büschen der Oberwelt (`treant.mjs`): Ausschnitte überlappen, Zeilen aus der ruhigen Mitte weglassen, umfärben. Nie skalieren oder drehen.

## Neues Bild

1. Die nächstverwandte Kachel in `armm1998` achtfach vergrößert ansehen und ihre Farben auslesen.
2. Entwurf in `drafts/` zeichnen: Flächen in einer Farbe je Material, Teile durch Umrisslinien getrennt (jedes getrennte Teil wird eigens gewölbt), Augen, Zähne und Glanzpunkte in Farben, die kein Material nennt. Sie bleiben, wie sie sind.
3. Rezept in `recipes.mjs`: fünf Töne, die Farben des Entwurfs, Körnung. `contrast` für Glänzendes, `lift` für Helles, `isNested` für Teile, die in einem größeren liegen, etwa ein Kinn im Gesicht.
4. In `paint.mjs` eintragen, Platz für den Schatten lassen (Monster: 16 x 16 in 24 x 24), `npm run paint`.
5. Prüfen, erst vergrößert, dann im Spiel in Originalgröße neben Baum, Fels und Held: Erkennt man Umriss und Gesicht sofort? Sitzt das Licht links? Fällt es neben den Nachbarn auf?

## Was es nicht kann

- Feine Zeichnung in einer Materialfarbe geht verloren. Rippen, Adern und Risse bekommen eine eigene Farbe, die kein Rezept nennt.
- Ähnliche Farben zweier Materialien mischen sich zu Flecken. Lieber ein Rezept je Zustand (`COLD_ENGINE`).
- Symbole wie Tasten und Häkchen bleiben flach, sie sind keine Gegenstände.

## Wer wen verdeckt

Alles sortiert nach der Unterkante. Was sich bewegt, hat seine Position aber in der Mitte der Trefferfläche. Darum die Tiefe immer über `figureDepth` oder `monsterDepth` aus `game/view/depth.ts` setzen, nie `setDepth(y)`, sonst verschwindet ein Monster hinter dem Busch, vor dem es steht.
