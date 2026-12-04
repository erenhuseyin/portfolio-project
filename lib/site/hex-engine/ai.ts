// Computer opponents. Written as a generator: every yield is one visible action, so the UI
// can animate it and wait, while tests simply run the generator to the end.
import { attackUnit, captureCity, harvestResource, moveUnit, research, trainUnit } from './actions';
import { build, canBuild, chooseSpecialty, cityTiles, cityWorkers, cityYield, needsWorker, specialtyProblem, storageCap } from './economy';
import { aiDiplomacy } from './diplomacy';
import type { GameEvent } from './events';
import { hexDistance, neighbors, tileCount } from './hex';
import { nextFloat, randomInt } from './random';
import { BUILDING_ORDER, BUILDINGS, HARVEST_COST, MAX_CITY_LEVEL, PERSONALITIES, SPECIALTY_ORDER, TECH_ORDER, TECHS, UNIT_TYPES } from './rules';
import {
  atPeace,
  isHuman,
  personalityOf,
  canCapture,
  canHarvest,
  canTrain,
  cityAt,
  defenseBonus,
  difficultyRules,
  hasTech,
  isAtSea,
  maxHp,
  pathDistances,
  reachableTiles,
  stats,
  techAvailable,
  techCost,
  unitAt,
  unitCost,
} from './queries';
import type { BuildingType, GameState, PlayerIndex, Specialty, TechId, TileIndex, Unit, UnitType } from './types';

export interface AiAction {
  player: PlayerIndex;
  events: GameEvent[];
}

/**
 * The best enemy in range: one standing in (or next to) our city first, then the most wounded,
 * slightly preferring humans. Siege engines go for units holding a city.
 */
