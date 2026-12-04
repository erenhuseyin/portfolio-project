// Every state change returns events describing what happened. The engine never plays a
// sound or an animation itself; the UI turns these events into feedback.
import type { BuildingType, GameResult, PlayerIndex, Specialty, TechId, TileIndex, TreatyKind, Unit } from './types';

export type GameEvent =
  | { type: 'moved'; unitId: number; from: TileIndex; to: TileIndex; toSea: boolean }
  | { type: 'attacked'; attackerId: number; defenderId: number; from: TileIndex; to: TileIndex; damage: number }
  | { type: 'retaliated'; attackerId: number; tile: TileIndex; damage: number }
  /** `unit` is a snapshot taken just before removal, so the UI can fade it out. */
  | { type: 'died'; unit: Unit; afterRetaliation: boolean }
  | { type: 'trained'; unitId: number; tile: TileIndex; owner: PlayerIndex }
  | { type: 'captured'; tile: TileIndex; owner: PlayerIndex; previousOwner: PlayerIndex; cityIndex: number; /** Gold plundered (Osmanoğulları). */ loot: number }
  | { type: 'harvested'; tile: TileIndex; owner: PlayerIndex; cityIndex: number }
  | { type: 'cityGrew'; tile: TileIndex; owner: PlayerIndex; cityIndex: number; level: number }
  | { type: 'researched'; owner: PlayerIndex; tech: TechId }
  /** A unit became a veteran. */
  | { type: 'promoted'; unitId: number; tile: TileIndex; owner: PlayerIndex }
  | { type: 'specialized'; tile: TileIndex; owner: PlayerIndex; cityIndex: number; specialty: Specialty }
  /** A unit stepped into ruins and found something. */
  | {
      type: 'ruinExplored';
      tile: TileIndex;
      owner: PlayerIndex;
      reward: 'gold' | 'food' | 'tech' | 'veteran';
      amount?: number;
      cityIndex?: number;
      tech?: TechId;
    }
  | { type: 'built'; tile: TileIndex; owner: PlayerIndex; building: BuildingType; cityIndex: number }
  | { type: 'demolished'; tile: TileIndex; owner: PlayerIndex; building: BuildingType; cityIndex: number }
  /** Storage overflowed and the market bought the surplus. */
  | { type: 'sold'; tile: TileIndex; owner: PlayerIndex; cityIndex: number; gold: number }
  | { type: 'playerDefeated'; player: PlayerIndex }
  | { type: 'treatySigned'; a: PlayerIndex; b: PlayerIndex; kind: TreatyKind }
  /** A truce ran out, or `a` broke the treaty by declaring war on `b`. */
  | { type: 'treatyEnded'; a: PlayerIndex; b: PlayerIndex; kind: TreatyKind; reason: 'expired' | 'broken' }
  /** An offer waits for a human's answer. */
  | { type: 'proposalMade'; from: PlayerIndex; to: PlayerIndex; kind: TreatyKind }
  | { type: 'proposalRefused'; from: PlayerIndex; to: PlayerIndex; kind: TreatyKind }
  /** A campaign event: raiders appeared around `tile`, near the city `cityIndex`. */
  | { type: 'raidersArrived'; raid: string; tile: TileIndex; cityIndex: number; count: number }
  /** Raiders sacked a city: it is neutral now, a level lower, and its owner lost `gold`. */
  | { type: 'cityRaided'; raid: string; tile: TileIndex; cityIndex: number; previousOwner: PlayerIndex; gold: number }
  /** A raid's time ran out: its roaming units left (those holding a city stay as its militia). */
  | { type: 'raidersLeft'; raid: string; count: number }
  | { type: 'objectiveDone'; id: string; main: boolean; gold: number }
  | { type: 'objectiveFailed'; id: string }
  | { type: 'gameOver'; result: GameResult };

/** Tiles an event happens on, used to decide whether the human can see it. */
export function eventTiles(e: GameEvent): TileIndex[] {
  switch (e.type) {
    case 'moved':
      return [e.from, e.to];
    case 'attacked':
      return [e.from, e.to];
    case 'retaliated':
    case 'trained':
    case 'captured':
    case 'harvested':
    case 'cityGrew':
    case 'built':
    case 'demolished':
    case 'promoted':
    case 'specialized':
    case 'ruinExplored':
    case 'sold':
    case 'cityRaided':
      return [e.tile];
    case 'died':
      return [e.unit.tile];
    default:
      return [];
  }
}
