# Tilesets

Das Paket `armm1998` (CC0) liegt in `src/content/tilesets/armm1998/`. Rastermaße und geprüfte Framenummern stehen dort in `index.ts` (Raster, Figuren), `terrain.ts` (Bodenübergänge) und `props.ts` (Gegenstände) und werden von da importiert. Zahlen gehören nicht verstreut in den Code.

## Inhalt nach Bild

Framenummer = Zeile x Spalten + Spalte, gezählt ab 0. Die Angaben helfen beim Suchen. Vor der Verwendung das Bild ansehen und den Frame dort benennen.

- `overworld.png` (40 Spalten)
  - Gras 0, Blumen 320, Busch 562, Weg 1201 mit Rand rundherum (1160 bis 1242), Wegvarianten 1390 bis 1395, Pflaster ab 455, Straßen und Platten ab 1184 aus `scripts/draw-street.mjs`
  - Wasser 283 mit Ufer (242 bis 324), Wellen in acht Bildern (`WAVE_FRAMES`), Holzhaus 6 bis 170, Zaun 680 bis 762
  - Klippen 404 bis 606, Höhleneingang 487, Burg und Türme ab 840
- `cave.png` (40 Spalten): Boden 0, 40, 127, Wand 121 bis 203, Abgrund 171 bis 253, Wasser 280 bis 362
- `interior.png` (40 Spalten): Holzboden 40, Wände 121 bis 203, Betten 56 bis 141, Teppich 280 bis 362. Regale und Theken darin sind leer, gefüllte stehen in `furniture.png`
- `objects.png` (33 Spalten)
  - Herzen von voll bis leer 4 bis 8, Truhe zu 0 und offen 1, Topf 13, Münze 132 bis 135
  - Feuer 103 bis 109, Rauch 137 bis 181, Schalter 297 und 298, Hebel 299 und 300
  - Sprechblasen 200 und 201, Ausrufezeichen 266, Fragezeichen 267, Ziffern 467 bis 534
- `character.png`: Held. Gehen, aufheben und tragen im Raster 16 x 32 (`hero`). Der Schwerthieb darunter dient nur als Vorlage für `weapons.png`
- `npc.png`: ungefärbter Rohling, gleiche Richtungsfolge wie der Held
- `villagers.png`: vier umgefärbte Dorfbewohner, je Zeile eine Person mit vier Gehbildern je Richtung
- `log.png` (6 Spalten): Baumstamm-Gegner. Gehen 0 bis 3, 6 bis 9, 12 bis 15 und 18 bis 21, schlafen 4, 10, 16 und 22
- `font.png`: Dialograhmen (`PANEL`) und eine Schrift ohne Umlaute. Für Texte `letters.png` nehmen.

Vor dem Übernehmen eines Ausschnitts die Nachbarkacheln ansehen: Reicht das Bild darüber oder daneben weiter, ist es ein Teil eines größeren Gegenstands und wirkt allein abgeschnitten (gestapelte Fässer 34, Stuhl 215).

Was wen verdeckt, entscheidet `baseOf` in `props.ts` nach der Unterkante des Gegenstands. Kann man hineingehen wie in ein umzäuntes Beet, braucht er `isOpen`, dann zählt jede Reihe für sich. `layers.test.ts` prüft das für jede Karte.

## Eigenes Paket `z4kids`

Liegt in `src/content/tilesets/z4kids/`, Framenummern stehen in `index.ts`.

