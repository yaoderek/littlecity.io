// Made by tools/empire-sound.mjs and tools/music/sounds.py (the recipes and every source are there): do not edit. Owner: Look.
//
// Where each sound's variants lie in its group's file (public/sound/empire/<group>.mp3): [begins, lasts], seconds.

export interface Sound {
  group: Group;
  at: readonly (readonly [number, number])[];
}
export type Group = 'ship' | 'beasts' | 'sky' | 'town' | 'dread' | 'blast' | 'hand' | 'work' | 'farm' | 'missile' | 'guns' | 'fall' | 'kraken' | 'serpent' | 'crew' | 'hits' | 'wreck' | 'war' | 'raiders' | 'coins' | 'firework';

export const BANK = {
  creak: { group: 'ship', at: [[0.12, 2.727], [2.967, 2.097], [5.184, 2.8], [8.104, 1.833], [10.057, 2.241]] },
  rope: { group: 'ship', at: [[12.419, 0.933], [13.472, 0.667], [14.259, 1.067], [15.445, 1.2]] },
  sail: { group: 'ship', at: [[16.765, 1.625], [18.51, 1.75], [20.38, 1.625], [22.125, 1.625], [23.87, 1.5]] },
  ready: { group: 'ship', at: [[25.49, 0.509], [26.12, 0.509], [26.749, 0.509]] },
  whale: { group: 'beasts', at: [[0.12, 3.282], [3.522, 3.635], [7.278, 2.282], [9.68, 2.106]] },
  spout: { group: 'beasts', at: [[11.906, 1], [13.026, 1.2]] },
  dolphin: { group: 'beasts', at: [[14.346, 0.46], [14.926, 0.3], [15.346, 0.42]] },
  thunder: { group: 'sky', at: [[0.12, 3.6], [3.84, 6], [9.96, 8], [18.08, 7.5]] },
  'thunder-far': { group: 'sky', at: [[25.7, 8.235], [34.055, 7.059], [41.234, 5.647]] },
  gull: { group: 'sky', at: [[47.001, 0.5], [47.621, 0.45], [48.191, 0.5], [48.811, 0.65], [49.581, 2.6], [52.301, 0.5]] },
  hammer: { group: 'town', at: [[0.12, 0.378], [0.618, 0.378], [1.116, 0.378], [1.613, 0.378], [2.111, 0.378]] },
  saw: { group: 'town', at: [[2.609, 2.111], [4.84, 1.222]] },
  bell: { group: 'town', at: [[6.182, 3.4], [9.702, 3.4]] },
  coin: { group: 'town', at: [[13.222, 0.882], [14.225, 0.882], [15.227, 0.765], [16.112, 0.824]] },
  buy: { group: 'town', at: [[17.055, 1.176], [18.352, 1.176]] },
  horn: { group: 'town', at: [[19.648, 6.713]] },
  drum: { group: 'dread', at: [[0.12, 2.9], [3.14, 2.9], [6.16, 2.9]] },
  snap: { group: 'dread', at: [[9.18, 1.66], [10.96, 1.66]] },
  clank: { group: 'dread', at: [[12.74, 1.82], [14.68, 1.78], [16.58, 1.85]] },
  'blast-great': { group: 'blast', at: [[0.12, 7], [7.24, 7], [14.36, 7]] },
  tap: { group: 'hand', at: [[0.12, 0.177], [0.417, 0.162], [0.699, 0.193]] },
  page: { group: 'hand', at: [[1.012, 0.555], [1.687, 0.5], [2.307, 0.631]] },
  shut: { group: 'hand', at: [[3.059, 0.333], [3.512, 0.444]] },
  no: { group: 'hand', at: [[4.076, 0.5], [4.696, 0.5]] },
  set: { group: 'work', at: [[0.12, 0.5], [0.74, 0.5], [1.36, 0.5], [1.98, 0.5]] },
  lift: { group: 'work', at: [[2.6, 0.45], [3.17, 0.45]] },
  raise: { group: 'work', at: [[3.74, 2.4], [6.26, 2.4]] },
  chop: { group: 'work', at: [[8.78, 0.588], [9.488, 0.562], [10.17, 0.511], [10.802, 0.549]] },
  tree: { group: 'work', at: [[11.47, 4.2], [15.79, 4.2]] },
  dig: { group: 'work', at: [[20.11, 0.588], [20.819, 0.588], [21.527, 0.555]] },
  cart: { group: 'work', at: [[22.202, 2.75], [25.072, 2.933]] },
  rooster: { group: 'farm', at: [[0.12, 2.577], [2.817, 2.688]] },
  hen: { group: 'farm', at: [[5.625, 0.789], [6.535, 1.053], [7.707, 0.631]] },
  sheep: { group: 'farm', at: [[8.459, 0.869], [9.448, 0.922], [10.49, 0.9]] },
  horse: { group: 'farm', at: [[11.51, 1.579], [13.209, 0.588]] },
  dog: { group: 'farm', at: [[13.917, 0.789], [14.826, 1.087], [16.033, 0.773]] },
  owl: { group: 'farm', at: [[16.926, 1.053], [18.099, 1.413]] },
  frog: { group: 'farm', at: [[19.632, 0.722], [20.474, 0.778]] },
  'missile-ignite': { group: 'missile', at: [[0.12, 3.4], [3.64, 3.4], [7.16, 3.4]] },
  'missile-boom': { group: 'missile', at: [[10.68, 2.2], [13, 2.2], [15.32, 2.2]] },
  'missile-pass': { group: 'missile', at: [[17.64, 1], [18.76, 1], [19.88, 1]] },
  'missile-tick': { group: 'missile', at: [[21, 0.35], [21.47, 0.35]] },
  cannon: { group: 'guns', at: [[0.12, 2.8], [3.04, 2.8], [5.96, 2.8], [8.88, 2.8], [11.8, 2.8]] },
  'cannon-far': { group: 'guns', at: [[14.72, 3.4], [18.24, 3.4], [21.76, 3.4], [25.28, 3.4]] },
  swivel: { group: 'guns', at: [[28.8, 1.3], [30.22, 1.3], [31.64, 1.3]] },
  mortar: { group: 'guns', at: [[33.06, 3], [36.18, 3], [39.3, 3]] },
  'iron-gun': { group: 'guns', at: [[42.42, 3.4], [45.94, 3.4], [49.46, 3.4]] },
  'ball-past': { group: 'guns', at: [[52.98, 0.85], [53.95, 0.85], [54.92, 0.85], [55.89, 0.85]] },
  'fall-gives': { group: 'fall', at: [[0.12, 4.4], [4.64, 4.4]] },
  'fall-lands': { group: 'fall', at: [[9.16, 3.2], [12.48, 3.2], [15.8, 3.2]] },
  'kraken-up': { group: 'kraken', at: [[0.12, 5.2], [5.44, 5.2]] },
  'kraken-call': { group: 'kraken', at: [[10.76, 6.2], [17.08, 6.2], [23.4, 6.2]] },
  'kraken-warn': { group: 'kraken', at: [[29.72, 2.8], [32.64, 2.8], [35.56, 2.8]] },
  'kraken-blow': { group: 'kraken', at: [[38.48, 3.6], [42.2, 3.6], [45.92, 3.6]] },
  'serpent-up': { group: 'serpent', at: [[0.12, 4.4], [4.64, 4.4]] },
  'serpent-call': { group: 'serpent', at: [[9.16, 4.8], [14.08, 4.8], [19, 4.8]] },
  'serpent-warn': { group: 'serpent', at: [[23.92, 1.35], [25.39, 1.35]] },
  'serpent-strike': { group: 'serpent', at: [[26.86, 2.8], [29.78, 2.8], [32.7, 2.8]] },
  'serpent-dive': { group: 'serpent', at: [[35.62, 4], [39.74, 4]] },
  chain: { group: 'crew', at: [[0.12, 3.4], [3.64, 3.4]] },
  cheer: { group: 'crew', at: [[7.16, 3.4], [10.68, 3.4], [14.2, 3.4]] },
  lock: { group: 'crew', at: [[17.72, 1.529], [19.369, 1.222]] },
  'hit-wood': { group: 'hits', at: [[0.12, 1.389], [1.629, 1.406], [3.155, 1.379], [4.654, 1.25], [6.024, 1.5]] },
  'hit-stone': { group: 'hits', at: [[7.644, 2], [9.764, 2], [11.884, 2], [14.004, 2]] },
  splash: { group: 'hits', at: [[16.124, 1.412], [17.656, 1.765], [19.54, 1.529]] },
  'splash-big': { group: 'hits', at: [[21.19, 2.8], [24.11, 2.8], [27.03, 2.8], [29.95, 2.8]] },
  'her-hit': { group: 'hits', at: [[32.87, 2.4], [35.39, 2.4], [37.91, 2.4]] },
  blast: { group: 'wreck', at: [[0.12, 4.2], [4.44, 4.2], [8.76, 4.2]] },
  'ship-break': { group: 'wreck', at: [[13.08, 4.6], [17.8, 4.6], [22.52, 4.6]] },
  sinking: { group: 'wreck', at: [[27.24, 6.4], [33.76, 6.4]] },
  crumble: { group: 'wreck', at: [[40.28, 5], [45.4, 5], [50.52, 5]] },
  'war-horn': { group: 'war', at: [[0.12, 5.2], [5.44, 5.2], [10.76, 5.2]] },
  'war-horn-away': { group: 'war', at: [[16.08, 5], [21.2, 5]] },
  'war-drum': { group: 'war', at: [[26.32, 2.6], [29.04, 2.6], [31.76, 2.6], [34.48, 2.6]] },
  alarm: { group: 'war', at: [[37.2, 6.2], [43.52, 6.2]] },
  landing: { group: 'raiders', at: [[0.12, 3.4], [3.64, 3.4], [7.16, 3.4]] },
  arms: { group: 'raiders', at: [[10.68, 2.2], [13, 2.2], [15.32, 2.2]] },
  loot: { group: 'raiders', at: [[17.64, 1.754], [19.514, 1.852], [21.487, 1.777]] },
  oars: { group: 'raiders', at: [[23.384, 1.7], [25.204, 1.7], [27.024, 1.7]] },
  clink: { group: 'coins', at: [[0.12, 0.5]] },
  'firework-fuse': { group: 'firework', at: [[0.12, 1.5], [1.74, 1.5]] },
  'firework-up': { group: 'firework', at: [[3.36, 1.7], [5.18, 1.7], [7, 1.7]] },
  'firework-burst': { group: 'firework', at: [[8.82, 2.4], [11.34, 2.4], [13.86, 2.4]] },
  'firework-crackle': { group: 'firework', at: [[16.38, 1.7], [18.2, 1.7]] },
} as const satisfies Record<string, Sound>;
export type SoundId = keyof typeof BANK;

/** What goes on and on (loop-<id>.mp3): the loop's length; it begins LOOP_LEAD into its file. */
export const LOOPS = { sea: 16, rough: 16, wind: 15, bow: 11, rain: 11, harbour: 18, rocket: 7, rush: 6, rumble: 7, murmur: 13, birds: 14, crickets: 11, leaves: 12, surf: 14, rocks: 14, fire: 12 } as const;
export type LoopId = keyof typeof LOOPS;
export const LOOP_LEAD = 0.3;

/** The piano's notes (piano.mp3): MIDI note, begins, lasts. */
export const PIANO: readonly (readonly [number, number, number])[] = [[48, 0.12, 2.8], [51, 3.04, 2.8], [54, 5.96, 2.8], [57, 8.88, 2.8], [60, 11.8, 2.8], [63, 14.72, 2.8], [66, 17.64, 2.8], [69, 20.56, 2.8], [72, 23.48, 2.8], [75, 26.4, 2.8], [78, 29.32, 2.8], [81, 32.24, 2.8], [84, 35.16, 2.8], [87, 38.08, 2.8]];
