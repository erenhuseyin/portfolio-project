// City economy: food and labour stored per city, buildings on territory tiles, growth by food,
// and the market that turns overflowing storage into gold. Numbers live in data/economy.json and
// data/buildings.json.
import type { GameEvent } from './events';
import { BUILDINGS, ECONOMY, MAX_CITY_LEVEL, SPECIALTIES, SPECIALTY_LEVEL, type BuildingStats } from './rules';
import { besieged, cityIncome, hasTech, isSea, isShore, refreshDerived, playerBonus } from './queries';
import { neighbors } from './hex';
import type { BuildingType, City, GameState, PlayerIndex, Specialty, TileIndex } from './types';

/** Food needed to grow from the city's level to the next, or Infinity at the top level. */
export const foodToGrow = (c: City) => (c.level >= MAX_CITY_LEVEL || c.level < 1 ? Infinity : ECONOMY.growth[c.level - 1]);

/** Tiles in a city's territory, its own tile included. */
export function cityTiles(s: GameState, cityIndex: number): TileIndex[] {
  const out: TileIndex[] = [];
  for (let i = 0; i < s.territoryCity.length; i++) if (s.territoryCity[i] === cityIndex) out.push(i);
  return out;
}

/** How much food and labour the city can hold. */
export function storageCap(s: GameState, cityIndex: number): number {
  const c = s.cities[cityIndex];
  let cap = ECONOMY.storageBase + ECONOMY.storagePerLevel * c.level + playerBonus(s, c.owner, 'storage');
  for (const i of cityTiles(s, cityIndex)) {
    const b = s.tiles[i].building;
    if (b) cap += BUILDINGS[b].storage ?? 0;
  }
  return cap;
}

export interface CityYield {
  food: number;
  labor: number;
  /** Gold from buildings only; the city's own gold is cityIncome. */
  gold: number;
  /** Buildings that stand idle this turn: no worker left to staff them, or not enough labour to run them. */
  idle: TileIndex[];
  unstaffed: TileIndex[];
}

/** How many producing buildings a city can staff (Law Code adds one). Buildings that only store (granary) need no one. */
export const cityWorkers = (s: GameState, cityIndex: number) => {
  const c = s.cities[cityIndex];
  return c.level + ECONOMY.extraWorkers + playerBonus(s, c.owner, 'workers');
};

/** Labour a city makes by itself each turn: a base, its level and Guilds. */
export function cityLabor(s: GameState, cityIndex: number): number {
  const c = s.cities[cityIndex];
  return ECONOMY.cityLaborBase + ECONOMY.cityLaborPerLevel * c.level + playerBonus(s, c.owner, 'cityLabor');
}

/** A farm, or a building that stands over one (a windmill). */
export const isFarm = (b: BuildingType) => b === 'farm' || BUILDINGS[b].on === 'farm';

/** Food a working building of this type adds for the city, technologies and harbour included. */
function buildingFood(s: GameState, c: City, b: BuildingType): number {
  let food = BUILDINGS[b].yield.food ?? 0;
  if (isFarm(b)) food += playerBonus(s, c.owner, 'farmFood');
  if (b === 'fishery') food += playerBonus(s, c.owner, 'fisheryFood') + (c.specialty === 'harbor' ? (SPECIALTIES.harbor.fisheryFood ?? 0) : 0);
  return food;
}

/** A city's own gold per turn: its level, capital, Banking and a bazaar (buildings not included). */
export function cityGoldOf(s: GameState, cityIndex: number): number {
  const c = s.cities[cityIndex];
  if (c.owner < 0) return 0;
  return cityIncome(c) + playerBonus(s, c.owner, 'cityGold') + (c.specialty === 'bazaar' ? (SPECIALTIES.bazaar.gold ?? 0) : 0);
}

/** Gold per unit of surplus at this city's market: Trade adds to it, a bazaar multiplies it. */
export function marketRate(s: GameState, cityIndex: number): number {
  const c = s.cities[cityIndex];
  const rate = ECONOMY.marketRate + playerBonus(s, c.owner, 'marketRate');
  return c.specialty === 'bazaar' ? rate * (SPECIALTIES.bazaar.marketRateFactor ?? 1) : rate;
}
/** Producing buildings take a worker; storage and the buildings marked `noWorker` run on their own. */
export const needsWorker = (b: BuildingType) => !BUILDINGS[b].noWorker && Object.keys(BUILDINGS[b].yield).length > 0;

