// Where a shot will land (Fighting 35, Derek 2026-12-24: "right before the shot lands it should show like a little red
// circle"). Pure: which balls in the air wear a circle now, how big, and how far gone; drawn by ./landing.show.ts.
//
// Red on the water means "a shot lands HERE", and nothing else is red there. Every ball the duel's foes fire at her or
// a ship of hers (ships, forts, towers, a wonder's guns, the Iron City's), and every ball of an attack on her town that
// comes down in the water, is marked at its true landing point (the rules' own `x`, `z`) for the last LANDING.shown
// seconds of its flight, one circle a ball. A boss's blow keeps the sign it has (../wonder-fights/signs.ts).

export const LANDING = {
  /** Seconds before it lands that a ball's circle is up: a cog under way sails three columns in it, out from under one. */
  shown: 0.8,
  /** Seconds it takes to come up. */
  up: 0.12,
  /** Its radius on the water (columns): a ball alone, one of a broadside, and one of a heavy gun's (two hits or more). */
  one: 0.8,
  volley: 0.55,
  heavy: 1.0,
  /** How strongly it is drawn: at the ship at her helm (or her town), and at another ship of hers. */
  hers: 1,
  fleet: 0.45,
} as const;

/** A circle on the water: where, how big, how far gone (0 as it comes up, 1 as the ball lands), how strong. */
export interface Circle {
  x: number;
  z: number;
  r: number;
  e: number;
  strong: number;
}

/** A ball of the duel's, as much of it as a circle needs (../duel/duel.rules.ts `DuelBall`). */
export interface Shot {
  x: number;
  z: number;
  craft: string;
  volley?: true;
  power?: number;
  fired?: number;
  lands?: number;
}

/** How far gone the circle of a ball `left` seconds from landing is, or null: not up yet (or landed). */
export const goneOf = (left: number, shown: number = LANDING.shown): number | null => (left > shown || left <= 0 ? null : 1 - left / shown);

/** (Fighting 45) Seconds a ball's circle is up: a guarded place's slow ball at a small ship shows its circle nearly all its way. */
const shownOf = (b: Shot): number => Math.max(LANDING.shown, (b.lands ?? 0) - (b.fired ?? 0) - 0.2);

/** How big the circle of a ball is. */
export const sizeOf = (b: Pick<Shot, 'volley' | 'power'>): number => (b.volley ? LANDING.volley : (b.power ?? 1) > 1 ? LANDING.heavy : LANDING.one);

/** The circle of a duel's ball `left` seconds from landing, `helm` the key of her ship at the helm (null: none). */
export function circleOf(b: Shot, left: number, helm: string | null): Circle | null {
  const e = goneOf(left, b.lands !== undefined && b.lands - (b.fired ?? 0) > 1.2 ? shownOf(b) : undefined);
  return e === null ? null : { x: b.x, z: b.z, r: sizeOf(b), e, strong: b.craft === helm ? LANDING.hers : LANDING.fleet };
}