- `snow.png`, `desert.png`, `autumn.png`: `overworld.png` in anderen Farben, gleiche Framenummern. Wer `overworld.png` ändert, muss sie nachziehen. Felsen haben in jedem Land die Farbe der Klippen. Ergänzt sind Findling 830 und Uferlinie ohne Land 832 bis 837 und 872 bis 877, sie liegt dort über dem Boden, wo Wasser, Sand und Gras zusammentreffen. Ebenso der Wegrand: auf Sand ab 950, ohne Untergrund ab 1070.
- `mine.png`, `grotto.png`, `roots.png`, `ice.png`, `icetemple.png`, `sandstone.png`, `crystal.png`, `castle.png`: `cave.png` in anderen Farben, gleiche Framenummern, dazu Podest, Treppe und Pflaster in den Spalten 16 bis 31. Enden und Kanten der Stege ab 371 schneidet `scripts/draw-footbridge.mjs` aus dem Pflaster. Die gemauerten Schachtkanten der Tempel (Bogen `icetemple`, `sandstone`, `castle`, `hall`) zeichnet `scripts/draw-shaft.mjs`
- `hall.png`: bewohnte Räume der Burg (Fliesen, Mauer, glatte Podeste, brennende Kerzen) mit den Framenummern der Höhlen. Ein Raum bekommt es mit `sheet: 'hall'`, auch wenn der Rest des Dungeons anders aussieht. Nicht von Hand ändern, sondern `scripts/draw-hall.mjs` anpassen und ausführen. Dazu passt der Läufer `carpet(spalten, reihen)`
- `cavern.png`: Dekoration für Höhlen, `bridges.png`: Brücken mit Auflager und Rampen
- `gear.png`: Symbole der Items, Bombe, Bumerang, Schlägel. `obstacles.png`: Hindernisse und was von ihnen bleibt. `weapons.png`: der Held mit allen Waffen und Stäben, gezeichnet von `scripts/swings.mjs`
- `monsters.png`: je Zeile eine Monsterart mit zwei Bildern (24 x 24 mit Schatten), `bosses.png` und `shots.png`: Bosse (48 x 48) und was sie werfen
- `village.png`: farbige Häuser, Schuppen, Wetterhahn, Hühner, bunte Blumen und Nest. Nicht von Hand ändern, sondern `scripts/draw-village.mjs` anpassen und ausführen
- `furniture.png`: gefüllte Regale und Theken, bunte Teppiche, Wandschmuck, Brennholz, Katze, brennender Kamin, Steinplatte, Holzkiste und was auf Tischen liegt. Nicht von Hand ändern, sondern `scripts/draw-furniture.mjs` anpassen und ausführen
- `flames.png`: brennende Wandfackel (`candle`) und Kerzenleuchter, je vier Bilder. Nicht von Hand ändern, sondern `scripts/draw-flames.mjs` anpassen und ausführen
- `costumes.png`: Symbole der Kostüm-Teile, Ständer und Schilder an den Häusern. `costume-hats.png`, `costume-tops.png`, `costume-trousers.png` und die Fassungen mit `-swing` liegen über dem Helden aus `character.png` und `weapons.png`. Nicht von Hand ändern, sondern `scripts/swings.mjs` oder `scripts/draw-costumes.mjs` anpassen und `node scripts/draw-costumes.mjs` ausführen, es schreibt beides
- `figures.png`: Lina, Hexe, Ritterin, Hund und Kessel, `stone.png`: alle Figuren aus Stein (`lookFrame`, `stoneFrame`)
- `items.png`: Pfeil, Bogen, Tore, Schiebeblock, Lampen, Schlüssel, Tastensymbole, Verpuffen
- `catches.png`: was man fangen kann, 24 x 24: Fische, ihre Umrisse für Fehlendes, Insekten, deren Umrisse (`catchFrames`)
- `fishing.png`: Schwimmer, Ringe, springender Fisch, Gewässersymbole (`FISHING_FRAMES`, `WATER_FRAMES`), im Raster 32 x 32 als `angling` Schatten und Angel in der Hand (`SHADOW_FRAMES`, `HELD_RODS`)
- `insects.png`: Insekten in der Welt mit zwei Flügelbildern, Schatten, Landschaftssymbole, Köcher auf der Taste (`insectFrames`, `NET_FRAMES`, `LANDSCAPE_FRAMES`, `INSECT_SIGN`), im Raster 32 x 32 als `netting` der Köcher in der Hand (`HELD_NETS`)
- `magic.png`: Stäbe, Zauber, Schollen, Dürrgestrüpp, kalte Feuerschale, Beet (`MAGIC_FRAMES`, `soilBed`)
- `breakables.png`: hohes Gras (nahtlos), Stoppeln und fliegende Blätter je Land, dazu Scherben, Holzsplitter und Halme vor den Füßen
- `nature.png`: Tanne und Kakteen
- `goods.png`: Mitbringsel, zugleich Piktogramme in Texten, und das Häkchen
- `title.png`, `title-logo.png`: Schriftzug in zwei Größen (`logo`, `largeLogo`) und Symbole des Hauptmenüs (`TITLE_FRAMES`). Nicht von Hand ändern, sondern `scripts/draw-title.mjs` anpassen und ausführen
- `title-sky.png`, `title-clouds.png`, `title-land.png`, `title-flag.png`, `title-cards.png`: Panorama hinter dem Hauptmenü in Ebenen und die Karten der Spielstände. Himmel, Wolken und Land wiederholen sich seitlich ohne Naht und füllen so jedes Fenster. Nicht von Hand ändern, sondern `scripts/draw-panorama.mjs` anpassen und ausführen
- `pad.png`: Knöpfe des Gamepads für die Hinweise (`PAD_FRAMES`). Nicht von Hand ändern, sondern `scripts/draw-pad.mjs` anpassen und ausführen
- `map.png`: Zeichen der Karte (`MAP_FRAMES`). Nicht von Hand ändern, sondern `scripts/draw-map.mjs` anpassen und ausführen
- `letters.png`: weiße Schrift mit ä, ö, ü und ß zum Einfärben. Zeichen und Breiten stehen in `LETTERS` und `LETTER_WIDTHS`.

`src/content/tilesets/index.ts` fasst beide Pakete zusammen.

Was sich im Wind wiegt, steht in `SWAYING_PROPS`. Das zweite Bild erzeugt `game/view/wind.ts` beim Start, im Tileset ist dafür nichts zu zeichnen.

Wo der Held Fußspuren hinterlässt, steht in `SOFT_GROUNDS`. Ein neues Land oder eine neue Höhle mit Schnee oder Sand wird dort eingetragen.

## Lücken

- **Ton**: Das Paket enthält keinen.

## Karten

Aufbau und Werkzeuge stehen im Skill `world-building`. Der freie Streifen eines Weges ist mindestens zwei Kacheln breit, auch wo der sichtbare Pfad schmaler ist, damit Kinder nicht an Ecken hängen bleiben. Was begehbar aussieht, ist begehbar.

## Neue Grafik aufnehmen

Selbst Gezeichnetes: [grafik-erzeugen.md](grafik-erzeugen.md). Fremdes:

1. Lizenz an der Originalquelle prüfen. Das Repository ist öffentlich, die Lizenz muss Weitergabe und kommerzielle Nutzung erlauben. CC0 bevorzugen, "free" allein reicht nicht.
2. Raster 16 x 16, Umriss und Palette neben `armm1998` vergleichen.
3. Unter `src/content/tilesets/<paket>/` ablegen, mit `QUELLE.md` (Urheber, Link, Lizenz, Abrufdatum) und `index.ts` nach dem Muster von `armm1998`.
