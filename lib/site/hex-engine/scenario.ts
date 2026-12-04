// Campaign scenarios: historical events (raiders who roam the map for a while) and the human's
// objectives. Driven by data/campaigns.json; run once a round from startRound, and objectives are
// checked again whenever a city changes hands.
import { attackUnit, checkGameOver, cityLost, moveUnit, spawnUnit } from './actions';
import { CAMPAIGNS, type CampaignEvent, type CampaignObjective } from './content';
import type { GameEvent } from './events';
import { hexDistance } from './hex';
import { randomInt, shuffle } from './random';
import { HUMAN, attackTargets, maxHp, pathDistances, reachableTiles, refreshDerived, refreshVisibility, unitAt } from './queries';
import type { GameState, ScenarioState, TileIndex, Unit } from './types';

/** Gold raiders take from a city's owner when they sack it, per city level. */
const RAID_GOLD_PER_LEVEL = 5;

/** The scenario a new game starts with: nothing fired, every objective of the human's civ open. Null outside campaigns. */
export function initialScenario(s: GameState): ScenarioState | null {
  if (!s.campaign) return null;
  return { fired: [], objectives: objectivesOf(s).map((o) => ({ id: o.id, status: 'open' })) };
}

/** The objectives of the civ the human leads, the main one first. */
export function objectivesOf(s: Pick<GameState, 'campaign' | 'players'>): CampaignObjective[] {
  const civ = s.players[HUMAN]?.civ;
  return (s.campaign && civ && CAMPAIGNS[s.campaign]?.objectives[civ]) || [];
}

const eventOf = (s: GameState, id: string): CampaignEvent | undefined => (s.campaign ? CAMPAIGNS[s.campaign]?.events.find((e) => e.id === id) : undefined);

/** The last turn a raid's units roam. */
export const raidEnd = (e: CampaignEvent) => e.turn + e.turns;

/** The scenario's part of a new round: raids end, events fire, raiders act, objectives are checked. */
export function runScenarioRound(s: GameState): GameEvent[] {
  if (!s.scenario || !s.campaign || s.over) return [];
  const events: GameEvent[] = [...endRaids(s)];
  // Raiders who arrive this round first act in the next, so players get a turn to answer.
  const roaming = s.units.filter((x) => x.raid);
  for (const e of CAMPAIGNS[s.campaign].events) {
    if (e.turn > s.turn || s.scenario.fired.includes(e.id)) continue;
    s.scenario.fired.push(e.id);
    events.push(...startRaid(s, e));
  }
  for (const u of roaming) {
    if (s.over) break;
    if (s.units.includes(u)) events.push(...raiderTurn(s, u));
  }
  events.push(...checkObjectives(s), ...checkGameOver(s));
  return events;
}

/** Raiders whose time is up leave the map; one holding a city stays as its militia. */
function endRaids(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  const done = new Map<string, number>();
  const leaving = new Set<Unit>();
  for (const u of s.units) {
    const e = u.raid ? eventOf(s, u.raid) : undefined;
    if (!u.raid || (e && raidEnd(e) >= s.turn)) continue;
    done.set(u.raid, (done.get(u.raid) ?? 0) + 1);
    u.raid = null;
    if (s.tiles[u.tile].city === null) leaving.add(u);
  }
  s.units = s.units.filter((u) => !leaving.has(u));
  for (const [raid, count] of done) events.push({ type: 'raidersLeft', raid, count });
  return events;
}

/** Raiders appear on free land two to four tiles from one of the event's cities (seeded choice). */
function startRaid(s: GameState, e: CampaignEvent): GameEvent[] {
  const cities = e.near.map((n) => s.cities.findIndex((c) => c.name === n)).filter((k) => k >= 0);
  if (!cities.length) return [];
  const cityIndex = cities[randomInt(s, cities.length)];
  const center = s.cities[cityIndex].tile;
  const ring = (d: number) => s.tiles.map((_, i) => i).filter((i) => hexDistance(s, i, center) === d);
  const free = (i: TileIndex) => s.tiles[i].terrain !== 'sea' && s.tiles[i].city === null && !unitAt(s, i);
  // They gather a little way off, not at the gates.
  const spots = [...shuffle(s, ring(2)), ...shuffle(s, ring(3)), ...shuffle(s, ring(4))];
  let count = 0;
  for (const type of e.units) {
    const tile = spots.find((i) => free(i) && (type === 'archer' || type === 'spear' || s.tiles[i].terrain !== 'mountain'));
    if (tile === undefined) break;
    const u = spawnUnit(s, -1, type, tile, -1);
    u.raid = e.id;
    if (e.veteran) {
      u.veteran = true;
      u.hp = maxHp(u);
    }
    count++;
  }
  if (!count) return [];
  refreshVisibility(s);
  return [{ type: 'raidersArrived', raid: e.id, tile: center, cityIndex, count }];
}

