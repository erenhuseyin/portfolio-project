// Random map generation: smoothed noise, small specks sunk, capitals on land big enough to grow.
// The map type (data/map-types.json) shapes the noise: many islands, one continent, or land with lakes.
import { CITY_NAMES } from './content';
import { colOf, hexDistance, neighbors, rowOf, tileCount, type GridSize } from './hex';
import { nextFloat, randomInt, shuffle, type RandomSource } from './random';
import { MAP_SIZES, MAP_TYPES, MIN_CAPITAL_SPACING, MIN_CITY_SPACING, RUINS_PER_PLAYER, type MapTypeRules } from './rules';
import type { CampaignMap } from './data/maps/types';
import type { City, Terrain, Tile, TileIndex } from './types';

export interface GeneratedMap extends GridSize {
  tiles: Tile[];
  cities: City[];
  /** Capital tile of each player, in player order. */
  capitals: TileIndex[];
}

const MIN_ISLAND = 5;
const MIN_CAPITAL_ISLAND = 12;
/** Tiles on the first 9 x 15 map, where 6 villages plus 2 per player felt right; counts scale from it. */
const BASE_AREA = 9 * 15;

function landMasses(g: GridSize, tiles: Tile[]): TileIndex[][] {
  const SIZE = tileCount(g);
  const seen = new Array(SIZE).fill(false);
  const masses: TileIndex[][] = [];
  for (let i = 0; i < SIZE; i++) {
    if (tiles[i].terrain === 'sea' || seen[i]) continue;
    const stack = [i];
    const mass: TileIndex[] = [];
    seen[i] = true;
    while (stack.length) {
      const k = stack.pop()!;
      mass.push(k);
      for (const j of neighbors(g, k)) {
        if (tiles[j].terrain !== 'sea' && !seen[j]) {
          seen[j] = true;
          stack.push(j);
        }
      }
    }
    masses.push(mass);
  }
  return masses;
}

