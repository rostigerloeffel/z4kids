---
name: world-building
description: Verbindliches Vorgehen für Welt, Regionen und Karten von z4kids - immer von oben nach unten, erst Gelände und Lage, dann Region und Szenen, dann Gebäude und Wege, zuletzt Dekoration in Gruppen. Immer laden, wenn eine Karte, Szene, Region, Siedlung, ein Dorf, Wald, Fluss, Gebirge oder ein Haus von innen geplant, gebaut, erweitert, umgebaut oder verschönert wird, auch wenn nur ein Haus, Weg, Baum oder ein paar Blumen dazukommen oder eine Szene leer, eng oder unnatürlich wirkt. Ergänzt game-design (Regeln für Bild und Zielgruppe) um den Weg zur fertigen Karte. Für Räume in Dungeons und Höhlen gilt dungeon-design.
---

# Weltbau

Eine Welt wirkt echt, wenn jedes Detail einen Grund eine Ebene höher hat: Der Fluss kommt aus dem Berg, das Dorf liegt am Fluss, das Haus am Weg, die Blumen am Haus. Deshalb von oben nach unten arbeiten und eine Ebene erst beginnen, wenn die darüber steht. Wer mit Blumen anfängt, muss sie beim nächsten Wegverlauf wieder versetzen.

Bei kleinen Änderungen genügt es, die Ebenen darüber zu lesen und einzuhalten.

Wirkt eine Szene leer oder langweilig, fehlt meist ein Ort mit Anlass (Steg, Rastplatz, Altarm), selten Dekoration. Also bei Ebene 3 beginnen.

## 1. Welt

Gelände zuerst, dann was daraus folgt:

- **Höhe**: Wo sind Berge, wo ist das Meer?
- **Wasser** fließt vom Berg zum Meer, wird breiter und endet nie im Nichts.
- **Bewuchs**: Wald an Hängen und Rändern, offenes Land am Fluss.
- **Siedlungen** liegen, wo es Wasser, Ackerland und eine Furt oder Brücke gibt. Felder grenzen an sie, Burgen stehen erhöht.
- **Straßen** verbinden Siedlungen und Übergänge auf dem bequemsten Weg.
- **Weltrand**: Meer, Gebirge oder dichter Wald, nie eine unsichtbare Wand.

Jede Region bekommt einen eigenen Charakter und eine Landmarke, die man wiedererkennt. Wege bilden Schleifen statt Sackgassen. Abseits liegt etwas, das Neugier belohnt.

## 2. Region und Szenen

Teile die Region in Szenen mit je einem Thema, das in einen Satz passt ("Marktplatz am Fluss").

- **Größe**: 2 x 2 bis 3 x 2,5 Bildschirme (32 x 28 bis 48 x 36 Kacheln). So scrollt jede Szene, ohne dass man sich verläuft. Innenräume dürfen einen Bildschirm groß sein.
- **Übergänge**: mindestens zwei Ausgänge je Außenszene. Was über den Rand läuft (Fluss, Weg, Klippe, Wald), läuft auf der anderen Seite weiter.
- **Wechsel** von eng und weit, ruhig und belebt zwischen Nachbarn.

## 3. Szene

Erst aufschreiben, dann platzieren:

1. **Bestand**: Wer lebt hier, wovon, was braucht es dafür? Weiler 2 bis 3 Häuser, Dorf 5 bis 8 mit Platz, Brunnen und Laden. Ein Hof hat Haus, Lager, Feld und Zaun.
2. **Landmarke** in die Nähe der Mitte oder ans Ende einer Blickachse.
3. **Wege** von Ausgang zu Ausgang, über die Landmarke. Hauptwege als Streifen von 3 Kacheln planen, Nebenwege von 2. Der sichtbare Pfad darin ist schmaler und unregelmäßig.
4. **Gebäude** mit der Tür zum Weg, 2 bis 4 Kacheln Abstand, leicht versetzt statt im Raster.
5. **Rahmen**: Bäume, Felsen oder Wasser an den Rändern, Platz in der Mitte.

## 4. Dekoration

- **Gruppen** aus 3 bis 5 Teilen mit einer Hauptsache und kleinen Begleitern, dazwischen ruhige Fläche. Gleichmäßig Verstreutes wirkt wie Rauschen.
- **Anlass**: Blumen an Hauswand, Ufer und Waldrand, Fässer am Laden, Steine am Fuß der Klippe.
- **Ungerade und versetzt**, höchstens drei Arten je Gruppe.
- **Frei halten**: Wege, Türen und eine Kachel um Dinge, die man benutzen kann.

## Monster und Höhlen

Monster gehören zum Ort wie Bäume: Krabben an den Strand, Steinlinge an den Fels. Siedlungen bleiben sicher. Vor dem Platzieren [references/monster.md](references/monster.md) lesen.

Für Dungeons und Höhlen gilt der Skill `dungeon-design`. Hier entscheidet sich nur, wo sie liegen und was ihr Eingang verspricht.

## Umsetzen

Die Außenwelt ist eine einzige Karte, Szenen sind Ausschnitte davon. Dadurch passen Ränder ohne Nacharbeit. Wo welche Ebene steht und welche Werkzeuge es gibt: [references/umsetzung.md](references/umsetzung.md). Vor der ersten Änderung lesen.

Nach jeder Ebene mit `npm run render` ein Bild erzeugen und ansehen. Fehler in Gelände und Wegen sind vor der Dekoration billig, danach teuer. `npm run check` prüft Erreichbarkeit, Weltrand, Überlappungen und Kachelübergänge.

Prüffragen am fertigen Bild:

- Lässt sich für jedes Haus, jeden Weg und jeden Fluss sagen, warum er dort ist?
- Erkennt man die Szene an ihrer Landmarke?
- Gibt es leere Flächen über einen halben Bildschirm oder Stellen, die überladen sind?
