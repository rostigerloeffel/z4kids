# Geschichte umsetzen

## Bausteine

| Baustein | Wo | Wofür |
| --- | --- | --- |
| Kapitel | `STEPS` in `content/story.ts` | Ziel und Texte des Begleiters, der Ort ergibt sich aus der Welt |
| Tat (`deed`) | `core/deeds.ts` | Einmaliges, das die Welt dauerhaft ändert, steht im Spielstand |
| Begegnung (`encounters`) | `content/people.ts` | Tat durch ein Gespräch, mit Voraussetzungen (`needs`) |
| Mehrere Seiten (`texts`) | `content/people.ts` | Begegnung mit höchstens zwei Texten nacheinander, erst der Anlass, dann die Aufgabe |
| Gruß vorher (`earlier`) | `content/people.ts` | Figur redet über das Ereignis, bis eine Tat geschehen ist |
| Gedanke (`isThought`) | `STEPS` in `content/story.ts` | Der Held wundert sich selbst, solange Funkel noch nicht da ist. Dazu eine Blase mit dem Gesicht aus `who` |
| Besuch (`visits`) | `content/story.ts` | Tat durch Betreten eines Bereichs |
| Wächter | `deed` am Monster | Tat durch einen Sieg |
| Tor der Geschichte | `{ deed, until? }` als `lock` | öffnet nach einer Tat, schließt auf Wunsch nach einer anderen |
| Verwandlung (`stone`), Auftritt (`stays`) | `content/people.ts` | Figur sieht anders aus oder ist nur zeitweise da |

Ein Kapitel gilt als erledigt, wenn sein Ziel in Besitz, Tasche, Schaltern oder Taten steht. Es wird nicht mitgezählt, deshalb stimmt es auch bei anderer Reihenfolge.

## Reihenfolge

1. Ebenen 1 bis 4 als kurzen Text festhalten und freigeben lassen.
2. Fehlende Regeln in `core` mit Tests, noch ohne Welt.
3. Gelände und Wege so legen, dass jede Etappe vor der nächsten liegt, Skill `world-building`.
4. Dungeons, Fundorte und Sperren, Skills `dungeon-design` und `inventory`.
5. Figuren, Kapitel, Texte.
6. `npm run check`, dann jeden Wendepunkt im Spiel ansehen.

Schritte 3 bis 5 ergeben erst zusammen ein spielbares Spiel. Vorher nicht veröffentlichen.

## Prüfen

- `story.test.ts` spielt jedes Kapitel nur mit dem, was davor liegt, läuft den Weg des Begleiters ab und verlangt, dass am Ende niemand verzaubert bleibt.
- `world.test.ts` prüft in „opens a new land", dass jede Sperre ohne ihr Item zu bleibt.
- Ein Ort, den man nur im Auftakt betritt, zählt danach nicht als erreichbar. Deshalb rechnet `explore()` in `world/journey.ts` ab dem Ende des Auftakts.
- Nicht automatisch prüfbar: ob es spannend ist und ohne Lesen verständlich. Auftakt, Rückschlag und Ende selbst spielen.

## Typische Fehler

- **Jemand steht im Weg**: Wer an einer Stelle bleibt, kann Lichtstrahl, Tür oder Engstelle versperren.
- **Tor schließt auf dem Helden**: Ein Tor mit `until` nie auf die Kachel legen, auf der man ankommt.
- **Zutat verschenkt**: Was die Geschichte braucht, darf keine Nebenaufgabe verlangen.
- **Alter Spielstand**: Ändert sich die Welt, `WORLD_VERSION` in `core/save.ts` erhöhen. Wer in einem Dungeon gespeichert hat, steht danach vor dessen Eingang.
