import { PROPS } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { rockGroup } from '../groups';
import { Terrain } from '../terrain';

/**
 * Das Frosttal, ein Hochtal nördlich des Gebirges. Man kommt aus dem Tunnel bei der Schutzhütte an.
 * In der Mitte liegt ein kalter See, im Osten steht Tannenwald, im Norden ragen Gletscher auf.
 * An ihrem Fuß liegt der Eistempel. Ein Rundweg verbindet alles, ringsum schließen Felswände ab.
 */
export function createSnow(): Terrain {
  const terrain = new Terrain(108, 60, '.');
  // Gletscherkante mit Vorsprüngen, darüber eine zweite Stufe
  terrain.raise({ column: 0, row: 0, columns: 108, rows: 4 });
  terrain.raise({ column: 0, row: 0, columns: 14, rows: 8 });
  terrain.raise({ column: 24, row: 0, columns: 14, rows: 6 });
  terrain.raise({ column: 46, row: 0, columns: 17, rows: 8 });
  terrain.raise({ column: 72, row: 0, columns: 10, rows: 7 });
  terrain.raise({ column: 90, row: 0, columns: 18, rows: 9 });
  terrain.raise({ column: 4, row: 0, columns: 8, rows: 4 }, 2);
  terrain.raise({ column: 49, row: 0, columns: 11, rows: 4 }, 2);
  terrain.raise({ column: 94, row: 0, columns: 9, rows: 5 }, 2);
  // Seiten und Süden
  terrain.raise({ column: 0, row: 0, columns: 3, rows: 60 });
  terrain.raise({ column: 105, row: 0, columns: 3, rows: 60 });
  terrain.raise({ column: 0, row: 57, columns: 108, rows: 3 });
  // Hügel mit dem Tunnel, Felsnadeln in den Zacken
  terrain.raise({ column: 7, row: 34, columns: 11, rows: 5 });
  terrain.raise({ column: 77, row: 21, columns: 6, rows: 4 });
  terrain.raise({ column: 96, row: 17, columns: 6, rows: 4 });
  terrain.ellipse([54, 44], 9, 5.5, '~');
  terrain.ellipse([10, 21], 4, 2.6, '~');
  // Rundweg
  terrain.band('p', 2, [12, 41], [12, 47], [20, 47], [30, 49], [38, 52], [48, 54], [62, 53], [68, 49], [76, 47], [87, 47], [88, 38], [87, 29], [89, 17], [76, 15], [62, 17], [54, 16], [44, 17], [34, 15], [22, 17], [21, 27], [23, 36], [20, 47]);
  terrain.band('p', 2, [54, 10], [54, 16]);
  return terrain;
}

const tree = PROPS.pine;

