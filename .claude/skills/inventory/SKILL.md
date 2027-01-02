---
name: inventory
description: Verbindliche Regeln für Items, Waffen, Schilde, Ausrüstung, Inventar und Schnellwahl von z4kids - was der Held trägt, wie ein Kind ab 6 es am Telefon und an der Tastatur auswählt, was jedes Item in der Welt und bei Monstern bewirkt. Immer laden, wenn es um ein Item, eine Waffe, einen Schild, Bomben, Enterhaken, Bumerang, Hammer, Axt, Laterne, Bogen oder Zauberstäbe geht, um Inventar, Ausrüsten, Schnellwahl, Knöpfe oder Tastenbelegung, um Fundorte und Beute oder um ein Rätsel, das ein Item verlangt. Auch bei Ideen und Vorschlägen für neue Items. Ergänzt game-design (Bild, Zielgruppe) und dungeon-design (Räume).
---

# Items und Inventar

Ein Item ist ein Versprechen: Wer es findet, denkt sofort an die Stelle, an der es bisher nicht weiterging. Das Inventar darf diesen Gedanken nicht unterbrechen. Ein Kind, das nicht liest, soll in fünf Sekunden sehen, was es hat, was es trägt und wie es wechselt.

Stand: Inventar, Schnellwahl, alle vier Waffen, alle drei Schilde, Bogen, Bomben, Bumerang, Enterhaken, Laterne, drei Zauberstäbe, Angel und Insektenköcher sind im Spiel, gespeichert wird automatisch.

Im Code: Regeln in `core/gear.ts` und `core/shield.ts`, feste Plätze in `content/gear.ts`, Bildschirm in `InventoryView.ts`, Vorführung in `GearDemo.ts`. Ein neues Item braucht dort je einen Eintrag, dazu Symbol (`GEAR_ICONS`) und Knöpfe (`TOUCH_IMAGES`). Fehlt etwas davon, scheitert die Typprüfung, außer beim Platz.

## Drei Plätze

| Platz | Was hineinpasst | Einsatz |
| --- | --- | --- |
| Waffe | Schwert, Langschwert, Hammer, Axt | immer genau eine, für den Kampf |
| Schild | Holz-, Metall-, Spiegelschild | einer oder keiner, für den Kampf |
| Item | alles andere, auch Bogen und Zauberstäbe | eines gewählt, kommt situativ zum Einsatz |

- Alles wird gefunden, nur das erste Schwert ist von Anfang an da. Zu kaufen gibt es in Friedas Laden, was nur im Kampf hilft und nichts öffnet: Langschwert, Holzschild und Herzcontainer.
- Das Langschwert braucht beide Hände. Solange es getragen wird, ruht der Schild. Der Platz bleibt sichtbar und zeigt, warum er gesperrt ist. Mit der nächsten einhändigen Waffe ist der Schild von selbst wieder da.
- **Zauber sind befristet**: Eis taut, Ranken lösen sich. Das Ende kündigt sich sichtbar an, und wer es verpasst, verliert nichts.
- Gefundenes geht nicht verloren. Einzige Ausnahme ist der Holzschild, der verbrennen kann und nachkommt.

## Bedienung

- **Wenige Knöpfe**: Ein neues Item bekommt nie eine eigene Taste. Es teilt sich den Knopf der Items.
- **Der Knopf zeigt, was er tut**: Auf ihm ist das gewählte Item abgebildet, am Telefon wie im Hinweis für die Tastatur.
- **Knöpfe wachsen mit**: Was noch nichts bewirkt, ist nicht zu sehen. So lernt das Kind einen Knopf nach dem anderen.
- **Das Spiel steht still**, solange das Inventar offen ist. Auswählen darf nie unter Druck geschehen.
- **Einmal tippen genügt**: kein Ziehen, kein langes Halten, kein Doppeltippen, keine Untermenüs, kein Blättern. Ausnahmen sind nur die zweite Seite mit den Kostümen, die Bücher und die Karte, siehe unten.
- **Große Flächen**: am Telefon mindestens 48 CSS-Pixel mit Abstand, gemessen bei 320 x 568 und 568 x 320.
- **Zurück geht immer** und ändert nichts. Kein Bestätigen, kein Wegwerfen, kein Sortieren, kein Vergleichen von Zahlen.
- **Fester Platz**: Jedes Item liegt immer an derselben Stelle. Kinder merken sich Orte, keine Listen.
- **Ohne Lesen**: Getragenes erkennt man an Rahmen und Form, nicht nur an der Farbe. Namen ergänzen nur.
- Tastatur, Gamepad und Touch können dasselbe. Was mit dem Finger ein Tipp ist, ist mit Pfeiltasten oder Steuerkreuz ein Schritt und eine Bestätigung.

