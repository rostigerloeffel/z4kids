# Bosse im Spiel

| Boss | Raum | Frage | Kniff | Phase 2 |
| --- | --- | --- | --- | --- |
| `treant` Brummbaum | `root-garden` | Wann? Dann: Wohin locken? | jeder Pfeil in den offenen Mund zählt, nur beim Ausholen und nur von vorn | reißt sich los, rennt gegen die Wand |
| `hermit` Krabbe in der Schatztruhe | `crab-nest` | Woraus? (Raum hilft) Dann: Welcher? | Vase über die Augen | versteckt sich unter einer von drei Truhen und mischt sie |
| `golem` Sandburg | `sand-vault` | Woraus? Dann: Wer zuerst? | Feuer verbrennt ihr Holztor | zerfällt in drei Haufen, jeder mit einer Fahne, die man verbrennt |
| `yeti` Schneemann | `ice-arena` | Was ist davor? Dann: Wann? | Haken zieht ihm Kugel für Kugel heraus, zerschlagen wird sie beim Kind | rollt, bis ihm schwindlig ist |
| `engine` Glutlok | `mine-hall` | Wo gleich? Dann: Wohin locken? | sitzt selbst in einer Lore und rast von Tunnel zu Tunnel, eine Bombe auf den Schienen lähmt sie | fällt aus der Lore, ist hungrig und frisst die Bombe, die man ihr vor die Nase legt |
| `witch` Steinhexe | `castle-tower` | Wohin damit? Dann: Welcher? | eigener Zauber im Spiegelschild | springt zwischen Trugbildern, immer dorthin, wo man nicht hinschaut |

## Tätigkeit je Boss

Jeder Boss verlangt inzwischen eine andere Tätigkeit.

| Boss | Item davor | Tätigkeit | Stand |
| --- | --- | --- | --- |
| Brummbaum | Bogen | **Zielen auf Abstand**: Eicheln, die er spuckt, in der Luft abschießen, dann den offenen Mund treffen. Jeder Pfeil zählt selbst. | im Spiel |
| Truhenkrabbe | Bogen, Vasen im Raum | **Aufpassen und aufdecken**: Sie verschwindet unter einer von drei Truhen und mischt sie. Auf die richtige schlagen, bei der falschen spuckt sie Blasen. Kurz bevor sie herauskommt, schauen ihre Augen heraus. | im Spiel |
| Glutlok | Bomben | **Fallen legen und ausweichen**: auf den Pfiff achten, die Bombe auf die Schienen legen, weg von den Gleisen. Später stehen bleiben und füttern. | im Spiel |
| Sandburg | Feuerstab | **Jagen**: Sie zerfällt in drei flitzende Haufen. Das Kind verbrennt einem nach dem anderen die Fahne, die übrigen werden schneller. | im Spiel |
| Schneemann | Enterhaken | **Heranziehen**: Kugel für Kugel zu sich holen und zerschlagen, bevor sie zurückrollt. Er selbst hat bald nur noch einen Kopf. | im Spiel |
| Hexe | Spiegelschild | **Abwehren**: hinschauen und stehen bleiben, nie zuschlagen. | im Spiel |

## Womit er sich losreißt

Nach jeder Runde unterbricht der Boss den Kampf auf seine Art (Regel "Kein Durchmarsch" im Skill).

| Boss | Phase 1 | Phase 2 |
| --- | --- | --- |
| Brummbaum | 3 Runden: schüttelt die Krone, Eicheln fallen, ihr Schatten zeigt wohin | 2 Runden: rennt wieder los |
| Truhenkrabbe | 2 Runden: klappt sich in die Truhe ein und schlittert von Wand zu Wand | 2 Runden: mischt neu |
| Glutlok | 3 Runden: fährt durch den Tunnel davon, auf dieser Fahrt hält sie keine Bombe mehr auf | 3 Runden: sprüht zwei Ringe aus Funken, durch deren Lücken man passt |
| Sandburg | 2 Runden: schlägt das Tor zu und feuert Salven | 2 Runden: die Haufen wirbeln im Kreis und stecken neue Fahnen auf |
| Schneemann | 2 Runden: zieht den Hut über die Augen, hüpft durch den Raum und wirft nach jeder Landung | 2 Runden: rollt wieder los |
| Steinhexe | jeder Treffer braucht einen neuen Zauber | springt nach jedem Treffer fort |

## Was sich noch gleicht

- **Takt**: Die zweite Hälfte von Brummbaum, Glutlok und Schneemann endet noch gleich: Er ist hilflos, das Schwert schlägt zu.
- **Atem**: Nur die Glutlok verlässt den Raum kurz und kommt angekündigt wieder.
- **Fortschritt**: Innerhalb einer Phase sieht man nur dem Schneemann an, wie weit man ist.
- **Auftritt**: Alle außer der Glutlok stehen da und warten.
- **Ende**: Nur die Hexe hat eines, das zu ihr passt: Sie wird zu Stein und darf später mitfeiern. Bei den anderen spielt der Wunsch aus dem Monsterbuch keine Rolle.

Wer einen Boss ändert, hält Tabelle und Liste aktuell.

## Umsetzen

Alles steht als Daten in `phases` in `balancing.ts` (Typ `BossPhase`), Regeln in `core/bosses.ts`, Fahrten auf Schienen und Bomben davor in `core/train.ts`, Sandhaufen in `core/heaps.ts`, ihre Fahnen in `core/flags.ts`, lose Kugeln in `core/balls.ts`, das Hütchenspiel in `core/cups.ts`. `rounds` teilt die Lebenspunkte einer Phase in Runden, kein Treffer zählt über ihre Grenze hinaus. Danach folgt der `outburst` aus `core/outbursts.ts` (`hop`, `rain`, `ring`, `volley`, `slide`, `whirl`), dabei prallt alles ab. Ohne `outburst` geht sein normaler Ablauf weiter, das reicht nur, wenn der selbst unterbricht. Nach einer Verwandlung oder einer Runde tut er eine Sekunde lang nicht weh. Dort stehen auch Funkels Tipps (`tips`), Regel in `core/tips.ts`. Er gibt den Tipp der Phase, in der das Kind verloren hat, und der Boss wartet, bis es weiterdrückt. Die Phasen teilen die Lebenspunkte genau, Schaden wird an der Grenze gekappt. Bilder in `bosses.png`: je Zeile ein Boss, je Phase zwei Schritte, Ausholen, hilflos. Gezeichnet wird der Entwurf in `scripts/art/drafts/`, siehe `game-design/references/grafik-erzeugen.md`. Was er wirft, in `shots.png`. Was er hinterlässt, steht als `spoils` am Boss im Raum. Neuer Kniff mit einem Item: `TRICKS` in `solver.ts` ergänzen, damit der Löser das Item verlangt.

Ein neuer Takt, ein Auftritt oder ein eigenes Ende passt oft nicht in diese Daten. Dann die Regeln um eine allgemeine Eigenschaft erweitern, statt die Idee zu kürzen oder einen Sonderfall für einen Boss einzubauen.

`content/world/bosses.test.ts` spielt jeden Kampf im echten Raum bis zum Ende durch und prüft, dass der Raum dem Boss allein gehört und nichts im Weg steht. Ob er Spaß macht, zeigt nur das Spielen.