/**
 * What a city makes in a turn. The city's own food and labour come first; then buildings run in tile
 * order while the city has workers to staff them and, for those that cost labour, while the stored
 * labour plus this turn's labour can pay for them.
 */
export function cityYield(s: GameState, cityIndex: number): CityYield {
  const c = s.cities[cityIndex];
  const out: CityYield = {
    food: ECONOMY.cityFood + (c.capital ? ECONOMY.capitalFood : 0),
    labor: cityLabor(s, cityIndex),
    gold: 0,
    idle: [],
    unstaffed: [],
  };
  const tiles = cityTiles(s, cityIndex);
  // Buildings that need no worker always run (a quarter's labour is there for the others to use).
  for (const i of tiles) {
    const b = s.tiles[i].building;
    if (!b || needsWorker(b)) continue;
    const y = BUILDINGS[b].yield;
    out.food += y.food ?? 0;
    out.labor += y.labor ?? 0;
    out.gold += y.gold ?? 0;
  }
  let available = c.labor + out.labor;
  let workers = cityWorkers(s, cityIndex);
  for (const i of tiles) {
    const b = s.tiles[i].building;
    if (!b || !needsWorker(b)) continue;
    if (workers === 0) {
      out.unstaffed.push(i);
      continue;
    }
    const y = BUILDINGS[b].yield;
    const cost = Math.max(0, -(y.labor ?? 0));
    if (cost > available) {
      out.idle.push(i);
      continue;
    }
    available -= cost;
    workers--;
    out.food += buildingFood(s, c, b);
    out.labor += y.labor ?? 0;
    out.gold += (y.gold ?? 0) + (b === 'mine' ? playerBonus(s, c.owner, 'mineGold') : 0);
  }
  return out;
}

/** Gold a player's buildings bring in a turn (all cities together). */
export function buildingIncome(s: GameState, p: PlayerIndex): number {
  return s.cities.reduce((sum, c, k) => sum + (c.owner === p ? cityYield(s, k).gold : 0), 0);
}

/** Adds food to a city and levels it up as far as the food goes. */
export function feedCity(s: GameState, cityIndex: number, food: number): GameEvent[] {
  const c = s.cities[cityIndex];
  const events: GameEvent[] = [];
  c.food += food;
  let grew = false;
  while (c.food >= foodToGrow(c)) {
    c.food -= foodToGrow(c);
    c.level++;
    grew = true;
    events.push({ type: 'cityGrew', tile: c.tile, owner: c.owner, cityIndex, level: c.level });
  }
  // A wider city claims more land.
  if (grew) refreshDerived(s);
  return events;
}

/**
 * A city's turn: it makes food and labour (none under siege), grows, and sells what its storage cannot hold.
 * Returns the gold its buildings and the market earned, and what happened.
 */
export function runCityTurn(s: GameState, cityIndex: number): { gold: number; events: GameEvent[] } {
  const c = s.cities[cityIndex];
  const y = cityYield(s, cityIndex);
  // A besieged city still pays its gold, but no food or labour gets in.
  const cut = besieged(s, cityIndex);
  const events = cut ? [] : feedCity(s, cityIndex, y.food);
  if (!cut) c.labor += y.labor;
  // Storage: food short of the next level is kept; what is over the cap, and all food at the top level, is sold.
  const cap = storageCap(s, cityIndex);
  const foodCap = c.level >= MAX_CITY_LEVEL ? cap : Math.max(cap, foodToGrow(c) - 1);
  const surplus = Math.max(0, c.food - foodCap) + Math.max(0, c.labor - cap);
  c.food = Math.min(c.food, foodCap);
  c.labor = Math.min(c.labor, cap);
  const sold = Math.floor(surplus * marketRate(s, cityIndex));
  if (sold > 0) events.push({ type: 'sold', tile: c.tile, owner: c.owner, cityIndex, gold: sold });
  return { gold: y.gold + sold, events };
}

/** Why a building cannot go up on a tile, or null when it can. */
export type BuildProblem = 'notYours' | 'terrain' | 'occupied' | 'tech' | 'perCity' | 'gold' | 'labor';

