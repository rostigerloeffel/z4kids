---
name: game-design
description: Verbindliche Design-Richtlinien von z4kids, einem 2D-Abenteuer in Pixel-Optik nach Art von "A Link to the Past" für Kinder ab 6. Regelt Auflösung, Tilesets, Lesbarkeit, Texte, Steuerung, Schwierigkeit und Kindgerechtes. Immer laden, bevor du etwas entwirfst, formulierst, vorschlägst oder baust, das Spieler sehen, hören, lesen oder spielen - Karte, Dungeon, Gegner, Figur, Item, Rätsel, Dialog, Menü und jeder Text im Spiel, HUD, Effekt, Sound, Balancing, Grafik, Asset-Suche. Auch bei kurzen Fragen, Ideen und Konzepten ohne Code.
---

# Design

Ein Top-down-Abenteuer nach Art von "A Link to the Past": Oberwelt, Dungeons, Schwert, Rätsel. Gespielt wird es von Kindern ab 6, die noch nicht sicher lesen und Rückschläge schneller persönlich nehmen.

Das Vorbild liefert Perspektive und Spielgefühl. Namen, Figuren, Karten, Grafik und Musik sind eigene oder frei lizenzierte. Material von Nintendo kommt nicht ins Projekt.

## Bild

- **Auflösung**: 256 x 224 Pixel, also 16 x 14 Kacheln zu 16 x 16. Vergrößert wird nur ganzzahlig, gerechnet in Bildschirmpixeln.
- **Ein Pixelraster**: Welt, HUD, Dialoge, Menüs und Knöpfe haben auf einem Gerät denselben Zoom (`zoom` in `game/view/frame.ts`), nichts bekommt einen eigenen. Einzige Ausnahme ist die Bühne der Kostüme im Inventar. Mit Touch passen 9 Kacheln auf die kurze Seite, dann ist der Ausschnitt schmaler oder flacher und Räume scrollen. Ist ein Raum kleiner als der Bildschirm, bleibt es um ihn herum dunkel.
- **Sprites** werden nie skaliert oder gedreht und stehen auf ganzen Pixeln, auch in Tweens (`snap`). Spiegeln ist erlaubt. Was nach oben oder unten zeigt, kommt aus `view/upright.ts`. ESLint verbietet `setScale` und `setAngle`.
- **Stil**: Alles stammt aus dem Paket `armm1998` oder passt in Raster, Umriss und Palette dazu. Neue Teile aus vorhandenen Kacheln zusammensetzen, selbst gefüllte Flächen wirken platt. Was sich nicht zusammensetzen lässt, entsteht als Entwurf und wird mit `npm run paint` gemalt.
- **Kombinieren statt zeichnen**: Neue Grafik ist die Ausnahme. Erst prüfen, ob sich aus vorhandenen kleinen Teilen eine Kulisse bauen lässt (Skill `world-building`, Dekoration).
- **Bewegung**: Die Welt steht nie still. Leute gehen umher, Blumen und Gras wiegen sich, Wasser schlägt Wellen. Bewegung aus Bildfolgen oder ganzen Pixeln, versetzt statt im Gleichtakt und ruhiger als alles, was wichtig ist.
- **Feuer lebt**: Jede Fackel, Kerze, Feuerschale und jeder Kamin flackert und wirft einen Lichtschein, der leise atmet. Dafür braucht der Gegenstand in `props.ts` `animation` und `light`, den Schein zeichnet `view/GlowView.ts`. Auch Bewegtes leuchtet: Feuerbälle, Glut und heiße Monster (`isHot`) melden sich über `fires()` ihrer View. Wo man die Laterne braucht, brennt kein Feuer.
- **Kontrast**: Figuren, Gegner und Gegenstände heben sich vom Boden ab. Dekoration bleibt ruhig und sieht nie wie ein Gegenstand aus.
- **Fest oder begehbar** sieht man: Hindernisse haben dunklen Umriss und Schatten. Worüber man läuft, etwa hohes Gras, liegt flach in den Farben des Bodens und reicht der Figur höchstens über die Füße.
- **Bedeutung** hängt nie nur an der Farbe, sondern auch an Form, Bewegung oder Ton.

## Verständlichkeit

