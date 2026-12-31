// (Platform 33) The ways the town's and the page's shaders are compiled: which defines each material wears. Owner: Render.
// index.ts makes its materials from these, and variants.test.ts reads every one of them through (a function or a uniform
// a variant uses but does not have is a shader that fails to compile, and a part of the picture gone: the map lost its
// ground so once, 2026-12-22).

export type Defines = Record<string, number>;

/** What the town's own surfaces wear, by pass. `sea`: the Empire's chart, whose sea is drawn by depth, with its storm. */
export const TOWN_PASSES = {
  surface: (sea: boolean): Defines => (sea ? { SEA_DEPTH: 1, SEA_STORM: 1 } : {}),
  bare: (sea: boolean): Defines => ({ BARE: 1, ...(sea ? { SEA_DEPTH: 1, SEA_STORM: 1 } : {}) }),
  movers: (sea: boolean): Defines => ({ EDGECUT: 1, ...(sea ? { SEA_FLOAT: 1, SEA_STORM: 1 } : {}) }),
  cap: (_sea: boolean): Defines => ({ EDGECUT: 1, CAP: 1 }),
} as const;

/** Drawn over the page, with the surface's shader and never the page's ground. */
export const OVER_PASSES = { overlay: { OVERLAY: 1 }, ghost: { GHOST: 1 } } as const satisfies Record<string, Defines>;

/** The page (the composite): its ink from the half-size mask or its own finer depth (`asked`: a uniform says which), and what lies over it (`blocks`: the mist read off its blocks where it may be). */
export const pageDefines = (o: { halfInk: boolean; fine: boolean | 'asked'; mist: boolean; big: boolean; blocks?: boolean }): Defines => ({
  ...(o.halfInk ? { INK_TEX: 1 } : o.fine === 'asked' ? { FINE_ASK: 1 } : o.fine ? { FINE_DEPTH: 1 } : {}),
  ...(o.mist ? { LIGHT_MIST: 1, ...(o.blocks ? { MIST_LOW: 1 } : {}) } : o.big ? { INK_AWAY: 1 } : {}),
});
/** The page's shader as the pass that works the mist out once a block (./mist-page.ts). */
export const MIST_PASS: Defines = { LIGHT_MIST: 1, MIST_PASS: 1 };
/** (Look 11) ... and as the one that works the sea out once a block (./sea-look.ts). */
export const SEA_PASS: Defines = { LIGHT_MIST: 1, MIST_PASS: 1, SEA_PASS: 1 };
export const INK_PASS: Defines = { INK_ONLY: 1 };
export const ghostPage = (mist: boolean): Defines => (mist ? { GHOST: 1, LIGHT_MIST: 1 } : { GHOST: 1 });

/** The same material at an eye (the helm, the survey). `revz`: the card can reverse its depth; `near`: it dissolves at arm's length. */
export const atEye = (d: Defines, revz: boolean, near = false): Defines => ({ ...d, PERSP: 1, ...(revz ? { REVZ: 1 } : {}), ...(near ? { NEAR_FADE: 1 } : {}) });

/** With the storm's code or without it (index.ts `stormCode`). */
export const withStorm = (d: Defines, on: boolean): Defines => {
  const out = { ...d };
  if (on) out.SEA_STORM = 1;
  else delete out.SEA_STORM;
  return out;
};
