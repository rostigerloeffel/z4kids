import { PROPS, woodenBridge } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { rockGroup } from '../groups';
import { Terrain } from '../terrain';

/**
 * Glutsand, die Wüste im Südosten. Das Gebirge hält den Regen ab, deshalb wächst fast nichts.
 * Man kommt aus der Strandhöhle an der Küste an. Im Westen liegen Tafelberge, in der Mitte
 * speist Grundwasser eine Oase, dort und an der Küste führt der Karawanenweg vorbei.
 * Im Nordosten steht der Sandtempel im Fels. Klippen und Meer begrenzen das Land.
 */
export function createDesert(): Terrain {
  const terrain = new Terrain(108, 60, '.');
  terrain.raise({ column: 0, row: 0, columns: 108, rows: 4 });
  terrain.raise({ column: 16, row: 0, columns: 12, rows: 6 });
  terrain.raise({ column: 38, row: 0, columns: 9, rows: 5 });
  terrain.raise({ column: 60, row: 0, columns: 10, rows: 6 });
  terrain.raise({ column: 81, row: 0, columns: 19, rows: 9 });
  terrain.raise({ column: 85, row: 0, columns: 11, rows: 5 }, 2);
  terrain.raise({ column: 0, row: 0, columns: 4, rows: 60 });
  terrain.raise({ column: 104, row: 0, columns: 4, rows: 60 });
  // Tafelberge der Schlucht
  terrain.raise({ column: 8, row: 10, columns: 8, rows: 5 });
  terrain.raise({ column: 10, row: 10, columns: 4, rows: 2 }, 2);
  terrain.raise({ column: 23, row: 10, columns: 7, rows: 6 });
  // Klippe mit der Strandhöhle
  terrain.raise({ column: 4, row: 31, columns: 13, rows: 6 });
  terrain.raise({ column: 82, row: 32, columns: 6, rows: 4 });
  terrain.each((column, row) => {
    if (terrain.height(column, row) > 0) return;
    const shore = 52 + Math.round(1.6 * Math.sin(column / 9));
    if (row >= shore) terrain.set(column, row, '~');
    else if (row >= shore - 6) terrain.set(column, row, 's');
  });
  terrain.ellipse([54, 13], 6, 3.8, '~');
  // Karawanenweg
  terrain.band('p', 2, [10, 39], [10, 42], [20, 41], [32, 42], [50, 41], [64, 42], [78, 40], [91, 41], [92, 32], [90, 22], [78, 21], [64, 22], [52, 21], [38, 22], [26, 21], [18, 23], [19, 32], [20, 41]);
  terrain.band('p', 2, [90, 11], [90, 22]);
  return terrain;
}

const tree = PROPS.cactus;