- Ohne Lesen spielbar: Ziele, Tasten und Hinweise als Symbol oder vorgemacht. Text ergänzt nur.
- Text ist deutsch, höchstens zwei Zeilen mit kurzen, bekannten Wörtern. Er bleibt stehen, bis das Kind weiterdrückt. Am hochkant gehaltenen Telefon werden daraus drei schmale Zeilen, den Rest zeigt der nächste Druck.
- **Eine Schrift in einer Größe** (`letters.png`). Zeilenabstand in Dialogen `LINE_HEIGHT`, in Menüs `LETTER_LINE`. Der Dialograhmen ist für alle gleich groß (`view/dialog-layout.ts`) und wird zusammengesetzt, nicht gedehnt.
- Worum es in einer Aufgabe geht, steht als Bild im Text (`{goal}`, `{reward}`), nie nur als Wort. Wer etwas sucht, zeigt es schon von Weitem in der Sprechblase. Bewohner, Texte und Aufgaben: `content/people.ts`.
- Jeder Bewohner hat eine eigene Art zu reden und etwas, das ihn beschäftigt. Keine austauschbaren Begrüßungen. Wer angesprochen werden kann, bleibt stehen und schaut das Kind an.
- **Was als Nächstes kommt**, sagt Funkel einmal und zeigt es wieder, wenn das Kind stehen bleibt (Handlungsfaden in `inventory/references/welt.md`). Keine Aufgabenliste, kein Pfeil im HUD.
- HUD: Herzen, Münzen, Schlüssel, darunter Waffe, Schild und Item, am Rand, mit Symbolen. Mehr nicht, auch keine Zähler. Was am Telefon schon auf einem Knopf steht, fehlt im HUD. Tastenhinweise verschwinden nach der ersten Benutzung.
- Gleiches sieht gleich aus und verhält sich gleich. Neues wird zuerst gefahrlos gezeigt, dann geübt, dann kombiniert.

## Steuerung und Schwierigkeit

- Alles geht mit Tastatur, Gamepad und den Knöpfen auf dem Touchscreen. Hinweise im Bild zeigen die Taste, die das Kind gerade vor sich hat (`view/keys.ts`). Beim Gamepad zeigen sie die Lage des Knopfs, nie Buchstaben, denn die sind je Hersteller anders.
- Laufen und vier Aktionen: Waffe, Item, Tauschen, Inventar. Jede erscheint erst, wenn sie etwas bewirkt, so lernt das Kind eine Taste nach der anderen. Weitere Tasten gibt es nicht, neue Gegenstände teilen sich die vorhandenen (Skill `inventory`). Keine Kombinationen, kein schnelles Hämmern, kein langes Halten.
- Trefferflächen sind großzügig: beim Angriff größer als das Bild, bei der Figur kleiner.
- Gegner kündigen Angriffe sichtbar an. Nach einem Treffer ist die Figur kurz unverwundbar.
- Scheitern kostet wenig: Neustart am Eingang des Raums, Gesammeltes und gelöste Rätsel bleiben. Am Brunnen im Dorf füllen sich die Herzen von selbst. Kein Game over, kein Zeitdruck, keine Sackgassen.
- Gespeichert wird automatisch, in einen von drei Plätzen für Geschwister. Was ein Kind verlieren kann, fragt nach, und zweimal dieselbe Stelle antippen löscht nie.

## Zum Anfassen

- Jede Szene lädt zum Ausprobieren ein: Büsche und Gras schneiden, ein Beerenfeld abernten, Vasen heben und werfen, Holzkisten zerschlagen. Jede Waffe zerschlägt Kisten, sie stehen in Lagern, Kellern und an Stegen. Alles auf der Schwerttaste, über Hebbarem erscheint die Taste.
- **Münzen** kommen aus Büschen, Vasen, Truhen und von Monstern. Frei herum liegen sie nur mit Absicht: als Spur, die einen Weg zeigt, als Schatz im Versteck oder auf einer Insel. Nie einzeln zum Füllen einer Fläche.
- Manchmal steckt ein Herz oder eine Münze darin, nie etwas, das man zum Weiterkommen braucht. Nach einer Tür ist alles wieder da.
- **Reste schließen sauber ab**: Wird von etwas Zusammenhängendem nur ein Teil zerstört, bekommt der Rest ein eigenes, vollständiges Bild. Keine Schnittkante.

## Kindgerecht

- Besiegte Gegner verpuffen, schlafen ein oder laufen weg. Kein Blut, keine Leichen. Schädel und Knochen aus dem Tileset bleiben ungenutzt, nichts erinnert an Tote. Einzige Ausnahme ist der Klapperer, ein tollpatschiges Gerippe mit Topfhelm und ohne Totenschädel.
- Spannung ja, Schreck nein: keine plötzlichen lauten Töne, dunkle Räume bleiben überschaubar.
- Höchstens drei Lichtblitze pro Sekunde, nie bildfüllend.
- Keine Werbung, Käufe, Datenabfragen, Links nach außen oder Belohnungen fürs tägliche Wiederkommen.

## Vor dem Abschluss

Sieh dir das Ergebnis im Spiel in Originalgröße an. Leitfrage: Versteht ein Kind, das nicht lesen kann, in fünf Sekunden, was hier zu tun ist?

Widerspricht ein Auftrag einer Richtlinie, benenne das und schlage eine passende Variante vor.

## Bei Bedarf lesen

Kacheln auswählen, Karten bauen, Grafik oder Schrift ergänzen: [references/tilesets.md](references/tilesets.md)

Figur, Monster, Boss oder Gegenstand zeichnen, Grafik wirkt flach oder verdeckt falsch: [references/grafik-erzeugen.md](references/grafik-erzeugen.md)