## Tasten, Schnellwahl, Bildschirm

| Aktion | Tastatur | Gamepad | Touch | Erscheint |
| --- | --- | --- | --- | --- |
| Waffe, reden, heben, kaufen | Leertaste | unten | großer Knopf unten | von Anfang an |
| Item benutzen | X | links | großer Knopf darüber | mit dem ersten Item |
| Tauschen | V | oben | kleiner Knopf | mit dem zweiten Item |
| Inventar | Eingabe | Menü, zurück auch rechts | Rucksack | von Anfang an, denn dort geht es auch zurück zum Titel |

- **Tauschen** wechselt zwischen den zwei zuletzt benutzten Items. Der Knopf zeigt, was man bekommt. Reihum blättern gibt es nicht.
- **Schild** hat keine Taste. Er hält von vorn alles ab, auch Berührungen, solange der Held nicht zuschlägt.
- **Inventar**: 4 Waffen, 3 Schilde, das Monsterbuch, 8 Items, darunter Angel und Köcher mit ihren Büchern, alles auf festen Plätzen. Was man mit dem Knopf der Items benutzt, liegt immer auf dieser ersten Seite. Auf der zweiten liegen nur die Kostüme. Ein Tipp rüstet aus. Darüber führt der Held den Gegenstand an seinem Gegenstück vor, so erklärt sich jedes Item selbst. Er steht dabei in der Mitte der Bühne, nur beim Enterhaken teilt er sie sich mit dem Ziel. Nur auf sehr kleinen Telefonen im Hochformat fehlt auf der ersten Seite der Platz dafür.
- **Haus**: führt von beiden Seiten zurück zum Titel, ohne Rückfrage, denn alles ist schon gespeichert. Es liegt immer an derselben Stelle.
- **Karte**: liegt auf beiden Seiten neben dem Haken, siehe unten. Eine eigene Taste hat sie nicht.
- **Zustände**: getragen = eingedrückte Taste mit goldenem Rahmen und Häkchen, vorhanden = weiße Taste, fehlend = flache Mulde. Der ruhende Schild ist abgedunkelt. Ein Tipp darauf gibt ihn und die letzte einhändige Waffe zurück.
- Das Inventar hat denselben Maßstab wie Knöpfe, HUD und Welt (`zoom`).

## Karte

Regeln in `core/chart.ts`, Bild in `ChartView.ts`, `chart-pages.ts` (was zu sehen ist), `chart-layout.ts` und `miniature.ts`.

- **Zeichnet sich selbst**: Was im Bild war, steht danach auf der Karte, der Rest bleibt leeres Papier. Im Dunkeln erst mit der Laterne. Zu finden oder zu kaufen ist sie nicht, gespeichert wird sie im Spielstand (`charted`).
- **Sieht aus wie die Welt**: Das Bild entsteht beim Öffnen aus den echten Kacheln, verkleinert auf 2 x 2 Pixel. Wer die Welt umbaut, muss an der Karte nichts ändern.
- **Ein Blatt je Land**, dazu das des Dungeons, in dem der Held gerade ist, mit allen betretenen Stockwerken. Die Stockwerke liegen auf dem Blatt genau übereinander. Häuser haben keines, dort zeigt die Karte das Land.
- **Zeichen**: Kopf des Helden (hüpft), geschlossene Truhe, Tür mit Schlüsselloch, Eingang in die Tiefe. Nur an Stellen, die das Kind gesehen hat. Was geöffnet ist, verschwindet.
- **Kein Ziel, kein Weg**: Wohin es geht, sagt Funkel. Die Karte zeigt nur, was war.
- **Knöpfe** erscheinen mit dem zweiten Land oder Stockwerk und behalten ihren Platz. Tastatur: links und rechts wechseln das Blatt, oben und unten das Stockwerk. Platz ist für fünf Blätter und drei Stockwerke, `chart-layout.test.ts` prüft das.
- Ein neues Land braucht einen Eintrag in `LAND_IDS` und ein Zeichen in `scripts/draw-map.mjs`.

