// Game lifecycle: creating a game, turn order, and loading saved data.
import { spawnUnit } from './actions';
import { runAiTurn, type AiAction } from './ai';
import { hexDistance, tileCount } from './hex';
import { buildCampaignMap, generateMap } from './map';
import { CAMPAIGNS } from './content';
import { shuffle } from './random';
import { CIVS, DEFAULT_ERA, DIFFICULTIES, ECONOMY, ERAS, MAP_SIZES, MILITIA_HEAL, MILITIA_HP, MAX_PLAYERS, eraOfCampaign, eraOfCiv, maxOpponents, MAP_TYPES, QUICK_COLS, QUICK_ROWS, START_GOLD, UNIT_TYPES } from './rules';
import { cityGold, foodToGrow, runCityTurn } from './economy';
import { startRound } from './diplomacy';
import { initialScenario } from './scenario';
import type { GameEvent } from './events';
import { HUMAN, besieged, isHuman, maxHp, refreshDerived, refreshVisibility, playerBonus, switchViewer } from './queries';
import type { Difficulty, EraId, GameState, MapSize, MapType, PlayerIndex } from './types';

export interface NewGameOptions {
  /**
   * Number of AI players in a quick game, capped (with the other humans) by the map size and, with
   * civs, by the era's civs. A campaign always fields all of its civs.
   */
  opponents: number;
  /** Quick-game map size and shape. Campaign maps have their own. Defaults: small archipelago. */
  mapSize?: MapSize;
  mapType?: MapType;
  difficulty: Difficulty;
  seed: number;
  /**
   * Campaign and the civilization the human leads in it. Opponents take the campaign's other civs.
   * In a quick game, a civ for the human gives every opponent a random other civ of its era (and no
   * civ, none). The era follows from the campaign or the civ.
   */
  campaign?: string | null;
  civ?: string | null;
  /**
   * Same-device play: how many seats people play, taking turns at one device (seats 0 to humans - 1).
   * Default 1. More humans than seats leaves no computer players.
   */
  humans?: number;
  /** Marks the game as the map of the day for this day (see daily.ts). */
  daily?: string | null;
}

export function createGame({ opponents, difficulty, seed, campaign = null, civ = null, mapSize = 'small', mapType = 'archipelago', humans = 1, daily = null }: NewGameOptions): GameState {
  const civs = campaignCivs(campaign, civ);
  const era = gameEra(civs ? campaign : null, civ);
  const size = MAP_SIZES[mapSize];
  const quickCiv = !civs && civ && CIVS[civ] ? civ : null;
  // Without civs, seats take the quick-game colours, so there can be no more players than colours.
  const cap = quickCiv ? maxOpponents(mapSize, era) : Math.min(size.maxOpponents, MAX_PLAYERS - 1);
  // Seats beyond the first human: the other humans, then the computer players.
  const others = Math.max(1, Math.min(opponents + Math.max(0, humans - 1), cap));
  const playerCount = civs ? civs.length : others + 1;
  const rules = DIFFICULTIES[difficulty];
  const rand = { rng: seed | 0 };
  const { cols, rows, tiles, cities, capitals } = civs
    ? buildCampaignMap(rand, CAMPAIGNS[campaign!].map, civs)
    : generateMap(rand, playerCount, size, MAP_TYPES[mapType]);
  const quickCivs = quickCiv ? quickGameCivs(seed, era, quickCiv, playerCount) : null;
  // Quick-game capitals take their civ's capital name.
  if (quickCivs) capitals.forEach((tile, p) => (cities[tiles[tile].city!].name = CIVS[quickCivs[p]].cities[0]));
  const people = Math.max(1, Math.min(humans, playerCount));
  const s: GameState = {
    version: 9,
    era,
    cols,
    rows,
    campaign: civs ? campaign : null,
    difficulty,
    turn: 1,
    current: HUMAN,
    viewer: HUMAN,
    over: null,
    winner: null,
    diplomacy: { treaties: [], proposals: [], betrayals: [] },
    scenario: null,
    daily,
    tiles,
    cities,
    units: [],
    players: Array.from({ length: playerCount }, (_, p) => ({
      gold: p < people ? START_GOLD : rules.aiStartGold,
      techs: {},
      alive: true,
      ai: p >= people,
      civ: civs ? civs[p] : quickCivs ? quickCivs[p] : null,
      seen: null,
    })),
    nextUnitId: 1,
    seen: new Array(cols * rows).fill(0),
    rng: rand.rng,
    territory: [],
    territoryCity: [],
    visible: [],
  };
  // A campaign starts from history: each civ holds its realm, and every city it holds has a spear.
  if (civs) assignRealms(s, CAMPAIGNS[campaign!].map.realms);
  s.scenario = initialScenario(s);
  s.cities.forEach((c, k) => {
    if (c.owner < 0) return;
    const u = spawnUnit(s, c.owner, 'spear', c.tile, k);
    u.moved = false;
    u.attacked = false;
  });
  for (const c of s.cities) if (c.capital && c.owner >= 0 && s.players[c.owner].ai) c.level = rules.aiCapitalLevel;
  // Neutral villages are not free: each is held by a militia.
  for (const c of s.cities) if (c.owner < 0) spawnUnit(s, -1, 'spear', c.tile, -1).hp = MILITIA_HP;
  refreshDerived(s);
  return s;
}

