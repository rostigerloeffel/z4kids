# Prüfungen

`npm run check` führt nacheinander aus:

- `typecheck`: TypeScript, `src/core/` zusätzlich ohne DOM- und Node-Typen (`tsconfig.core.json`)
- `lint`: ESLint (`eslint.config.js`)
- `arch`: dependency-cruiser (`.dependency-cruiser.cjs`)
- `test`: Vitest

Der pre-push-Hook startet denselben Befehl für den letzten Commit jedes übertragenen Branches, die CI ebenfalls. Er prüft den Commit, nicht den Arbeitsstand: Eine Korrektur muss committet sein.

## Umgang mit Verstößen

Meist liegt Code in der falschen Schicht. Verschiebe ihn.

| Meldung | Übliche Lösung |
| --- | --- |
| `core-ist-eigenstaendig` | Wert als Parameter übergeben, Darstellung über ein Ereignis auslösen |
| `game-nutzt-platform-nur-als-typ` | Instanz in `main.ts` erzeugen und per Konstruktor übergeben |
| `nur-bekannte-verzeichnisse` | Datei in die nutzende Schicht legen, `utils/` gibt es nicht |
| `keine-verwaisten-dateien` | Datei einbinden oder löschen |
| `keine-zyklen` | Gemeinsamen Typ in eine eigene Datei ziehen |
| `Math.random`, `Date` im Kern | Generator im Zustand, `stepSeconds` |

Lockere keine Regel, keinen Test, keinen Hook und keine CI, um grün zu werden, und nutze kein `--no-verify`. Hältst du eine Regel für falsch, erkläre das und lass den Menschen entscheiden. `eslint-disable` hat keine Wirkung.

TypeScript bleibt auf 6.0, bis `typescript-eslint` Version 7 unterstützt.
