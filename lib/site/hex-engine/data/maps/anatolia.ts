// Hand-drawn Anatolia, c. 1330, for the Anatolian Beyliks campaign.
// 33 x 20 odd-r grid laid over real geography: a column is ~0.49° of longitude (25.8°E at col 0),
// a row ~0.33° of latitude (42.7°N at row 0). Odd rows sit half a column further east.
// Villages stand at their historical places, nudged by a tile where two would be closer than three tiles.
import type { CampaignMap } from './types';

export const ANATOLIA_MAP: CampaignMap = {
  // ~ sea   . plain   f forest   ^ mountain
  terrain: [
    '.f..~~~~~~~~~~~~~~~~~~~~~~~~~~~~~', //  0  42.7°N  Black Sea
    'f.f..~~~~~~~~~~~~~~~~~~~~~~~~~~~~', //  1  42.3°N  Süzebolu
    'fff.~~~~~~~~~~~~~~~..~~~~~~~~~~~~', //  2  42.0°N  Strandzha, Sinop
    '...f~~~~~~~~~~f..f...~~~~~~~~~~~~', //  3  41.7°N  Edirne
    '...ff~~~~~~~~~f..f....~~~~~~~~~~~', //  4  41.3°N  Kastamonu
    '.......f..fffffff..f...ff~~~.ff^^', //  5  41.0°N  Black Sea coast, İstanbul, Samsun, Trabzon
    '.~~~~~~~..f.ff...^..ff.f^^fff..^f', //  6  40.7°N  Sea of Marmara, Dardanelles, Bolu
    'f..f~~~~.ff.ff...^..f..f^^ff..^ff', //  7  40.3°N  Biga, Pontic mountains, Amasya
    '~......ff.........f..f..f^^^..^..', //  8  40.0°N  Bursa, Söğüt, Ankara, Erzurum
    '~ff...ff..........ff........^^...', //  9  39.7°N  Balıkesir, Sivas, Erzincan
    '~~f....f..........ff.........^^.^', // 10  39.3°N
    '~~..^.....f.........ff.ff^^^.^^..', // 11  39.0°N  Kütahya, Kırşehir
    '~~...^^....^...~~.....f.ff...^^.^', // 12  38.7°N  Tuz Gölü, İzmir, Kayseri, Malatya
    '~...^^.....^...~~....f^.ff..^^..^', // 13  38.3°N  Elbistan
    '~~~...^..f..f......^^.ff.......^^', // 14  38.0°N  Eğirdir, Konya, Niğde, Diyarbakır
    '~~~.ff^^.^^^........ffff....^^..^', // 15  37.7°N  Aydın, Denizli
    '~~~..ff^..^^........ffff.....^^.^', // 16  37.3°N
    '~~..~..^ff...^fffff...^..........', // 17  37.0°N  Muğla, Antalya, Larende, Adana, Urfa, Mardin
    '~~~~~~~f^^f~~.^fff~~~~~..........', // 18  36.7°N  Lycia, Gulf of Antalya, Rough Cilicia, Alaiye
    '~~~~~~ff^f~~~~^^^f~~~~~..........', // 19  36.3°N  Mediterranean coast
  ],
  cities: [
    { name: 'Süzebolu', col: 4, row: 1 },
    { name: 'Sinop', col: 19, row: 2 },
    { name: 'Edirne', col: 1, row: 3 },
    { name: 'Kastamonu', col: 16, row: 4 },
    { name: 'İstanbul', col: 6, row: 5 },
    { name: 'Samsun', col: 23, row: 5 },
    { name: 'Trabzon', col: 28, row: 5 },
    { name: 'Bolu', col: 12, row: 6 },
    { name: 'Amasya', col: 21, row: 7 },
    { name: 'Bursa', col: 6, row: 8 },
    { name: 'Söğüt', col: 9, row: 8 },
    { name: 'Ankara', col: 15, row: 8 },
    { name: 'Erzurum', col: 32, row: 8 },
    { name: 'Balıkesir', col: 3, row: 9 },
    { name: 'Sivas', col: 23, row: 9 },
    { name: 'Erzincan', col: 28, row: 9 },
    { name: 'Kütahya', col: 8, row: 11 },
    { name: 'Kırşehir', col: 17, row: 11 },
    { name: 'İzmir', col: 2, row: 12 },
    { name: 'Kayseri', col: 20, row: 12 },
    { name: 'Malatya', col: 25, row: 12 },
    { name: 'Elbistan', col: 22, row: 13 },
    { name: 'Eğirdir', col: 10, row: 14 },
    { name: 'Konya', col: 13, row: 14 },
    { name: 'Niğde', col: 18, row: 14 },
    { name: 'Diyarbakır', col: 30, row: 14 },
    { name: 'Aydın', col: 3, row: 15 },
    { name: 'Denizli', col: 7, row: 15 },
    { name: 'Muğla', col: 5, row: 17 },
    { name: 'Antalya', col: 10, row: 17 },
    { name: 'Larende', col: 15, row: 17 },
    { name: 'Adana', col: 19, row: 17 },
    { name: 'Urfa', col: 26, row: 17 },
    { name: 'Mardin', col: 31, row: 17 },
    { name: 'Alaiye', col: 13, row: 18 },
  ],
  // Historical seats.
  capitals: {
    osman: 'Söğüt',
    karaman: 'Larende',
    candar: 'Kastamonu',
    dulkadir: 'Elbistan',
    ramazan: 'Adana',
    byzantium: 'İstanbul',
    trebizond: 'Trabzon',
    eretna: 'Sivas',
    aydin: 'Aydın',
    karakoyunlu: 'Erzurum',
  },
  // Lands around 1330. Cities left out (Germiyan, Saruhan, Karesi, Hamid, Mamluk Syria...) stay neutral.
  // Eretna's emirs ruled a wide land only loosely, so it starts with its core cities alone.
  realms: {
    osman: ['Söğüt', 'Bursa'],
    karaman: ['Larende', 'Konya'],
    candar: ['Kastamonu', 'Sinop'],
    dulkadir: ['Elbistan'],
    ramazan: ['Adana'],
    byzantium: ['İstanbul', 'Edirne', 'Süzebolu'],
    trebizond: ['Trabzon'],
    eretna: ['Sivas', 'Kayseri', 'Amasya', 'Ankara'],
    aydin: ['Aydın', 'İzmir'],
    karakoyunlu: ['Erzurum', 'Erzincan'],
  },
};
