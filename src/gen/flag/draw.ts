// The Flag (design 7; pieces owner): the empire's flagstaff. A stepped stone foot, a tall white pole
// with a gold ball, and a long swallow-tailed banner in the empire's colour flying from its head,
// with a pale band at the hoist. Not a generator file: flag.gen.ts places it.
//
// Built standing on the origin (the centre of the cell's floor); the banner flies toward +X. The
// cloth moves with the wind through its per-vertex sway (0 at the pole, most at the fly), like the
// town's other flags; the generator turns the whole flag so the banner flies downwind.

import { compose, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { FLAG } from '@/style/flag';
import { PALETTE } from '@/style/palette';

export interface FlagLook {
  seed: number;
  /** The empire's colour: a palette index of the house walls (RAMPS.wall). */
  color: number;
  /** 0–1 from the seed: the pole's lean and the banner's fold. */
  wobble?: number;
  /** A raiders' nest's banner (./raiders.ts): red with a black band, on a dark staff with an iron head. */
  raiders?: boolean;
}

/** The raiders' colours: a blood red field, a black band, a tarred staff. */
const RAIDERS = { field: '#c2412f', band: '#2b2523', staff: '#4a3a30', head: '#5c5a58' } as const;

/** The banner's field colour for an empire colour. */
export function bannerColor(index: number): string {
  const cloth = FLAG.cloth;
  return cloth[((index % cloth.length) + cloth.length) % cloth.length]!;
}
/** The band at the hoist: white on a strong field, red on a pale one. */
export function bandColor(field: string): string {
  return field === PALETTE.white || field === FLAG.cloth[0] ? PALETTE.red : PALETTE.white;
}

/** The pole's head over the foot, for the flag-top socket. */
export function poleTop(): number {
  return FOOT + FLAG.pole;
}
const FOOT = 0.14;

export function drawFlag(b: MeshBuilder, look: FlagLook): void {
  const wob = look.wobble ?? 0.5;
  const field = look.raiders ? RAIDERS.field : bannerColor(look.color);
  const band = look.raiders ? RAIDERS.band : bandColor(field);
  // The foot: two stone steps.
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'foot' }, () => {
    b.boxAt([0, 0, 0], [0.34, 0.07, 0.34], { skip: ['bottom'] });
    b.boxAt([0, 0.07, 0], [0.2, 0.07, 0.2], { skip: ['bottom'] });
  });
  const H = FLAG.pole;
  b.at(compose(translation(0, FOOT, 0), rotationZ((wob - 0.5) * 0.02)), () => {
    // The pole, tapering, with a collar at a third of its height (reads as a mast, not a stick).
    b.with({ color: look.raiders ? RAIDERS.staff : PALETTE.white, pattern: PATTERN.none, ink: 'pole' }, () => {
      b.lathe([[0.042, 0], [0.034, H * 0.33], [0.046, H * 0.33], [0.046, H * 0.35], [0.032, H * 0.35], [0.022, H]], { segments: 8, capTop: true });
    });
    b.with({ color: look.raiders ? RAIDERS.head : PALETTE.yellow, pattern: PATTERN.none, ink: 'ball' }, () => {
      b.lathe([[0, H - 0.005], [0.04, H + 0.02], [0.05, H + 0.055], [0.04, H + 0.09], [0, H + 0.11]], { segments: 8 });
    });
    // The banner, from just under the ball.
    const top = H - 0.06;
    banner(b, top - FLAG.hoist, FLAG.hoist, FLAG.fly, field, band, wob);
  });
}

/**
 * A long banner in the XY plane hoisted along x = 0 from y0 to y0 + hoist, flying to +X, with a
 * swallow tail and a band at the hoist. Cut into strips so it ripples; baked into soft folds; the
 * free end droops a little.
 */
function banner(b: MeshBuilder, y0: number, hoist: number, fly: number, field: string, band: string, wob: number): void {
  const strips = 9, rows = 4;
  const tail = FLAG.tail;
  const fold = 0.05 + wob * 0.03;
  const pt = (t: number, v: number, side: number): Vec3 => [
    t * fly,
    y0 + v * hoist - t * t * hoist * 0.16,
    Math.sin(t * Math.PI * 2.6 + wob * 2) * fold * (0.25 + t) + side * 0.005,
  ];
  b.setPattern(PATTERN.cloth).setInk('cloth');
  b.setSway((x) => Math.min(1, Math.max(0, x / fly)) * FLAG.sway);
  for (let i = 0; i < strips; i++) {
    const t0 = i / strips, t1 = (i + 1) / strips;
    for (let r = 0; r < rows; r++) {
      const v0 = r / rows, v1 = (r + 1) / rows;
      // The swallow tail: the middle rows stop short of the end.
      if ((r === 1 || r === 2) && i >= Math.round(strips * (1 - tail))) continue;
      const color = (t0 + t1) / 2 < 0.16 ? band : field;
      b.with({ color }, () => {
        b.quad(pt(t0, v0, 1), pt(t1, v0, 1), pt(t1, v1, 1), pt(t0, v1, 1));
        b.quad(pt(t0, v1, -1), pt(t1, v1, -1), pt(t1, v0, -1), pt(t0, v0, -1));
      });
    }
  }
  b.setSway(0);
}
