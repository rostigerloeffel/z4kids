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
- **Später lohnt sich**: Neue Items öffnen Nischen und Abkürzungen in bekannten Szenen.

Gebaut ist die erste Sperre: Der Bogen liegt in `crystal-cave`, der Hebel jenseits der Lagune öffnet den Weg zur Wüste. Bumerang und Schlüsselinsel fehlen noch. Mine und `frost-tunnel` stehen bis zu ihren Sperren offen. Deshalb kann man heute ohne Bogen in den `ice-temple` geraten und muss für den Hebel `ice-lake` noch einmal zurück.

Jede neue Sperre kommt in die Tabelle im Test "opens a new land" (`world.test.ts`). Er spielt die Welt einmal ohne das Item durch und verlangt, dass die Räume dahinter zu bleiben.
