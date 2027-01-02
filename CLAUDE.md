# z4kids

2D-Abenteuer in Pixel-Optik nach Art von "A Link to the Past" für Kinder ab 6, gebaut mit TypeScript, Phaser 4 und Vite.

- Lade vor Arbeit an `src/` den Skill `game-architecture`. Lade `game-design`, sobald es um Sichtbares, Hörbares, Texte, Level oder Spielgefühl geht, auch bei Konzepten. Für Welt, Karten, Szenen und Innenräume kommt `world-building` dazu, für Dörfer und andere bewohnte Orte vorher `settlement-design`, für Dungeons und Höhlen zusätzlich `dungeon-design`, für Bosse und ihre Arenen `boss-design`, für Musik und Klänge `game-audio`, für Items, Waffen, Schilde und Inventar `inventory`, für Handlung, Aufgaben, Figuren und Dialoge `story-design`. Ein Hook blockiert Änderungen an `src/`, solange der passende Skill fehlt.
- Führe `npm run check` aus, bevor du eine Aufgabe als fertig meldest.
- Umgehe den pre-push-Hook nicht und lockere keine Prüfregel ohne ausdrückliche Zustimmung.
- Code ist durchgehend englisch: Bezeichner, Kommentare, Testnamen und Meldungen. Deutsch sind nur Texte im Spiel und die Dokumentation.

## Git

- Committe und pushe fertige Schritte regelmäßig auf `main`, ohne auf eine Aufforderung zu warten.
- Gepusht wird nur, was die statische Analyse besteht: Typprüfung, ESLint, Architekturregeln und Tests. Der pre-push-Hook führt `npm run check` aus. Scheitert er, die Ursache beheben.
- Ein Commit enthält genau ein Thema und bleibt klein genug, um ihn auf einen Blick zu verstehen.
- Commit-Nachrichten sind immer englisch, knapp und im Imperativ: Titel bis 50 Zeichen, Stichpunkte nur, wenn der Titel nicht reicht.
- Kein Hinweis auf Claude oder AI, weder in Nachrichten noch in Branch-Namen oder als `Co-Authored-By`.
