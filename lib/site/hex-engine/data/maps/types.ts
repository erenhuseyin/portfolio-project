// Shape of a hand-drawn campaign map. Plain data, turned into tiles and cities by buildCampaignMap.

export interface CampaignMap {
  /** One string per row, one character per column: `~` sea, `.` plain, `f` forest, `^` mountain. */
  terrain: string[];
  /** Every village on the map, at its historical place. */
  cities: { name: string; col: number; row: number }[];
  /** Civ id → name of the city it starts from. */
  capitals: Record<string, string>;
  /** Civ id → the cities it held when the campaign begins, capital included. Shown on the campaign screen. */
  realms: Record<string, string[]>;
}
