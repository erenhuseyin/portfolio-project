// Balance tables, read from the JSON files in ./data. Display names and descriptions live in src/i18n;
// these are numbers only. The rest of the engine imports them from here, never from the JSON directly.
import boatsJson from './data/boats.json';
import buildingsJson from './data/buildings.json';
import civsJson from './data/civs.json';
import difficultiesJson from './data/difficulties.json';
import economyJson from './data/economy.json';
import erasJson from './data/eras.json';
import mapSizesJson from './data/map-sizes.json';
import mapTypesJson from './data/map-types.json';
import personalitiesJson from './data/personalities.json';
import resourcesJson from './data/resources.json';
import rulesJson from './data/rules.json';
import specialtiesJson from './data/specialties.json';
import techsJson from './data/techs.json';
import unitsJson from './data/units.json';
import type { BaseUnitType, BuildingType, Difficulty, EraId, MapSize, MapType, Personality, ResourceType, Specialty, TechId, Terrain, UnitLook, UnitType } from './types';

export const MAX_PLAYERS: number = rulesJson.maxPlayers;
export const MAX_CITY_LEVEL: number = rulesJson.maxCityLevel;
export const HARVEST_COST: number = rulesJson.harvestCost;
export const START_GOLD: number = rulesJson.startGold;
export const VISION_RANGE: number = rulesJson.visionRange;
/** Fewest tiles between two villages or cities on a generated map (campaign maps are checked by a test). */
export const MIN_CITY_SPACING: number = rulesJson.minCitySpacing;
/** Fewest tiles between two starting capitals on a generated map. */
export const MIN_CAPITAL_SPACING: number = rulesJson.minCapitalSpacing;
/** From this level a city's territory reaches its second ring of tiles. */
export const WIDE_TERRITORY_LEVEL: number = rulesJson.wideTerritoryLevel;
/** From this level a city can take a specialty. */
export const SPECIALTY_LEVEL: number = rulesJson.specialtyLevel;
/** Kills that make a unit a veteran, and the health it gains. */
export const VETERAN_KILLS: number = rulesJson.veteranKills;
export const VETERAN_HP: number = rulesJson.veteranHp;
/** Ruins scattered on a random map, per player. */
export const RUINS_PER_PLAYER: number = rulesJson.ruinsPerPlayer;
/** Each city beyond the first adds this share of a technology's base cost. */
export const TECH_COST_PER_CITY: number = rulesJson.techCostPerCity;
/** Every neutral village is held by a militia: a spear with this much health that never moves. */
export const MILITIA_HP: number = rulesJson.militiaHp;
/** Health a militia regains each round. */
export const MILITIA_HEAL = 2;
/** Hostile units next to a city that put it under siege: it stores no food or labour and its garrison does not heal. */
export const SIEGE_UNITS: number = rulesJson.siegeUnits;

export interface DiplomacyRules {
  /** Turns a truce holds. */
  truceTurns: number;
  /** Turns a computer player remembers a broken treaty. */
  trustTurns: number;
  /** Turns of truce before a computer player considers an alliance. */
  allianceAfter: number;
  /** Chance a computer player makes an offer it wants, per rival and turn. */
  offerChance: number;
  /** A player with this many times the cities of the next one leads; no one helps the leader. */
  leaderShare: number;
}
export const DIPLOMACY: DiplomacyRules = rulesJson.diplomacy;

export interface UnitStats {
  cost: number;
  hp: number;
  attack: number;
  defense: number;
  movement: number;
  range: number;
  tech: TechId | null;
  mounted?: boolean;
  /** Tiles it sees (VISION_RANGE when not set). */
  vision?: number;
  /** At its owner's turn start, friendly units next to it heal this much. */
  heals?: number;
  /** Ignores the defence bonus of a unit standing in a city (walls included). */
  siege?: boolean;
  /** Heavy armour (shields, heavy horse): horse archers hurt it less. Units replacing it are armoured too. */
  armored?: boolean;
  /** Damage it deals to armoured units, as a share of the usual (horse archers). */
  vsArmor?: number;
  /** May still move after attacking, if it had not moved before. */
  escape?: boolean;
  /** Only this civilization trains it, in place of `replaces`. */
  civ?: string;
  replaces?: UnitType;
}

export type TechBranch = 'economy' | 'military' | 'naval' | 'administration';

/** Passive effects a technology gives its owner, added up over all its technologies. */
export interface TechBonus {
  /** Extra food from each working farm / fishery. */
  farmFood?: number;
  fisheryFood?: number;
  /** Extra gold from each city. */
  cityGold?: number;
  /** Added to the market rate. */
  marketRate?: number;
  /** Extra workers per city. */
  workers?: number;
  /** Extra labour each city makes per turn. */
  cityLabor?: number;
  /** Extra storage per city. */
  storage?: number;
  /** Extra vision for every unit and city. */
  vision?: number;
  /** Extra healing for units that rest. */
  heal?: number;
  /** Gold off every technology. */
  techDiscount?: number;
  /** Added to the kills a unit needs to become a veteran. */
  veteranKills?: number;
}

