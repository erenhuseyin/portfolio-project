// Read-only questions about the game state: rules, movement, combat ranges, visibility.
import { CIV_COLORS, NEUTRAL_COLOR, PLAYER_COLORS } from './content';
import { hexDistance, neighbors, tileCount, tilesWithin } from './hex';
import { BOATS, CIV_UNITS, CIVS, DIFFICULTIES, PERSONALITY_ORDER, SIEGE_UNITS, ERAS, eraOfCiv, ECONOMY, RESOURCES, SPECIALTIES, TECH_COST_PER_CITY, TECHS, UNIT_TYPES, VETERAN_HP, UNIT_ORDER, VISION_RANGE, WIDE_TERRITORY_LEVEL, type CivBonus, type CivStats, type UnitStats } from './rules';
import type { BaseUnitType, City, UnitLook, GameState, Personality, PlayerIndex, Specialty, TechId, TileIndex, Treaty, Unit, UnitType } from './types';

/** Seat 0, always played by a human (in same-device play further seats may be too). */
export const HUMAN: PlayerIndex = 0;

/** Whether a seat is played by a person at the device. Neutral (-1) is not. */
export const isHuman = (s: Pick<GameState, 'players'>, p: PlayerIndex) => p >= 0 && !!s.players[p] && !s.players[p].ai;
/** Seats played by people. */
export const humanSeats = (s: Pick<GameState, 'players'>) => s.players.flatMap((p, k) => (p.ai ? [] : [k]));

export const unitAt = (s: GameState, i: TileIndex) => s.units.find((u) => u.tile === i);
export const unitById = (s: GameState, id: number) => s.units.find((u) => u.id === id);
export const cityAt = (s: GameState, i: TileIndex): City | null => {
  const k = s.tiles[i].city;
  return k === null ? null : s.cities[k];
};
export const difficultyRules = (s: GameState) => DIFFICULTIES[s.difficulty];

/** A player's colour: its civ's own colour in a campaign, otherwise the colour of its seat. -1 is neutral. */
export function playerColor(s: Pick<GameState, 'players'>, p: PlayerIndex): string {
  if (p < 0) return NEUTRAL_COLOR;
  const civ = s.players[p]?.civ;
  return (civ && CIV_COLORS[civ]) || PLAYER_COLORS[p] || NEUTRAL_COLOR;
}

/** Which of the flag shapes a player flies: fixed per civ (its place in its era's civ list), else its seat. */
export function playerEmblem(s: Pick<GameState, 'players'>, p: PlayerIndex): number {
  const civ = s.players[p]?.civ;
  const era = civ ? eraOfCiv(civ) : null;
  return era ? ERAS[era].civs.indexOf(civ!) : p;
}

/**
 * The figure that draws a unit. A civ's unique unit looks like the unit it replaces; the era may give
 * either another figure (chariots for horsemen in the Bronze Age).
 */
export function unitLook(s: Pick<GameState, 'era'>, type: UnitType): UnitLook {
  const base = (UNIT_TYPES[type].replaces ?? type) as BaseUnitType;
  const looks = ERAS[s.era]?.looks ?? {};
  return looks[type] ?? looks[base] ?? base;
}

/** The civilization a player leads, or null (a quick game without civs, or neutral). */
export function civOf(s: Pick<GameState, 'players'>, p: PlayerIndex): CivStats | null {
  const civ = p >= 0 ? s.players[p]?.civ : null;
  return (civ && CIVS[civ]) || null;
}

export const isSea = (s: GameState, i: TileIndex) => s.tiles[i].terrain === 'sea';
/** Sea tiles next to land. Sailing reaches these; open sea needs Navigation. */
export const isShore = (s: GameState, i: TileIndex) => isSea(s, i) && neighbors(s, i).some((j) => !isSea(s, j));
export const isAtSea = (s: GameState, u: Unit) => isSea(s, u.tile);
export const isVisible = (s: GameState, i: TileIndex) => s.visible[i] === 1;

