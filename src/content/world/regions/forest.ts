import { PROPS } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, rockGroup, thicketRing } from '../groups';

/** Forest in the west: light and friendly at the edge, denser and more mysterious towards the south. */
export const FOREST: readonly SceneContent[] = [
  {
    // Circular path around a clearing. Landmark: large tree stump with a sleeping log next to it.
    id: 'north-forest',
    area: { column: 0, row: 28, columns: 32, rows: 32 },
    meadows: [
      { center: [13.5, 15], radiusX: 4, radiusY: 4 },
      { center: [26, 7], radiusX: 5, radiusY: 3 },
    ],
    woods: [{ column: 0, row: 0, columns: 32, rows: 32, density: 0.93 }],
    clearings: [
      { column: 10, row: 10, columns: 8, rows: 12 },
      { column: 20, row: 18, columns: 12, rows: 11 },
      { column: 22, row: 4, columns: 9, rows: 7 },
      { column: 20, row: 11, columns: 6, rows: 4 },
    ],
    props: [
      ...at(PROPS.stump, [13, 14]),
      ...flowerPatch([15, 17], [11, 12]),
      ...at(PROPS.trunk, [11, 19]),
      ...at(PROPS.lilies, [25, 25]),
      ...at(PROPS.lilySmall, [24, 26]),
      ...rockGroup([28, 21]),
      ...bushGroup([27, 18]),
      ...flowerField([25, 6]),
      ...at(PROPS.stump, [28, 8]),
      ...at(PROPS.bush, [23, 9], [28, 5]),
      ...flowerPatch([28, 27]),
      ...at(PROPS.stones, [22, 28]),
      // Old trees guard a chest, a rock blocks the only gap.
      ...at(PROPS.forestTree, [10, 26], [10, 28], [13, 27], [12, 29]),
      // Another hiding place, here one of the trees has a notch.
      ...at(PROPS.forestTree, [22, 18], [24, 18], [21, 20], [22, 22]),
      // Otherwise one could reach the chest below its crown.
      ...at(PROPS.stone, [26, 20]),
    ],
    obstacles: [{ kind: 'boulder', at: [12, 25] }, { kind: 'notched-tree', at: [24, 20] }],
    chests: [
      { at: [12, 28], content: { kind: 'coins', amount: 20 } },
      { at: [23, 20], content: { kind: 'costume', piece: 'ranger-top' } },
    ],
    monsters: [{ kind: 'log', tiles: [[16, 13], [15, 19]] }, { kind: 'log', tiles: [[26, 9], [24, 7]] }, { kind: 'slime', tiles: [[20, 25], [27, 21], [23, 27]] }],
  },
  {
    // Old clearing with a statue between turquoise trees. A hidden trail leads east from here.
    // The woodcutter sits in his camp, barred in by sleeping logs. His axe opens the root cave in the hill.
    id: 'deep-forest',
    area: { column: 0, row: 60, columns: 32, rows: 28 },
    paths: [{ column: 11, row: 11, columns: 8, rows: 7 }],
    meadows: [
      { center: [25, 9], radiusX: 5, radiusY: 4 },
      { center: [6, 14], radiusX: 3, radiusY: 4 },
    ],
    woods: [
      { column: 5, row: 7, columns: 20, rows: 14, density: 1, tree: PROPS.magicTree },
      { column: 11, row: 0, columns: 13, rows: 6, density: 0.5, plateau: true },
      { column: 0, row: 0, columns: 32, rows: 28, density: 1 },
    ],
    clearings: [
      { column: 9, row: 9, columns: 12, rows: 11 },
      { column: 22, row: 8, columns: 6, rows: 6 },
      { column: 27, row: 5, columns: 2, rows: 3 },
      { column: 26, row: 2, columns: 4, rows: 3 },
      { column: 18, row: 12, columns: 4, rows: 2 },
      { column: 3, row: 12, columns: 7, rows: 6 },
    ],
    props: [
      // Dried up long ago, something is hidden inside.
      ...thicketRing(5, 14, 2, 2),
      ...at(PROPS.statue, [14, 12]),
      ...at(PROPS.pot, [12, 12], [17, 12], [12, 16]),
      ...flowerPatch([9, 10], [19, 17]),
      ...at(PROPS.bush, [20, 10], [9, 18]),
      ...at(PROPS.caveEntrance, [18, 5]),
      // Rocks on both sides of the notched tree, otherwise one could get behind it and into the cave.
      ...at(PROPS.boulder, [16, 7]),
      ...at(PROPS.stone, [20, 7]),
      ...at(PROPS.stump, [28, 9]),
      ...flowerField([22, 10]),
      // Camp of the woodcutter
      ...at(PROPS.forestTree, [24, 0], [26, 0], [28, 0], [30, 0], [24, 2], [30, 2], [25, 4], [29, 4], [25, 6], [29, 6]),
      ...at(PROPS.stump, [26, 2]),
      // Trees around a chest, one of them has a notch.
      ...at(PROPS.forestTree, [9, 20], [11, 20], [8, 22], [9, 24]),
      ...at(PROPS.stone, [13, 22]),
    ],
    figures: [{ person: 'bert', facing: 'down', column: 27, row: 4, stays: true }],
    gates: [{ tiles: [[27, 6], [28, 6]], lock: 'monsters' }],
    obstacles: [{ kind: 'notched-tree', at: [11, 22] }, { kind: 'notched-tree', at: [18, 7] }],
    monsters: [{ kind: 'log', tiles: [[24, 9], [27, 11], [23, 12]] }],
    goods: [{ kind: 'mushroom', tiles: [[28, 13], [18, 18]] }],
    chests: [
      { at: [28, 2], content: { kind: 'gear', gear: 'axe' } },
      { at: [5, 14], content: { kind: 'coins', amount: 15 } },
      { at: [10, 22], content: { kind: 'coins', amount: 20 } },
    ],
  },
];
