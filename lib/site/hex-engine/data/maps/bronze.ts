// Hand-drawn Eastern Mediterranean, c. 1300 BC, for the Bronze Age campaign: the Aegean to the Zagros,
// the Black Sea to Memphis. 36 x 24 odd-r grid over real geography: a column is 0.8° of longitude
// (20.0°E at col 0), a row 0.54° of latitude (42.0°N at row 0). Odd rows sit half a column further east.
// Drawn from coastlines and mountain ranges, then cities nudged by a tile or two so no two are closer
// than three tiles; the crowded Levant and Mesopotamia keep only their best-known cities.
import type { CampaignMap } from './types';

export const BRONZE_MAP: CampaignMap = {
  // ~ sea   . plain (deserts included)   f forest   ^ mountain
  terrain: [
    '.f........~~~~~~~~~~~~~~~~~~..^^^^^^', //  0  42.0°N  Thrace, Black Sea west coast
    '.fff^^^...~~~~~fffff~~~~~~.........^', //  1  41.5°N  Zalpa (Kaska coast)
    '.........~~~fff..^^^^^fffff^^.......', //  2  40.9°N  Pontic forests
    '.^..~~~~~~...........^^^^^..........', //  3  40.4°N  Marmara, Thracian Sea
    '.^..~~~~..................^^^^^.....', //  4  39.8°N  Iolkos, Troy, Hattusa
    '.^..~~~..f................^...^^....', //  5  39.3°N  Aegean
    '~~^...~~~................^...~......', //  6  38.8°N  Kanesh, Lake Van
    '~~...~~~.............^^^^^^^........', //  7  38.2°N  Thebes, Purushanda
    '~~f.~.~~~~.fffffff^^^^f.....^^......', //  8  37.7°N  Taurus slopes
    '~~..~~~~~..^^^^^^^...........^^.....', //  9  37.1°N  Mycenae, Miletus, Tarsus, Taurus
    '~~~.~~~~~~~~.~~...~~~.........^^....', // 10  36.6°N  Carchemish, Washukanni, Nineveh
    '~~~~~~~~~~~~~~~~~~~~..........^^....', // 11  36.1°N  Arbela, Zagros
    '~~~~~.~~~~~~~~~~~~.~............^...', // 12  35.5°N  Ugarit
    '~~~~~~..~~~~~~~..~~~f...........^...', // 13  35.0°N  Crete, Cyprus, Assur
    '~~~~~~~~~~~~~~~~~~~~^............^..', // 14  34.4°N  Kadesh, Palmyra
    '~~~~~~~~~~~~~~~~~~~.............^^..', // 15  33.9°N  Byblos, Susa
    '~~~~~~~~~~~~~~~~~~~~..............^.', // 16  33.4°N  Mari
    '~..~~~~~~~~~~~~~~~~...............^.', // 17  32.8°N  Damascus
    '~....~~~~~~~~~~~~~~................^', // 18  32.3°N  Megiddo, Babylon, Nippur
    '......~~~~~~~~~~~~.................^', // 19  31.7°N  Canaan coast
    '....................................', // 20  31.2°N  Nile delta, Pi-Ramesses
    '....................................', // 21  30.7°N  Gaza, Sais, Ur
    '...................................~', // 22  30.1°N  Persian Gulf
    '..................................~~', // 23  29.6°N  Memphis
  ],
  cities: [
    { name: 'Zalpa', col: 19, row: 1 },
    { name: 'İolkos', col: 3, row: 4 },
    { name: 'Truva', col: 8, row: 4 },
    { name: 'Hattuşa', col: 18, row: 4 },
    { name: 'Hayasa', col: 26, row: 4 },
    { name: 'Kaneş', col: 20, row: 6 },
    { name: 'Tuşpa', col: 30, row: 6 },
    { name: 'Teb', col: 4, row: 7 },
    { name: 'Puruşhanda', col: 15, row: 7 },
    { name: 'Mikene', col: 2, row: 9 },
    { name: 'Milavanda', col: 9, row: 9 },
    { name: 'Tarsa', col: 18, row: 9 },
    { name: 'Karkamış', col: 23, row: 10 },
    { name: 'Vaşukanni', col: 26, row: 10 },
    { name: 'Ninova', col: 29, row: 10 },
    { name: 'Arbil', col: 32, row: 11 },
    { name: 'Ugarit', col: 20, row: 12 },
    { name: 'Knossos', col: 7, row: 13 },
    { name: 'Alaşiya', col: 16, row: 13 },
    { name: 'Assur', col: 29, row: 13 },
    { name: 'Kadeş', col: 22, row: 14 },
    { name: 'Tadmor', col: 25, row: 14 },
    { name: 'Biblos', col: 19, row: 15 },
    { name: 'Suza', col: 35, row: 15 },
    { name: 'Mari', col: 27, row: 16 },
    { name: 'Dimaşk', col: 21, row: 17 },
    { name: 'Megiddo', col: 19, row: 18 },
    { name: 'Babil', col: 30, row: 18 },
    { name: 'Nippur', col: 33, row: 18 },
    { name: 'Per-Ramses', col: 14, row: 20 },
    { name: 'Sais', col: 11, row: 21 },
    { name: 'Gazze', col: 17, row: 21 },
    { name: 'Ur', col: 33, row: 21 },
    { name: 'Memfis', col: 13, row: 23 },
  ],
  // Royal seats.
  capitals: {
    hittite: 'Hattuşa',
    egypt: 'Memfis',
    assyria: 'Assur',
    babylon: 'Babil',
    mycenae: 'Mikene',
  },
  // Lands around 1300 BC. Troy, the Canaanite and Syrian city-states, Elam and the rest stay neutral.
  realms: {
    hittite: ['Hattuşa', 'Kaneş', 'Tarsa', 'Karkamış'],
    egypt: ['Memfis', 'Per-Ramses', 'Gazze'],
    // Adad-nirari I had just taken Hanigalbat, the heart of Mitanni.
    assyria: ['Assur', 'Ninova', 'Arbil', 'Vaşukanni'],
    babylon: ['Babil', 'Nippur', 'Ur'],
    mycenae: ['Mikene', 'Teb', 'Knossos'],
  },
};