## Kostüme

Hut, Oberteil und Hose von Pirat, Ritter, Waldläufer und Zauberer, frei kombinierbar. Regeln in `core/wardrobe.ts` und `core/shop.ts`, Fundorte in [references/welt.md](references/welt.md).

- **Mischen ist Aussehen, vollständig ist ein Bonus**: Erst Hut, Oberteil und Hose desselben Kostüms bewirken etwas, einzelne Teile nie. Nötig ist ein Bonus nirgends, er öffnet nichts und ersetzt kein Item. So darf das Kind weiter anziehen, was ihm gefällt.
- **Ein Bonus je Kostüm**, in einem Satz erklärt und sofort zu sehen. Zahlen in `costumes` in `balancing.ts`, Tests in `costume-bonus.test.ts`:
  - Pirat: Münzen und Herzen rollen zu ihm (`rolling.ts`), nie über Wasser, Abgrund oder durch Wände, das bleibt Aufgabe des Bumerangs.
  - Ritter: Die Rüstung hält einen Treffer von jeder Seite ab und ruht dann 20 Sekunden (`armor.ts`). Solange sie bereit ist, blitzt sie ab und zu auf.
  - Waldläufer: Monster und Insekten bemerken ihn erst auf halbe Entfernung, Bosse wie immer.
  - Zauberer: Zauber erfassen auch Monster daneben, aber nicht durch Wände. Auf die Welt wirken sie wie sonst.
- **Vollständig erkennt man** am Funkeln mit kurzer Melodie und an der goldenen Spalte.
- **Bühne der Kostüme** (`CostumeStage.ts`): Sie zeigt nur die Figur, keine Monster und keine Vorführung des Bonus. Das wurde probiert und verworfen. Hier ist alles doppelt so groß, damit man die Kleider gut sieht. Das ist die einzige Ausnahme vom Pixelraster, auf ausdrücklichen Wunsch. Nur auf sehr niedrigen Bühnen bleibt es bei einfacher Größe.
- **Pirat**: Zum Hut gehört die Augenklappe, zur Hose das Holzbein, das Oberteil ist ein langer Mantel. Klappe und Holzbein sitzen immer rechts, von links sieht man sie nicht oder nur beim Gehen. Ein Mantel hängt über der Hose (`LONG_TOPS`), jedes andere Oberteil steckt darin.
- **Sofort an**: Ein neues Teil wird gleich getragen. Ein Tipp auf ein getragenes Teil zieht es aus, darunter sind die eigenen Kleider.
- **Zweite Seite im Inventar**: eine Spalte je Kostüm, darüber geht der Held in dem, was er trägt. Ein Knopf führt hin und zurück, er erscheint mit dem ersten Teil. Alle Knöpfe liegen auf beiden Seiten an derselben Stelle.
- **Jedes Teil gibt es genau einmal**: im Laden, in einer Truhe oder als Dank. Nichts geht verloren.
- **Läden**: Kostüme in der Schneiderei, Kampfhilfen bei Frieda. Preis in Ziffern und Münze über dem Ständer. Die Taste erscheint nur, wenn die Münzen reichen, sonst wackelt der Preis. Was der Held hat, fehlt auf dem Ständer. Der Holzschild ist wieder da, sobald der Held keinen Schild mehr hat.
- **Herzcontainer**: ein Herz mehr, heilt ganz. Der erste kostet 40 Münzen, jeder weitere 20 mehr (`restock` an der Ware). Ein weiterer liegt im Schuppen in `village`. Nach fünf Stück ist im Laden Schluss. Jeder Boss hinterlässt außerdem einen (`trophies`), der den Preis im Laden nicht erhöht und dort nicht mitzählt. Das HUD zeigt höchstens zehn Herzen je Reihe, am Telefon sechs.
- Ein neues Kostüm braucht eine Spalte in `scripts/draw-costumes.mjs`, einen eigenen Bonus, einen Eintrag in `CostumeKind` und für jedes Teil einen Ort. Der Test "have every piece in exactly one place" prüft Letzteres.

## Neues Item

