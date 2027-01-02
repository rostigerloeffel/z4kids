# Bosse

Ein Kind soll hinterher erzählen: "Da war eine Sandburg, und die habe ich zu Glas gebrannt." Dafür braucht jeder Boss vier Dinge:

1. **Figur mit Witz**: Etwas Bekanntes, das hier nicht hingehört oder lebendig wurde. Der Umriss allein verrät, wer es ist. Ein größeres Monster aus demselben Dungeon reicht nicht.
2. **Kniff**: Normale Treffer prallen hörbar ab. Genau eine Idee macht ihn kurz hilflos, dann zählt jede Waffe. Am besten nutzt sie das Item, das kurz vorher in der Truhe lag, sonst etwas, das im Raum herumliegt.
3. **Hinweis im Bild**: Man sieht, wo der Kniff ansetzt, etwa ein glühender offener Mund. Hilflos heißt Kreuzaugen und Sterne, bei allen gleich.
4. **Zwei Phasen**: Zur Hälfte verändert er sich sichtbar und bewegt sich anders. Der Kniff bleibt verwandt, verlangt aber etwas Neues. Die Phasen teilen die Lebenspunkte genau, Schaden wird an der Grenze gekappt.

| Boss | Raum | Kniff | Phase 2 |
| --- | --- | --- | --- |
| `treant` Brummbaum | `root-garden` | Pfeil in den offenen Mund, nur beim Ausholen | reißt sich los, rennt gegen die Wand |
| `hermit` Krabbe in der Schatztruhe | `crab-nest` | Vase über die Augen | ohne Truhe, spuckt Blasen |
| `golem` Sandburg | `sand-vault` | Feuer macht Glas aus ihr | taucht durch den Sand |
| `yeti` Schneemann | `ice-arena` | Haken reißt die mittlere Kugel heraus | rollt, bis ihm schwindlig ist |
| `engine` Glutlok | `mine-hall` | Bombe, solange sie abkühlt | überhitzt, wirft Glut |
| `witch` Steinhexe | `castle-tower` | eigener Zauber im Spiegelschild | springt zwischen Trugbildern, immer dorthin, wo man nicht hinschaut |

## Eigener Raum

Jeder Boss bekommt einen Raum nur für sich. Darin gibt es genau eine Aufgabe: ihn.

- **Kein zusätzliches Hindernis**: kein Fluss, Becken oder Abgrund, keine Blöcke, Hebel, Ringpfosten oder andere Monster. Bosse sehen den ganzen Raum und schießen über Wasser und Abgrund, das Kind wird dort getroffen, bevor es überhaupt kämpfen kann.
- **Das Hindernis kommt davor**: Fluss, Kluft oder Rätsel liegen im Raum vor dem Boss, am besten mit einem Herz am Ende. Erst wer dort fertig ist, betritt die Arena. Vorbild: `ice-floes` mit dem Fluss, darunter `ice-arena`.
- **Freie Mitte**: Alles Feste lehnt an der Wand, auch Säulen, Kristalle und die Vasen für den Kniff. Das Merkmal des Raums liegt flach am Boden, etwa Sandbett oder Pflaster, und hebt sich vom Boss ab: kein weißer Schneemann auf Schnee.
- **Nische erlaubt**: Der Schatz darf hinter einem Gitter in der Wand liegen, das der Sieg öffnet.

## Fair

- Jeder Angriff kündigt sich mindestens 0,9 Sekunden an. Hilflos bleibt er 2,5 bis 3,5 Sekunden, genug für drei Treffer eines Kindes.
- Der Ausgang bleibt offen. Wer flieht oder umfällt, beginnt von vorn und verliert nichts.
- Der Kniff ist nie verbraucht: Bomben gehen nicht aus, Vasen sind nach einer Tür wieder da.
- Besiegt ist für immer, als Tat der Geschichte (`deed`). Der Weg dahinter öffnet sich damit (`lock: { deed }`).
- Komisch statt grausig. Niemand stirbt, er verpufft.

## Umsetzen

Alles steht als Daten in `phases` in `balancing.ts` (Typ `BossPhase`), Regeln in `core/bosses.ts`. Bilder in `bosses.png`: je Zeile ein Boss, je Phase zwei Schritte, Ausholen, hilflos. Gezeichnet wird der Entwurf in `scripts/art/drafts/`, siehe `game-design/references/grafik-erzeugen.md`. Was er wirft, in `shots.png`. Neuer Kniff mit einem Item: `TRICKS` in `solver.ts` ergänzen, damit der Löser das Item verlangt.

`content/world/bosses.test.ts` spielt jeden Kampf im echten Raum bis zum Ende durch und prüft, dass der Raum dem Boss allein gehört und nichts im Weg steht. Ob er Spaß macht, zeigt nur das Spielen.
