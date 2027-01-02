# Items im Einzelnen

"Beschlossen" steht fest. "Vorschlag" darf sich beim Ausarbeiten ändern. Zahlen stehen nur in `src/content/balancing.ts`.

## Waffen

| Waffe | Beschlossen | Vorschlag | Stand |
| --- | --- | --- | --- |
| Schwert | von Anfang an da, mit Schild | schneidet Büsche und Gras, hebt Töpfe | im Spiel |
| Langschwert | kein Schild, solange es getragen wird | größere Reichweite, doppelter Schaden | im Spiel, in Friedas Laden für 100 Münzen |
| Hammer | treibt Pflöcke ein, stark gegen Skelette | langsamer Schlag, wirft Monster weit zurück, zerschlägt Töpfe, schneidet nichts | im Spiel, in `sand-treasure` |
| Axt | fällt bestimmte Bäume, beseitigt Hindernisse | gefällter Baum wird zur Brücke, doppelter Schaden bei Holzmonstern | im Spiel, in `wood-hut` |

## Schilde

| Schild | Beschlossen | Vorschlag | Stand |
| --- | --- | --- | --- |
| Holzschild | Monster lassen ihn fallen, wenn der Held keinen hat, Frieda verkauft ihn für 15 Münzen. Verbrennt bei manchen Monstern | nur Monster mit sichtbarem Feuer verbrennen ihn | im Spiel |
| Metallschild | wird gefunden | verbrennt nicht, abgeprallte Monster sind länger benommen | im Spiel, in `mine-ember` |
| Spiegelschild | reflektiert auch Lichtstrahlen | lenkt Licht auf Kristalle, die Tore öffnen, wirft Geschosse zurück | im Spiel, in `sand-vault` |

## Items

| Item | Welt | Monster | Stand |
| --- | --- | --- | --- |
| Bogen | trifft Hebel über Wasser und Abgrund | Schaden aus der Ferne | im Spiel, in `crystal-cave` |
| Feuerstab | verbrennt Dürres, schmilzt Eiszapfen, zündet Schalen und kalte Kamine | Schaden mit Explosion | im Spiel |
| Eisstab | macht Wasser für 7 Sekunden begehbar | friert 4 Sekunden ein | im Spiel |
| Erdstab | lässt auf Erde Büsche wachsen | Ranken halten fest | im Spiel |
| Bomben | sprengen rissige Wände, Felsbrocken und vernagelte Türen. Unbegrenzt, es liegt immer nur eine | Schaden im Umkreis, der Held wird nur weggeschoben | im Spiel, in `caravan-house` |
| Enterhaken | zieht zu Ringpfosten über Abgrund und Wasser | zieht kleine heran, betäubt alle kurz | im Spiel, in `crevasse-posts` |
| Bumerang | holt über Lücken heran, was lose liegt, auch Schlüssel. Bewegt keine Hebel | betäubt kurz | im Spiel, in `pearl-room` |
| Laterne | erhellt dunkle Räume und zeigt verborgene Stege | lichtscheue (Fledermaus) fliehen beim Aufleuchten | im Spiel, in `snow-lodge` |

## Sammelwerkzeuge

| Werkzeug | Wirkung | Stand |
| --- | --- | --- |
| Angel | wirft bis zu drei Kacheln weit, fängt an jedem Ufer Fische für das Buch, tut Monstern nichts | Finn in `river-meadows` gibt sie für seinen Schwimmer, Ole in `fishing-bay` kauft die Fische |
| Insektenköcher | fängt mit einem Schwung ein Insekt vor dem Helden, auch im Flug, tut Monstern nichts | Lotte auf der `farm` gibt ihn für ihren Stift, malt die gefangenen Tiere und lässt sie frei |

## Abgrenzung

Diese Paare kommen sich nahe. Jedes Hindernis gehört genau einem Item, sonst wird das andere überflüssig:

- **Bombe, Hammer, Axt, Feuer** räumen alle etwas weg: Stein, Pflock, Holz, Dürres.
- **Bogen und Bumerang** reichen über Lücken: Der Bogen bewegt Hebel, der Bumerang holt Loses.
- **Eisstab und Enterhaken** überwinden Lücken: Wasser, oder Abgrund mit Pfosten.
- **Kerbbaum**: Die Axt fällt nur Bäume mit sichtbarer Kerbe. Alle anderen gehören zur Landschaft.
- **Laterne und Feuerstab** haben beide Feuer: Die Laterne zeigt, der Stab entzündet.

## Laterne

Sie wirkt, sobald sie gewählt ist, und hängt sichtbar in der Hand. Der Raum bleibt danach hell bis zur nächsten Tür, auch wenn das Kind etwas anderes wählt. Sonst fiele es allein durch das Umwählen vom Steg. Ohne Laterne sieht man einen kleinen Kreis um den Helden, Wände und Truhen schimmern durch.

## Enterhaken

Er fliegt 6 Kacheln weit über Wasser und Abgrund. Während der Haken unterwegs ist, sind die Hände belegt, beim Ziehen kann nichts den Helden treffen. Ein Treffer im Hinflug lässt ihn los. Der Held landet auf der Kachel vor dem Pfosten.

- **Das Ziel ist im Bild, bevor das Kind wirft**: Am Telefon ist der Ausschnitt nur 9 Kacheln breit. Steht der Held vor einer Kluft mit Pfosten gegenüber und kehrt ihm nicht den Rücken zu, rückt das Bild so weit, dass beide zu sehen sind (`view/outlook.ts`). Das gilt auch ohne Haken, so wirkt der Vorgeschmack.
- **Der Ring blitzt**, sobald der Haken gewählt ist und ein Wurf jetzt treffen würde (`HookTargetView.ts`).

## Klapperer

Das Skelett ist eine Spielzeugfigur: runder Kopf mit Knopfaugen, zu großer Topfhelm, wenige dicke Stäbe als Körper, klappert wie ein Xylophon. Nach einem Treffer fällt er zusammen und setzt sich nach 2 Sekunden wieder zusammen. Der Hammer besiegt ihn mit einem Schlag.

## Schild im Kampf

Er hält von selbst alles ab, was von vorn oder schräg vorn kommt, Berührung wie Geschoss. Beim Zuschlagen und Tragen sind die Hände voll, dann schützt er nicht. Man sieht ihn genau so lange am Arm, wie er wirkt. Ein abgeprallter Gegner ist unverletzt, weicht zurück und ist kurz benommen: die Gelegenheit zum Zuschlagen.

## Spiegelschild

Leuchtkristalle senden einen Strahl quer durch den Raum. Er geht durch alle hindurch, nur der erhobene Spiegelschild lenkt ihn um, immer dorthin, wohin der Held schaut. Trifft das Licht einen grauen Kristall, leuchtet er für immer und öffnet sein Tor. Wer dem Strahl den Rücken zukehrt oder die Hände voll hat, lenkt nichts um. Zurückgeworfene Geschosse kosten den Werfer ein Leben.

## Holzschild

Ohne Schild lässt jedes Monster mit einem Drittel Wahrscheinlichkeit einen fallen, das dritte sicher. Er verbrennt nur an Monstern mit sichtbarer Flamme, hält diesen Treffer noch ab und kommt danach beim zweiten Monster sicher nach. Wer einen besseren Schild hat, bekommt keinen mehr.
