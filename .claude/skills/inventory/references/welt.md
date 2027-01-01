# Welt erschließen

Die Welt öffnet sich nach und nach durch Funde. Die Heimat ist von Anfang an ganz begehbar, alle Aufgaben dort sind lösbar.

| Etappe | Öffnet sich durch | Sperre | Funde |
| --- | --- | --- | --- |
| 0 Auftakt | Start im Schloss | Tore der Geschichte | Schwert |
| 1 Flusstal und Wald | Ende des Auftakts | Kerbbaum vor `root-cave` | Holzschild (von Monstern oder aus dem Laden), Langschwert und Herzcontainer (Laden), Axt in `deep-forest`, Bogen in `root-hoard` |
| 2 Grotte und Wüste | Axt, dann Bogen | Kerbbaum am Bach in `cliff-beach`, Hebel jenseits der Lagune in `beach-cave` | Bomben in `canyon`, Hammer, Feuerstab in `sand-treasure` |
| 3 Frosttal | Feuerstab | Eiszapfen vor dem `frost-tunnel` in `waterfall`, drei Feuerschalen vor dem Eistempel | Enterhaken in `ice-treasure`, Laterne, Eisstab |
| 4 Schloss | Enterhaken | Burggraben in `castle-moat` | Spiegelschild in `castle-armory` |
| Zugabe Mine und Herbsthöhen | Bomben | Felsbrocken vor dem Stollen in `hills` | Erdstab, Metallschild |

Die Etappen 1 bis 4 folgen aufeinander, die Zugabe ist ab den Bomben offen.

- **Sehen vor Öffnen**: Jede Sperre steht an einem Weg, den das Kind in der Heimat ohnehin geht, und dahinter ist schon etwas zu sehen.
- **Ein Item je Sperre**, und die Etappe davor liefert es sicher. Der Feuerstab gehört zur Geschichte. Eis- und Erdstab bleiben Zugabe, sie öffnen kein Land.
- **Aufgaben**: Wer um etwas bittet, bittet um etwas, das man schon erreichen kann.
- **Boss**: Wo einer wartet, braucht sein Kniff höchstens das Item, das davor lag, siehe `dungeon-design/references/bosse.md`.
- **Rückweg**: Von jeder erreichbaren Kachel geht es zurück zum Start.
- **Später lohnt sich**: Neue Items öffnen Truhen, Nischen und Abkürzungen in bekannten Szenen. Das Kind hat sie vorher gesehen, siehe Vorgeschmack im Skill.

Alle Sperren sind gebaut.

## Handlungsfaden

Lina, die große Schwester des Helden, feiert im Schloss Geburtstag. Alle sind eingeladen, nur Hexe Esmeralda wurde vergessen. Aus Wut versteinert sie das ganze Fest. Ein Trank aus Herzblatt (Wald), Feuerblume (Wüste) und Quelltropfen (Schnee) bricht den Zauber. Funkel, ein kleines Licht aus dem Schloss, begleitet den Helden nach dem Auftakt. Kapitel und Texte stehen in `content/story.ts`, das Vorgehen für Geschichten im Skill `story-design`.

- **Helfen statt führen**: Funkel bleibt beim Helden. Nur bei einem neuen Ziel fliegt er kurz in die Richtung. Wer stehen bleibt, sieht nach 4 Sekunden das Ziel als Bild und nach 7 Sekunden die Richtung. Dauerndes Vorausfliegen wurde probiert und verworfen, es nimmt das Entdecken weg.
- **Höhlen gehören dem Kind**: Drinnen zeigt er nur das Ziel, nie den Weg. Seine Texte nennen Ort und Gegenstand, nicht die Lösung.
- **Den Grund früh säen**: Dass Esmeralda allein ist und keine Einladung hatte, klingt schon beim Fest, bei Mila und im Dorf an. So löst das Ende etwas ein. Nötig zum Weiterkommen ist nichts davon.
- **Kurz sagen**: Ein neues Kapitel hat ein bis zwei Texte, nach dem Laden wird nur die Aufgabe wiederholt. Im Kampf schweigt er.
- **Bis zur Sperre, nicht darüber hinaus**: Er zeigt zum Tor, das Rätsel löst das Kind.
- **Aus dem Besitz abgeleitet**: Was fehlt, folgt aus dem, was der Held hat. So stimmt der Faden auch, wenn jemand anders herum spielt oder einen alten Stand lädt.
- **Zugaben bleiben Zugaben**: Bumerang, Hammer, Laterne, Eis- und Erdstab, Langschwert und Metallschild kommen im Faden nicht vor und dürfen für ihn nie nötig sein. `story.test.ts` prüft das und läuft jeden Weg ab.