1. **Zwei Wirkungen**: eine auf die Welt, eine auf Monster. Fehlt eine, ist es kein Item, sondern ein Schlüssel. Ausnahme sind Sammelwerkzeuge, siehe unten.
2. **Eigene Aufgabe**: Mit der Tabelle in [references/items.md](references/items.md) vergleichen. Kann ein anderes Item dasselbe, braucht es eine andere Wirkung.
3. **Erkennbares Gegenstück**: Was ein Item öffnet, sieht überall gleich aus.
4. **Vorgeschmack**: Lange vor dem Fund sieht das Kind Truhen, Schätze und Wege, an die es nur mit diesem Item kommt, siehe unten.
5. **Fundort**: große Truhe, gleich daneben die erste gefahrlose Gelegenheit zum Ausprobieren, danach Übung, danach Kombination.
6. **Keine Sackgasse**: Aufgebrauchtes kommt in der Nähe nach. Der Weg zu einem Item verlangt nie das Item selbst. Der Löser in `content/world/solver.ts` lernt es, bevor das erste Rätsel entsteht.
7. **Klang** nach Skill `game-audio`, Grafik nach `game-design`.

## Sammelwerkzeug

Eine eigene Gruppe für Dinge, mit denen das Kind Tiere für ein Kompendium sammelt. Das sind die Angel und der Insektenköcher.

- **Wirkt nicht auf Monster** und öffnet nichts. Zum Weiterkommen ist es nie nötig, `content/fishing.test.ts` und `content/world/world.test.ts` prüfen das.
- **Bedienung wie jedes Item**: gewählt, dann mit dem Knopf der Items benutzt.
- **Kommt von einer Person**, früh und ohne anderes Item, als Dank für eine kleine Bitte.
- **Vorgeschmack** ist der Ort selbst: Jemand angelt schon, im Wasser regt sich etwas, Schmetterlinge flattern von Anfang an über die Wiese.
- **Zwei Sammlungen**, Fische und Insekten, sauber getrennt: eigenes Buch, eigener Käufer, eigenes Dankeschön. Was zusammengehört, steht in `content/collections.ts` (`ALBUMS`). Gefangenes liegt gemeinsam in `catches` und `basket`.
- **Arten, Lebensräume und Szenen** stehen in `content/species.ts` (Gewässer) und `content/insects.ts` (Landschaften). Jeder Lebensraum hat 3 bis 5 Arten, eine davon nur dort, keiner hat alle. Jede Art ist immer fangbar.
- **Angeln**: auswerfen, auf das Ausrufezeichen warten, ein Druck. Zu früh oder verpasst kostet nichts, Loslaufen bricht ab. Regeln in `core/fishing.ts` und `core/collecting.ts`, Bild in `FishingView.ts`.
- **Insekten fangen**: Die Tiere sind sichtbar unterwegs und rasten auf Blumen, Büschen, an Stämmen und Steinen. Kommt der Held in Bewegung zu nah, zuckt das Tier mit den Flügeln und fliegt weiter. Bleibt er stehen, bleibt es auch. Häufige Arten sind zutraulich, seltene scheu. Ein Schwung fängt, was beim Tastendruck vor dem Köcher war, auch im Flug, daneben kostet nichts. Funkel macht dem Tier Platz und drängt nicht, solange eines in der Nähe ist (`companion.ts`). Regeln in `core/insects.ts`, Bild in `InsectsView.ts` und `NetView.ts`.
- **Neue Art** (`CatchView.ts`): Der Held hält sie hoch, die Welt wartet, dazu Name und Münzen. Bekannte Arten zeigt er nur kurz.
- **Buch** (`CollectionView.ts`): eine Seite mit festem Platz je Art. Fehlendes ist ein dunkler Umriss, auch dort zeigen Symbole, wo es lebt. Zurück führt ins Inventar. Jedes Buch liegt auf der ersten Seite neben seinem Werkzeug (`tools` in `GEAR_PLACES`), sobald dieses da ist. Die Reihe ist mit Angel, Fischbuch, Köcher und Insektenbuch voll.
- **Verkauft** wird alles Passende im Korb auf einmal durch Ansprechen (`trade` in `content/people.ts`). Die Karte im Kompendium bleibt. Solange Passendes im Korb liegt oder das Dankeschön wartet, zeigt der Käufer einen Fisch oder ein Insekt in der Sprechblase.
- **Gefangenes zählt auch als Ware**: Wer um einen Fisch bittet, nimmt einen aus dem Korb (`goods` an der Art).
- **Taste lernen**: Bis zum ersten Fang der Sammlung steht sie beim Biss neben dem Ausrufezeichen, beim Köcher über dem Tier, das der Schwung gerade träfe.