/**
 * A raider's turn: it sacks the city it stands in, strikes the weakest enemy in reach, then rides
 * towards the nearest city a player holds and strikes again if it has not yet.
 */
function raiderTurn(s: GameState, u: Unit): GameEvent[] {
  u.moved = false;
  u.attacked = false;
  const events: GameEvent[] = [];
  const k = s.tiles[u.tile].city;
  if (k !== null && s.cities[k].owner >= 0) {
    events.push(...sack(s, u, k));
    return events;
  }
  events.push(...strike(s, u));
  if (!s.units.includes(u)) return events;
  const goal = nearestCity(s, u);
  if (goal !== null) {
    const toGoal = pathDistances(s, u, goal);
    let best: TileIndex | null = null;
    for (const t of reachableTiles(s, u).keys()) if (toGoal[t] < (best === null ? toGoal[u.tile] : toGoal[best])) best = t;
    if (best !== null) events.push(...moveUnit(s, u, best));
  }
  if (!u.attacked) events.push(...strike(s, u));
  return events;
}

/** Attacks the weakest unit it can reach. */
function strike(s: GameState, u: Unit): GameEvent[] {
  const targets = [...attackTargets(s, u)].map((t) => unitAt(s, t)!).filter((e) => e.owner >= 0);
  if (!targets.length) return [];
  const weakest = targets.reduce((a, b) => (b.hp < a.hp ? b : a));
  return attackUnit(s, u, weakest.tile);
}

/** The tile of the nearest city held by a player, by the raider's own paths. */
function nearestCity(s: GameState, u: Unit): TileIndex | null {
  const d = pathDistances(s, u, u.tile);
  let best: TileIndex | null = null;
  for (const c of s.cities) if (c.owner >= 0 && d[c.tile] < Infinity && (best === null || d[c.tile] < d[best])) best = c.tile;
  return best;
}

/** Raiders sack a city: it falls neutral a level lower, its stores are lost and its owner pays gold. */
function sack(s: GameState, u: Unit, cityIndex: number): GameEvent[] {
  const city = s.cities[cityIndex];
  const previousOwner = city.owner;
  const gold = Math.min(s.players[previousOwner].gold, RAID_GOLD_PER_LEVEL * city.level);
  s.players[previousOwner].gold -= gold;
  city.owner = -1;
  city.level = Math.max(1, city.level - 1);
  city.food = 0;
  city.labor = 0;
  for (const x of s.units) if (x.home === cityIndex) x.home = -1;
  u.moved = true;
  u.attacked = true;
  refreshDerived(s);
  return [{ type: 'cityRaided', raid: u.raid!, tile: city.tile, cityIndex, previousOwner, gold }, ...cityLost(s, previousOwner)];
}

/** Whether the human holds every listed city. */
const holdsAll = (s: GameState, names: string[] = []) => names.every((n) => s.cities.some((c) => c.name === n && c.owner === HUMAN));

/**
 * Settles the human's objectives that are decided: done ones pay their gold, or win the campaign when
 * main; those past their deadline fail. Safe to call at any time.
 */
export function checkObjectives(s: GameState): GameEvent[] {
  // Objectives are the human's: computer-only games (simulations) have none to settle.
  if (!s.scenario || s.over || s.players[HUMAN].ai) return [];
  const events: GameEvent[] = [];
  const defs = objectivesOf(s);
  for (const o of s.scenario.objectives) {
    const def = defs.find((d) => d.id === o.id);
    if (!def || o.status !== 'open') continue;
    const due = def.by !== undefined && s.turn >= def.by;
    const late = def.by !== undefined && s.turn > def.by;
    const alive = s.players[HUMAN].alive;
    let met = false;
    if (def.kind === 'capture') met = holdsAll(s, def.cities);
    else if (def.kind === 'cities') met = s.cities.filter((c) => c.owner === HUMAN).length >= (def.count ?? 0);
    else if (def.kind === 'hold') met = due && holdsAll(s, def.cities);
    else if (def.kind === 'survive') met = due && alive;
    if (met && alive) {
      o.status = 'done';
      const gold = def.main ? 0 : (def.gold ?? 0);
      s.players[HUMAN].gold += gold;
      events.push({ type: 'objectiveDone', id: o.id, main: !!def.main, gold });
      if (def.main) {
        s.over = 'win';
        s.winner = HUMAN;
        s.current = s.viewer;
        refreshVisibility(s);
        events.push({ type: 'gameOver', result: 'win' });
        break;
      }
    } else if ((def.kind === 'hold' || def.kind === 'survive' ? due : late) || !alive) {
      o.status = 'failed';
      events.push({ type: 'objectiveFailed', id: o.id });
    }
  }
  return events;
}

