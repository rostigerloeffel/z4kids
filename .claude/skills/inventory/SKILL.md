---
name: inventory
description: Verbindliche Regeln für Items, Waffen, Schilde, Ausrüstung, Inventar und Schnellwahl von z4kids - was der Held trägt, wie ein Kind ab 6 es am Telefon und an der Tastatur auswählt, was jedes Item in der Welt und bei Monstern bewirkt. Immer laden, wenn es um ein Item, eine Waffe, einen Schild, Bomben, Enterhaken, Bumerang, Hammer, Axt, Laterne, Bogen oder Zauberstäbe geht, um Inventar, Ausrüsten, Schnellwahl, Knöpfe oder Tastenbelegung, um Fundorte und Beute oder um ein Rätsel, das ein Item verlangt. Auch bei Ideen und Vorschlägen für neue Items. Ergänzt game-design (Bild, Zielgruppe) und dungeon-design (Räume).
---

# Items und Inventar

Ein Item ist ein Versprechen: Wer es findet, denkt sofort an die Stelle, an der es bisher nicht weiterging. Das Inventar darf diesen Gedanken nicht unterbrechen. Ein Kind, das nicht liest, soll in fünf Sekunden sehen, was es hat, was es trägt und wie es wechselt.

Stand: Inventar, Schnellwahl, alle vier Waffen, alle drei Schilde, Bogen, Bomben, Bumerang, Enterhaken, Laterne und drei Zauberstäbe sind im Spiel, gespeichert wird automatisch.

Im Code: Regeln in `core/gear.ts` und `core/shield.ts`, feste Plätze in `content/gear.ts`, Bildschirm in `InventoryView.ts`, Vorführung in `GearDemo.ts`. Ein neues Item braucht dort je einen Eintrag, dazu Symbol (`GEAR_ICONS`) und Knöpfe (`TOUCH_IMAGES`). Fehlt etwas davon, scheitert die Typprüfung, außer beim Platz.

## Drei Plätze

| Platz | Was hineinpasst | Einsatz |
| --- | --- | --- |
| Waffe | Schwert, Langschwert, Hammer, Axt | immer genau eine, für den Kampf |
| Schild | Holz-, Metall-, Spiegelschild | einer oder keiner, für den Kampf |
| Item | alles andere, auch Bogen und Zauberstäbe | eines gewählt, kommt situativ zum Einsatz |

- Alles wird gefunden, nur das erste Schwert ist von Anfang an da.
- Das Langschwert braucht beide Hände. Solange es getragen wird, ruht der Schild. Der Platz bleibt sichtbar und zeigt, warum er gesperrt ist. Mit der nächsten einhändigen Waffe ist der Schild von selbst wieder da.
- **Zauber sind befristet**: Eis taut, Ranken lösen sich. Das Ende kündigt sich sichtbar an, und wer es verpasst, verliert nichts.
- Gefundenes geht nicht verloren. Einzige Ausnahme ist der Holzschild, der verbrennen kann und nachkommt.

## Bedienung

- **Wenige Knöpfe**: Ein neues Item bekommt nie eine eigene Taste. Es teilt sich den Knopf der Items.
- **Der Knopf zeigt, was er tut**: Auf ihm ist das gewählte Item abgebildet, am Telefon wie im Hinweis für die Tastatur.
- **Knöpfe wachsen mit**: Was noch nichts bewirkt, ist nicht zu sehen. So lernt das Kind einen Knopf nach dem anderen.
- **Das Spiel steht still**, solange das Inventar offen ist. Auswählen darf nie unter Druck geschehen.
- **Einmal tippen genügt**: kein Ziehen, kein langes Halten, kein Doppeltippen, keine Untermenüs, kein Blättern. Einzige Ausnahme ist die zweite Seite mit den Kostümen, siehe unten.
- **Große Flächen**: am Telefon mindestens 48 CSS-Pixel mit Abstand, gemessen bei 320 x 568 und 568 x 320.
- **Zurück geht immer** und ändert nichts. Kein Bestätigen, kein Wegwerfen, kein Sortieren, kein Vergleichen von Zahlen.
- **Fester Platz**: Jedes Item liegt immer an derselben Stelle. Kinder merken sich Orte, keine Listen.
- **Ohne Lesen**: Getragenes erkennt man an Rahmen und Form, nicht nur an der Farbe. Namen ergänzen nur.
- Tastatur und Touch können dasselbe. Was mit dem Finger ein Tipp ist, ist mit Pfeiltasten ein Schritt und eine Bestätigung.

