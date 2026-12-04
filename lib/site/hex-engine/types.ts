// Core game model. Everything in GameState is plain JSON so a save is just JSON.stringify(state).
import type techsJson from './data/techs.json';

export type Terrain = 'sea' | 'plain' | 'forest' | 'mountain';
export type ResourceType = 'fruit' | 'game' | 'fish';
export type BaseUnitType = 'spear' | 'archer' | 'rider' | 'shield' | 'scout' | 'dervish' | 'knight' | 'catapult';
/** A civilization's own unit, trained in place of the base unit it replaces (data/units.json `civ`, `replaces`). */
export type UniqueUnitType =
  | 'akinci'
  | 'turkmenArcher'
  | 'yorukSpear'
  | 'turkmenCavalry'
  | 'cataphract'
  | 'crossbowman'
  | 'horseArcher'
  | 'nomadRider'
  | 'hittiteChariot'
  | 'assyrianRam'
  | 'babylonArcher'
  | 'pharaohChariot'
  | 'mycenaeanSpear'
  | 'legionary'
  | 'gallicCavalry'
  | 'germanSpear'
  | 'balearicSlinger'
  | 'parthianArcher'
  | 'warElephant'
  | 'armenianCataphract'
  | 'peltast';
export type UnitType = BaseUnitType | UniqueUnitType;
/** The figure a unit is drawn with: a base unit's, or one only some eras use. */
export type UnitLook = BaseUnitType | 'chariot' | 'ram' | 'elephant';
/** Every technology id: the keys of data/techs.json. */
export type TechId = keyof typeof techsJson;
/** A level-3 city's permanent specialty (data/specialties.json). */
export type Specialty = 'bazaar' | 'barracks' | 'madrasa' | 'harbor';
export type BuildingType = 'farm' | 'orchard' | 'huntingCamp' | 'windmill' | 'fishery' | 'lumberCamp' | 'quarry' | 'mine' | 'quarter' | 'granary';
export type Difficulty = 'easy' | 'normal' | 'hard';
/** Quick-game map size and shape (see data/map-sizes.json and data/map-types.json). */
export type MapSize = 'small' | 'medium' | 'large' | 'huge';
/** A historical era (data/eras.json): its civilizations, campaign, and unit and technology names and looks. */
export type EraId = 'bronze' | 'roman' | 'beylik';
export type MapType = 'archipelago' | 'continent' | 'lakes';
export type GameResult = 'win' | 'lose';

/** A tile index into the board, 0..cols*rows-1 (row-major, odd-r offset hex grid). */
export type TileIndex = number;
/** A player index. 0 is always a human player (more seats are human in same-device play), -1 means "no owner". */
export type PlayerIndex = number;

export interface Tile {
  terrain: Terrain;
  resource: ResourceType | null;
  /** A building on the tile; it works for the city whose territory the tile is in. */
  building: BuildingType | null;
  /** Ruins hidden under the fog: the first unit to step in claims a reward. */
  ruin: boolean;
  /** Index into GameState.cities when a village or city stands here. */
  city: number | null;
}

export interface City {
  tile: TileIndex;
  owner: PlayerIndex;
  /** 0 for a neutral village, 1..MAX_CITY_LEVEL once owned. */
  level: number;
  /** Food stored towards the next level (see economy.json `growth`). */
  food: number;
  /** Labour stored for building and running buildings, up to the city's storage. */
  labor: number;
  capital: boolean;
  name: string;
  /** Chosen once from level 3, permanent. */
  specialty: Specialty | null;
}

export interface Unit {
  id: number;
  type: UnitType;
  owner: PlayerIndex;
  tile: TileIndex;
  hp: number;
  moved: boolean;
  attacked: boolean;
  /** True when the unit did nothing last turn, so it heals at the start of the next. */
  rested: boolean;
  /** The city that trained it and whose unit cap it counts against, or -1. */
  home: number;
  /** Enemy units it has killed; a veteran has more health. */
  kills: number;
  veteran: boolean;
  /** Raiders (owner -1) brought by a campaign event: that event's id. Null for every other unit. */
  raid: string | null;
}

