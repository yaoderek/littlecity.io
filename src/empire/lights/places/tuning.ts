// The chart's ordinary places (World 07; WORLD-PLAN §5). What each pays, once, is the one table's (../sea/pay.ts
// `placePay`): nothing here pays a steady coin (Derek's quiet-income rule). Owner: World.

/** A trading post's chart of its region (every place marked on her map): its price, once. */
export const CHART_PRICE = 100;

/** How near her boat must come to a place's mark for E (columns). */
export const PLACE_REACH = 7;

/**
 * (World 08) A guarded place taken (an outpost): the land its light clears (columns), the water it lights, and the
 * gold a second it pays from then on (steady, shown in her gold a second, never a coin: WORLD-PLAN §9).
 */
export const TAKEN = { light: 16, water: 30, rate: 0.04 } as const;

/**
 * (World 08) Who guards a guarded place. An outpost's patrol sloop: put on its water once she sails within `wake` of
 * it, its home water a circle of `r` round the outpost, holding its place till she comes within `holds`. A raider
 * camp's longships: `n` put out once a ship of hers comes within `near`, their home water `r`; both sunk, its stash
 * floats out (PAY.stash, once).
 * (Fighting 48) Both are put out as far off as a ship is a speck, so nobody sees them come out of nothing.
 */
export const GUARDS = {
  sloop: { wake: 450, r: 40, holds: 40 },
  camp: { near: 450, n: 2, r: 40 },
} as const;
