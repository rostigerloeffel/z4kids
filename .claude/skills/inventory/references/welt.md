# Welt erschließen

Die Welt öffnet sich nach und nach durch Funde. Die Heimat ist von Anfang an ganz begehbar, alle Aufgaben dort sind lösbar.

| Etappe | Öffnet sich durch | Sperre | Funde |
| --- | --- | --- | --- |
| 1 Heimat | Start | | Holzschild (von Monstern), Bogen in `crystal-cave` |
| 2 Grotte und Wüste | Bogen, dann Bumerang | Hebel jenseits der Lagune in `beach-cave`, Schlüssel auf der Insel in `pearl-room` | Bumerang, Bomben, Hammer |
| 3a Mine und Herbsthöhen | Bomben | Felsbrocken vor dem Stollen in `hills` | Feuerstab, Metallschild, Axt, Erdstab, Langschwert |
| 3b Frosttal | Hammer | Pflöcke vor dem `frost-tunnel` in `waterfall` | Laterne, Eisstab, Enterhaken |
| 4 Abschluss | alle drei Stäbe | Prüfung in `sand-trial` | Spiegelschild in `sand-vault` |

Fest ist nur Heimat, dann Wüste. 3a und 3b gehen in beliebiger Reihenfolge.

- **Sehen vor Öffnen**: Jede Sperre steht an einem Weg, den das Kind in der Heimat ohnehin geht, und dahinter ist schon etwas zu sehen.
- **Ein Item je Sperre**, und die Etappe davor liefert es sicher. Stäbe bleiben Zugabe, sie öffnen kein Land.
- **Aufgaben**: Wer um etwas bittet, bittet um etwas, das man schon erreichen kann.
- **Rückweg**: Von jeder erreichbaren Kachel geht es zurück zum Start.
- **Später lohnt sich**: Neue Items öffnen Truhen, Nischen und Abkürzungen in bekannten Szenen. Das Kind hat sie vorher gesehen, siehe Vorgeschmack im Skill.

Alle Sperren sind gebaut.

## Handlungsfaden

Funkel, ein kleines Licht aus dem Kristall im Schloss, begleitet den Helden. Ziel ist, den Kristall mit dem Spiegelschild wieder zum Leuchten zu bringen. Der Weg dorthin: Bogen, Bumerang, Bomben, Hammer, Feuerstab, Erdstab, Eisstab, Spiegelschild, Licht im Schloss. Kapitel und Texte stehen in `content/story.ts`.

- **Helfen statt führen**: Funkel bleibt beim Helden. Nur bei einem neuen Ziel fliegt er kurz in die Richtung. Wer stehen bleibt, sieht nach 4 Sekunden das Ziel als Bild und nach 7 Sekunden die Richtung. Dauerndes Vorausfliegen wurde probiert und verworfen, es nimmt das Entdecken weg.
- **Höhlen gehören dem Kind**: Drinnen zeigt er nur das Ziel, nie den Weg. Seine Texte nennen Ort und Gegenstand, nicht die Lösung.
- **Kurz sagen**: Ein neues Kapitel hat ein bis zwei Texte, nach dem Laden wird nur die Aufgabe wiederholt. Im Kampf schweigt er.
- **Bis zur Sperre, nicht darüber hinaus**: Er zeigt zum Tor, das Rätsel löst das Kind.
- **Aus dem Besitz abgeleitet**: Was fehlt, folgt aus dem, was der Held hat. So stimmt der Faden auch, wenn jemand anders herum spielt oder einen alten Stand lädt.
- **Zugaben bleiben Zugaben**: Laterne, Enterhaken, Axt, Langschwert und Metallschild kommen im Faden nicht vor und dürfen für ihn nie nötig sein. `story.test.ts` prüft das und läuft jeden Weg ab.

## Vorgeschmack

Was das Kind vor dem Fund schon sieht. Orte in der Heimat zuerst, dort beginnt der Rückweg.

| Item | Versprechen in der Heimat | Weitere |
| --- | --- | --- |
| Bogen | Hebel im See, Gittertor am Fels in `mountain-lake` | Lagune in `beach-cave`, Truhen in `crystal-cave` |
| Bumerang | Münzinseln neben dem Steg in `fishing-bay` und `river-meadows` | Schlüssel in `pearl-room` |
| Bomben | Felsbrocken vor dem Stollen in `hills`, Truhe zwischen Bäumen in `north-forest`, Nischen in `mountain-lake` und `crystal-cave` | Nische in `caravan-camp` |
| Hammer | Pflöcke vor dem Stollen in `waterfall` | Nische in `sand-treasure` |
| Axt | Kerbbaum vor der Truhe in `deep-forest`, am Ufer in `river-mouth` | `golden-wood`, `pine-forest` |
| Feuerstab | Dürrgestrüpp in `deep-forest` | Eiszapfen in `ice-peaks` |
| Laterne | keins, die Kammern unter den Löchern in `mine-west` und `root-den` liegen in 3a | Truhen in `mine-cellar` und `root-cellar`, `crevasse` |
| Enterhaken | Insel unter dem Wasserfall in `waterfall` | Insel mit der Statue in `sand-hall` |
| Eisstab | keins | Inseltruhen in `oasis` und `frozen-lake` |
| Erdstab | Tor am Turm mit Platte im Beet, `castle` | Beet in `lookout` |
| Spiegelschild | Strahl und Tor in `castle-hall`, Strahl in `crystal-cave` | `sand-vault` |

Neue Items ergänzen diese Tabelle, bevor ihre Truhe gesetzt wird.

Jede neue Sperre kommt in die Tabelle im Test "opens a new land" (`world.test.ts`). Er spielt die Welt einmal ohne das Item durch und verlangt, dass die Räume dahinter zu bleiben.
