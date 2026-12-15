// A flag's banner alone, meshes only: the banner nations and towns fly (nations.system, towns.system). It was
// split off the home Flag's own drawing (src/gen/flag/draw.ts) for the Flag going up, cut in Slice 03b.
//
// Frame: the banner flying toward +X, built with its hoist from y = 0 (whoever draws it lifts it up the pole).

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { bandColor, bannerColor } from '@/gen/flag/draw';
import { FLAG } from '@/style/flag';

/** A banner alone, its hoist from y = 0. */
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
