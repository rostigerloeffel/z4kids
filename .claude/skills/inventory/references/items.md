# Items im Einzelnen

"Beschlossen" steht fest. "Vorschlag" darf sich beim Ausarbeiten ändern. Zahlen stehen nur in `src/content/balancing.ts`.

## Waffen

| Waffe | Beschlossen | Vorschlag | Stand |
| --- | --- | --- | --- |
| Schwert | von Anfang an da, mit Schild | schneidet Büsche und Gras | im Spiel |
| Langschwert | kein Schild, solange es getragen wird | größere Reichweite, mehr Schaden | offen |
| Hammer | treibt Pflöcke ein, stark gegen Skelette | langsamer Schlag, wirft Monster zurück | offen |
| Axt | fällt bestimmte Bäume, beseitigt Hindernisse | gefällter Baum wird zur Brücke | offen |

## Schilde

| Schild | Beschlossen | Vorschlag | Stand |
| --- | --- | --- | --- |
| Holzschild | Monster lassen ihn fallen, wenn der Held keinen hat. Verbrennt bei manchen Monstern | nur Monster mit sichtbarem Feuer verbrennen ihn | offen |
| Metallschild | wird gefunden | verbrennt nicht | offen |
| Spiegelschild | reflektiert auch Lichtstrahlen | lenkt Licht auf Kristalle, die Tore öffnen | offen |

## Items

| Item | Welt | Monster | Stand |
| --- | --- | --- | --- |
| Bogen | trifft Hebel über Wasser und Abgrund | Schaden aus der Ferne | im Spiel, noch ohne Fundort |
| Feuerstab | verbrennt Dürres, schmilzt Eiszapfen, zündet Schalen | Schaden mit Explosion | im Spiel |
| Eisstab | macht Wasser begehbar | friert ein | im Spiel |
| Erdstab | lässt auf Erde Büsche wachsen | Ranken halten fest | im Spiel |
| Bomben | sprengen rissige Wände und Felsbrocken | Schaden im Umkreis | Vorschlag |
| Enterhaken | zieht zu Pfosten über Abgründe, holt Dinge heran | zieht kleine heran, betäubt große | Vorschlag |
| Bumerang | holt Münzen und Schlüssel, trifft mehrere Schalter in einem Wurf | betäubt kurz | Vorschlag |
| Laterne | erhellt dunkle Räume, zeigt verborgene Zeichen | lichtscheue fliehen | Vorschlag |

Bomben, Enterhaken, Bumerang und Laterne sind als Items beschlossen, nur ihre Wirkung ist Vorschlag.

## Abgrenzung

Diese Paare kommen sich nahe. Jedes Hindernis gehört genau einem Item, sonst wird das andere überflüssig:

- **Bombe, Hammer, Axt, Feuer** räumen alle etwas weg: Stein, Pflock, Holz, Dürres.
- **Bogen und Bumerang** treffen aus der Ferne: weit und geradeaus, oder nah, mehrfach und zurück.
- **Eisstab und Enterhaken** überwinden Lücken: Wasser, oder Abgrund mit Pfosten.
- **Laterne und Feuerstab** haben beide Feuer: Die Laterne zeigt, der Stab entzündet.

## Offen

- Fundort des Bogens. Bis dahin startet der Held mit ihm. Heutige Rätsel, die ihn verlangen, brauchen vorher einen Weg zum Bogen.
- Skelette. Der Skill `game-design` schließt Schädel und Knochen aus. Vor dem Bau eine kindgerechte Gestalt festlegen und die Regel anpassen.
- Aufbau des Inventars, Tastenbelegung und Schnellwahl. Das Konzept dazu ist in Arbeit.
- Speichern. Mit mehr Funden wird es nötig, bisher beginnt jedes Laden von vorn.