export interface Player {
  gold: number;
  techs: Partial<Record<TechId, true>>;
  alive: boolean;
  ai: boolean;
  /** Civilization id (data/civs.json): names, banner, unique unit and bonus. Null for a quick game without civs. */
  civ: string | null;
  /**
   * A human's map memory while another human is at the device (same-device play): tiles they have
   * seen. Null for computer players and for the human whose memory is in GameState.seen.
   */
  seen: number[] | null;
}

/** A truce stops fighting for some turns; an alliance lasts until someone breaks it. */
export type TreatyKind = 'truce' | 'alliance';

export interface Treaty {
  a: PlayerIndex;
  b: PlayerIndex;
  kind: TreatyKind;
  /** Turn it was signed. */
  since: number;
  /** Last turn a truce holds (it lasts DIPLOMACY.truceTurns turns, the one it was signed in first); null for an alliance. */
  until: number | null;
}

/** An offer of a treaty and its answer. Kept for the turn it was made, so no one asks twice a turn. */
export interface Proposal {
  from: PlayerIndex;
  to: PlayerIndex;
  kind: TreatyKind;
  turn: number;
  answer: 'pending' | 'accepted' | 'refused';
}

export interface Diplomacy {
  treaties: Treaty[];
  proposals: Proposal[];
  /** Treaties broken by declaring war: computer players remember who cannot be trusted. */
  betrayals: { by: PlayerIndex; against: PlayerIndex; turn: number }[];
}

/** How a computer player leans: it shapes what it builds, trains and learns, and how it treats offers. */
export type Personality = 'aggressive' | 'builder' | 'expansionist';

/** A campaign goal for the human (data/campaigns.json `objectives`). */
export type ObjectiveKind = 'capture' | 'hold' | 'cities' | 'survive';
export type ObjectiveStatus = 'open' | 'done' | 'failed';

/** Scenario progress in a campaign: events that have happened and the human's objectives. */
export interface ScenarioState {
  /** Ids of the campaign events that have fired. */
  fired: string[];
  objectives: { id: string; status: ObjectiveStatus }[];
}

export interface GameState {
  version: 9;
  /** The era the game is set in: it picks the civs, and the names and looks of units and technologies. */
  era: EraId;
  /** Map size in tiles. tiles, seen and the derived arrays all have cols * rows entries. */
  cols: number;
  rows: number;
  /** Campaign id (see CAMPAIGNS), or null for a quick game on a random map. */
  campaign: string | null;
  difficulty: Difficulty;
  turn: number;
  /** Whose turn it is. */
  current: PlayerIndex;
  /**
   * The human whose eyes the map shows: whose fog, vision and units. The one human in a normal game;
   * in same-device play the human at the device (it stays on the last human during computer turns).
   */
  viewer: PlayerIndex;
  /** The result for the viewer. */
  over: GameResult | null;
  /** The last player standing once the game is over (null while it runs, or when every human lost). */
  winner: PlayerIndex | null;
  diplomacy: Diplomacy;
  /** Campaign events and objectives; null in a quick game. */
  scenario: ScenarioState | null;
  /** The day (UTC, YYYY-MM-DD) when this game is that day's map of the day; null otherwise. */
  daily: string | null;
  tiles: Tile[];
  cities: City[];
  units: Unit[];
  players: Player[];
  nextUnitId: number;
  /** Tiles the viewer has ever seen (1) or not (0). */
  seen: number[];
  /** Seeded RNG state, saved with the game so a loaded game continues identically. */
  rng: number;

  // Derived data. Saved for convenience but always rebuilt by refreshDerived().
  /** Owner of each tile's territory, or -1. */
  territory: PlayerIndex[];
  /** City whose territory covers each tile, or -1. */
  territoryCity: number[];
  /** Tiles the viewer (and its allies) can see right now. */
  visible: number[];
}
