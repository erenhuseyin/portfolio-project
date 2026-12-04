// Hand-drawn Roman world, c. 60 BC, for the Roman Age campaign: Ireland to the Caspian, the Baltic to
// Memphis. 44 x 30 odd-r grid over real geography: a column is 1.5° of longitude (10.0°W at col 0),
// a row 1.01° of latitude (55.5°N at row 0). Odd rows sit half a column further east.
// Drawn from coastlines and mountain ranges, then cities nudged by a tile or two so no two are closer
// than three tiles; at this scale Italy, Greece and the Levant keep only their best-known cities.
// The hills east of Rome are forest rather than Apennine mountain, so the capital has farmland.
import type { CampaignMap } from './types';

export const ROMAN_MAP: CampaignMap = {
  // ~ sea   . plain (deserts included)   f forest   ^ mountain
  terrain: [
    '~~~~..~~~~~~~.~~~~~~~.......................', //  0  55.5°N  Ireland, North Sea, Baltic
    '...~..~~~~~~..~~~~~.........................', //  1  54.5°N  Eburacum
    '...~~.f~~~~~................................', //  2  53.5°N  Elbe mouth (Treva)
    '...~f...~~...ffff...........................', //  3  52.5°N  Germania
    '~~~~~...~...f....ff.........................', //  4  51.5°N  Camulodunum, Calisia
    '~~~..~~~..f.........fff.....................', //  5  50.5°N  Mattium, Marobudum
    '~~~~~~....f..fffff..^.......................', //  6  49.4°N  Channel, Hercynian forest
    '~~~~....f............^^.....................', //  7  48.4°N  Lutetia
    '~~~~~.f..........^.....^....................', //  8  47.4°N  Tanais
    '~~~~~~......^^^^......f^...~...~.......~~...', //  9  46.4°N  Alps, Noreia, Black Sea
    '~~~~~~.....^...~~^....^^^..~~..........~~~..', // 10  45.4°N  Burdigala, Gergovia, Mediolanum, Dacia, Crimea
    '~~~~~~....^....~~^........~~~~~~^.....~~~...', // 11  44.4°N  Bay of Biscay
    '~~..........~~.f~~.^......~~~~~~~~^^...~~...', // 12  43.4°N  Brigantium, Massalia
    '~f.....^^~~~.~.f~~~^.....~~~~~~~~~..^^.~~~..', // 13  42.4°N  Osca, Rome, Phasis
    '~........~~~~~~~..~~^.....~~.^.~~~~...^^~~..', // 14  41.4°N  Thessalonica, Byzantium, Sinope
    '~.^^...~~~~~.~~~~..~..~~~.......^......~~~..', // 15  40.4°N  Toletum, Artaxata, Caspian
    '~......~~~~~~.~~~~~~~.~~~.........^^....~~~.', // 16  39.3°N  Olisipo, Sardinia
    '~.....~~~~~~~~~~~.~~~..~.......^^^^...^~~~..', // 17  38.3°N  Sicily, Athens, Pergamum, Tigranocerta
    '~...^^~~~~~~~~~~.~~~~~.~~..^^^^.....^..^~~~.', // 18  37.3°N  Gades
    '~~~~~~~~......~~~~~~~~~~~~.~~~~.....^...^^..', // 19  36.3°N  Utica, Antioch, Hecatompylos
    '~~~..~...^^^^.~~~~~~~~~..~~~~.~......^......', // 20  35.3°N  Crete, Cyprus, Ecbatana
    '~~....^^^....~~~~~~~~~~~~~~~~~f......^......', // 21  34.3°N  Syrtis
    '~~...^.........~~~~~~~~~~~~~~~~.......^.....', // 22  33.3°N  Ctesiphon
    '~..^.............~~~..~~~~~~~~........^.....', // 23  32.3°N  Leptis, Cyrene, Jerusalem, Susa
    '~.^...............~~......~..~..........^...', // 24  31.3°N  Alexandria
    '........................................^...', // 25  30.2°N  Libyan desert
    '..............................~........~~.^.', // 26  29.2°N  Petra, Persian Gulf
    '.......................................~~.^^', // 27  28.2°N  Memphis
    '..............................~.........~~..', // 28  27.2°N  Sahara, Arabia
    '.............................~~.........~~~~', // 29  26.2°N  Red Sea
  ],
  cities: [
    { name: 'Eburakon', col: 5, row: 1 },
    { name: 'Treva', col: 13, row: 2 },
    { name: 'Camulodunum', col: 7, row: 4 },
    { name: 'Calisia', col: 19, row: 4 },
    { name: 'Mattium', col: 12, row: 5 },
    { name: 'Marobudum', col: 16, row: 5 },
    { name: 'Lutetia', col: 8, row: 7 },
    { name: 'Tanais', col: 33, row: 8 },
    { name: 'Noreia', col: 16, row: 9 },
    { name: 'Burdigala', col: 6, row: 10 },
    { name: 'Gergovia', col: 9, row: 10 },
    { name: 'Mediolanum', col: 13, row: 10 },
    { name: 'Sarmizegetusa', col: 22, row: 9 },
    { name: 'Pantikapaion', col: 31, row: 10 },
    { name: 'Brigantium', col: 2, row: 12 },
    { name: 'Massalia', col: 11, row: 12 },
    { name: 'Seuthopolis', col: 23, row: 12 },
    { name: 'Osca', col: 5, row: 13 },
    { name: 'Roma', col: 14, row: 13 },
    { name: 'Fasis', col: 34, row: 13 },
    { name: 'Tessalonike', col: 21, row: 14 },
    { name: 'Byzantion', col: 25, row: 14 },
    { name: 'Sinope', col: 30, row: 14 },
    { name: 'Toletum', col: 3, row: 15 },
    { name: 'Artaşat', col: 36, row: 15 },
    { name: 'Olisipo', col: 1, row: 16 },
    { name: 'Karalis', col: 13, row: 16 },
    { name: 'Kartago Nova', col: 5, row: 17 },
    { name: 'Syrakusai', col: 17, row: 17 },
    { name: 'Atina', col: 22, row: 17 },
    { name: 'Pergamon', col: 25, row: 17 },
    { name: 'Tigranokerta', col: 34, row: 17 },
    { name: 'Gades', col: 3, row: 18 },
    { name: 'Utika', col: 13, row: 19 },
    { name: 'Antiokheia', col: 32, row: 19 },
    { name: 'Hekatompylos', col: 42, row: 19 },
    { name: 'Gortyn', col: 23, row: 20 },
    { name: 'Salamis', col: 29, row: 20 },
    { name: 'Ekbatana', col: 39, row: 20 },
    { name: 'Ktesifon', col: 36, row: 22 },
    { name: 'Leptis Magna', col: 16, row: 23 },
    { name: 'Kirene', col: 21, row: 23 },
    { name: 'Kudüs', col: 30, row: 23 },
    { name: 'Suza', col: 38, row: 23 },
    { name: 'İskenderiye', col: 27, row: 24 },
    { name: 'Petra', col: 31, row: 26 },
    { name: 'Memfis', col: 27, row: 27 },
  ],
  capitals: {
    rome: 'Roma',
    gaul: 'Gergovia',
    germania: 'Mattium',
    iberia: 'Osca',
    parthia: 'Ktesifon',
    ptolemy: 'İskenderiye',
    armenia: 'Artaşat',
    thrace: 'Seuthopolis',
  },
  // Lands around 60 BC. Greece, Asia, Syria and the client kingdoms (Pontus, Dacia, Judaea, Nabataea),
  // Massalia and Britain stay neutral. Tigranes' Armenia and the Odrysian Thracians (given Byzantion, their
  // Greek neighbour, as a foothold on the straits) fill the empty land between Rome and Parthia.
  realms: {
    rome: ['Roma', 'Mediolanum', 'Syrakusai', 'Utika', 'Karalis'],
    gaul: ['Gergovia', 'Lutetia', 'Burdigala'],
    germania: ['Mattium', 'Treva', 'Marobudum'],
    iberia: ['Osca', 'Toletum', 'Brigantium'],
    parthia: ['Ktesifon', 'Ekbatana', 'Hekatompylos', 'Suza'],
    ptolemy: ['İskenderiye', 'Memfis'],
    armenia: ['Artaşat', 'Tigranokerta'],
    thrace: ['Seuthopolis', 'Byzantion'],
  },
};
