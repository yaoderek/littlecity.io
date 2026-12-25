// The film's shared colours (Slice 07): the lantern's, the great lamp's, and the storm's palette, near black, white and one hot colour. (The night's are in night.ts, the dawn's in morning.ts.) Owner: Slice.

import { hue, unit, type V3 } from '../../films/ink/maths';
import type { Look, Told } from '../../films/ink/stage';

export const EMBER: V3 = hue('#ffb04a');
export const LAMP: V3 = hue('#fff0b8');

/** The storm: near black, white, and one hot colour. */
export const STORM = {
  sun: unit([0.35, 0.62, -0.7]) as V3,
  look: {
    lit: [0.62, 0.72, 0.98], shade: [0.2, 0.25, 0.48], deep: [0.1, 0.13, 0.3], rim: hue('#dfe9ff'), rimK: [0.9, 0.7, 0],
    airA: hue('#2b3a63'), airB: hue('#10182f'), airC: hue('#1b2747'), airFrom: 60, airOver: 420, airLow: 0.3,
  } satisfies Omit<Look, 'sun' | 'ember'>,
  sky: {
    uSky: [hue('#30406b'), hue('#1f2c50'), hue('#141d38'), hue('#0c1226'), hue('#070b18')], uSkyAt: [0.06, 0.2, 0.5, 1], uDisc: [1, 1, 1, 0], uBank: [0, 0, 1, 0], uBankLit: [0, 0, 0], uBankShade: [0, 0, 0],
    uStreak: [0, 0, 0, 0], uStreakC: [0, 0, 0], uStars: [0, 0, 0, 0], uStorm: [1, 0, 0.5, 0], uStormC: [hue('#0a1022'), hue('#172243'), hue('#2a3a66')], uFlashC: hue('#f3f6ff'), uFarSea: hue('#0d1530'),
  } satisfies Told,
  sea: { uSeaC: [hue('#081026'), hue('#132650'), hue('#2f5c8c'), hue('#f2f6ff')], uSeaK: [0, 1, 0.85, 0.5], uGlint: [1, 1, 1] } satisfies Told,
  ink: hue('#04060f'),
  white: hue('#f4f7ff'),
  hot: hue('#ff6a1f'),
};
/** The colours of a stroke of lightning: its white, and what stands round it. */
export const BOLT = { core: hue('#fffef4'), edge: hue('#8f7bff') };
