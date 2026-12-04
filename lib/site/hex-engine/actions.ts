// State changes. Each action validates its input, mutates the state and returns events.
// An illegal action returns no events and leaves the state untouched.
import { feedCity } from './economy';
import type { GameEvent } from './events';
import { ECONOMY, HARVEST_COST, SPECIALTIES, TECH_ORDER, TECHS, UNIT_TYPES, VETERAN_KILLS } from './rules';
import { hexDistance } from './hex';
import { nextFloat, randomInt } from './random';
import { checkObjectives } from './scenario';
import {
  attackTargets,
  canCapture,
  canHarvest,
  canTrain,
  combatForecast,
  isSea,
  maxHp,
  reachableTiles,
  civOf,
  refreshDerived,
  refreshVisibility,
  unitCost,
  techAvailable,
  playerBonus,
  techCost,
  unitAt,
  humanSeats,
  sharesVision,
  switchViewer,
} from './queries';
import type { GameState, PlayerIndex, TechId, TileIndex, Unit, UnitType } from './types';

export function spawnUnit(s: GameState, owner: PlayerIndex, type: UnitType, tile: TileIndex, home: number): Unit {
  const unit: Unit = {
    id: s.nextUnitId++,
    type,
    owner,
    tile,
    hp: UNIT_TYPES[type].hp,
    moved: true,
    attacked: true,
    rested: false,
    home,
    kills: 0,
    veteran: false,
    raid: null,
  };
  // A barracks city trains veterans.
  if (home >= 0 && s.cities[home]?.specialty === 'barracks' && SPECIALTIES.barracks.veteranUnits) makeVeteran(unit);
  s.units.push(unit);
  return unit;
}

/**
 * The first unit into a ruin claims what it holds (seeded): gold, food for the owner's nearest city,
 * a free technology from the first two tiers, or experience that makes the unit a veteran.
 * Anything that cannot be given falls back to gold.
 */
function exploreRuin(s: GameState, unit: Unit): GameEvent[] {
  const tile = unit.tile;
  s.tiles[tile].ruin = false;
  const p = unit.owner;
  const roll = nextFloat(s);
  const base = { type: 'ruinExplored' as const, tile, owner: p };
  if (roll < 0.25) {
    const own = s.cities.map((c, k) => ({ c, k })).filter(({ c }) => c.owner === p);
    if (own.length) {
      const { k } = own.reduce((a, b) => (hexDistance(s, b.c.tile, tile) < hexDistance(s, a.c.tile, tile) ? b : a));
      const food = ECONOMY.harvestFood * 2;
      return [{ ...base, reward: 'food', amount: food, cityIndex: k }, ...feedCity(s, k, food)];
    }
  } else if (roll < 0.45) {
    const techs = TECH_ORDER.filter((t) => TECHS[t].tier <= 2 && techAvailable(s, p, t));
    if (techs.length) {
      const tech = techs[randomInt(s, techs.length)];
      s.players[p].techs[tech] = true;
      return [{ ...base, reward: 'tech', tech }];
    }
  } else if (roll < 0.65 && !unit.veteran) {
    makeVeteran(unit);
    return [{ ...base, reward: 'veteran' }, { type: 'promoted', unitId: unit.id, tile, owner: p }];
  }
  const gold = 8 + randomInt(s, 5);
  s.players[p].gold += gold;
  return [{ ...base, reward: 'gold', amount: gold }];
}

/** Veterans get more health and heal to full. */
function makeVeteran(u: Unit) {
  u.veteran = true;
  u.hp = maxHp(u);
}

/** Kills a unit needs to become a veteran (Leadership lowers it). */
export const veteranKills = (s: GameState, p: PlayerIndex) => Math.max(1, VETERAN_KILLS + playerBonus(s, p, 'veteranKills'));