export function buildProblem(s: GameState, p: PlayerIndex, tile: TileIndex, type: BuildingType): BuildProblem | null {
  const t = s.tiles[tile];
  const B: BuildingStats = BUILDINGS[type];
  const k = s.territoryCity[tile];
  if (s.territory[tile] !== p || k < 0) return 'notYours';
  if (!B.terrain.includes(t.terrain) || (B.shore && !isShore(s, tile)) || (B.resource && t.resource !== B.resource)) return 'terrain';
  // A building that stands over another (a windmill over a farm) suits only a tile that has it.
  if (B.on ? t.building !== B.on : t.city !== null || t.building) return B.on ? 'terrain' : 'occupied';
  if (!hasTech(s, p, B.tech)) return 'tech';
  if (B.perCity && cityTiles(s, k).filter((i) => s.tiles[i].building === type).length >= B.perCity) return 'perCity';
  if (s.players[p].gold < B.cost.gold) return 'gold';
  if (s.cities[k].labor < B.cost.labor) return 'labor';
  return null;
}

export const canBuild = (s: GameState, p: PlayerIndex, tile: TileIndex, type: BuildingType) => buildProblem(s, p, tile, type) === null;

/** Puts up a building (over the one it needs, if any). A resource on the tile is cleared away. */
export function build(s: GameState, p: PlayerIndex, tile: TileIndex, type: BuildingType): GameEvent[] {
  if (!canBuild(s, p, tile, type)) return [];
  const B = BUILDINGS[type];
  const cityIndex = s.territoryCity[tile];
  s.players[p].gold -= B.cost.gold;
  s.cities[cityIndex].labor -= B.cost.labor;
  s.tiles[tile].building = type;
  s.tiles[tile].resource = null;
  return [{ type: 'built', tile, owner: p, building: type, cityIndex }];
}

/** Whether a player may tear down the building on a tile: it must stand in their own land. */
export const canDemolish = (s: GameState, p: PlayerIndex, tile: TileIndex) =>
  !!s.tiles[tile]?.building && s.territory[tile] === p && s.territoryCity[tile] >= 0;

/**
 * Tears a building down. Nothing is refunded and a resource it cleared does not come back.
 * One that stands over another (a windmill over a farm) leaves that one behind.
 */
export function demolish(s: GameState, p: PlayerIndex, tile: TileIndex): GameEvent[] {
  if (!canDemolish(s, p, tile)) return [];
  const building = s.tiles[tile].building!;
  s.tiles[tile].building = BUILDINGS[building].on ?? null;
  return [{ type: 'demolished', tile, owner: p, building, cityIndex: s.territoryCity[tile] }];
}

/** Gold the cities themselves bring a player each turn, before buildings and the market. */
export const cityGold = (s: GameState, p: PlayerIndex) => s.cities.reduce((sum, c, k) => sum + (c.owner === p ? cityGoldOf(s, k) : 0), 0);

/** A player's expected gold per turn: its cities and its working buildings (market sales not included). */
export const income = (s: GameState, p: PlayerIndex) => cityGold(s, p) + buildingIncome(s, p);

/** Why a city cannot take a specialty, or null when it can. */
export type SpecialtyProblem = 'notYours' | 'chosen' | 'level' | 'tech' | 'coastal';

export function specialtyProblem(s: GameState, p: PlayerIndex, cityIndex: number, sp: Specialty): SpecialtyProblem | null {
  const c = s.cities[cityIndex];
  const S = SPECIALTIES[sp];
  if (!c || c.owner !== p) return 'notYours';
  if (c.specialty) return 'chosen';
  if (c.level < SPECIALTY_LEVEL) return 'level';
  if (!hasTech(s, p, S.tech)) return 'tech';
  if (S.coastal && !neighbors(s, c.tile).some((j) => isSea(s, j))) return 'coastal';
  return null;
}

/** Gives a city its permanent specialty. */
export function chooseSpecialty(s: GameState, p: PlayerIndex, cityIndex: number, sp: Specialty): GameEvent[] {
  if (specialtyProblem(s, p, cityIndex, sp)) return [];
  const c = s.cities[cityIndex];
  c.specialty = sp;
  return [{ type: 'specialized', tile: c.tile, owner: p, cityIndex, specialty: sp }];
}
