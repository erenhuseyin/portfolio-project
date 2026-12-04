// Odd-r offset hex grid: odd rows are shifted half a tile to the right.
// Every helper takes the grid's size; a GameState is a GridSize, so callers pass the state itself.
import type { TileIndex } from './types';

export interface GridSize {
  cols: number;
  rows: number;
}

export const tileCount = (g: GridSize) => g.cols * g.rows;
export const colOf = (g: GridSize, i: TileIndex) => i % g.cols;
export const rowOf = (g: GridSize, i: TileIndex) => Math.floor(i / g.cols);
export const indexOf = (g: GridSize, col: number, row: number): TileIndex => row * g.cols + col;
export const inGrid = (g: GridSize, col: number, row: number) => col >= 0 && col < g.cols && row >= 0 && row < g.rows;

/** Number of steps between two tiles. Hot path (AI, territory, vision): no allocations. */
export function hexDistance(g: GridSize, a: TileIndex, b: TileIndex): number {
  const cols = g.cols;
  const ar = (a / cols) | 0;
  const br = (b / cols) | 0;
  const aq = a - ar * cols - ((ar - (ar & 1)) >> 1);
  const bq = b - br * cols - ((br - (br & 1)) >> 1);
  const dq = aq - bq;
  const dr = ar - br;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

const EVEN_ROW_OFFSETS = [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
const ODD_ROW_OFFSETS = [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]];

const neighborCache = new Map<string, TileIndex[][]>();

/** Neighbours of every tile (2 to 6 of them), computed once per grid size. */
export function neighborTable(g: GridSize): TileIndex[][] {
  const key = `${g.cols}x${g.rows}`;
  let table = neighborCache.get(key);
  if (!table) {
    table = Array.from({ length: tileCount(g) }, (_, i) => {
      const x = colOf(g, i);
      const y = rowOf(g, i);
      const offsets = y & 1 ? ODD_ROW_OFFSETS : EVEN_ROW_OFFSETS;
      return offsets
        .map(([dx, dy]) => [x + dx, y + dy])
        .filter(([c, r]) => inGrid(g, c, r))
        .map(([c, r]) => indexOf(g, c, r));
    });
    neighborCache.set(key, table);
  }
  return table;
}

/** Neighbours of one tile. */
export const neighbors = (g: GridSize, i: TileIndex): TileIndex[] => neighborTable(g)[i];

const withinCache = new Map<string, TileIndex[][]>();

/**
 * All tiles within `radius` steps of `center`, including itself, in tile order.
 * Cached per grid size, radius and centre; callers must not change the returned array.
 */
export function tilesWithin(g: GridSize, center: TileIndex, radius: number): TileIndex[] {
  const key = `${g.cols}x${g.rows}:${radius}`;
  let table = withinCache.get(key);
  if (!table) withinCache.set(key, (table = []));
  let out = table[center];
  if (!out) {
    // Breadth-first over the neighbour table: touches only the tiles in reach.
    const seen = new Set([center]);
    let frontier = [center];
    for (let step = 0; step < radius; step++) {
      const next: TileIndex[] = [];
      for (const i of frontier) {
        for (const j of neighbors(g, i)) {
          if (seen.has(j)) continue;
          seen.add(j);
          next.push(j);
        }
      }
      frontier = next;
    }
    out = table[center] = [...seen].sort((x, y) => x - y);
  }
  return out;
}