/** Counts a kill; the unit may become a veteran. */
function scoreKill(s: GameState, u: Unit): GameEvent[] {
  if (u.owner < 0) return [];
  u.kills++;
  if (u.veteran || u.kills < veteranKills(s, u.owner)) return [];
  makeVeteran(u);
  return [{ type: 'promoted', unitId: u.id, tile: u.tile, owner: u.owner }];
}

export function trainUnit(s: GameState, owner: PlayerIndex, cityIndex: number, type: UnitType): GameEvent[] {
  if (!canTrain(s, owner, cityIndex, type)) return [];
  s.players[owner].gold -= unitCost(s, owner, type);
  const tile = s.cities[cityIndex].tile;
  const unit = spawnUnit(s, owner, type, tile, cityIndex);
  if (sharesVision(s, owner)) refreshVisibility(s);
  return [{ type: 'trained', unitId: unit.id, tile, owner }];
}

export function moveUnit(s: GameState, unit: Unit, to: TileIndex): GameEvent[] {
  if (!reachableTiles(s, unit).has(to)) return [];
  const from = unit.tile;
  unit.tile = to;
  unit.moved = true;
  const events: GameEvent[] = [{ type: 'moved', unitId: unit.id, from, to, toSea: isSea(s, to) }];
  if (s.tiles[to].ruin && unit.owner >= 0) events.push(...exploreRuin(s, unit));
  if (sharesVision(s, unit.owner)) refreshVisibility(s);
  return events;
}

/** A move that may still be taken back: the human's last action this turn. */
export interface UndoableMove {
  unitId: number;
  from: TileIndex;
  to: TileIndex;
}

/**
 * Takes back a move: the unit returns to `from` and may move again. Only a move with nothing done
 * since (the caller keeps it as the last action); attacks are never undone. Tiles the move revealed
 * stay revealed.
 */
export function undoMove(s: GameState, move: UndoableMove): GameEvent[] {
  const unit = s.units.find((u) => u.id === move.unitId);
  if (!unit || unit.owner !== s.current || unit.tile !== move.to || !unit.moved || unit.attacked || unitAt(s, move.from)) return [];
  unit.tile = move.from;
  unit.moved = false;
  if (sharesVision(s, unit.owner)) refreshVisibility(s);
  return [{ type: 'moved', unitId: unit.id, from: move.to, to: move.from, toSea: isSea(s, move.from) }];
}

function removeUnit(s: GameState, unit: Unit) {
  s.units = s.units.filter((x) => x !== unit);
}

/** Combat, as combatForecast predicts it. */
export function attackUnit(s: GameState, attacker: Unit, target: TileIndex): GameEvent[] {
  const defender = unitAt(s, target);
  if (!defender || !attackTargets(s, attacker).has(target)) return [];
  const { damage, retaliation } = combatForecast(s, attacker, target)!;

  const events: GameEvent[] = [];
  defender.hp -= damage;
  attacker.attacked = true;
  // Akıncılar strike and ride on, as long as they had not moved yet.
  if (!UNIT_TYPES[attacker.type].escape) attacker.moved = true;
  events.push({ type: 'attacked', attackerId: attacker.id, defenderId: defender.id, from: attacker.tile, to: target, damage });

  if (defender.hp <= 0) {
    events.push({ type: 'died', unit: { ...defender }, afterRetaliation: false });
    removeUnit(s, defender);
    events.push(...scoreKill(s, attacker));
  } else if (retaliation > 0) {
    attacker.hp -= retaliation;
    events.push({ type: 'retaliated', attackerId: attacker.id, tile: attacker.tile, damage: retaliation });
    if (attacker.hp <= 0) {
      events.push({ type: 'died', unit: { ...attacker }, afterRetaliation: true });
      removeUnit(s, attacker);
      events.push(...scoreKill(s, defender));
    }
  }
  if (sharesVision(s, attacker.owner) || sharesVision(s, defender.owner)) refreshVisibility(s);
  return events.concat(checkGameOver(s));
}