/** A civilization's passive bonus: the technology bonuses, plus a few of its own. */
export interface CivBonus extends TechBonus {
  /** Gold for taking a city, per level of the city. */
  captureGold?: number;
  /** Share added to the forest and mountain defence bonus. */
  roughDefense?: number;
  /** Added to the walls' city defence bonus. */
  wallDefense?: number;
  /** Extra gold from each working mine. */
  mineGold?: number;
  /** Share off the price of mounted units. */
  mountedDiscount?: number;
}

export interface CivStats {
  color: string;
  /** How it plays as a computer player. */
  personality: Personality;
  bonus: CivBonus;
  /** Names its cities take in a quick game: the capital gets the first, each village it takes the next free one. */
  cities: string[];
  /** Its own galley, in place of the usual one. */
  galley?: Pick<UnitStats, 'attack' | 'defense' | 'movement' | 'range'>;
}

export interface TechStats {
  branch: TechBranch;
  /** 1 to 4: how deep in its branch it sits. */
  tier: number;
  baseCost: number;
  /** All of these must be known first. */
  requires: TechId[];
  bonus?: TechBonus;
}

export interface SpecialtyStats {
  tech: TechId;
  /** Only a city next to the sea can take it. */
  coastal?: boolean;
  gold?: number;
  marketRateFactor?: number;
  /** Units trained in the city start as veterans. */
  veteranUnits?: boolean;
  techDiscount?: number;
  /** Extra food from each working fishery of the city. */
  fisheryFood?: number;
}

export interface EraStats {
  /** Civilizations a player can lead in this era, in emblem order. An era without civs is not playable yet. */
  civs: string[];
  /** The campaign set in this era, if there is one (data/campaigns.json). */
  campaign: string | null;
  /**
   * Units drawn with another figure in this era (names are in src/i18n). A civ's unique unit takes the
   * look of the unit it replaces.
   */
  looks: Partial<Record<UnitType, UnitLook>>;
}

export interface MapSizeRules {
  cols: number;
  rows: number;
  /** Most AI players a quick game of this size can hold. */
  maxOpponents: number;
}

/** Knobs of the random map generator (map.ts). */
export interface MapTypeRules {
  /** Share of tiles that start as sea, before specks are sunk. */
  seaShare: number;
  /** Smoothing passes over the noise: more passes give bigger, rounder land masses. */
  smoothing: number;
  /** Added to the noise on the outermost ring, the next ring, and everywhere else. */
  edge: [number, number, number];
  /** Pull towards land in the middle of the map (0 = none). */
  centre: number;
  /** 'many': every island of a few tiles stays; 'one': only the largest land mass stays. */
  landMasses: 'many' | 'one';
  /** A map with less land than this share of its tiles is thrown away. */
  minLandShare: number;
}

export interface BuildingStats {
  /** Terrain it can stand on; `shore` limits sea buildings to water next to land. */
  terrain: Terrain[];
  shore?: boolean;
  /** Only on a tile with this resource, which the building then works for good instead of one harvest. */
  resource?: ResourceType;
  tech: TechId | null;
  /** At most this many per city (granary). */
  perCity?: number;
  /** Runs without a worker and never stands idle (granary, quarter). */
  noWorker?: boolean;
  /**
   * Goes up only on a tile with this building and takes its place, keeping its worker (a windmill
   * over a farm). Its yield is the whole tile's; tearing it down leaves the building under it.
   */
  on?: BuildingType;
  /** Paid in gold by the player and in labour by the city whose territory the tile is in. */
  cost: { gold: number; labor: number };
  /** Every turn, for that city. A building that costs labour stands idle in a turn the city cannot pay. */
  yield: { food?: number; labor?: number; gold?: number };
  /** Extra storage for the city's food and labour. */
  storage?: number;
}

export interface EconomyRules {
  /** Gold a city of level n brings each turn is cityGold[n - 1]; a capital brings capitalGold more. */
  cityGold: number[];
  capitalGold: number;
  /** Food a city needs to grow from level n to n + 1 is growth[n - 1]. */
  growth: number[];
  /** Food every owned city makes each turn, and the extra a capital makes. */
  cityFood: number;
  capitalFood: number;
  /** Labour a city makes each turn: cityLaborBase + cityLaborPerLevel * level (plus buildings). */
  cityLaborBase: number;
  cityLaborPerLevel: number;
  /** A city staffs as many producing buildings as its level plus this; the rest stand idle. */
  extraWorkers: number;
  /** A city stores storageBase + storagePerLevel * level of food and of labour (plus buildings). */
  storageBase: number;
  storagePerLevel: number;
  /** Gold for each unit of food or labour sold at the market when storage overflows (rounded down). */
  marketRate: number;
  /** Food a harvest gives the city. */
  harvestFood: number;
}

export type BoatType = 'raft' | 'galley';

export interface ResourceStats {
  tech: TechId | null;
}

