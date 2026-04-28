export type MapData = {
  width: number;
  height: number;
  tileSize: number;
  ascii: string[];
  collideChars: string[];
};

export type ParsedMap = {
  grid: string[][];
  collides: boolean[][];
  getChar: (x: number, y: number) => string;
  isBlocked: (x: number, y: number) => boolean;
};

export function parseAsciiMap(data: MapData): ParsedMap {
  if (data.ascii.length !== data.height) {
    throw new Error(`ascii height mismatch: expected ${data.height}, got ${data.ascii.length}`);
  }

  const grid: string[][] = [];
  const collides: boolean[][] = [];

  for (let y = 0; y < data.height; y++) {
    const row = data.ascii[y];
    if (row.length !== data.width) {
      throw new Error(`ascii width mismatch at y=${y}: expected ${data.width}, got ${row.length}`);
    }

    const rowChars = row.split("");
    grid.push(rowChars);

    const rowColl = rowChars.map(ch => data.collideChars.includes(ch));
    collides.push(rowColl);
  }

  const getChar = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= data.width || y >= data.height) return "#";
    return grid[y][x];
  };

  const isBlocked = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= data.width || y >= data.height) return true;
    return collides[y][x];
  };

  return { grid, collides, getChar, isBlocked };
}