/** How far a realm reaches from its cities on the campaign screen: land, and coastal sea. */
const REALM_REACH = { land: 2, sea: 1 };

/**
 * The campaign map as the campaign screen shows it: every tile revealed, the chosen civ as player 0,
 * each civ owning the cities of its historical realm (as the game starts). Each tile
 * belongs to its nearest city within reach, so neutral cities keep their own ground between realms.
 * Not a playable state: no units, no resources.
 */
export function campaignPreview(campaign: string, civ: string): GameState {
  const s = createGame({ opponents: 0, difficulty: 'normal', seed: 1, campaign, civ });
  s.units = [];
  for (const t of s.tiles) {
    t.resource = null;
    t.ruin = false;
  }
  s.territory = s.tiles.map((t, i) => {
    let best = -1;
    let bestD = Infinity;
    s.cities.forEach((c, k) => {
      const d = hexDistance(s, i, c.tile);
      if (d < bestD) [best, bestD] = [k, d];
    });
    const reach = t.terrain === 'sea' ? REALM_REACH.sea : REALM_REACH.land;
    return best >= 0 && bestD <= reach ? s.cities[best].owner : -1;
  });
  s.territoryCity = s.territory.map(() => -1);
  s.seen = s.tiles.map(() => 1);
  s.visible = s.tiles.map(() => 1);
  return s;
}

/** Hands each civ the cities of its historical realm (level 1 at least). */
function assignRealms(s: GameState, realms: Record<string, string[]>): void {
  s.players.forEach((p, k) => {
    for (const name of realms[p.civ!] ?? []) {
      const c = s.cities.find((x) => x.name === name);
      if (!c) throw new Error(`Realm of '${p.civ}' names unknown city '${name}'`);
      c.owner = k;
      c.level = Math.max(c.level, 1);
    }
  });
}

/**
 * The campaign's civs in player order, null when there is no campaign. The human's civ swaps places
 * with the first one, so the others keep their seats.
 */
function campaignCivs(campaign: string | null, civ: string | null): string[] | null {
  const all = campaign ? CAMPAIGNS[campaign]?.civs : undefined;
  if (!all) return null;
  const order = [...all];
  const k = civ ? order.indexOf(civ) : -1;
  if (k > 0) [order[0], order[k]] = [order[k], order[0]];
  return order;
}

/** A game's era: its campaign's, else its civ's, else the default. */
function gameEra(campaign: string | null, civ: string | null): EraId {
  return (campaign && eraOfCampaign(campaign)) || (civ && eraOfCiv(civ)) || DEFAULT_ERA;
}

/**
 * Civs for a quick game: the human's first, then the others of its era in a random order. Drawn from
 * its own stream of the seed, so a seed gives the same map and the same game with or without civs.
 */
