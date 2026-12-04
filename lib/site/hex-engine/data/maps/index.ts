// Hand-drawn campaign maps by id (campaigns.json names them). They stay TypeScript rather than JSON
// so each terrain row can carry its latitude and landmarks as a comment.
import { ANATOLIA_MAP } from './anatolia';
import { BRONZE_MAP } from './bronze';
import { ROMAN_MAP } from './roman';
import type { CampaignMap } from './types';

export const CAMPAIGN_MAPS: Record<string, CampaignMap> = {
  anatolia: ANATOLIA_MAP,
  bronze: BRONZE_MAP,
  roman: ROMAN_MAP,
};