export interface PersonalityRules {
  /** Added to the army a computer player keeps. */
  extraUnits: number;
  /** Chance it puts up a building when one is worth it. */
  buildChance: number;
  techWeight: Record<TechBranch, number>;
  /** Added to the path length to a neutral village, and to a rival's city or unit, when picking a goal: lower is wanted more. */
  villageWeight: number;
  rivalWeight: number;
  /** Extra score for training these roles. */
  trainBonus: Partial<Record<BaseUnitType, number>>;
  /** How readily it accepts and offers treaties. */
  peace: number;
}

export interface DifficultyRules {
  /** Starting gold for each AI. */
  aiStartGold: number;
  /** Multiplier on AI income. */
  aiIncomeFactor: number;
  /** Flat gold every AI gets each turn. */
  aiIncomeBonus: number;
  /** AIs leave the human alone until this turn has ended. */
  peaceTurns: number;
  /** Added to the army size an AI aims for. */
  extraUnits: number;
  /** Badly wounded AI units fall back to heal. */
  retreat: boolean;
  /** AI capitals start at this level. */
  aiCapitalLevel: number;
}

// `satisfies` checks at compile time that every id in the type has an entry in its JSON file.
// Ids are plain strings in JSON, so the narrower id types are applied with a cast; the data test
// (__tests__/data.test.ts) checks that every reference names a real id and that no file has extra ids.
export const UNIT_TYPES = (unitsJson satisfies Record<UnitType, unknown>) as Record<UnitType, UnitStats>;
export const TECHS = techsJson as Record<TechId, TechStats>;
export const CIVS = civsJson as Record<string, CivStats>;
export const SPECIALTIES = (specialtiesJson satisfies Record<Specialty, unknown>) as Record<Specialty, SpecialtyStats>;
export const RESOURCES = (resourcesJson satisfies Record<ResourceType, unknown>) as Record<ResourceType, ResourceStats>;
export const DIFFICULTIES: Record<Difficulty, DifficultyRules> = difficultiesJson;
export const PERSONALITIES = (personalitiesJson satisfies Record<Personality, unknown>) as Record<Personality, PersonalityRules>;
export const PERSONALITY_ORDER = Object.keys(PERSONALITIES) as Personality[];
export const BUILDINGS = (buildingsJson satisfies Record<BuildingType, unknown>) as Record<BuildingType, BuildingStats>;
export const ECONOMY: EconomyRules = economyJson;
export const MAP_SIZES: Record<MapSize, MapSizeRules> = mapSizesJson;
export const ERAS = (erasJson satisfies Record<EraId, unknown>) as Record<EraId, EraStats>;
export const MAP_TYPES = (mapTypesJson satisfies Record<MapType, unknown>) as Record<MapType, MapTypeRules>;

/** Size of the original fixed board; saves from before map sizes (version 2) used it. Never change these. */
export const QUICK_COLS = 9;
export const QUICK_ROWS = 15;

/** A land unit at sea fights and moves with its boat's stats instead of its own. */
export const BOATS: Record<BoatType, Pick<UnitStats, 'attack' | 'defense' | 'movement' | 'range'>> = boatsJson;

/** Display order: the order of the JSON files. */
export const UNIT_ORDER = Object.keys(UNIT_TYPES) as UnitType[];
export const CIV_ORDER = Object.keys(CIVS);
/** Each civ's unique unit, if it has one (Candaroğulları has a galley instead). */
export const CIV_UNITS: Record<string, UnitType | undefined> = Object.fromEntries(
  UNIT_ORDER.flatMap((t) => (UNIT_TYPES[t].civ ? [[UNIT_TYPES[t].civ!, t]] : [])),
);
export const TECH_ORDER = Object.keys(TECHS) as TechId[];
export const TECH_BRANCHES: TechBranch[] = ['economy', 'military', 'naval', 'administration'];
export const SPECIALTY_ORDER = Object.keys(SPECIALTIES) as Specialty[];
export const DIFFICULTY_ORDER = Object.keys(DIFFICULTIES) as Difficulty[];
export const MAP_SIZE_ORDER = Object.keys(MAP_SIZES) as MapSize[];
export const MAP_TYPE_ORDER = Object.keys(MAP_TYPES) as MapType[];
/** Eras in historical order. */
export const ERA_ORDER = Object.keys(ERAS) as EraId[];
/** The era of games that name none (old saves, quick games without civs). */
export const DEFAULT_ERA: EraId = 'beylik';
/** An era can be played once it has civilizations. */
export const eraPlayable = (era: EraId) => ERAS[era].civs.length > 0;
/** The era a civilization belongs to, or null for an unknown civ. */
export function eraOfCiv(civ: string): EraId | null {
  return ERA_ORDER.find((e) => ERAS[e].civs.includes(civ)) ?? null;
}
/** The era of a campaign, or null for an unknown campaign. */
export function eraOfCampaign(campaign: string): EraId | null {
  return ERA_ORDER.find((e) => ERAS[e].campaign === campaign) ?? null;
}
/** Most AI players a quick game can have on a map of this size in this era: one civ per player. */
export function maxOpponents(mapSize: MapSize, era: EraId): number {
  return Math.max(1, Math.min(MAP_SIZES[mapSize].maxOpponents, ERAS[era].civs.length - 1));
}
export const BUILDING_ORDER = Object.keys(BUILDINGS) as BuildingType[];