## Tasten, Schnellwahl, Bildschirm

| Aktion | Tastatur | Touch | Erscheint |
| --- | --- | --- | --- |
| Waffe, reden, heben, kaufen | Leertaste | großer Knopf unten | von Anfang an |
| Item benutzen | X | großer Knopf darüber | mit dem ersten Item |
| Tauschen | V | kleiner Knopf | mit dem zweiten Item |
| Inventar | Eingabe | Rucksack | mit dem ersten Fund |

- **Tauschen** wechselt zwischen den zwei zuletzt benutzten Items. Der Knopf zeigt, was man bekommt. Reihum blättern gibt es nicht.
- **Schild** hat keine Taste. Er hält von vorn alles ab, auch Berührungen, solange der Held nicht zuschlägt.
- **Inventar**: 4 Waffen, 3 Schilde, 8 Items auf festen Plätzen. Ein Tipp rüstet aus. Darüber führt der Held den Gegenstand an seinem Gegenstück vor, so erklärt sich jedes Item selbst.
- **Zustände**: getragen = eingedrückte Taste mit goldenem Rahmen und Häkchen, vorhanden = weiße Taste, fehlend = flache Mulde. Der ruhende Schild ist abgedunkelt. Ein Tipp darauf gibt ihn und die letzte einhändige Waffe zurück.
- Am Telefon hat das Inventar den Maßstab der Knöpfe (`menuZoom`), nicht den des HUD.

## Kostüme

Hut, Oberteil und Hose von Pirat, Ritter, Waldläufer und Zauberer, frei kombinierbar. Regeln in `core/wardrobe.ts` und `core/shop.ts`, Fundorte in [references/welt.md](references/welt.md).

- **Nur Aussehen**: Ein Kostüm macht weder stärker noch schneller und öffnet nichts. So zieht das Kind an, was ihm gefällt, und verpasst nichts.
- **Sofort an**: Ein neues Teil wird gleich getragen. Ein Tipp auf ein getragenes Teil zieht es aus, darunter sind die eigenen Kleider.
- **Zweite Seite im Inventar**: eine Spalte je Kostüm, darüber geht der Held in dem, was er trägt. Ein Knopf führt hin und zurück, er erscheint mit dem ersten Teil.
- **Jedes Teil gibt es genau einmal**: im Laden, in einer Truhe oder als Dank. Nichts geht verloren.
- **Laden**: Preis in Ziffern und Münze über dem Ständer. Die Taste erscheint nur, wenn die Münzen reichen, sonst wackelt der Preis.
- Ein neues Kostüm braucht eine Spalte in `scripts/draw-costumes.mjs`, einen Eintrag in `CostumeKind` und für jedes Teil einen Ort. Der Test "have every piece in exactly one place" prüft Letzteres.

## Neues Item

1. **Zwei Wirkungen**: eine auf die Welt, eine auf Monster. Fehlt eine, ist es kein Item, sondern ein Schlüssel.
2. **Eigene Aufgabe**: Mit der Tabelle in [references/items.md](references/items.md) vergleichen. Kann ein anderes Item dasselbe, braucht es eine andere Wirkung.
3. **Erkennbares Gegenstück**: Was ein Item öffnet, sieht überall gleich aus.
4. **Vorgeschmack**: Lange vor dem Fund sieht das Kind Truhen, Schätze und Wege, an die es nur mit diesem Item kommt, siehe unten.
5. **Fundort**: große Truhe, gleich daneben die erste gefahrlose Gelegenheit zum Ausprobieren, danach Übung, danach Kombination.
6. **Keine Sackgasse**: Aufgebrauchtes kommt in der Nähe nach. Der Weg zu einem Item verlangt nie das Item selbst. Der Löser in `content/world/solver.ts` lernt es, bevor das erste Rätsel entsteht.
7. **Klang** nach Skill `game-audio`, Grafik nach `game-design`.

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
- Vorteile sieht man: Ein Monster, gegen das der Hammer hilft, reagiert deutlich anders auf ihn.

## Bei Bedarf lesen

Reihenfolge der Funde, Sperren zwischen den Ländern: [references/welt.md](references/welt.md)

Wirkung, Gegenstücke und offene Punkte aller Items: [references/items.md](references/items.md)