export const hasTech = (s: GameState, p: PlayerIndex, tech: TechId | null) => !tech || (p >= 0 && !!s.players[p].techs[tech]);

/** A city's own gold per turn (buildings come on top, see economy.ts). */
export const cityIncome = (c: City) => (c.level < 1 ? 0 : ECONOMY.cityGold[Math.min(c.level, ECONOMY.cityGold.length) - 1]) + (c.capital ? ECONOMY.capitalGold : 0);
export const cityUnitCap = (c: City) => c.level + 1;
export const homeUnitCount = (s: GameState, cityIndex: number) => s.units.filter((u) => u.home === cityIndex).length;

/** A passive bonus: the player's civ bonus plus the sum over every technology it knows. */
export function playerBonus(s: GameState, p: PlayerIndex, key: keyof CivBonus): number {
  if (p < 0) return 0;
  let sum = civOf(s, p)?.bonus[key] ?? 0;
  for (const id in s.players[p].techs) sum += (TECHS[id as TechId].bonus as CivBonus | undefined)?.[key] ?? 0;
  return sum;
}

/** Cities of the player that have a specialty. */
export const specialtyCount = (s: GameState, p: PlayerIndex, sp: Specialty) => s.cities.filter((c) => c.owner === p && c.specialty === sp).length;

/**
 * Gold a technology costs: its base cost, plus TECH_COST_PER_CITY of it for each city beyond the
 * first, less Philosophy and madrasas, never under half the base cost.
 */
export function techCost(s: GameState, p: PlayerIndex, tech: TechId): number {
  const base = TECHS[tech].baseCost;
  const cities = s.cities.filter((c) => c.owner === p).length;
  const discount = playerBonus(s, p, 'techDiscount') + specialtyCount(s, p, 'madrasa') * (SPECIALTIES.madrasa.techDiscount ?? 0);
  return Math.max(Math.ceil(base / 2), Math.round(base * (1 + TECH_COST_PER_CITY * Math.max(0, cities - 1))) - discount);
}
export const techAvailable = (s: GameState, p: PlayerIndex, tech: TechId) =>
  !s.players[p].techs[tech] && TECHS[tech].requires.every((r) => !!s.players[p].techs[r]);

/**
 * Whether the player's civ fields this unit type: a civ's unique unit only for that civ, and a base
 * unit not for the civ whose unique unit replaces it.
 */
export function unitAllowed(s: Pick<GameState, 'players'>, p: PlayerIndex, type: UnitType): boolean {
  const T = UNIT_TYPES[type];
  const civ = s.players[p]?.civ ?? null;
  if (T.civ) return T.civ === civ;
  const own = civ ? CIV_UNITS[civ] : undefined;
  return !own || UNIT_TYPES[own].replaces !== type;
}

/** The unit types the player can train once it has their technology, in display order. */
export const playerUnitTypes = (s: Pick<GameState, 'players'>, p: PlayerIndex) => UNIT_ORDER.filter((t) => unitAllowed(s, p, t));

/** Gold a unit costs this player (mounted units are cheaper for Dulkadiroğulları). */
export function unitCost(s: GameState, p: PlayerIndex, type: UnitType): number {
  const T = UNIT_TYPES[type];
  const off = T.mounted ? playerBonus(s, p, 'mountedDiscount') : 0;
  return Math.max(1, Math.round(T.cost * (1 - off)));
}

/** A unit's full health: more for a veteran. */
export const maxHp = (u: Pick<Unit, 'type' | 'veteran'>) => UNIT_TYPES[u.type].hp + (u.veteran ? VETERAN_HP : 0);

/** The treaty between two players, or null when they are at war. */
export function treatyBetween(s: Pick<GameState, 'diplomacy'>, a: PlayerIndex, b: PlayerIndex): Treaty | null {
  if (a < 0 || b < 0 || a === b) return null;
  return s.diplomacy.treaties.find((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a)) ?? null;
}
export const allied = (s: Pick<GameState, 'diplomacy'>, a: PlayerIndex, b: PlayerIndex) => treatyBetween(s, a, b)?.kind === 'alliance';

