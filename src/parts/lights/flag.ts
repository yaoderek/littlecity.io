// The flag going up (design 4, chapter 2's end), meshes only: src/life/lights/flag.system.ts plays it.
// The home Flag's own drawing (src/gen/flag/draw.ts, the pieces owner's) split in two so the banner can
// run up the pole: the foot and the pole with its ball, and the banner alone, each built exactly as the
// Flag draws them, so that when the banner reaches the top the placed Flag takes their place unseen.
//
// Frames: as drawFlag's (standing on the cell's floor centre, the banner flying toward +X); the banner
// built with its hoist from y = 0 (whoever draws it lifts it up the pole).

import { compose, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { bandColor, bannerColor, drawFlagGround } from '@/gen/flag/draw';
import { FLAG } from '@/style/flag';
import { PALETTE } from '@/style/palette';
import { cached } from './art';

/** The foot's height: the pole (and the banner's frame) stand on it. */
export const FOOT = 0.14;

/** How high over the foot the banner's hoist starts when it is at the top, under the ball. */
export function bannerTop(): number {
  return FLAG.pole - 0.06 - FLAG.hoist;
}

/** The pole's lean, as the Flag draws it. */
export const poleLean = (wobble: number): number => (wobble - 0.5) * 0.02;

/** The Flag's stone foot, the bench and notice board by it, and its white pole with the gold ball, without the banner. */
export function flagPoleMesh(wobble: number): MeshData {
  const b = new MeshBuilder({ ink: 'lights-flag-pole' });
  const wob = wobble;
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'foot' }, () => {
    b.boxAt([0, 0, 0], [0.34, 0.07, 0.34], { skip: ['bottom'] });
    b.boxAt([0, 0.07, 0], [0.2, 0.07, 0.2], { skip: ['bottom'] });
  });
  // The bench and the notice board round its foot (Stage 4), as the Flag draws them.
  drawFlagGround(b);
  const H = FLAG.pole;
  b.at(compose(translation(0, FOOT, 0), rotationZ(poleLean(wob))), () => {
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'pole' }, () => {
      b.lathe([[0.042, 0], [0.034, H * 0.33], [0.046, H * 0.33], [0.046, H * 0.35], [0.032, H * 0.35], [0.022, H]], { segments: 8, capTop: true });
    });
    b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'ball' }, () => {
      b.lathe([[0, H - 0.005], [0.04, H + 0.02], [0.05, H + 0.055], [0.04, H + 0.09], [0, H + 0.11]], { segments: 8 });
    });
  });
  return b.build();
}

/** The Flag's banner alone, its hoist from y = 0 (drawn in the pole's frame: frame · T(0, FOOT) · Rz(lean) · T(0, y)). */
export function flagBannerMesh(color: number, wobble: number): MeshData {
  const b = new MeshBuilder({ ink: 'lights-flag-banner' });
  const field = bannerColor(color);
  const band = bandColor(field);
  banner(b, 0, FLAG.hoist, FLAG.fly, field, band, wobble);
  return b.build();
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

/**
 * A hat thrown up at the flag's top (art-1 fix 16: the scuffle's dark hat read as a black lump in the air):
 * straw with a red band, its brim wide, about 0.2 across, standing at the origin.
 */
export function cheerHatMesh(): MeshData {
  return cached('lights-cheer-hat', () => {
    const b = new MeshBuilder({ ink: 'lights-cheer-hat' });
    b.setInk('straw').setColor(PALETTE.yellow).setPattern(PATTERN.thatch);
    b.lathe([[0, 0], [0.1, 0], [0.1, 0.012], [0.055, 0.018], [0.052, 0.07], [0.042, 0.085], [0, 0.088]], { segments: 14 });
    b.setInk('band').setColor(PALETTE.red).setPattern(PATTERN.none);
    b.lathe([[0.055, 0.02], [0.054, 0.036]], { segments: 14 });
    return b.build();
  });
}