function quickGameCivs(seed: number, era: EraId, civ: string, players: number): string[] {
  const others = shuffle({ rng: (seed ^ 0x2c1b3c6d) | 0 }, ERAS[era].civs.filter((c) => c !== civ));
  return [civ, ...others].slice(0, players);
}

/** Remember which units did nothing this turn: they heal when their next turn starts. */
export function endPlayerTurn(s: GameState, p: PlayerIndex) {
  for (const u of s.units) if (u.owner === p) u.rested = !u.moved && !u.attacked;
}

/**
 * The start of a player's turn: city income (with the difficulty's AI factor), then every city makes
 * food and labour, grows and sells its overflow; wounded units that rested heal, except in a besieged city.
 * Returns the gold gained and what happened in the cities.
 */
export function startPlayerTurn(s: GameState, p: PlayerIndex): { gold: number; events: GameEvent[] } {
  const rules = DIFFICULTIES[s.difficulty];
  const base = cityGold(s, p);
  let gold = isHuman(s, p) ? base : Math.floor(base * rules.aiIncomeFactor) + rules.aiIncomeBonus;
  const events: GameEvent[] = [];
  s.cities.forEach((c, k) => {
    if (c.owner !== p) return;
    const r = runCityTurn(s, k);
    gold += r.gold;
    events.push(...r.events);
  });
  s.players[p].gold += gold;
  const heal = playerBonus(s, p, 'heal');
  const mine = s.units.filter((u) => u.owner === p);
  const cut = new Set(s.cities.flatMap((c, k) => (c.owner === p && besieged(s, k) ? [c.tile] : [])));
  for (const u of mine) {
    const full = maxHp(u);
    if (u.rested && u.hp < full && !cut.has(u.tile)) u.hp = Math.min(full, u.hp + (s.territory[u.tile] === p ? 4 : 2) + heal);
    u.moved = false;
    u.attacked = false;
  }
  // Once a round, at the first living player's turn, militias recover.
  if (p === s.players.findIndex((x) => x.alive)) {
    for (const u of s.units) if (u.owner < 0) u.hp = Math.min(maxHp(u), u.hp + MILITIA_HEAL);
  }
  // Dervishes tend the friendly units next to them, rested or not.
  for (const d of mine) {
    const amount = UNIT_TYPES[d.type].heals;
    if (!amount) continue;
    for (const u of mine) if (u !== d && hexDistance(s, u.tile, d.tile) === 1) u.hp = Math.min(maxHp(u), u.hp + amount);
  }
  return { gold, events };
}

export type RoundStep =
  | { kind: 'aiTurnStarted'; player: PlayerIndex }
  | ({ kind: 'aiAction' } & AiAction)
  /** A new round began: truces may have run out. */
  | { kind: 'roundStarted'; turn: number; events: GameEvent[] }
  /**
   * A human's turn began. `income` is the gold they just received; `events` what happened in their
   * cities. `handover` is set when the device passes to another human (same-device play).
   */
  | { kind: 'humanTurnStarted'; player: PlayerIndex; turn: number; income: number; events: GameEvent[]; handover: boolean };

/**
 * Ends the current human's turn and plays every computer player up to the next human, who may be the
 * same one in the next round. Each yield is a step the UI can show. Ends with a human's turn started,
 * or with the game over. A new round starts each time play passes seat 0.
 */
export function* endTurn(s: GameState): Generator<RoundStep> {
  if (s.over || !isHuman(s, s.current)) return;
  const from = s.current;
  endPlayerTurn(s, from);
  let p = from;
  for (let guard = 0; guard <= s.players.length * 2 && !s.over; guard++) {
    p = (p + 1) % s.players.length;
    if (p === 0) {
      s.turn++;
      yield { kind: 'roundStarted', turn: s.turn, events: startRound(s) };
    }
    if (!s.players[p].alive) continue;
    s.current = p;
    if (isHuman(s, p)) {
      const handover = p !== s.viewer;
      switchViewer(s, p);
      const start = startPlayerTurn(s, p);
      refreshVisibility(s);
      yield { kind: 'humanTurnStarted', player: p, turn: s.turn, income: start.gold, events: start.events, handover };
      return;
    }
    yield { kind: 'aiTurnStarted', player: p };
    const start = startPlayerTurn(s, p);
    if (start.events.length) yield { kind: 'aiAction', player: p, events: start.events };
    for (const action of runAiTurn(s, p)) yield { kind: 'aiAction', ...action };
    endPlayerTurn(s, p);
  }
  if (s.over) s.current = s.viewer;
}

