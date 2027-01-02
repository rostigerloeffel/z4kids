# Bosse im Spiel

| Boss | Raum | Frage | Kniff | Phase 2 |
| --- | --- | --- | --- | --- |
| `treant` Brummbaum | `root-garden` | Wann? Dann: Wohin locken? | Pfeil in den offenen Mund, nur beim Ausholen | reißt sich los, rennt gegen die Wand |
| `hermit` Krabbe in der Schatztruhe | `crab-nest` | Woraus? (Raum hilft) | Vase über die Augen | ohne Truhe, spuckt Blasen |
| `golem` Sandburg | `sand-vault` | Woraus? Dann: Wo gleich? | Feuer macht Glas aus ihr | taucht durch den Sand |
| `yeti` Schneemann | `ice-arena` | Was ist davor? Dann: Wann? | Haken reißt die mittlere Kugel heraus | rollt, bis ihm schwindlig ist |
| `engine` Glutlok | `mine-hall` | Wo? Dann: Wohin locken? | Bombe in die leere letzte Lore, drei Mal | ohne Kohle hungrig, frisst die Bombe, die man ihr vor die Nase legt |
| `witch` Steinhexe | `castle-tower` | Wohin damit? Dann: Welcher? | eigener Zauber im Spiegelschild | springt zwischen Trugbildern, immer dorthin, wo man nicht hinschaut |

## Tätigkeit je Boss

Nur die Glutlok und die Hexe erfüllen den Maßstab schon. Die anderen öffnet das Item bloß, danach arbeitet das Schwert. Die Entwürfe sind Vorschläge und noch nicht gebaut.

| Boss | Item davor | Tätigkeit | Stand |
| --- | --- | --- | --- |
| Brummbaum | Bogen | **Zielen auf Abstand**: Äpfel, die er wirft, in der Luft abschießen, dann den offenen Mund treffen. Jeder Pfeil zählt selbst. | Entwurf |
| Truhenkrabbe | Bogen, Vasen im Raum | **Aufpassen und aufdecken**: Sie verschwindet unter einer von mehreren Vasen und mischt sie. Die richtige hochheben und werfen. | Entwurf |
| Glutlok | Bomben | **Fallen legen**: hinterherlaufen und die Bombe mitfahren lassen, dann stehen bleiben und füttern. | im Spiel |
| Sandburg | Feuerstab | **Alles zugleich erwischen**: Sie zerfällt in drei Haufen. Feuer macht jeden für kurze Zeit zu Glas, erst wenn alle drei Glas sind, zerspringt sie. | Entwurf |
| Schneemann | Enterhaken | **Heranziehen**: Kugel für Kugel zu sich holen und zerschlagen, bevor sie zurückrollt. | Entwurf |
| Hexe | Spiegelschild | **Abwehren**: hinschauen und stehen bleiben, nie zuschlagen. | im Spiel |

## Was sich noch gleicht

- **Takt**: Vier von sechs folgen demselben: abprallen, öffnen, zuschlagen, von vorn. Glutlok und Hexe weichen ab.
- **Fortschritt**: Nur der Glutlok sieht man zwischen den Phasen an, wie weit man ist.
- **Auftritt**: Alle stehen da und warten.
- **Ende**: Nur die Hexe hat eines, das zu ihr passt: Sie wird zu Stein und darf später mitfeiern. Bei den anderen spielt der Wunsch aus dem Monsterbuch keine Rolle.

Wer einen Boss ändert, hält Tabelle und Liste aktuell.

## Umsetzen

Alles steht als Daten in `phases` in `balancing.ts` (Typ `BossPhase`), Regeln in `core/bosses.ts`, Loren und verschluckte Bomben in `core/train.ts`. Dort stehen auch Funkels Tipps (`tips`), Regel in `core/tips.ts`. Er gibt den Tipp der Phase, in der das Kind verloren hat, und der Boss wartet, bis es weiterdrückt. Die Phasen teilen die Lebenspunkte genau, Schaden wird an der Grenze gekappt. Bilder in `bosses.png`: je Zeile ein Boss, je Phase zwei Schritte, Ausholen, hilflos. Gezeichnet wird der Entwurf in `scripts/art/drafts/`, siehe `game-design/references/grafik-erzeugen.md`. Was er wirft, in `shots.png`. Neuer Kniff mit einem Item: `TRICKS` in `solver.ts` ergänzen, damit der Löser das Item verlangt.

Ein neuer Takt, ein Auftritt oder ein eigenes Ende passt oft nicht in diese Daten. Dann die Regeln um eine allgemeine Eigenschaft erweitern, statt die Idee zu kürzen oder einen Sonderfall für einen Boss einzubauen.

`content/world/bosses.test.ts` spielt jeden Kampf im echten Raum bis zum Ende durch und prüft, dass der Raum dem Boss allein gehört und nichts im Weg steht. Ob er Spaß macht, zeigt nur das Spielen.