/**
 * Whether `p` may not fight `target`: a truce or an alliance between them, or, in Kolay mode, the first
 * turns in which computer players leave the humans alone.
 */
export const atPeace = (s: GameState, p: PlayerIndex, target: PlayerIndex) =>
  !!treatyBetween(s, p, target) || (!isHuman(s, p) && isHuman(s, target) && s.turn <= difficultyRules(s).peaceTurns);

/** Whether a player's units and cities light up the viewer's map: the viewer's own, and its allies'. */
export const sharesVision = (s: GameState, p: PlayerIndex) => p === s.viewer || allied(s, p, s.viewer);

/** How a computer player leans: its civ's personality, or by seat when it has no civ. */
export function personalityOf(s: Pick<GameState, 'players'>, p: PlayerIndex): Personality {
  return civOf(s, p)?.personality ?? PERSONALITY_ORDER[p % PERSONALITY_ORDER.length];
}

/**
 * Whether a city is under siege: at least SIEGE_UNITS units of players at war with its owner stand
 * next to it. Neutral villages are never besieged.
 */
export function besieged(s: GameState, cityIndex: number): boolean {
  const c = s.cities[cityIndex];
  if (c.owner < 0) return false;
  let n = 0;
  for (const j of neighbors(s, c.tile)) {
    const u = unitAt(s, j);
    if (u && u.owner >= 0 && u.owner !== c.owner && !atPeace(s, u.owner, c.owner) && ++n >= SIEGE_UNITS) return true;
  }
  return false;
}

/** Effective stats: a unit at sea uses its boat's stats. `landType` is set when it is on a boat. */
export type EffectiveStats = UnitStats & { boat: 'raft' | 'galley' | null };
export function stats(s: GameState, u: Unit): EffectiveStats {
  const base = { ...UNIT_TYPES[u.type], hp: maxHp(u) };
  if (!isAtSea(s, u)) return { ...base, boat: null };
  const boat = hasTech(s, u.owner, 'navigation') ? 'galley' : 'raft';
  const own = boat === 'galley' ? civOf(s, u.owner)?.galley : undefined;
  return { ...base, ...(own ?? BOATS[boat]), boat };
}

export function defenseBonus(s: GameState, u: Unit): number {
  const c = cityAt(s, u.tile);
  if (c && c.owner === u.owner) return hasTech(s, u.owner, 'walls') ? 2 + playerBonus(s, u.owner, 'wallDefense') : 1.5;
  const t = s.tiles[u.tile].terrain;
  const rough = t === 'mountain' ? 1.5 : t === 'forest' ? 1.2 : 1;
  // Karamanoğulları fight better in rough country.
  return rough > 1 ? rough * (1 + playerBonus(s, u.owner, 'roughDefense')) : rough;
}

export function canTrain(s: GameState, p: PlayerIndex, cityIndex: number, type: UnitType): boolean {
  const c = s.cities[cityIndex];
  const T = UNIT_TYPES[type];
  return (
    c.owner === p &&
    unitAllowed(s, p, type) &&
    hasTech(s, p, T.tech) &&
    s.players[p].gold >= unitCost(s, p, type) &&
    homeUnitCount(s, cityIndex) < cityUnitCap(c) &&
    !unitAt(s, c.tile)
  );
}

export function canEnter(s: GameState, u: Unit, i: TileIndex): boolean {
  const t = s.tiles[i].terrain;
  if (t === 'sea') return hasTech(s, u.owner, 'sailing') && (isShore(s, i) || hasTech(s, u.owner, 'navigation'));
  if (t === 'mountain' && UNIT_TYPES[u.type].mounted) return false;
  return true;
}

const nextToEnemy = (s: GameState, u: Unit, i: TileIndex) =>
  neighbors(s, i).some((j) => {
    const e = unitAt(s, j);
    return !!e && e.owner !== u.owner;
  });