export const SNOW: readonly SceneContent[] = [
  {
    // Ende des Gletschers mit einem Schmelzsee. Landmarke: der See unter der Eiswand.
    id: 'glacier',
    area: { column: 0, row: 0, columns: 36, rows: 30 },
    woods: [
      { column: 3, row: 24, columns: 15, rows: 6, density: 0.8, tree },
      { column: 25, row: 20, columns: 11, rows: 10, density: 0.6, tree },
      { column: 0, row: 0, columns: 36, rows: 8, density: 0.3, tree, plateau: true },
    ],
    props: [
      ...rockGroup([5, 11], [28, 9]),
      ...at(PROPS.boulder, [15, 9]),
      ...at(PROPS.stones, [17, 10]),
      ...at(PROPS.waterStone, [11, 20]),
      ...at(PROPS.trunk, [15, 21]),
    ],
    coins: [[5, 15], [16, 11], [30, 13], [16, 24]],
    monsters: [
      { kind: 'frostling', tiles: [[9, 13], [12, 15], [14, 12]] },
      { kind: 'stoneling', tiles: [[27, 12], [31, 10]] },
    ],
  },
  {
    // Platz vor dem Eistempel. Landmarke: der Eingang zwischen zwei Statuen.
    id: 'ice-temple-gate',
    area: { column: 36, row: 0, columns: 36, rows: 30 },
    paths: [{ column: 14, row: 12, columns: 10, rows: 4 }],
    woods: [
      { column: 0, row: 21, columns: 14, rows: 9, density: 0.75, tree },
      { column: 22, row: 21, columns: 14, rows: 9, density: 0.75, tree },
      { column: 0, row: 0, columns: 36, rows: 8, density: 0.3, tree, plateau: true },
    ],
    props: [
      ...at(PROPS.caveEntrance, [18, 8]),
      ...at(PROPS.statue, [15, 10], [21, 10]),
      ...at(PROPS.banner, [13, 11], [24, 11]),
      ...rockGroup([5, 8], [29, 8]),
      ...at(PROPS.stump, [17, 24]),
    ],
    coins: [[6, 12], [30, 12], [18, 27]],
    monsters: [{ kind: 'frostling', tiles: [[15, 21], [19, 21], [18, 23]] }],
  },
  {
    // Enge Zacken im Nordosten, karg und steil. Landmarke: zwei Felsnadeln am Weg.
    id: 'ice-peaks',
    area: { column: 72, row: 0, columns: 36, rows: 30 },
    woods: [
      { column: 20, row: 24, columns: 13, rows: 6, density: 0.5, tree },
      { column: 0, row: 0, columns: 36, rows: 9, density: 0.3, tree, plateau: true },
    ],
    props: [
      ...rockGroup([12, 8], [5, 26], [29, 24]),
      ...at(PROPS.boulder, [21, 13], [12, 21]),
      ...at(PROPS.stones, [23, 14], [14, 23]),
      ...at(PROPS.stone, [11, 11]),
    ],
    coins: [[30, 14], [16, 10], [3, 21], [31, 23]],
    monsters: [
      { kind: 'stoneling', tiles: [[26, 13], [29, 15], [22, 21]] },
      { kind: 'stoneling', tiles: [[8, 19], [12, 24]] },
    ],
  },
  {
    // Rast für Reisende aus dem Tunnel. Landmarke: die Schutzhütte mit Brennholz.
    id: 'snow-village',
    area: { column: 0, row: 30, columns: 36, rows: 30 },
    paths: [{ column: 25, row: 12, columns: 6, rows: 3 }],
    woods: [
      { column: 3, row: 19, columns: 8, rows: 8, density: 0.9, tree },
      { column: 13, row: 22, columns: 20, rows: 5, density: 0.8, tree },
      { column: 27, row: 0, columns: 9, rows: 6, density: 0.7, tree },
      { column: 7, row: 4, columns: 11, rows: 5, density: 0.4, tree, plateau: true },
    ],
    props: [
      ...at(PROPS.caveEntrance, [12, 9]),
      ...at(PROPS.house, [26, 7]),
      ...at(PROPS.trunk, [31, 11]),
      ...at(PROPS.stump, [32, 13]),
      ...at(PROPS.barrels, [24, 10]),
      ...at(PROPS.bench, [15, 14]),
      ...rockGroup([5, 13]),
    ],
    figures: [{ person: 'ida', facing: 'down', column: 29, row: 14 }],
    coins: [[4, 17], [20, 11], [33, 16], [30, 20]],
  },
  {
    // Kalter See mit Inselsteinen. Landmarke: das Wasser selbst.
    id: 'frozen-lake',
    area: { column: 36, row: 30, columns: 36, rows: 30 },
    woods: [
      { column: 0, row: 0, columns: 36, rows: 5, density: 0.85, tree },
      { column: 0, row: 5, columns: 6, rows: 10, density: 0.6, tree },
      { column: 30, row: 5, columns: 6, rows: 9, density: 0.6, tree },
    ],
    props: [
      ...at(PROPS.waterRocks, [15, 12]),
      ...at(PROPS.waterStone, [22, 15], [13, 16]),
      ...at(PROPS.waterPebbles, [17, 14]),
      ...at(PROPS.bench, [15, 21]),
      ...rockGroup([28, 17], [6, 17]),
      ...at(PROPS.trunk, [8, 7]),
    ],
    goods: [{ kind: 'fish', tiles: [[13, 20]] }],
    coins: [[18, 6], [8, 10], [28, 12], [24, 21]],
    monsters: [
      { kind: 'frostling', tiles: [[12, 6], [15, 6], [23, 6]] },
      { kind: 'frostling', tiles: [[29, 14], [31, 16]] },
    ],
  },
  {
    // Dichter Tannenwald mit einer Lichtung. Landmarke: der Stumpf mitten darin.
    id: 'pine-forest',
    area: { column: 72, row: 30, columns: 36, rows: 30 },
    woods: [{ column: 0, row: 0, columns: 33, rows: 27, density: 0.95, tree }],
    clearings: [
      { column: 20, row: 6, columns: 11, rows: 9 },
      { column: 17, row: 9, columns: 4, rows: 3 },
      { column: 4, row: 5, columns: 8, rows: 7 },
      { column: 6, row: 11, columns: 3, rows: 6 },
    ],
    props: [
      ...at(PROPS.stump, [25, 9]),
      ...at(PROPS.trunk, [22, 13]),
      ...at(PROPS.boulder, [6, 6]),
      ...at(PROPS.stones, [8, 7]),
    ],
    coins: [[29, 7], [28, 12], [5, 9], [10, 6]],
    monsters: [
      { kind: 'log', tiles: [[23, 8], [28, 9], [26, 12]] },
      { kind: 'frostling', tiles: [[7, 9], [9, 10]] },
    ],
  },
];
