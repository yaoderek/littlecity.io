// The film's four palettes (Slice 07): gold and rose; ink blue with one ember; near black, white and one hot colour; washed dawn. Owner: Slice.

import { hue, mix3, mixHue, unit, type V3 } from '../../films/ink/maths';
import type { Look, Told } from '../../films/ink/stage';

export const EMBER: V3 = hue('#ffb04a');
export const LAMP: V3 = hue('#fff0b8');

/** Act 1: the last hour of a golden day. */
export const GOLD = {
  sun: unit([-0.72, 0.235, 0.62]) as V3,
  look: {
    lit: [1.13, 1.0, 0.8], shade: [0.6, 0.42, 0.63], deep: [0.44, 0.3, 0.55], rim: hue('#fff0b4'), rimK: [0.95, 0.66, 1],
    airA: hue('#ffd48a'), airB: hue('#e58f8e'), airC: hue('#f8ae86'), airFrom: 130, airOver: 900, airLow: 0.34,
  } satisfies Omit<Look, 'sun' | 'ember'>,
  sky: {
    uSky: [hue('#ffe59c'), hue('#ffc072'), hue('#f58d72'), hue('#b9648f'), hue('#5b4490')], uSkyAt: [0.07, 0.2, 0.45, 0.95],
    uDisc: [...hue('#fff8dc'), 0.052], uBank: [0.3, 1, 2.6, 0.002], uBankLit: hue('#ffdca2'), uBankShade: hue('#b8688f'),
    uStreak: [0.85, 0.52, 0.5, 0.004], uStreakC: hue('#ffc58f'), uStars: [0, 0, 0, 0], uStorm: [0, 0, 0, 0], uFarSea: hue('#e99a80'),
  } satisfies Told,
  cloud: { uCloudLit: hue('#fff0c6'), uCloudMid: hue('#fdb98c'), uCloudShade: hue('#d07c92'), uCloudDeep: hue('#8e5590') } satisfies Told,
  sea: { uSeaC: [hue('#8a4a86'), hue('#c96a83'), hue('#f7a77f'), hue('#fff3d6')], uSeaK: [1, 0, 0, 1], uGlint: hue('#fff0ae') } satisfies Told,
  ink: hue('#4a2140'),
};

/** Act 2: the same world with its lights going: ink blue, and one ember. `k` 0 the gold still, to 1 all dark. */
export const NIGHT = {
  look: {
    lit: [0.4, 0.46, 0.86], shade: [0.15, 0.18, 0.46], deep: [0.09, 0.1, 0.32], rim: hue('#7f8fe0'), rimK: [0.7, 0.66, 0],
    airA: hue('#3a3f8f'), airB: hue('#141a4a'), airC: hue('#20276a'), airFrom: 130, airOver: 900, airLow: 0.4,
  } satisfies Omit<Look, 'sun' | 'ember'>,
  ink: hue('#080a24'),
};
export function dim(a: Omit<Look, 'sun' | 'ember'>, b: Omit<Look, 'sun' | 'ember'>, k: number): Omit<Look, 'sun' | 'ember'> {
  const m = (x: V3, y: V3): V3 => mix3(x, y, k), n = (x: number, y: number): number => x + (y - x) * k;
  return { lit: m(a.lit, b.lit), shade: m(a.shade, b.shade), deep: m(a.deep, b.deep), rim: m(a.rim, b.rim), rimK: m(a.rimK, b.rimK), airA: m(a.airA, b.airA), airB: m(a.airB, b.airB), airC: m(a.airC, b.airC), airFrom: n(a.airFrom, b.airFrom), airOver: n(a.airOver, b.airOver), airLow: n(a.airLow, b.airLow) };
}

/** Act 3: near black, white, and one hot colour. */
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
export const mixed = mixHue;
