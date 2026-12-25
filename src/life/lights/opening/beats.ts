// The opening's clock (Home 04, 04b, 13, 14): what the storm is doing at each second. Pure. Owner: Home.
//
// Fourteen seconds: she labours in over the swell for five, a great wave takes her and reaches the water's
// edge with her at seven, breaks and leaves her aground; the next wash pushes her up to where the wreck lies by ten
// and a half, and the storm is gone from over the beach as the dawn comes (from there on it is order 04's hand-over
// as it was). Where she is and the sea under her are ./voyage.ts, from the same clock. Everything the world shows of
// the storm is a function of the film's one clock, so a held moment (`&openingAt=`) is the same picture every time.

/** Seconds: the film's length, the great wave at the water's edge, the storm gone from over the beach, and no skipping before. */
export const OPENING = { length: 14, strike: 7, clear: 10.6, noSkip: 1 } as const;
/**
 * (Home 13) The lightning: when each bolt strikes. Each is a forked bolt from the cloud to the sea or the headland
 * (./sea-art.ts), seen for a few frames: a stroke, a flicker, the return stroke, gone (BOLT_FLICKER); the light
 * of the whole picture jumps to a cold bright with it, and a softer flicker in the cloud follows (THUNDER).
 */
export const FLASHES = [2.35, 4.6, 6.2] as const;
/** How long a bolt is seen (seconds), and its brightness through that time: stroke, dim, return stroke, afterglow. */
export const FLASH_SECONDS = 0.26;
const BOLT_FLICKER: readonly [number, number][] = [
  [0, 1],
  [0.05, 1],
  [0.055, 0.3],
  [0.09, 0.3],
  [0.095, 0.95],
  [0.15, 0.85],
  [0.26, 0],
];
/** The cloud's own softer flicker after each bolt: seconds after it, how long, how bright. */
export const THUNDER = { after: 0.62, long: 0.16, amount: 0.16 } as const;
/** How far into the dawn the hand-over stands (0 its first dark, 1 full day): rose and gold, the ground green. */
export const DAWN_AT = 0.62;
/** (Slice 07) ... and this long after the strike it stands there: rose and gold already as the paper is washed off it. */
export const DAWNS = 4.9;
/** (Home 14) Her mast cracks this long after the strike (she has grounded), and is over the side MAST_SECONDS after. */
export const DOWN = 0.5;
export const MAST_SECONDS = 0.95;
/**
 * (Home 14) The two step out of her onto the sand this long after the strike (the first wash has drained from under
 * her). Her things are thrown up the strand with the great wave's white water: they come into sight as it passes over
 * them (./storm.system.ts), and all of them lie there by THINGS.
 */
export const ASHORE = 1.9;
export const THINGS = 1.7;
/**
 * The hull she was is the wreck itself from this long after the strike. She lies as it lies from ./voyage.ts AT_REST;
 * (Home 15) the change waits until the view has drawn well back toward the builder's picture, because from right
 * behind her the two hulls are seen to differ (her rig over the side, the wreck's stump and rags): far off they do not.
 */
export const WRECKED = 6.3;
/** How bright the lightning is told to the game's own light (its grade and its cloud), 0 to 1, at a bolt's peak. */
export const FLASH_AMOUNT = 0.38;
/** (Home 15) The view is the builder's own from this long before the film's end (./chase.ts MOVES ends its move there). */
export const TURNED = 0.4;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const ease = (v: number): number => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};

/** A bolt's brightness `u` seconds after it strikes (0 outside it). */
export function boltLight(u: number): number {
  if (u < 0 || u >= FLASH_SECONDS) return 0;
  for (let i = 1; i < BOLT_FLICKER.length; i++) {
    const [t1, v1] = BOLT_FLICKER[i]!, [t0, v0] = BOLT_FLICKER[i - 1]!;
    if (u <= t1) return v0 + (v1 - v0) * ((u - t0) / (t1 - t0 || 1));
  }
  return 0;
}

export interface Beat {
  /** The game's own weather, 0 to 1 each: rain falling, wind, sky cover, a flash of lightning. */
  rain: number;
  gust: number;
  cloud: number;
  flash: number;
  /** (Home 13) The bolt in the sky now: which (0 to 2) and how bright (0 to 1); null: none. */
  bolt: { k: number; on: number } | null;
  /** The sea's swell, 0 a calm day's to 1 the storm's. */
  heavy: number;
  /** Her clearing in the mist, 1 whole to 0 gone. */
  lamp: number;
  /** Her lantern, 1 lit to 0 out (it goes into the water with the mast). */
  lantern: number;
  /** The sky, 0 to 1 through the dawn: 0 is the night's own picture (never the night's part: the first night is the rules'). */
  sky: number;
  /** The mast going over, 0 standing to 1 in the water. */
  fall: number;
  /** The hull she was is the wreck now. */
  wrecked: boolean;
  /** (Home 14) Her things lie on the strand (the great wave has thrown them up it), and the two have stepped out of her. */
  things: boolean;
  ashore: boolean;
  /** The view: 1 once it is the town's usual picture (the eye is given back), 0 before. */
  turn: number;
}

/** The storm at `t` seconds of the film. */
export function stormAt(t: number): Beat {
  const S = OPENING.strike;
  const after = t - S;
  const down = after - DOWN;
  let bolt: Beat['bolt'] = null, flash = 0;
  FLASHES.forEach((f, k) => {
    const on = boltLight(t - f);
    if (on > 0) bolt = { k, on };
    flash = Math.max(flash, on * FLASH_AMOUNT, THUNDER.amount * Math.sin(Math.PI * clamp((t - f - THUNDER.after) / THUNDER.long)));
  });
  return {
    // Heavier until the wave breaks, then thinning to nothing as the dawn comes.
    rain: (0.6 + 0.4 * clamp(t / S)) * (1 - ease((after - 0.6) / 2.6)),
    gust: 0.95 * (1 - ease(after / 3.4)),
    cloud: 1 - 0.8 * ease(after / 5),
    flash,
    bolt,
    // The swell goes down with the storm (the washes on the strand are the voyage's own).
    heavy: 1 - ease((after - 0.3) / 2.2),
    lamp: 1 - ease((after - 0.3) / (OPENING.clear - S - 0.3)),
    lantern: 1 - clamp((down - 0.5) / 0.3),
    // Dark until she strikes; then order 04's dawn, rising to the hand-over.
    sky: t < S ? 0 : DAWN_AT * ease(after / DAWNS),
    fall: clamp(down / MAST_SECONDS),
    wrecked: after >= WRECKED,
    things: after >= THINGS,
    ashore: after >= ASHORE,
    turn: t >= OPENING.length - TURNED ? 1 : 0,
  };
}
