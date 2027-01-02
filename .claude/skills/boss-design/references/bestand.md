# Bosse im Spiel

| Boss | Raum | Frage | Kniff | Phase 2 |
| --- | --- | --- | --- | --- |
| `treant` Brummbaum | `root-garden` | Wann? Dann: Wohin locken? | Pfeil in den offenen Mund, nur beim Ausholen | reißt sich los, rennt gegen die Wand |
| `hermit` Krabbe in der Schatztruhe | `crab-nest` | Woraus? (Raum hilft) | Vase über die Augen | ohne Truhe, spuckt Blasen |
| `golem` Sandburg | `sand-vault` | Woraus? Dann: Wo gleich? | Feuer macht Glas aus ihr | taucht durch den Sand |
| `yeti` Schneemann | `ice-arena` | Was ist davor? Dann: Wann? | Haken reißt die mittlere Kugel heraus | rollt, bis ihm schwindlig ist |
| `engine` Glutlok | `mine-hall` | Wann? | Bombe, solange sie abkühlt | überhitzt, wirft Glut |
| `witch` Steinhexe | `castle-tower` | Wohin damit? Dann: Welcher? | eigener Zauber im Spiegelschild | springt zwischen Trugbildern, immer dorthin, wo man nicht hinschaut |

## Was sich noch gleicht

Die Figuren sind verschieden, der Ablauf ist es kaum. Hier liegt der Spielraum für Neues:

- **Takt**: Fünf von sechs folgen demselben: abprallen, öffnen, zuschlagen, von vorn. Nur die Hexe weicht ab.
- **Fortschritt**: Zwischen den Phasen sieht man dem Körper nicht an, wie weit man ist.
- **Auftritt**: Alle stehen da und warten.
- **Ende**: Nur die Hexe hat eines, das zu ihr passt: Sie wird zu Stein und darf später mitfeiern. Bei den anderen spielt der Wunsch aus dem Monsterbuch keine Rolle.
- **Noch offen**: "Wer zuerst?" und "Wo?" stellt keiner. Keiner besteht aus mehreren Teilen, die sich selbst bewegen.

Wer einen Boss ändert, hält Tabelle und Liste aktuell.

## Umsetzen

Alles steht als Daten in `phases` in `balancing.ts` (Typ `BossPhase`), Regeln in `core/bosses.ts`. Dort stehen auch Funkels Tipps (`tips`), Regel in `core/tips.ts`. Er gibt den Tipp der Phase, in der das Kind verloren hat, und der Boss wartet, bis es weiterdrückt. Die Phasen teilen die Lebenspunkte genau, Schaden wird an der Grenze gekappt. Bilder in `bosses.png`: je Zeile ein Boss, je Phase zwei Schritte, Ausholen, hilflos. Gezeichnet wird der Entwurf in `scripts/art/drafts/`, siehe `game-design/references/grafik-erzeugen.md`. Was er wirft, in `shots.png`. Neuer Kniff mit einem Item: `TRICKS` in `solver.ts` ergänzen, damit der Löser das Item verlangt.

Ein neuer Takt, ein Auftritt oder ein eigenes Ende passt oft nicht in diese Daten. Dann die Regeln um eine allgemeine Eigenschaft erweitern, statt die Idee zu kürzen oder einen Sonderfall für einen Boss einzubauen.

`content/world/bosses.test.ts` spielt jeden Kampf im echten Raum bis zum Ende durch und prüft, dass der Raum dem Boss allein gehört und nichts im Weg steht. Ob er Spaß macht, zeigt nur das Spielen.