## Monsterbuch

Zählt Siege je Monsterart. Regeln in `core/bestiary.ts`, Texte und Fundorte in `content/bestiary.ts`, Bild in `BestiaryView.ts`.

- **Liegt neben den Schilden**, sobald das erste Monster besiegt ist. Es hat kein Werkzeug und keinen Käufer.
- **Eine Seite**: fester Platz je Art, Unbesiegtes als dunkler Umriss. Der Fundort steht immer da, Name, Geschichte und Anzahl erst nach dem ersten Sieg.
- **Geschichte**: zwei kurze Sätze mit Witz, gern mit einem Hinweis für den Kampf. `bestiary-layout.test.ts` prüft, dass sie auf jedes Telefon passt.
- **Zehn Siege** (`masteryAfter` in `balancing.ts`) geben einen Stern: Diese Art braucht künftig einen Treffer weniger, egal womit. Im Buch stehen dafür Schwert und -1. Wer ohnehin beim ersten Treffer fällt, lässt stattdessen immer ein Herz oder eine Münze fallen, im Buch als Herz und Münze.
- **Bosse** kommen nie wieder, sie stehen im Buch ohne Stempel und Stern.
- Im Spiel zeigen nur ein aufsteigendes Buch (neue Art) und ein Stern (zehnter Sieg), dass sich etwas getan hat. Kein Zähler im HUD.

## Vorgeschmack und Rückkehr

Das Schönste an einem neuen Item ist der Gedanke "da war doch diese Truhe". Er entsteht nur, wenn das Kind sie vorher gesehen hat.

- **Schatz zeigen, nicht nur die Sperre**: Man sieht, was es zu holen gibt, und was davor steht. Ein Fels allein ist Kulisse, ein Fels vor einer Truhe ist ein Versprechen.
- **Je Item mindestens zwei Stellen** in verschiedenen Szenen, die man ohne das Item betritt. Mindestens eine liegt in einem früheren Land als der Fundort, damit sich der Rückweg lohnt.
- **Am Weg, nicht versteckt**: Das Kind kommt ohnehin daran vorbei, am besten mehrmals, und behält den Ort durch eine Landmarke.
- **Eindeutig verschlossen**: Es soll "noch nicht" denken, nicht "ich bin zu ungeschickt". Kein Weg, der beinahe reicht.
- **Belohnung passend zum Weg**: Herz, Truhe voller Münzen oder Abkürzung, nie eine einzelne Münze. Nötig zum Weiterkommen ist sie nicht.
- **Nicht alles auf einmal**: höchstens ein bis zwei offene Versprechen je Szene.

Wo was angekündigt ist, steht in [references/welt.md](references/welt.md). Der Test "is promised before it is found" (`world.test.ts`) prüft es für jedes Item.

## Kampf

- Mit jeder Waffe ist jedes Monster besiegbar. Die passende macht es leichter, die falsche nie unmöglich.
- Ein Schild hilft auch ohne Übung. Er belohnt Hinschauen, verlangt aber keinen Zeitpunkt.
- **Ein Hieb hat drei Teile**: ausholen, durchziehen, absinken. Klingen ziehen vor dem Körper durch, Axt und Hammer kommen von über der Schulter herunter, nie von unten herauf. Von vorn und hinten bleiben sie dabei senkrecht vor dem Helden und werden perspektivisch verkürzt, nie kreisen sie über die Seite. Der Kopf zeigt dabei in Schlagrichtung, ist also schmaler als tief, nie quer: Beim Hammer sieht man die Schlagfläche, bei der Axt einen Keil mit heller Schneide. Sie sind schwer: Der Held hüpft beim Ausholen und schwitzt. Die Schneide geht voran, eine helle Spur zeigt den Weg. Getroffen wird erst nach dem Ausholen (`windup` in `balancing.ts`), sonst fällt der Baum vor dem Schlag. Posen und Winkel: `scripts/swings.mjs`.
- Vorteile sieht man: Ein Monster, gegen das der Hammer hilft, reagiert deutlich anders auf ihn.

## Bei Bedarf lesen

Reihenfolge der Funde, Sperren zwischen den Ländern: [references/welt.md](references/welt.md)

Wirkung, Gegenstücke und offene Punkte aller Items: [references/items.md](references/items.md)