/**
 * Tiles the unit can move to this turn, mapped to the movement left when it gets there.
 * Forest, mountain, enemy contact, embarking and landing all end the move.
 */
export function reachableTiles(s: GameState, u: Unit): Map<TileIndex, number> {
  const out = new Map<TileIndex, number>();
  if (u.moved) return out;
  const left = new Array(tileCount(s)).fill(-1);
  left[u.tile] = stats(s, u).movement;
  const queue = [u.tile];
  while (queue.length) {
    const c = queue.shift()!;
    if (left[c] < 1) continue;
    for (const n of neighbors(s, c)) {
      if (!canEnter(s, u, n) || unitAt(s, n)) continue;
      let r = left[c] - 1;
      const t = s.tiles[n].terrain;
      if (t === 'forest' || t === 'mountain') r = 0;
      if (nextToEnemy(s, u, n)) r = 0;
      if (isSea(s, c) !== isSea(s, n)) r = 0;
      if (r > left[n]) {
        left[n] = r;
        out.set(n, r);
        queue.push(n);
      }
    }
  }
  return out;
}

/** Steps from `from` to every tile using terrain the unit may enter (ignores other units). */
export function pathDistances(s: GameState, u: Unit, from: TileIndex): number[] {
  const d = new Array(tileCount(s)).fill(Infinity);
  d[from] = 0;
  const queue = [from];
  while (queue.length) {
    const c = queue.shift()!;
    for (const n of neighbors(s, c)) {
      if (d[n] !== Infinity || !canEnter(s, u, n)) continue;
      d[n] = d[c] + 1;
      queue.push(n);
    }
  }
  return d;
}

export interface CombatForecast {
  /** Damage the attack deals. */
  damage: number;
  /** Damage the defender strikes back with; 0 when it dies or the attacker is out of its range. */
  retaliation: number;
  /** The defender dies. */
  kills: boolean;
  /** The attacker dies from the retaliation. */
  dies: boolean;
}

/**
 * The exact outcome of `attacker` attacking the unit on `target` (combat has no randomness).
 * Damage scales with the attacker's share of total strength; a defender that survives and has
 * the attacker in range strikes back. attackUnit applies this, the attack preview shows it.
 */
/** Whether a unit type wears heavy armour: its own flag, or that of the unit it replaces. */
export const isArmored = (t: UnitType) => !!(UNIT_TYPES[t].armored ?? (UNIT_TYPES[t].replaces && UNIT_TYPES[UNIT_TYPES[t].replaces!].armored));

export function combatForecast(s: GameState, attacker: Unit, target: TileIndex): CombatForecast | null {
  const defender = unitAt(s, target);
  if (!defender) return null;
  const A = stats(s, attacker);
  const D = stats(s, defender);
  const attackForce = (A.attack * attacker.hp) / A.hp;
  // Siege engines batter down walls: a defender in a city loses its city bonus against them.
  const inCity = cityAt(s, defender.tile)?.owner === defender.owner;
  const bonus = A.siege && inCity ? 1 : defenseBonus(s, defender);
  const defenseForce = ((D.defense * defender.hp) / D.hp) * bonus;
  const total = attackForce + defenseForce;
  // Horse archers' arrows glance off heavy armour.
  const armour = isArmored(defender.type) ? (A.vsArmor ?? 1) : 1;
  const damage = Math.max(1, Math.round(((5 * A.attack * attackForce) / total) * armour));
  const kills = damage >= defender.hp;
  const inRange = hexDistance(s, attacker.tile, target) <= D.range;
  const retaliation = kills || !inRange ? 0 : Math.round((3 * D.defense * defenseForce) / total);
  return { damage, retaliation, kills, dies: retaliation >= attacker.hp };
}

