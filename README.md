# z4kids

2D-Abenteuer in Pixel-Optik nach Art von "A Link to the Past" für Kinder ab 6, gebaut mit TypeScript, Phaser 4 und Vite. Lina, die große Schwester des Helden, feiert im Schloss Geburtstag. Nur Hexe Esmeralda wurde nicht eingeladen und versteinert aus Wut das ganze Fest. Drei Zutaten aus Wald, Wüste und Schnee brechen den Zauber. Die Welt hat 94 Szenen in vier Ländern, verbunden durch Höhlen und Dungeons mit Hebeln, Blöcken, Schlüsseln, Brücken und Stockwerken, in die man durch Löcher springt. 37 Bewohner haben Namen und kleine Texte, zehn von ihnen bitten um etwas und geben dafür Münzen, Herzen oder Kostüm-Teile. Hut, Oberteil und Hose von Pirat, Ritter, Waldläufer und Zauberer lassen sich beliebig mischen. Wer ein Kostüm vollständig trägt, bekommt einen Bonus. Es gibt sie in der Schneiderei im Dorf, in Truhen und als Belohnung.

| Taste | Gamepad | Auf Telefon und Tablet | Wirkung |
| --- | --- | --- | --- |
| WASD oder Pfeiltasten | Steuerkreuz oder linker Stick | Steuerkreuz | laufen, Blöcke schieben, Truhen und Schlosstüren öffnen |
| Leertaste | unterer Knopf | Schwert | reden, wenn jemand vor einem steht, Vasen heben und werfen, sonst Schwert, schneidet Büsche und Gras, legt auch Hebel um |
| X | linker Knopf | großer Knopf darüber | benutzt das gewählte Item, der Knopf zeigt es |
| V | oberer Knopf | kleiner Knopf | tauscht zwischen den zwei zuletzt benutzten Items |
| Eingabe | Menü (Start, Options, Plus) | Rucksack | öffnet das Inventar |
| M | Select (View, Create, Minus) | Lautsprecher | Ton aus und an |

Ein Gamepad wird mit dem ersten Druck auf einen Knopf erkannt, auch am Telefon. Der rechte Knopf führt in Menüs zurück. Die Hinweise im Bild zeigen immer die Tasten des Geräts, das gerade benutzt wird.

Die Knöpfe erscheinen auf Geräten mit Touchscreen, hochkant unten, quer an den Seiten. Die Welt füllt dort den ganzen Bildschirm. Ein Tipp ins Bild blättert Texte weiter.

Im Rucksack liegt ein Monsterbuch mit Geschichte, Fundort und Zahl der Siege für jedes Monster. Wer eine Art zehnmal besiegt hat, braucht für sie künftig einen Treffer weniger.

Nach dem Titel wählt man einen von drei Spielständen, jeder zeigt den Helden in seiner Kleidung. Gespeichert wird von selbst, das Haus im Inventar führt zurück zum Titel. Daneben liegt die Karte: Sie zeichnet sich beim Erkunden von selbst, für jedes Land und im Dungeon für jedes Stockwerk. Der Mülleimer löscht einen Spielstand nach einer Rückfrage.

Spielen: <https://rostigerloeffel.github.io/z4kids/>

## Einrichtung

Voraussetzung ist Node.js 24.

```bash
npm install
npm run dev
```

`npm install` richtet auch den pre-push-Hook ein.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver mit automatischem Neuladen |
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm run preview` | Produktions-Build lokal ansehen |
| `npm run render -- bild.png village` | Karte oder Szene als Bild ausgeben |
| `npm run paint` | Monster, Bosse und Waren aus den Entwürfen in `scripts/art/` malen |
| `npm run check` | alle Prüfungen: Typen, ESLint, Architektur, Tests |

Einzeln laufen die Prüfungen mit `npm run typecheck`, `lint`, `arch` und `test`.

## Architektur

Die Spielregeln liegen in `src/core/` und kennen Phaser nicht. `src/game/` liest Eingaben und zeichnet den Zustand. Balancing, Karten und Tilesets stehen in `src/content/`, Browser-Dienste in `src/platform/`.

- [Architektur und Regeln](.claude/skills/game-architecture/SKILL.md)
- [Verzeichnisse im Detail](.claude/skills/game-architecture/references/verzeichnisse.md)
- [Design-Richtlinien](.claude/skills/game-design/SKILL.md)
- [Weltbau](.claude/skills/world-building/SKILL.md)
- [Dungeons und Höhlen](.claude/skills/dungeon-design/SKILL.md)
- [Bosse](.claude/skills/boss-design/SKILL.md)
- [Musik und Klänge](.claude/skills/game-audio/SKILL.md)

## Prüfung vor dem Push

Der pre-push-Hook führt `npm run check` für den letzten Commit jedes übertragenen Branches aus und bricht den Push bei einem Verstoß ab. Er prüft den Commit, nicht den Arbeitsstand. Dieselbe Prüfung läuft auf GitHub, weil sich ein lokaler Hook mit `--no-verify` überspringen lässt. Ist sie auf `main` grün, wird das Spiel auf GitHub Pages veröffentlicht.

## Grafik und Ton

Die Tilesets stammen von ArMM1998 und stehen unter CC0: [QUELLE.md](src/content/tilesets/armm1998/QUELLE.md). Monster, Gegenstände und die umgefärbten Länder sind für dieses Projekt entstanden: [QUELLE.md](src/content/tilesets/z4kids/QUELLE.md).

Musik und Klänge stehen unter CC0 und stammen von Aureolus_Omicron, yd, Kistol, Juhani Junkala, rubberduck und artisticdude: [QUELLE.md](src/content/audio/QUELLE.md).
