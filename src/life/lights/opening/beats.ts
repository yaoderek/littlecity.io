// The opening's clock (Home 04, 04b): what the storm is doing at each second. Pure. Owner: Home.
//
// Twelve seconds: she sails in for seven, strikes, and the storm is gone from over the beach by 8.9 s (from
// there on it is order 04's hand-over as it was). Everything the world shows of the storm is a function of the
// film's one clock, so a held moment (`&openingAt=`) is the same picture every time.

/** Seconds: the film's length, the strike, the storm gone from over the beach, and no skipping before. */
export const OPENING = { length: 12, strike: 7, clear: 8.9, noSkip: 1 } as const;
/** The lightning: when, and how long each lights the coast (never over 80 ms). At the third she sees the strand, and strikes. */
export const FLASHES = [3.5, 5.5, 6.8] as const;
export const FLASH_SECONDS = 0.07;
/** How far into the dawn the hand-over stands (0 its first dark, 1 full day): rose and gold, the ground green. */
export const DAWN_AT = 0.62;
/** The mast is over the side this long after the strike, and the hull she was is the wreck from then. */
export const MAST_SECONDS = 1;
/** How bright a flash is told to the game's own lightning (its grade and its cloud), 0 to 1. */
export const FLASH_AMOUNT = 0.7;
/** The words are up from, and gone by, these seconds. */
export const WORDS = { in: 0.35, out: 2.9, fade: 0.45 } as const;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export const ease = (v: number): number => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};

export interface Beat {
  /** Along her course, 0 far out to 1 on the strand. */
  sail: number;
  /** The game's own weather, 0 to 1 each: rain falling, wind, sky cover, a flash of lightning. */
  rain: number;
  gust: number;
  cloud: number;
  flash: number;
  /** The sea's swell, 0 a calm day's to 1 the storm's. */
  heavy: number;
  /** Her clearing in the mist, 1 whole to 0 gone. */
  lamp: number;
  /** Her lantern, 1 lit to 0 out (it goes into the water with the mast). */
  lantern: number;
  /** The sky, 0 to 1 through the dawn: 0 is the night's own picture (never the night's part: the first night is the rules'). */
  sky: number;
  /** She has struck: 0 riding the swell to 1 lying as the wreck lies. */
  struck: number;
  /** The mast going over, 0 standing to 1 in the water. */
  fall: number;
  /** The hull she was is the wreck now. */
  wrecked: boolean;
  /** The view: 0 above and behind her to 1 the town's usual angle. */
  turn: number;
}

/** The storm at `t` seconds of the film. */
export function stormAt(t: number): Beat {
  const S = OPENING.strike;
  const after = t - S;
  const flash = FLASHES.some((f) => t >= f && t < f + FLASH_SECONDS) ? FLASH_AMOUNT : 0;
  const going = 1 - ease((after - 0.3) / (OPENING.clear - S - 0.3));
  return {
    sail: clamp(t / S),
    // Heavier until the strike, then thinning to nothing by nine seconds.
    rain: (0.55 + 0.45 * clamp(t / S)) * (1 - ease((after - 0.2) / 1.75)),
    gust: 0.95 * (1 - ease(after / 2.6)),
    cloud: 1 - 0.8 * ease(after / 4),
    flash,
    heavy: going,
    lamp: going,
    lantern: 1 - clamp((after - 0.55) / 0.3),
    // Dark until she strikes; then order 04's dawn, rising to the hand-over.
    sky: t < S ? 0 : DAWN_AT * ease(after / (OPENING.length - S)),
    struck: clamp(after / 0.5),
    fall: clamp(after / MAST_SECONDS),
    wrecked: after >= MAST_SECONDS,
    turn: ease(after / (OPENING.length - 0.4 - S)),
  };
}