/** Enemy tiles the unit can attack from `from`. A human only targets what they can see. */
export function attackTargets(s: GameState, u: Unit, from: TileIndex = u.tile): Set<TileIndex> {
  const out = new Set<TileIndex>();
  if (u.attacked) return out;
  const range = stats(s, u).range;
  for (const e of s.units) {
    if (e.owner === u.owner || hexDistance(s, from, e.tile) > range) continue;
    if (u.owner === s.viewer && !isVisible(s, e.tile)) continue;
    if (atPeace(s, u.owner, e.owner)) continue;
    out.add(e.tile);
  }
  return out;
}

/** A unit takes the city it stands in, unless its owner is at peace with ours. */
export function canCapture(s: GameState, u: Unit): boolean {
  const c = cityAt(s, u.tile);
  return !!c && c.owner !== u.owner && !u.moved && !u.attacked && !atPeace(s, u.owner, c.owner);
}

export function canHarvest(s: GameState, p: PlayerIndex, i: TileIndex): boolean {
  const t = s.tiles[i];
  return !!t.resource && s.territory[i] === p && t.city === null && hasTech(s, p, RESOURCES[t.resource].tech);
}

/** How many rings of tiles around it a city holds: one, and two from WIDE_TERRITORY_LEVEL. */
export const territoryRadius = (c: City) => (c.level >= WIDE_TERRITORY_LEVEL ? 2 : 1);

/**
 * Recompute territory and visibility. Call after anything that changes ownership or positions.
 * Each owned city claims the tiles within its territory radius. Where claims meet, the nearer city
 * wins, then the older one (lower index): a city growing into its second ring never takes a
 * neighbour's first ring. A village or city tile always belongs to its own city, or to no one.
 */
export function refreshDerived(s: GameState): void {
  s.territory = new Array(tileCount(s)).fill(-1);
  s.territoryCity = new Array(tileCount(s)).fill(-1);
  const claimDistance = new Array(tileCount(s)).fill(Infinity);
  s.cities.forEach((c, k) => {
    if (c.owner < 0) return;
    for (const j of tilesWithin(s, c.tile, territoryRadius(c))) {
      const other = s.tiles[j].city;
      if (other !== null && other !== k) continue;
      const d = hexDistance(s, c.tile, j);
      if (d >= claimDistance[j]) continue;
      claimDistance[j] = d;
      s.territory[j] = c.owner;
      s.territoryCity[j] = k;
    }
  });
  refreshVisibility(s);
}

/**
 * Same-device play: hands the map to another human. The leaving human's memory of the map is kept
 * on its player; the arriving one's is brought back.
 */
export function switchViewer(s: GameState, p: PlayerIndex): void {
  if (p === s.viewer || !isHuman(s, p)) return;
  s.players[s.viewer].seen = s.seen;
  s.seen = s.players[p].seen ?? new Array(tileCount(s)).fill(0);
  s.players[p].seen = null;
  s.viewer = p;
  refreshVisibility(s);
}

export function refreshVisibility(s: GameState): void {
  if (s.over) {
    s.visible = new Array(tileCount(s)).fill(1);
    s.seen = new Array(tileCount(s)).fill(1);
    return;
  }
  s.visible = new Array(tileCount(s)).fill(0);
  // The viewer sees what its units and cities see, and its allies'. Cartography widens a player's
  // sight; scouts see further than other units.
  const extra = (p: PlayerIndex) => playerBonus(s, p, 'vision');
  const sources: [TileIndex, number][] = [
    ...s.units.filter((u) => u.owner >= 0 && sharesVision(s, u.owner)).map((u): [TileIndex, number] => [u.tile, (UNIT_TYPES[u.type].vision ?? VISION_RANGE) + extra(u.owner)]),
    ...s.cities.filter((c) => c.owner >= 0 && sharesVision(s, c.owner)).map((c): [TileIndex, number] => [c.tile, VISION_RANGE + extra(c.owner)]),
  ];
  for (const [src, range] of sources) {
    for (const j of tilesWithin(s, src, range)) {
      s.visible[j] = 1;
      s.seen[j] = 1;
    }
  }
}