/** Runs endTurn to completion without pauses (tests, simulations). */
export function endTurnNow(s: GameState): RoundStep[] {
  return [...endTurn(s)];
}

/** Validates and repairs a parsed save. Returns null when it is not a usable game. */
export function restoreGame(data: unknown): GameState | null {
  const s = migrate(data);
  if (!s || s.version !== 9 || !Array.isArray(s.tiles) || !(s.cols > 0 && s.rows > 0) || s.tiles.length !== tileCount(s)) return null;
  if (!Array.isArray(s.cities) || !Array.isArray(s.units) || !Array.isArray(s.players)) return null;
  // A save is only ever written on a human's turn, but be safe.
  if (!isHuman(s, s.current)) s.current = s.viewer;
  refreshDerived(s);
  return s;
}

/** Brings older saves up to the current version. */
function migrate(data: unknown): GameState | null {
  const s = data as (Omit<GameState, 'version'> & { version: number }) | null;
  if (!s || typeof s !== 'object') return null;
  if (s.version === 1) {
    // Version 2 added campaigns: an old save is a quick game.
    s.campaign = null;
    if (Array.isArray(s.players)) for (const p of s.players) p.civ = null;
    s.version = 2;
  }
  if (s.version === 2) {
    // Version 3 stores the map size; every earlier map was the fixed 9 x 15 board.
    s.cols = QUICK_COLS;
    s.rows = QUICK_ROWS;
    s.version = 3;
  }
  if (s.version === 3) {
    // Version 4 adds the economy: buildings on tiles, food and labour stored in cities.
    // Old growth counted harvests; each harvest is now worth ECONOMY.harvestFood food.
    if (Array.isArray(s.tiles)) for (const t of s.tiles) t.building = null;
    if (Array.isArray(s.cities)) {
      for (const c of s.cities as (GameState['cities'][number] & { growth?: number })[]) {
        c.food = Math.max(0, Math.min((c.growth ?? 0) * ECONOMY.harvestFood, foodToGrow(c) - 1));
        c.labor = 0;
        delete c.growth;
      }
    }
    s.version = 4;
  }
  if (s.version === 4) {
    // Version 5 adds unit experience, city specialties and ruins.
    if (Array.isArray(s.units)) for (const u of s.units) Object.assign(u, { kills: 0, veteran: false });
    if (Array.isArray(s.cities)) for (const c of s.cities) c.specialty = null;
    if (Array.isArray(s.tiles)) for (const t of s.tiles) t.ruin = false;
    s.version = 5;
  }
  if (s.version === 5) {
    // Version 6 names the era; every earlier game was set among the Anatolian beyliks.
    s.era = DEFAULT_ERA;
    s.version = 6;
  }
  if (s.version === 6) {
    // Version 7 adds diplomacy and same-device play: one human at seat 0, no treaties yet.
    s.viewer = HUMAN;
    s.winner = null;
    s.diplomacy = { treaties: [], proposals: [], betrayals: [] };
    if (Array.isArray(s.players)) for (const p of s.players) p.seen = null;
    s.version = 7;
  }
  if (s.version === 7) {
    // Version 8 adds campaign events and objectives. Events already due do not fire late.
    if (Array.isArray(s.units)) for (const u of s.units) u.raid = null;
    s.scenario = initialScenario(s as GameState);
    if (s.scenario && s.campaign) s.scenario.fired = CAMPAIGNS[s.campaign].events.filter((e) => e.turn <= s.turn).map((e) => e.id);
    s.version = 8;
  }
  if (s.version === 8) {
    // Version 9 marks the map of the day; no earlier game was one.
    s.daily = null;
    s.version = 9;
  }
  return s as GameState;
}