export function captureCity(s: GameState, unit: Unit): GameEvent[] {
  if (!canCapture(s, unit)) return [];
  const cityIndex = s.tiles[unit.tile].city!;
  const city = s.cities[cityIndex];
  const previousOwner = city.owner;
  // Osmanoğulları take plunder from every city they conquer.
  const loot = previousOwner >= 0 ? Math.round(playerBonus(s, unit.owner, 'captureGold') * city.level) : 0;
  s.players[unit.owner].gold += loot;
  city.owner = unit.owner;
  if (city.level < 1) city.level = 1;
  // In a quick game a civ gives the villages it takes names of its own.
  if (previousOwner < 0 && !s.campaign) {
    const name = civOf(s, unit.owner)?.cities.find((n) => !s.cities.some((c) => c.name === n));
    if (name) city.name = name;
  }
  // The stores are looted.
  city.food = 0;
  city.labor = 0;
  // Units trained by the lost city no longer count against its cap.
  s.units.forEach((x) => {
    if (x.home === cityIndex && x.owner !== unit.owner) x.home = -1;
  });
  unit.moved = true;
  unit.attacked = true;
  refreshDerived(s);

  const events: GameEvent[] = [{ type: 'captured', tile: unit.tile, owner: unit.owner, previousOwner, cityIndex, loot }];
  return events.concat(cityLost(s, previousOwner), checkObjectives(s), checkGameOver(s));
}

/** After `p` lost a city: a player with no city left is out, and its units go with it. */
export function cityLost(s: GameState, p: PlayerIndex): GameEvent[] {
  if (p < 0 || !s.players[p].alive || s.cities.some((c) => c.owner === p)) return [];
  s.players[p].alive = false;
  s.units = s.units.filter((x) => x.owner !== p);
  refreshVisibility(s);
  return [{ type: 'playerDefeated', player: p }];
}

export function harvestResource(s: GameState, owner: PlayerIndex, tile: TileIndex): GameEvent[] {
  if (!canHarvest(s, owner, tile) || s.players[owner].gold < HARVEST_COST) return [];
  const cityIndex = s.territoryCity[tile];
  s.players[owner].gold -= HARVEST_COST;
  s.tiles[tile].resource = null;
  // A harvest feeds the city at once, so it may grow on the spot.
  return [{ type: 'harvested', tile, owner, cityIndex }, ...feedCity(s, cityIndex, ECONOMY.harvestFood)];
}

export function research(s: GameState, owner: PlayerIndex, tech: TechId): GameEvent[] {
  if (!techAvailable(s, owner, tech)) return [];
  const cost = techCost(s, owner, tech);
  if (s.players[owner].gold < cost) return [];
  s.players[owner].gold -= cost;
  s.players[owner].techs[tech] = true;
  return [{ type: 'researched', owner, tech }];
}

/**
 * Ends the game when it is decided. A human who has lost every city is out. With humans playing, the
 * game is lost once none is left and won by the last player standing; in same-device play the map
 * then turns to the winner. With only computer players (simulations) it runs until one is left.
 */
export function checkGameOver(s: GameState): GameEvent[] {
  if (s.over) return [];
  const humans = humanSeats(s);
  for (const k of humans) if (s.players[k].alive && !s.cities.some((c) => c.owner === k)) s.players[k].alive = false;
  const alive = s.players.flatMap((p, k) => (p.alive ? [k] : []));
  const humansAlive = humans.filter((k) => s.players[k].alive);
  if (!humans.length || !humansAlive.length) {
    if (humans.length && !humansAlive.length) {
      s.over = 'lose';
      s.winner = alive.length === 1 ? alive[0] : null;
    } else if (alive.length <= 1) {
      s.winner = alive[0] ?? null;
      s.over = s.winner === 0 ? 'win' : 'lose';
    }
  } else if (alive.length === 1) {
    s.winner = alive[0];
    switchViewer(s, s.winner);
    s.over = 'win';
  }
  if (!s.over) return [];
  s.current = s.viewer;
  refreshVisibility(s);
  return [{ type: 'gameOver', result: s.over }];
}
