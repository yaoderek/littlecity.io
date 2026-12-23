// Made by tools/empire-sound.mjs (the recipes and every source are there): do not edit. Owner: Look.
//
// Where each sound's variants lie in its group's file (public/sound/empire/<group>.mp3): [begins, lasts], seconds.

export interface Sound {
  group: Group;
  at: readonly (readonly [number, number])[];
}
export type Group = 'ship' | 'guns' | 'beasts' | 'sky' | 'town' | 'dread';

export const BANK = {
  creak: { group: 'ship', at: [[0.12, 2.727], [2.967, 2.097], [5.184, 2.8], [8.104, 1.833], [10.057, 2.241]] },
  rope: { group: 'ship', at: [[12.419, 0.933], [13.472, 0.667], [14.259, 1.067], [15.445, 1.2]] },
  sail: { group: 'ship', at: [[16.765, 1.625], [18.51, 1.75], [20.38, 1.625], [22.125, 1.625], [23.87, 1.5]] },
  ready: { group: 'ship', at: [[25.49, 0.509], [26.12, 0.509], [26.749, 0.509]] },
  cannon: { group: 'guns', at: [[0.12, 2.576], [2.816, 2.576], [5.513, 2.576]] },
  'cannon-far': { group: 'guns', at: [[8.209, 2.889], [11.218, 3.333], [14.671, 2.549]] },
  splash: { group: 'guns', at: [[17.34, 1.5], [18.96, 1.875], [20.955, 1.625]] },
  'splash-big': { group: 'guns', at: [[22.7, 2.639], [25.459, 3.056], [28.635, 3.065]] },
  'hit-wood': { group: 'guns', at: [[31.819, 1.25], [33.189, 1.286], [34.595, 1.29]] },
  'hit-stone': { group: 'guns', at: [[36.005, 1.806], [37.931, 1.319], [39.37, 1.111]] },
  crumble: { group: 'guns', at: [[40.601, 5.333], [46.055, 5.667]] },
  sinking: { group: 'guns', at: [[51.841, 6.611]] },
  'kraken-up': { group: 'beasts', at: [[0.12, 5]] },
  'kraken-call': { group: 'beasts', at: [[5.24, 6.733], [12.093, 7.733]] },
  'kraken-warn': { group: 'beasts', at: [[19.947, 3.018], [23.084, 3.233]] },
  'kraken-blow': { group: 'beasts', at: [[26.438, 3.455], [30.012, 3.333]] },
  'serpent-up': { group: 'beasts', at: [[33.466, 4.286]] },
  'serpent-call': { group: 'beasts', at: [[37.871, 4.092], [42.084, 4.221], [46.424, 4.477]] },
  'serpent-warn': { group: 'beasts', at: [[51.021, 1.333]] },
  'serpent-strike': { group: 'beasts', at: [[52.474, 2.571]] },
  'serpent-dive': { group: 'beasts', at: [[55.166, 3.75]] },
  whale: { group: 'beasts', at: [[59.036, 3.282], [62.438, 3.635], [66.193, 2.282], [68.596, 2.106]] },
  spout: { group: 'beasts', at: [[70.822, 1], [71.942, 1.2]] },
  dolphin: { group: 'beasts', at: [[73.262, 0.46], [73.842, 0.3], [74.262, 0.42]] },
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
} as const satisfies Record<string, Sound>;
export type SoundId = keyof typeof BANK;

/** What goes on and on (loop-<id>.mp3): the loop's length; it begins LOOP_LEAD into its file. */
export const LOOPS = { sea: 16, rough: 16, wind: 15, bow: 11, rain: 11, harbour: 18 } as const;
export type LoopId = keyof typeof LOOPS;
export const LOOP_LEAD = 0.3;

/** The piano's notes (piano.mp3): MIDI note, begins, lasts. */
export const PIANO: readonly (readonly [number, number, number])[] = [[48, 0.12, 2.8], [51, 3.04, 2.8], [54, 5.96, 2.8], [57, 8.88, 2.8], [60, 11.8, 2.8], [63, 14.72, 2.8], [66, 17.64, 2.8], [69, 20.56, 2.8], [72, 23.48, 2.8], [75, 26.4, 2.8], [78, 29.32, 2.8], [81, 32.24, 2.8], [84, 35.16, 2.8], [87, 38.08, 2.8]];