## Vorgeschmack

Was das Kind vor dem Fund schon sieht. Orte in der Heimat zuerst, dort beginnt der Rückweg.

| Item | Versprechen in der Heimat | Weitere |
| --- | --- | --- |
| Bogen | Hebel im See, Gittertor am Fels in `mountain-lake` | Lagune in `beach-cave`, Truhen in `crystal-cave` |
| Bumerang | Münzinseln neben dem Steg in `fishing-bay` und `river-meadows` | Münzen in `pearl-room` |
| Bomben | vernagelter Schuppen in `village`, Felsbrocken vor dem Stollen in `hills`, Truhe zwischen Bäumen in `north-forest`, Nischen in `mountain-lake` und `crystal-cave` | Nische in `caravan-camp` |
| Hammer | Pflock vor der Truhe auf der Insel in `village` | Nischen in `sand-treasure` und `lookout` |
| Axt | Kerbbäume in `north-forest` und vor der `root-cave`, am Bach in `cliff-beach`, am Ufer in `river-mouth` | `golden-wood`, `pine-forest` |
| Feuerstab | Dürrgestrüpp in `deep-forest` und vor der Truhe auf der Insel in `village`, Eiszapfen in `waterfall` | Eiszapfen in `ice-peaks` |
| Laterne | keins, die Räume unter `mine-west` und `root-den` liegen in 3a | Inseltruhen in `mine-cellar` und `root-cellar`, `crevasse` |
| Enterhaken | Burggraben in `castle-moat`, Insel in `waterfall` | Insel mit der Statue in `sand-hall` |
| Eisstab | keins | Inseltruhen in `oasis` und `frozen-lake` |
| Erdstab | Tor am Turm mit Platte im Beet, `castle-moat` | Beet in `lookout` |
| Angel | Finn und Ole haben eine Angel am Steg, Wasser in `village`, `fishing-bay` und `mountain-lake` | jede Szene mit Ufer |
| Insektenköcher | Insekten ab Spielbeginn in jeder Außenszene der Heimat, auch auf der `farm` bei Lotte | `desert`, `autumn`, Grotten und Wurzelhöhle |
| Spiegelschild | Strahl und Tor in `castle-hall` schon im Auftakt, Strahl in `crystal-cave` | `castle-throne` |

Neue Items ergänzen diese Tabelle, bevor ihre Truhe gesetzt wird.

Jede neue Sperre kommt in die Tabelle im Test "opens a new land" (`world.test.ts`). Er spielt die Welt einmal ohne das Item durch und verlangt, dass die Räume dahinter zu bleiben.

## Kostüm-Teile

| Kostüm | Hut | Oberteil | Hose |
| --- | --- | --- | --- |
| Pirat | Jonas, für den Ball | Schneiderei, 15 Münzen | Fischer Ole, für drei Muscheln |
| Ritter | Truhe in `mine-ember`, Feuerstab | Truhe in `castle-moat`, Erdstab | Schneiderei, 15 Münzen |
| Waldläufer | Schneiderei, 10 Münzen | Truhe in `north-forest`, Axt | Oma Hilde, für drei Blumen |
| Zauberer | Truhe in `crystal-cave` | Schneiderei, 20 Münzen | Truhe in `ice-peaks`, Feuerstab |

Jedes Kostüm ist vor dem Finale vollständig zu haben, sonst kommt sein Bonus zu spät.
