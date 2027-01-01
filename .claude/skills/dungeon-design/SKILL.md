---
name: dungeon-design
description: Verbindliche Regeln für Dungeons, Höhlen, Tempel, Minen und Keller von z4kids - wiedererkennbare Räume mit eigenem Grundriss statt Rechteck, Ebenen mit Podest, Abgrund, Brücke und Fallgrube, Rätsel, Schlüssel und passende Verzierung. Immer laden, wenn ein Dungeon, eine Höhle oder ein Raum darin geplant, gebaut, erweitert, umgebaut oder verschönert wird, auch bei einzelnen Rätseln, Hebeln, Truhen, Brücken, Abgründen oder Fallen, bei neuer Höhlengrafik und wenn ein Raum eintönig, leer, lieblos oder generisch wirkt. Ergänzt world-building, das für die Außenwelt gilt.
---

# Dungeons und Höhlen

Ein Kind, das nicht liest, findet sich nur zurecht, wenn jeder Raum ein eigenes Bild im Kopf hinterlässt: "der mit der langen Brücke", "der Herzraum". Rechtecke mit verteilter Dekoration verschwimmen dagegen zu einem einzigen.

## Vorgehen

1. **Dungeon**: Thema, eine neue Idee, Farben (`sheet`). Die Idee wird gefahrlos gezeigt, dann geübt, dann mit Bekanntem verbunden. Reihenfolge und Schlüssel als Skizze, bevor ein Raum entsteht.
2. **Räume**: je Raum ein Satz mit Merkmal und Aufgabe. Er steht später als Kommentar über dem Raum. Passt der Satz auf einen anderen Raum, fehlt ein Merkmal.
3. **Grundriss**: Umriss und Ebenen als Textplan zeichnen, noch ohne Gegenstände. Rendern, ansehen.
4. **Rätsel, Monster, Truhen** setzen, dann `npm run check`.
5. **Verzierung** zuletzt. Wieder rendern, zuerst den ganzen Dungeon, dann jeden Raum.

Vor Schritt 3 [references/bausteine.md](references/bausteine.md) lesen: Planzeichen, Rätsel, Maße, Farben, Gegenstände.

## Wiedererkennbar

- **Umriss**: Kreuz, Herz, Schnecke, Trichter, Nische, Felsblock in der Mitte. Höchstens jeder vierte Raum darf rechteckig sein, dann trägt die Mitte das Merkmal.
- **Gewachsen oder gebaut**: Höhlen haben krumme Wände und unregelmäßige Ufer, nur Tempel und Minen dürfen gerade Kanten zeigen.
- **Ein Merkmal je Raum**, groß genug für ein Viertel der Fläche: See, Schlucht, Podest, gepflasterter Weg, Gleise oder ein einzelner riesiger Gegenstand. Kerzen und Kiesel sind kein Merkmal, viele kleine Pilze auch nicht.
- **Nachbarn unterscheiden sich** in Umriss, Boden und Dichte. Auf einen vollen Raum folgt ein ruhiger.
- **Versprechen**: Mindestens ein Raum je Dungeon zeigt einen Schatz oder Weg, der ein Item aus einem anderen Land verlangt. Er führt später zurück hierher und ist nie nötig, um weiterzukommen.
- **Der Umriss dient der Aufgabe**: Die Engstelle zeigt zum Tor, die Nische birgt die Truhe, die Treppe führt zum Schatz.

## Ebenen

Jeder Dungeon hat mindestens einen Raum mit Höhe oder Tiefe, ab sechs Räumen mindestens zwei.

- **Podest** mit Treppe hebt hervor, was wichtig ist: Schatz, Hebel, Thron.
- **Abgrund** trennt sichtbar. Das Ziel dahinter ist zu sehen, bevor der Weg gefunden ist.
- **Brücke** ruht an beiden Enden auf festem Boden und führt zu etwas. Ohne Auflager scheint sie zu schweben. Das Geländer hält, daneben fällt man.
- **Rissiger Boden** kündigt sich an und ist umgehbar. Nichts Nötiges hängt davon ab, ihn zu überqueren oder durchzubrechen: Wer rennt, fällt nicht. Soll man fallen, gehört dort ein offenes Loch hin.
- **Fallen ist ein Abenteuer, keine Strafe**: Am schönsten liegt unter dem Loch eine Kammer mit Belohnung und einem Weg zurück nach oben, der ohne Schlüssel aufgeht. Ohne Kammer kostet der Sturz ein halbes Herz und führt zum Eingang des Raums.

## Boss

Am Ende eines Dungeons darf ein Boss warten. Er ist kein großes Monster, sondern ein Rätsel mit Gesicht. Vor dem Bauen [references/bosse.md](references/bosse.md) lesen.

## Verzierung

- Sie erzählt, wozu der Raum da ist: Lore am Ende der Gleise, Krüge im Lager, Pilze am Wasser. Gruppen statt Streuung.
- Der Boden trägt die Abwechslung: ein bis zwei Flecken Sand, Moos oder Schnee (`meadows`) je Raum, Pflaster nur dort, wo Menschen gebaut haben.
- An der Wand Wichtiges mittig über dem, was es anzeigt: Relief über der Platte, Banner neben dem Tor.
- Wege, Tore und die Kachel um Hebel, Platte und Block bleiben frei.

## Grafik

Neue Teile entstehen aus Pixeln der Kacheln in `armm1998`: ausschneiden, umfärben, zusammensetzen. Selbst gefüllte Flächen fallen sofort auf, weil den Kacheln drei Dinge gemeinsam sind, die ihnen fehlen: vier bis fünf Töne je Material mit gestreuter Körnung, ein dunkler farbiger Umriss statt Schwarz, ein Schatten nach rechts unten. Neben Originalkacheln in Originalgröße vergleichen, bevor das Teil in einen Raum kommt.

Eine Wand ist zwei Kacheln hoch und braucht oben den Abschluss und unten den Sockel der Vorlage. Schnee, Moos oder Erz darauf läuft zu beiden Seiten aus, sonst sieht man die Kachelgrenze. Ein Podest hat rundum einen dunklen Umriss, der oben, an der Stirnwand und am Fuß in einer Flucht liegt, und eine Treppe mit Wange auf beiden Seiten. Kein Teil endet in einer Schnittkante: Auch Kronen, Stämme und Felsen laufen in Umriss und Schatten aus.

## Prüfen

`npm run check` spielt jeden Dungeon in jeder Reihenfolge der Schlüsseltüren durch, prüft den Rückweg nach Stürzen und dass sich alle Räume unterscheiden. Ob sie gut aussehen, zeigt nur das Bild:

- Erkennst du im verkleinerten Bild des ganzen Dungeons jeden Raum an seinem Umriss?
- Stehen Brücken, Truhen und Säulen auf festem Boden, nicht halb über Kante oder Ufer?
- Sticht etwas durch Farbe, Glätte oder Größe heraus, das nicht wichtig ist?
