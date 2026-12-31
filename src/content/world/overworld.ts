import { Terrain, type Tile } from './terrain';

/**
 * Ebene 1: das Flusstal.
 *
 * Im Norden steht ein Gebirge. Dort entspringt der Fluss, stürzt als Wasserfall ins Tal,
 * fließt am Dorf vorbei durch die Auen und mündet im Süden ins Meer. Westlich wächst Wald
 * bis an die Küste, östlich liegen Felder, weil das Land flach ist. Über den Feldern wacht
 * die Burg am Fuß der Berge. Die Hauptstraße folgt dem Fluss, eine zweite kreuzt ihn im Dorf.
 *
 * Außen begrenzen Gebirge, dichter Wald und Meer die Welt.
 */
const COLUMNS = 112;
const ROWS = 116;

/** Küstenlinien als Stützpunkte: Beginn des Sandes und des Wassers. */
const SAND_LINE: readonly Tile[] = [[0, 98], [20, 98], [34, 97], [48, 98], [70, 97], [84, 98], [111, 97]];
const SEA_LINE: readonly Tile[] = [[0, 107], [12, 105], [28, 107], [42, 105], [66, 105], [82, 107], [98, 105], [111, 107]];

export function createOverworld(): Terrain {
  const terrain = new Terrain(COLUMNS, ROWS, '.');
  raiseMountains(terrain);
  layCoast(terrain);
  layRiver(terrain);
  layRoads(terrain);
  return terrain;
}

function raiseMountains(terrain: Terrain): void {
  // Nordkamm mit unregelmäßiger Kante. Die Lücken bei 16 und 41 nehmen Höhleneingänge auf.
  terrain.raise({ column: 0, row: 0, columns: 12, rows: 9 });
  terrain.raise({ column: 12, row: 0, columns: 11, rows: 6 });
  terrain.raise({ column: 23, row: 0, columns: 13, rows: 9 });
  terrain.raise({ column: 36, row: 0, columns: 11, rows: 7 });
  terrain.raise({ column: 47, row: 0, columns: 8, rows: 6 });
  terrain.raise({ column: 55, row: 0, columns: 17, rows: 8 });
  terrain.raise({ column: 72, row: 0, columns: 9, rows: 6 });
  terrain.raise({ column: 81, row: 0, columns: 24, rows: 3 });
  terrain.raise({ column: 105, row: 0, columns: 7, rows: 26 });
  terrain.raise({ column: 0, row: 0, columns: 3, rows: 24 });
  // Vorsprünge, damit die Kante nicht wie gemauert wirkt
  terrain.raise({ column: 3, row: 9, columns: 3, rows: 1 });
  terrain.raise({ column: 27, row: 9, columns: 5, rows: 1 });
  terrain.raise({ column: 49, row: 6, columns: 3, rows: 1 });
  terrain.raise({ column: 74, row: 6, columns: 4, rows: 1 });
  terrain.raise({ column: 3, row: 19, columns: 1, rows: 4 });
  terrain.raise({ column: 104, row: 16, columns: 1, rows: 8 });
  // Zweite Stufe
  terrain.raise({ column: 0, row: 0, columns: 9, rows: 4 }, 2);
  terrain.raise({ column: 12, row: 0, columns: 8, rows: 2 }, 2);
  terrain.raise({ column: 25, row: 0, columns: 9, rows: 4 }, 2);
  terrain.raise({ column: 37, row: 0, columns: 6, rows: 2 }, 2);
  terrain.raise({ column: 55, row: 0, columns: 5, rows: 3 }, 2);
  terrain.raise({ column: 66, row: 0, columns: 6, rows: 3 }, 2);
  terrain.raise({ column: 107, row: 0, columns: 5, rows: 18 }, 2);
  // Hügel mit dem Bergwerk
  terrain.raise({ column: 98, row: 62, columns: 10, rows: 6 });
  // Klippen an der Küste
  terrain.raise({ column: 0, row: 90, columns: 4, rows: 15 });
  terrain.raise({ column: 97, row: 88, columns: 15, rows: 7 });
  terrain.raise({ column: 108, row: 88, columns: 4, rows: 17 });
}

