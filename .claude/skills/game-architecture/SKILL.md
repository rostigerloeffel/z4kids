---
name: game-architecture
description: Verbindliche Code-Architektur von z4kids (TypeScript, Phaser 4) - in welches Verzeichnis Code gehört (core, content, game, platform), wie Eingabe, Simulation und Darstellung zusammenspielen, was npm run check verlangt. Vor jeder Arbeit an src/ laden, auch bei kleinen Änderungen - Mechanik, Gegner, Level, Szene, HUD, Eingabe, Sound, Speichern, Bugfix, Refactoring, Test, npm-Paket. Ebenso, wenn npm run check, ESLint, dependency-cruiser oder ein Push scheitert.
---

# Architektur

Die Spielregeln laufen in einem Kern ohne Phaser. Phaser liest Eingaben und zeichnet den Zustand. So lassen sich Regeln in Node testen, und ein Phaser-Update betrifft nur die Darstellung.

```text
game/input -> PlayerCommand -> step() in core -> GameState + GameEvent[] -> game/view
```

| Ort | Inhalt | Darf importieren |
| --- | --- | --- |
| `src/core/` | Regeln, Zustand, Ereignisse | nur `core` |
| `src/content/` | Balancing, Karten, Tilesets | `core` |
| `src/game/` | Phaser: Szenen, Eingabe, Darstellung, Audio | `core`, `content`, Phaser, `platform` nur als Typ |
| `src/platform/` | Browser-Dienste, z. B. Speichern | `core` |
| `src/main.ts` | erzeugt und verbindet alles | alles |

Faustregel: Beeinflusst es den Spielverlauf, gehört es in `core`. Sieht oder hört man es nur, gehört es in `game`.

## Ablauf für eine Mechanik

1. Zustand, Befehl und Ereignisse in `core` als Typen ergänzen, die Regel in `step()` umsetzen. Größere Mechaniken bekommen eine eigene Datei, die `step()` aufruft.
2. Einen Test neben die Datei legen (`*.test.ts`), auch für Grenzfälle.
3. Zahlen in `content` ablegen und dem Kern als Parameter geben.
4. In `game` Eingabe und Darstellung anbinden.
5. `npm run check` ausführen. Erst wenn er durchläuft, ist die Aufgabe fertig.

## Was kein Werkzeug prüft

- **Sprache**: Bezeichner, Kommentare, Testnamen und Meldungen sind englisch. Deutsch sind nur Texte im Spiel und die Dokumentation.
- **Zustand** liegt nur im Kern und ist serialisierbar. Kopien in Szenen, Sprites oder der Phaser-Registry laufen auseinander.
- **Ereignisse** melden Einmaliges (`coin-collected`). Dauerhaftes steht im Zustand.
- **Zeit**: Abklingzeiten sind Restzeiten im Zustand, verringert um `stepSeconds`. Phaser-Timer und Tweens steuern nur Optik.
- **Einmaltasten** merkt sich `game/input`, bis ein Schritt sie genau einmal verbraucht. Ein Frame kann null oder mehrere Schritte auslösen.
- **Zufall** kommt aus einem Generator mit Startwert im Zustand.
- **Kollision** rechnet der Kern. Arcade und Matter bleiben aus, sonst gibt es zwei Wahrheiten über eine Position. Verlangt eine Aufgabe echte Starrkörperphysik, erst nachfragen.
- **Szenen** verwendet Phaser beim Neustart wieder: Zustand in `create()` anlegen. Listener auf `this.events` und allem, was die Szene überlebt (`this.game`, `this.scale`, `this.registry`, `this.sound`), bei `SHUTDOWN` abmelden.
- **Spielstände** tragen eine `version`. `platform` migriert alte Stände und behandelt defekte wie fehlende.
- **Abhängigkeiten** übergibt `main.ts` per Konstruktor. Kein DI-Container, kein globaler Event-Bus.

## Bei Bedarf lesen

- Neue Datei oder Zuordnung unklar: [references/verzeichnisse.md](references/verzeichnisse.md)
- Prüfung oder Push scheitert: [references/pruefungen.md](references/pruefungen.md)
- Unbekannte Phaser-API: `node_modules/phaser/skills/phaser4-core/SKILL.md`. Phaser 4 weicht von Version 3 ab.
