// World content that ends up inside the saved game (not UI text), read from the JSON files in ./data.
import campaignsJson from './data/campaigns.json';
import cityNamesJson from './data/city-names.json';
import civsJson from './data/civs.json';
import colorsJson from './data/colors.json';
import { CAMPAIGN_MAPS } from './data/maps';
import type { CampaignMap } from './data/maps/types';
import type { ObjectiveKind, UnitType } from './types';

/** Village names for random quick-game maps. */
export const CITY_NAMES: readonly string[] = cityNamesJson;

/** A campaign event: at the start of `turn`, raiders appear near one of the `near` cities and roam for `turns` turns. */
export interface CampaignEvent {
  id: string;
  turn: number;
  near: string[];
  units: UnitType[];
  veteran?: boolean;
  turns: number;
}

/**
 * A goal for the human leading a civ. `capture`: hold every listed city at once. `hold`: still hold
 * them at turn `by`. `cities`: hold `count` cities. `survive`: be alive at turn `by`. Without `by`
 * there is no deadline. The main objective wins the campaign; the others pay `gold`.
 */
export interface CampaignObjective {
  id: string;
  kind: ObjectiveKind;
  cities?: string[];
  count?: number;
  by?: number;
  main?: boolean;
  gold?: number;
}

export interface Campaign {
  civs: string[];
  map: CampaignMap;
  events: CampaignEvent[];
  /** Civ id → its objectives, the main one first. */
  objectives: Record<string, CampaignObjective[]>;
}

/** Campaigns: an era's civilizations on a historical map, with their events and objectives. */
export const CAMPAIGNS: Record<string, Campaign> = Object.fromEntries(
  Object.entries(campaignsJson).map(([id, c]) => {
    const map = CAMPAIGN_MAPS[c.map];
    if (!map) throw new Error(`Campaign '${id}' uses unknown map '${c.map}'`);
    const campaign: Campaign = {
      civs: c.civs,
      map,
      events: c.events as CampaignEvent[],
      objectives: c.objectives as Record<string, CampaignObjective[]>,
    };
    const known = new Set(map.cities.map((x) => x.name));
    const names = [...campaign.events.flatMap((e) => e.near), ...Object.values(campaign.objectives).flat().flatMap((o) => o.cities ?? [])];
    for (const n of names) if (!known.has(n)) throw new Error(`Campaign '${id}' names unknown city '${n}'`);
    return [id, campaign];
  }),
);

// Told apart by brightness as well as hue, so they survive colour blindness; banners add a shape per player.
// The first four are the quick-game colours; campaigns use up to ten (MAX_PLAYERS).
// Light and dark pairs (ivory/charcoal, light cyan/blue, brown/red) keep neighbours apart by brightness.
export const PLAYER_COLORS: readonly string[] = colorsJson.players;

/** Each campaign civ has its own colour, whoever leads it, so a civ looks the same in every game. */
export const CIV_COLORS: Record<string, string> = Object.fromEntries(Object.entries(civsJson).map(([id, civ]) => [id, civ.color]));

/** Unowned cities and anything without a player. */
export const NEUTRAL_COLOR: string = colorsJson.neutral;