function layCoast(terrain: Terrain): void {
  terrain.each((column, row) => {
    if (terrain.height(column, row) > 0) return;
    if (row >= lineAt(SEA_LINE, column)) terrain.set(column, row, '~');
    else if (row >= lineAt(SAND_LINE, column)) terrain.set(column, row, 's');
  });
}

function layRiver(terrain: Terrain): void {
  terrain.band(
    '~',
    3,
    [62, 0],
    [62, 25],
    [65, 31],
    [65, 36],
    [64, 40],
    [64, 49],
    [66, 55],
    [64, 60],
    [64, 65],
    [62, 67],
    [55, 67],
    [52, 70],
    [51, 75],
    [54, 81],
    [56, 86],
    [55, 92],
    [55, 104],
  );
  // Becken unter dem Wasserfall
  terrain.ellipse([63, 13], 5.5, 3.6, '~');
  // Mündung, nach Süden breiter
  for (let row = 92; row < 107; row++) {
    const spread = Math.floor((row - 90) / 3);
    terrain.fill({ column: 55 - spread, row, columns: 3 + 2 * spread, rows: 1 }, '~');
  }
  // Bergsee und Waldteich
  terrain.ellipse([7.5, 15], 3.6, 2.6, '~');
  terrain.ellipse([25.5, 53.5], 3.2, 2.4, '~');
  // Altarm in den Auen: Hier floss der Fluss, bevor er sich ein neues Bett grub.
  terrain.band('~', 3, [62, 79], [65, 82], [70, 82], [72, 80]);
}

function layRoads(terrain: Terrain): void {
  // Hauptstraße: Quelle, Dorf, Auen, Strand
  terrain.band('p', 3, [49, 19], [50, 23], [49, 29], [49, 57], [46, 61], [40, 64], [40, 70], [42, 76], [42, 82], [40, 88], [40, 93]);
  // Querstraße: Waldrand, Dorf, Brücke, Hof
  terrain.band('p', 3, [24, 43], [30, 42], [69, 42], [75, 43], [81, 42], [92, 42]);
  // Bergstraße: Bergsee, Quelle, Brücke, Burg
  terrain.band('p', 3, [30, 19], [37, 20], [44, 19], [67, 19], [73, 20], [80, 18], [86, 19], [92, 19]);
  terrain.band('p', 2, [12, 19], [17, 20], [24, 18], [30, 19]);
  // Oststraße: Burg, Hof, Hügel, Klippenstrand
  terrain.band('p', 3, [92, 13], [92, 22], [94, 27], [92, 33], [92, 48], [91, 54], [93, 65], [92, 74], [90, 80], [92, 87], [92, 93]);
  // Waldweg: Bergsee, Nordwald, Tiefer Wald, Fischerbucht
  terrain.band('p', 2, [24, 43], [18, 43], [18, 50], [13, 51], [8, 50], [6, 44], [8, 36], [12, 29], [12, 19]);
  terrain.band('p', 2, [8, 50], [6, 56], [8, 62], [14, 68], [14, 83], [8, 89], [8, 94], [14, 94]);
  // Versteckter Pfad vom Tiefen Wald in die Auen
  terrain.band('p', 2, [14, 80], [22, 82], [31, 79], [42, 80]);
  // Über die Holzbrücke zu den Hügeln
  terrain.band('p', 2, [50, 59], [55, 62], [58, 64], [58, 71], [62, 75], [70, 76], [78, 73], [84, 74], [92, 74]);
  // Zu den Höhlen
  terrain.band('p', 2, [16, 8], [16, 19]);
  terrain.band('p', 2, [41, 9], [41, 19]);
  terrain.band('p', 2, [70, 10], [70, 19]);
  terrain.band('p', 2, [94, 72], [103, 72], [103, 70]);
}

/** Zeile der Linie in dieser Spalte, geradlinig zwischen den Stützpunkten. */
function lineAt(points: readonly Tile[], column: number): number {
  for (const [index, to] of points.entries()) {
    const from = points[index - 1] ?? to;
    if (column <= to[0]) {
      const share = to[0] === from[0] ? 0 : (column - from[0]) / (to[0] - from[0]);
      return Math.round(from[1] + share * (to[1] - from[1]));
    }
  }
  return points.at(-1)?.[1] ?? 0;
}