export function generateMap(
  rand: RandomSource,
  playerCount: number,
  g: GridSize = MAP_SIZES.small,
  type: MapTypeRules = MAP_TYPES.archipelago,
): GeneratedMap {
  const SIZE = tileCount(g);
  const minLand = Math.round(SIZE * type.minLandShare);
  for (let attempt = 0; attempt < 200; attempt++) {
    // Smoothed noise with the edges pushed down so the board is ringed by sea.
    let noise = Array.from({ length: SIZE }, () => nextFloat(rand));
    for (let pass = 0; pass < type.smoothing; pass++) {
      const prev = noise;
      noise = prev.map((v, i) => (v * 2 + neighbors(g, i).reduce((s, j) => s + prev[j], 0)) / (2 + neighbors(g, i).length));
    }
    const [edge0, edge1, inner] = type.edge;
    noise = noise.map((v, i) => {
      const x = colOf(g, i);
      const y = rowOf(g, i);
      const edge = Math.min(x, g.cols - 1 - x, y, g.rows - 1 - y);
      let n = v + (edge === 0 ? edge0 : edge === 1 ? edge1 : inner);
      if (type.centre) {
        // 0 in the middle, 1 at the corners.
        const dx = (x - (g.cols - 1) / 2) / (g.cols / 2);
        const dy = (y - (g.rows - 1) / 2) / (g.rows / 2);
        n -= type.centre * Math.min(1, Math.hypot(dx, dy) / Math.SQRT2);
      }
      return n;
    });
    const threshold = [...noise].sort((a, b) => a - b)[Math.floor(SIZE * type.seaShare)];
    const tiles: Tile[] = noise.map((v) => ({ terrain: v < threshold ? 'sea' : 'plain', resource: null, building: null, ruin: false, city: null }));

    // Keep land masses of MIN_ISLAND+ tiles (or only the largest one); prefer maps with at least two islands.
    let islands = landMasses(g, tiles).filter((m) => m.length >= MIN_ISLAND);
    if (type.landMasses === 'one') islands = islands.sort((a, b) => b.length - a.length).slice(0, 1);
    const land = new Set(islands.flat());
    tiles.forEach((t, i) => {
      if (!land.has(i)) t.terrain = 'sea';
    });
    if (land.size < minLand || (type.landMasses === 'many' && islands.length < 2 && attempt < 60)) continue;
    for (const i of land) {
      const r = nextFloat(rand);
      tiles[i].terrain = r < 0.13 ? 'mountain' : r < 0.42 ? 'forest' : 'plain';
    }

    // Capitals spread as far apart as possible, only on islands big enough to grow.
    const capitalSpots = islands.filter((m) => m.length >= MIN_CAPITAL_ISLAND).flat();
    if (!capitalSpots.length) continue;
    const capitals = [capitalSpots[randomInt(rand, capitalSpots.length)]];
    while (capitals.length < playerCount) {
      let best = -1;
      let bestScore = -1;
      for (const i of capitalSpots) {
        const score = Math.min(...capitals.map((c) => hexDistance(g, c, i))) + nextFloat(rand) * 0.5;
        if (score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      capitals.push(best);
    }
    if (playerCount > 1) {
      const closest = Math.min(...capitals.flatMap((a, k) => capitals.filter((_, m) => m !== k).map((b) => hexDistance(g, a, b))));
      if (closest < MIN_CAPITAL_SPACING) continue;
    }

    const cities: City[] = [];
    capitals.forEach((i, p) => {
      tiles[i].terrain = 'plain';
      for (const j of neighbors(g, i)) if (tiles[j].terrain === 'mountain') tiles[j].terrain = 'forest';
      cities.push({ tile: i, owner: p, level: 1, food: 0, labor: 0, capital: true, name: '', specialty: null });
    });
    // On the small map: 6 villages plus 2 per player. Bigger maps get more in proportion to their area.
    const maxCities = Math.round((6 + 2 * playerCount) * Math.max(1, SIZE / BASE_AREA));
    for (const i of shuffle(rand, [...land])) {
      if (cities.length >= maxCities) break;
      if (cities.every((c) => hexDistance(g, c.tile, i) >= MIN_CITY_SPACING)) {
        if (tiles[i].terrain === 'mountain') tiles[i].terrain = 'plain';
        cities.push({ tile: i, owner: -1, level: 0, food: 0, labor: 0, capital: false, name: '', specialty: null });
      }
    }
    if (cities.length < 4 + playerCount) continue;
    const names = shuffle(rand, [...CITY_NAMES]);
    cities.forEach((c, k) => {
      c.name = names[k % names.length];
      tiles[c.tile].city = k;
    });

    scatterResources(rand, g, tiles, cities);
    placeRuins(rand, g, tiles, cities, RUINS_PER_PLAYER * playerCount);
    return { ...g, tiles, cities, capitals };
  }
  throw new Error('Could not generate a map');
}

/** Seeded fruit, game and fish; every capital gets at least two fruit tiles so the first harvests need no tech. */
/**
 * Ruins on empty land, away from capitals (3+ tiles) and other villages (2+), and apart from each
 * other. Placed after resources so a seed keeps the same terrain and resources as before ruins.
 */
function placeRuins(rand: RandomSource, g: GridSize, tiles: Tile[], cities: City[], count: number) {
  const placed: TileIndex[] = [];
  for (const i of shuffle(rand, Array.from({ length: tileCount(g) }, (_, k) => k))) {
    if (placed.length >= count) break;
    const t = tiles[i];
    if (t.terrain === 'sea' || t.city !== null || t.resource) continue;
    if (cities.some((c) => hexDistance(g, c.tile, i) < (c.capital ? 3 : 2))) continue;
    if (placed.some((j) => hexDistance(g, j, i) < 3)) continue;
    t.ruin = true;
    placed.push(i);
  }
}

function scatterResources(rand: RandomSource, g: GridSize, tiles: Tile[], cities: City[]) {
  for (let i = 0; i < tileCount(g); i++) {
    const t = tiles[i];
    if (t.city !== null) continue;
    if (t.terrain === 'plain' && nextFloat(rand) < 0.24) t.resource = 'fruit';
    else if (t.terrain === 'forest' && nextFloat(rand) < 0.32) t.resource = 'game';
    else if (t.terrain === 'sea' && neighbors(g, i).some((j) => tiles[j].terrain !== 'sea') && nextFloat(rand) < 0.3) t.resource = 'fish';
  }
  for (const c of cities.filter((city) => city.capital)) {
    let fruit = neighbors(g, c.tile).filter((j) => tiles[j].resource === 'fruit').length;
    for (const j of shuffle(rand, [...neighbors(g, c.tile)])) {
      if (fruit >= 2) break;
      const t = tiles[j];
      if (t.resource || t.city !== null) continue;
      if (t.terrain === 'plain' || t.terrain === 'forest') {
        t.terrain = 'plain';
        t.resource = 'fruit';
        fruit++;
      }
    }
  }
}

const TERRAIN_CHARS: Record<string, Terrain> = { '~': 'sea', '.': 'plain', f: 'forest', '^': 'mountain' };

/**
 * Turns a hand-drawn map into tiles and cities. Terrain and villages are fixed; resources are seeded.
 * `civs` are the players in order; each starts from its historical capital.
 */
export function buildCampaignMap(rand: RandomSource, map: CampaignMap, civs: string[]): GeneratedMap {
  const g: GridSize = { cols: map.terrain[0].length, rows: map.terrain.length };
  const tiles: Tile[] = map.terrain.flatMap((line, row) => {
    if (line.length !== g.cols) throw new Error(`Map row ${row} has ${line.length} columns, expected ${g.cols}`);
    return [...line].map((ch): Tile => {
      const terrain = TERRAIN_CHARS[ch];
      if (!terrain) throw new Error(`Unknown terrain '${ch}' in map row ${row}`);
      return { terrain, resource: null, building: null, ruin: false, city: null };
    });
  });
  const cities: City[] = map.cities.map(({ name, col, row }) => ({ tile: row * g.cols + col, owner: -1, level: 0, food: 0, labor: 0, capital: false, name, specialty: null }));
  const capitals = civs.map((civ, p) => {
    const k = cities.findIndex((c) => c.name === map.capitals[civ]);
    if (k < 0) throw new Error(`No capital for civ '${civ}'`);
    Object.assign(cities[k], { owner: p, level: 1, capital: true });
    return cities[k].tile;
  });
  cities.forEach((c, k) => (tiles[c.tile].city = k));
  scatterResources(rand, g, tiles, cities);
  placeRuins(rand, g, tiles, cities, RUINS_PER_PLAYER * civs.length);
  return { ...g, tiles, cities, capitals };
}