export const DESERT: readonly SceneContent[] = [
  {
    // Zwischen Tafelbergen. Landmarke: der gestufte Tafelberg.
    id: 'canyon',
    area: { column: 0, row: 0, columns: 36, rows: 30 },
    meadows: [{ center: [10, 24], radiusX: 5, radiusY: 2.6 }],
    woods: [{ column: 4, row: 20, columns: 12, rows: 9, density: 0.2, tree }],
    props: [
      ...rockGroup([17, 9], [31, 17], [5, 17]),
      ...at(PROPS.boulder, [20, 13]),
      ...at(PROPS.stones, [19, 16]),
      ...at(PROPS.smallCactus, [32, 8], [28, 25]),
      ...at(PROPS.cactus, [30, 24]),
    ],
    coins: [[19, 8], [6, 8], [33, 12], [28, 27]],
    monsters: [
      { kind: 'stoneling', tiles: [[18, 12], [20, 18], [17, 17]] },
      { kind: 'scorpion', tiles: [[8, 23], [11, 25], [25, 25]] },
    ],
  },
  {
    // Der einzige grüne Fleck. Landmarke: der Teich unter Bäumen.
    id: 'oasis',
    area: { column: 36, row: 0, columns: 36, rows: 30 },
    meadows: [
      { center: [7, 13], radiusX: 4, radiusY: 4 },
      { center: [29, 14], radiusX: 4, radiusY: 4 },
    ],
    props: [
      ...at(PROPS.magicTree, [9, 8], [11, 6], [25, 7], [27, 9], [9, 16]),
      ...at(PROPS.tree, [7, 10], [26, 16]),
      ...at(PROPS.bush, [12, 9], [24, 9], [11, 18]),
      ...at(PROPS.lilies, [15, 13]),
      ...at(PROPS.lily, [20, 12], [18, 14]),
      ...at(PROPS.bench, [16, 18]),
      ...at(PROPS.pot, [20, 19], [21, 19]),
      ...at(PROPS.smallCactus, [4, 25], [31, 26]),
      ...at(PROPS.cactus, [5, 26], [29, 25]),
      ...rockGroup([13, 26]),
    ],
    goods: [{ kind: 'date', tiles: [[11, 10], [26, 10], [12, 17]] }],
    coins: [[18, 7], [10, 13], [27, 13], [15, 25], [24, 26]],
    monsters: [{ kind: 'scorpion', tiles: [[8, 26], [20, 26], [25, 25]] }],
  },
  {
    // Vorplatz des Sandtempels. Landmarke: der Eingang zwischen Statuen im roten Fels.
    id: 'sand-temple-gate',
    area: { column: 72, row: 0, columns: 36, rows: 30 },
    paths: [{ column: 14, row: 13, columns: 10, rows: 4 }],
    meadows: [{ center: [6, 15], radiusX: 4, radiusY: 3 }],
    props: [
      ...at(PROPS.caveEntrance, [18, 9]),
      ...at(PROPS.statue, [15, 11], [21, 11]),
      ...at(PROPS.pot, [14, 17], [23, 17]),
      ...rockGroup([4, 7], [28, 12]),
      ...at(PROPS.boulder, [26, 25]),
      ...at(PROPS.cactus, [5, 25], [28, 20]),
      ...at(PROPS.smallCactus, [8, 26], [30, 22]),
    ],
    coins: [[7, 9], [30, 15], [10, 26], [28, 26]],
    monsters: [
      { kind: 'scorpion', tiles: [[8, 14], [6, 17]] },
      { kind: 'scorpion', tiles: [[25, 22], [28, 24]] },
    ],
  },
  {
    // Ankunft an der Küste. Landmarke: die Klippe mit der Höhle und der Steg.
    id: 'dune-coast',
    area: { column: 0, row: 30, columns: 36, rows: 30 },
    props: [
      ...at(PROPS.caveEntrance, [10, 7]),
      ...at(woodenBridge(7), [26, 20]),
      ...rockGroup([6, 9], [14, 9]),
      ...at(PROPS.trunk, [12, 19]),
      ...at(PROPS.crates, [24, 17]),
      ...at(PROPS.cactus, [26, 4], [30, 6]),
      ...at(PROPS.smallCactus, [28, 8]),
      ...at(PROPS.pebbles, [18, 18], [7, 18]),
      ...at(PROPS.waterRocks, [14, 26]),
      ...at(PROPS.waterStone, [17, 27]),
    ],
    coins: [[27, 24], [6, 19], [32, 18], [32, 9]],
    monsters: [
      { kind: 'crab', tiles: [[15, 18], [18, 19], [20, 18]] },
      { kind: 'scorpion', tiles: [[24, 6], [27, 7]] },
    ],
  },
  {
    // Lager der Karawane am Weg. Landmarke: Haus und Marktstand.
    id: 'caravan-camp',
    area: { column: 36, row: 30, columns: 36, rows: 30 },
    paths: [{ column: 9, row: 8, columns: 19, rows: 4 }],
    props: [
      ...at(PROPS.house, [20, 3]),
      ...at(PROPS.stall, [11, 2]),
      ...at(PROPS.sack, [17, 7], [18, 7]),
      ...at(PROPS.barrels, [25, 6]),
      ...at(PROPS.crates, [8, 6]),
      ...at(PROPS.cactus, [30, 3], [4, 4]),
      ...at(PROPS.smallCactus, [32, 6], [6, 7]),
      ...at(PROPS.bench, [14, 14]),
      ...at(PROPS.trunk, [26, 19]),
      ...at(PROPS.pebbles, [10, 18]),
      ...at(PROPS.waterRocks, [22, 26]),
    ],
    figures: [
      { person: 'samira', facing: 'down', column: 13, row: 8 },
      { person: 'tarik', facing: 'left', column: 25, row: 9 },
    ],
    coins: [[5, 9], [31, 8], [20, 19], [6, 19]],
  },
  {
    // Kakteen, soweit man sieht. Landmarke: der einzelne Fels im Feld.
    id: 'cactus-field',
    area: { column: 72, row: 30, columns: 36, rows: 30 },
    woods: [
      { column: 0, row: 1, columns: 17, rows: 8, density: 0.4, tree },
      { column: 23, row: 1, columns: 9, rows: 14, density: 0.45, tree },
    ],
    props: [
      ...at(PROPS.smallCactus, [8, 14], [15, 14], [26, 15]),
      ...rockGroup([11, 9], [28, 16]),
      ...at(PROPS.trunk, [12, 19]),
      ...at(PROPS.pebbles, [18, 19]),
    ],
    coins: [[3, 6], [19, 6], [29, 9], [22, 18]],
    monsters: [
      { kind: 'scorpion', tiles: [[6, 7], [8, 5], [5, 14]] },
      { kind: 'scorpion', tiles: [[25, 9], [28, 11]] },
      { kind: 'crab', tiles: [[8, 18], [16, 18]] },
    ],
  },
];