export function bestTarget(s: GameState, u: Unit, from = u.tile): Unit | null {
  let best: Unit | null = null;
  let bestScore = -1;
  if (u.attacked) return null;
  const range = stats(s, u).range;
  for (const e of s.units) {
    if (e.owner === u.owner || hexDistance(s, from, e.tile) > range || atPeace(s, u.owner, e.owner)) continue;
    const inOurCity = cityAt(s, e.tile)?.owner === u.owner;
    const byOurCity = !inOurCity && neighbors(s, e.tile).some((j) => cityAt(s, j)?.owner === u.owner);
    const holdsCity = stats(s, u).siege && cityAt(s, e.tile)?.owner === e.owner;
    const score =
      1 - e.hp / maxHp(e) + (inOurCity ? 1 : byOurCity ? 0.3 : 0) + (holdsCity ? 0.6 : 0) + (isHuman(s, e.owner) ? 0.1 : 0) + nextFloat(s) * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

/**
 * The building worth putting up most, or null. Food first while a city can still grow, then gold;
 * buildings that cost labour only where the city makes enough to run them; a granary when labour
 * is going to waste.
 */
export function bestBuilding(s: GameState, p: PlayerIndex): { tile: TileIndex; type: BuildingType; score: number } | null {
  let best: { tile: TileIndex; type: BuildingType; score: number } | null = null;
  s.cities.forEach((city, k) => {
    if (city.owner !== p) return;
    const y = cityYield(s, k);
    const full = city.labor >= storageCap(s, k) - 1;
    const tiles = cityTiles(s, k);
    // A producing building beyond the city's workers would only stand idle.
    const staffed = tiles.filter((i) => {
      const b = s.tiles[i].building;
      return b && needsWorker(b);
    }).length;
    const freeWorkers = cityWorkers(s, k) - staffed;
    for (const tile of tiles) {
      for (const type of BUILDING_ORDER) {
        if (!canBuild(s, p, tile, type)) continue;
        const B = BUILDINGS[type];
        const laborCost = Math.max(0, -(B.yield.labor ?? 0));
        if (laborCost > y.labor) continue;
        // A building over another (a windmill over a farm) keeps that one's worker.
        if (needsWorker(type) && !B.on && freeWorkers <= 0) continue;
        const foodWeight = city.level < MAX_CITY_LEVEL ? 1.5 : 0.3;
        // A building over another is worth only what it adds to it.
        const under = B.on ? BUILDINGS[B.on].yield : {};
        let score =
          ((B.yield.food ?? 0) - (under.food ?? 0)) * foodWeight +
          (B.yield.gold ?? 0) +
          // Labour matters while the city makes little of it.
          Math.max(0, B.yield.labor ?? 0) * (y.labor <= 2 ? 1.6 : 0.5) -
          laborCost * 0.4;
        if (B.storage) score = full ? 2 : 0;
        score += nextFloat(s) * 0.3;
        if (score > 0.5 && (!best || score > best.score)) best = { tile, type, score };
      }
    }
  });
  return best;
}

/**
 * The specialty that suits a city best, or null when it cannot take one: a harbour for a fishing
 * town, barracks near enemies, a madrasa while many techs are left, otherwise a bazaar.
 */
export function bestSpecialty(s: GameState, p: PlayerIndex, k: number): Specialty | null {
  let best: Specialty | null = null;
  let bestScore = -Infinity;
  const tiles = cityTiles(s, k);
  const fisheries = tiles.filter((i) => s.tiles[i].building === 'fishery').length;
  const enemiesNear = s.units.some((u) => u.owner !== p && hexDistance(s, u.tile, s.cities[k].tile) <= 4);
  const techsLeft = TECH_ORDER.filter((t) => !s.players[p].techs[t]).length;
  // A choice is permanent: wait until there is one to make, or the city has grown past the minimum.
  const open = SPECIALTY_ORDER.filter((sp) => !specialtyProblem(s, p, k, sp));
  if (open.length < 2 && s.cities[k].level < 4) return null;
  for (const sp of open) {
    const score =
      (sp === 'harbor' ? 1 + fisheries * 1.2 : sp === 'barracks' ? (enemiesNear ? 3 : 0.5) : sp === 'madrasa' ? techsLeft / 14 : 2) + nextFloat(s) * 0.5;
    if (score > bestScore) [best, bestScore] = [sp, score];
  }
  return best;
}

/**
 * Which unit to train where. Not simply the dearest: shieldbearers when enemies are near one of its
 * cities, catapults when an enemy city is within reach, one scout while ruins are left, a dervish for
 * a big army; otherwise the stronger units, with some randomness. Its personality tips the balance.
 */
export function bestTraining(s: GameState, p: PlayerIndex, options: [number, UnitType][]): [number, UnitType] {
  const mine = s.units.filter((u) => u.owner === p);
  const has = (t: UnitType) => mine.some((u) => u.type === t);
  const ruins = s.tiles.some((t) => t.ruin);
  const bonus = PERSONALITIES[personalityOf(s, p)].trainBonus;
  let best = options[0];
  let bestScore = -Infinity;
  for (const [k, t] of options) {
    const c = s.cities[k];
    const enemyNear = s.units.some((u) => u.owner !== p && hexDistance(s, u.tile, c.tile) <= 3);
    const enemyCity = s.cities.some((x) => x.owner >= 0 && x.owner !== p && hexDistance(s, x.tile, c.tile) <= 6);
    const T = UNIT_TYPES[t];
    const role = T.replaces ?? t;
    // Strength per square root of cost, so dear units are not simply worse value; range and speed count.
    let score = ((T.attack + T.defense * 0.8) * T.hp) / (30 * Math.sqrt(unitCost(s, p, t)));
    score *= 1 + (T.range - 1) * 0.25 + (T.movement - 1) * 0.15;
    if (role === 'shield') score += enemyNear ? 0.5 : -0.3;
    if (role === 'catapult') score += enemyCity ? 0.6 : -1;
    if (role === 'scout') score += ruins && !has('scout') ? 1.2 : -1;
    if (role === 'dervish') score += mine.length >= 4 && !has('dervish') ? 0.6 : -1;
    // A mixed army: light horse and archers when they are scarce, light horse most where enemies are far.
    if (role === 'rider') score += (share(s, p, 'rider') < 0.2 ? 0.5 : 0) + (enemyCity ? 0 : 0.3);
    if (role === 'archer') score += share(s, p, 'archer') < 0.15 ? 0.4 : 0;
    score += (bonus[role as keyof typeof bonus] ?? 0) + nextFloat(s) * 0.5;
    if (score > bestScore) [best, bestScore] = [[k, t], score];
  }
  return best;
}

/** The share of a player's units that fill a role (a base unit type or one replacing it). */
function share(s: GameState, p: PlayerIndex, role: UnitType): number {
  const mine = s.units.filter((u) => u.owner === p);
  if (!mine.length) return 0;
  return mine.filter((u) => (UNIT_TYPES[u.type].replaces ?? u.type) === role).length / mine.length;
}

/** How much enemy attack could reach a tile next turn: the sum of the attack of enemies in striking distance. */
export function threatAt(s: GameState, p: PlayerIndex, tile: TileIndex): number {
  let threat = 0;
  for (const e of s.units) {
    // Militias never leave their village; raiders roam.
    if (e.owner === p || (e.owner < 0 && !e.raid) || atPeace(s, p, e.owner)) continue;
    const T = stats(s, e);
    if (hexDistance(s, e.tile, tile) <= T.movement + T.range) threat += T.attack;
  }
  return threat;
}

/** Attack of a unit and its friends within two tiles of `tile`, as if it stood there. */
export function friendlyStrength(s: GameState, u: Unit, tile: TileIndex): number {
  let sum = stats(s, u).attack;
  for (const f of s.units) if (f !== u && f.owner === u.owner && hexDistance(s, f.tile, tile) <= 2) sum += stats(s, f).attack;
  return sum;
}

/** Whether an enemy unit stands within `range` of a tile. */
function enemyWithin(s: GameState, p: PlayerIndex, tile: TileIndex, range: number): boolean {
  return s.units.some((e) => e.owner !== p && !atPeace(s, p, e.owner) && hexDistance(s, e.tile, tile) <= range);
}

/**
 * After a hit-and-run attack: the reachable tile (or staying put) with the least enemy attack in reach,
 * friendly ground and good cover breaking ties.
 */
export function retreatTile(s: GameState, u: Unit): TileIndex {
  const score = (i: TileIndex) =>
    threatAt(s, u.owner, i) - (s.territory[i] === u.owner ? 0.5 : 0) - (s.tiles[i].terrain === 'forest' ? 0.3 : s.tiles[i].terrain === 'mountain' ? 0.5 : 0);
  let best = u.tile;
  let bestScore = score(u.tile);
  for (const [i] of reachableTiles(s, u)) {
    if (cityAt(s, i) && cityAt(s, i)!.owner !== u.owner) continue;
    const sc = score(i);
    if (sc < bestScore) [best, bestScore] = [i, sc];
  }
  return best;
}

/** Which affordable tech to learn: cheaper first, the branches its personality likes, the sea when cut off. */
export function bestTech(s: GameState, p: PlayerIndex, techs: TechId[], needSea: boolean): TechId {
  const like = PERSONALITIES[personalityOf(s, p)].techWeight;
  const weight = { economy: 1.2 * like.economy, military: 1.1 * like.military, naval: (needSea ? 1.6 : 0.7) * like.naval, administration: like.administration };
  let best = techs[0];
  let bestScore = -Infinity;
  for (const t of techs) {
    const score = weight[TECHS[t].branch] - techCost(s, p, t) * 0.06 + nextFloat(s) * 0.5;
    if (score > bestScore) [best, bestScore] = [t, score];
  }
  return best;
}

/** Fewest steps away a unit may be to be called home to its threatened capital. */
const CAPITAL_CALL = 3;

/**
 * Units that hold or hurry back to a threatened capital, mapped to the capital's tile: whoever stands
 * in it, then the nearest units within CAPITAL_CALL steps until their attack matches the threat. Only
 * the capital: holding every threatened city locked a weak player's whole army behind walls.
 */
export function capitalDefenders(s: GameState, p: PlayerIndex): Map<number, TileIndex> {
  const out = new Map<number, TileIndex>();
  const capital = s.cities.find((c) => c.owner === p && c.capital);
  if (!capital) return out;
  const threat = threatAt(s, p, capital.tile);
  if (!threat) return out;
  let guard = 0;
  const inside = unitAt(s, capital.tile);
  if (inside?.owner === p) {
    out.set(inside.id, capital.tile);
    guard += stats(s, inside).attack;
  }
  const near = s.units
    .filter((u) => u.owner === p && u !== inside && !isAtSea(s, u))
    .map((u) => ({ u, d: pathDistances(s, u, u.tile)[capital.tile] }))
    .filter(({ d }) => d <= CAPITAL_CALL)
    .sort((a, b) => a.d - b.d || a.u.id - b.u.id);
  for (const { u } of near) {
    if (guard >= threat * 0.8 || out.size >= 3) break;
    out.set(u.id, capital.tile);
    guard += stats(s, u).attack;
  }
  return out;
}

/** Own units within two tiles of a tile, not counting `u`. */
const friendsNear = (s: GameState, u: Unit, tile: TileIndex) => s.units.filter((f) => f !== u && f.owner === u.owner && hexDistance(s, f.tile, tile) <= 2).length;

/** Units that close in on a rival's defended city together: fewer wait two tiles out. */
const SIEGE_PARTY = 2;

interface Goal {
  tile: number;
  weight: number;
  cityIndex?: number;
}

export function* runAiTurn(s: GameState, p: PlayerIndex): Generator<AiAction> {
  const player = s.players[p];
  const rules = difficultyRules(s);
  const mind = PERSONALITIES[personalityOf(s, p)];
  /** How many units head for each city this turn: one for a village, a siege party for a rival's city. */
  const claimed = new Map<number, number>();
  let needSea = false;
  let noGoal = false;
  const act = (events: GameEvent[]): AiAction => ({ player: p, events });

  const offers = aiDiplomacy(s, p);
  if (offers.length) yield act(offers);
  const defenders = capitalDefenders(s, p);

  for (const u of s.units.filter((x) => x.owner === p)) {
    if (!s.units.includes(u) || s.over) continue;

    const city = cityAt(s, u.tile);
    if (city && canCapture(s, u) && !atPeace(s, p, city.owner)) {
      yield act(captureCity(s, u));
      continue;
    }
    let target = bestTarget(s, u);
    if (target) {
      yield act(attackUnit(s, u, target.tile));
      // Hit and run: a unit that may still move after attacking pulls back out of reach.
      if (s.units.includes(u) && !u.moved && !s.over) {
        const back = retreatTile(s, u);
        if (back !== u.tile) yield act(moveUnit(s, u, back));
      }
      continue;
    }

    // Hard mode: badly wounded units fall back to friendly land to heal.
    if (rules.retreat && u.hp < maxHp(u) * 0.45) {
      if (s.territory[u.tile] === p && !isAtSea(s, u)) continue;
      const fromUnit = pathDistances(s, u, u.tile);
      const homes = s.cities.filter((c) => c.owner === p && !unitAt(s, c.tile)).sort((a, b) => fromUnit[a.tile] - fromUnit[b.tile]);
      if (homes.length && fromUnit[homes[0].tile] < Infinity) {
        const toHome = pathDistances(s, u, homes[0].tile);
        let bestTile = u.tile;
        let bestDist = toHome[u.tile];
        for (const [i] of reachableTiles(s, u)) {
          if (toHome[i] < bestDist) {
            bestDist = toHome[i];
            bestTile = i;
          }
        }
        if (bestTile !== u.tile) yield act(moveUnit(s, u, bestTile));
        continue;
      }
    }

    // Capital defence: hold it, or hurry back into it (or next to it when it is already held).
    const home = defenders.get(u.id);
    if (home !== undefined) {
      if (u.tile === home || (hexDistance(s, u.tile, home) <= 1 && unitAt(s, home))) continue;
      const toHome = pathDistances(s, u, home);
      let bestTile = u.tile;
      for (const [i] of reachableTiles(s, u)) if (toHome[i] < toHome[bestTile]) bestTile = i;
      if (bestTile !== u.tile) yield act(moveUnit(s, u, bestTile));
      target = bestTarget(s, u);
      if (target) yield act(attackUnit(s, u, target.tile));
      continue;
    }

    // Head for the nearest city or enemy by real path length (across sea once the tech allows),
    // villages or rivals first as its personality likes.
    const goals: Goal[] = [];
    s.cities.forEach((c, k) => {
      if (c.owner !== p && !atPeace(s, p, c.owner)) goals.push({ tile: c.tile, weight: c.owner < 0 ? mind.villageWeight : 1 + mind.rivalWeight, cityIndex: k });
    });
    s.units.forEach((e) => {
      if (e.owner !== p && !atPeace(s, p, e.owner)) goals.push({ tile: e.tile, weight: 1.5 + (e.owner >= 0 ? mind.rivalWeight : 0) });
    });
    // Ruins are worth a detour, scouts most of all.
    s.tiles.forEach((t, i) => {
      if (t.ruin && !unitAt(s, i)) goals.push({ tile: i, weight: u.type === 'scout' ? -2 : 0.5 });
    });
    const fromUnit = pathDistances(s, u, u.tile);
    let goal: Goal | null = null;
    let goalScore = Infinity;
    for (const g of goals) {
      if (g.cityIndex !== undefined && fromUnit[g.tile] === Infinity) needSea = true;
      if (g.cityIndex !== undefined && (claimed.get(g.cityIndex) ?? 0) >= (s.cities[g.cityIndex].owner < 0 ? 1 : SIEGE_PARTY + 1)) continue;
      const score = fromUnit[g.tile] + g.weight + nextFloat(s) * 0.8;
      if (score < goalScore) {
        goalScore = score;
        goal = g;
      }
    }
    if (!goal || goalScore === Infinity) {
      needSea = true;
      noGoal = true;
      continue;
    }
    if (goal.cityIndex !== undefined) claimed.set(goal.cityIndex, (claimed.get(goal.cityIndex) ?? 0) + 1);

    const toGoal = pathDistances(s, u, goal.tile);
    // Ranged units like a tile that has an enemy in range but none next to it.
    const range = stats(s, u).range;
    const standOff = (i: TileIndex) => (range >= 2 && !u.attacked && enemyWithin(s, p, i, range) && !enemyWithin(s, p, i, 1) ? 15 : 0);
    // Moving together: a tile where more enemy attack can reach than friends stand nearby costs a step.
    const exposed = (i: TileIndex) => (i !== goal!.tile && threatAt(s, p, i) > friendlyStrength(s, u, i) ? 12 : 0);
    // Siege: a rival's held city is closed in on together. Alone, a unit waits two tiles out.
    const goalCity = goal.cityIndex !== undefined ? s.cities[goal.cityIndex] : null;
    const held = !!goalCity && goalCity.owner >= 0 && unitAt(s, goalCity.tile)?.owner === goalCity.owner;
    const waiting = held && friendsNear(s, u, goalCity!.tile) < SIEGE_PARTY;
    const tooClose = (i: TileIndex) => (waiting && i !== u.tile && hexDistance(s, i, goalCity!.tile) <= 1 ? 14 : 0);
    let bestTile = u.tile;
    let bestScore = toGoal[u.tile] * 10 - (defenseBonus(s, u) - 1) * 3 - standOff(u.tile) + exposed(u.tile);
    for (const [i] of reachableTiles(s, u)) {
      if (toGoal[i] === Infinity) continue;
      const terrain = s.tiles[i].terrain;
      const score = toGoal[i] * 10 - (terrain === 'forest' ? 0.6 : terrain === 'mountain' ? 1 : 0) - standOff(i) + exposed(i) + tooClose(i) + nextFloat(s);
      if (score < bestScore) {
        bestScore = score;
        bestTile = i;
      }
    }
    if (bestTile !== u.tile) yield act(moveUnit(s, u, bestTile));
    target = bestTarget(s, u);
    if (target) yield act(attackUnit(s, u, target.tile));
  }

  // Economy. A beylik cut off by water buys sea techs first.
  if (needSea && (noGoal || s.turn >= 4)) {
    for (const tech of ['sailing', 'navigation'] as TechId[]) {
      if (techAvailable(s, p, tech) && player.gold >= techCost(s, p, tech)) {
        yield act(research(s, p, tech));
        break;
      }
    }
  }
  // A threatened capital with no one in it buys a defender before anything else.
  const capital = s.cities.findIndex((c) => c.owner === p && c.capital);
  if (capital >= 0 && !s.over && !unitAt(s, s.cities[capital].tile) && threatAt(s, p, s.cities[capital].tile) > 0) {
    const options = (Object.keys(UNIT_TYPES) as UnitType[]).filter((t) => canTrain(s, p, capital, t)).map((t): [number, UnitType] => [capital, t]);
    if (options.length) yield act(trainUnit(s, p, ...bestTraining(s, p, options)));
  }
  for (let k = 0; k < s.cities.length && !s.over; k++) {
    if (s.cities[k].owner !== p || s.cities[k].specialty) continue;
    const sp = bestSpecialty(s, p, k);
    if (sp) yield act(chooseSpecialty(s, p, k, sp));
  }
  for (let guard = 0; guard < 20 && !s.over; guard++) {
    const myCities = s.cities.map((_, k) => k).filter((k) => s.cities[k].owner === p);
    const unitCount = s.units.filter((x) => x.owner === p).length;
    const unlocked = (Object.keys(UNIT_TYPES) as UnitType[]).filter((t) => hasTech(s, p, UNIT_TYPES[t].tech));
    const trainOptions: [number, UnitType][] = [];
    for (const k of myCities) for (const t of unlocked) if (canTrain(s, p, k, t)) trainOptions.push([k, t]);
    const harvests: number[] = [];
    for (let i = 0; i < tileCount(s); i++) if (canHarvest(s, p, i)) harvests.push(i);
    const techs = (Object.keys(TECHS) as TechId[]).filter((t) => techAvailable(s, p, t) && player.gold >= techCost(s, p, t));
    const wantUnits = unitCount < myCities.length + 2 + rules.extraUnits + mind.extraUnits;

    if (trainOptions.length && (wantUnits || (!harvests.length && nextFloat(s) < 0.6))) {
      const [k, t] = bestTraining(s, p, trainOptions);
      yield act(trainUnit(s, p, k, t));
      continue;
    }
    const building = bestBuilding(s, p);
    if (building && nextFloat(s) < mind.buildChance) {
      yield act(build(s, p, building.tile, building.type));
      continue;
    }
    if (harvests.length && player.gold >= HARVEST_COST && nextFloat(s) < 0.85) {
      yield act(harvestResource(s, p, harvests[randomInt(s, harvests.length)]));
      continue;
    }
    if (techs.length && s.turn > 2) {
      yield act(research(s, p, bestTech(s, p, techs, needSea)));
      continue;
    }
    if (trainOptions.length && unitCount < myCities.length * 2 + 1) {
      const [k, t] = bestTraining(s, p, trainOptions);
      yield act(trainUnit(s, p, k, t));
      continue;
    }
    break;
  }
}
