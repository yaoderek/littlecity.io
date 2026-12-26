// The coins that pour out where gold is earned (Home 40), meshes only: a gold coin lying flat (its axis up, its middle at
// the origin), raised at the rim and stamped with a crown on both faces, and a bar of gold for a fortune.
// ../../life/lights/gold.system.ts places them.

import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { Vec3 } from '@/core/mat4';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

export type CoinKind = 'coin' | 'big' | 'bar';
/** What each is worth against the others, how thick it lies and how wide it is (columns, at size 1). */
export const PIECE: Record<CoinKind, { worth: number; thick: number; wide: number }> = {
  coin: { worth: 1, thick: 0.052, wide: 0.34 },
  big: { worth: 4, thick: 0.07, wide: 0.46 },
  bar: { worth: 20, thick: 0.13, wide: 0.24 },
};
export const BAR_LONG = 0.52;

const CROWN: readonly (readonly [number, number])[] = [[-0.42, -0.3], [0.42, -0.3], [0.48, 0.26], [0.22, 0], [0, 0.4], [-0.22, 0], [-0.48, 0.26]];

/** `big`: the wider, thicker one, a shade redder. */
export function coinMesh(big = false): MeshData {
  return cached(`pour-coin${big}`, () => {
    const b = new MeshBuilder({ ink: 'lights-pour-coin' });
    const { thick, wide } = PIECE[big ? 'big' : 'coin'], r = wide / 2, h = thick / 2, face = r * 0.8, sunk = h - thick * 0.2;
    b.setPattern(PATTERN.none).setInk('edge').setColor(E.goldDark);
    b.lathe([[r, -h], [r, h]], { segments: 20 });
    b.setInk('rim').setColor(E.gold);
    b.lathe([[r, h], [face, h], [face, sunk]], { segments: 20 });
    b.lathe([[face, -sunk], [face, -h], [r, -h]], { segments: 20 });
    b.setInk('face').setColor(big ? '#f0b640' : '#f7cf63');
    b.lathe([[face, sunk], [0, sunk]], { segments: 20 });
    b.lathe([[0, -sunk], [face, -sunk]], { segments: 20 });
    b.setInk('crown').setColor(E.goldDark);
    const up = CROWN.map(([x, y]): Vec3 => [x * face * 1.25, sunk + 0.002, -y * face * 1.25]);
    // (A crown is hollow between its points: laid as a fan from its foot.)
    const foot: Vec3 = [0, sunk + 0.002, face * 0.3];
    for (let i = 1; i + 1 <= up.length; i++) {
      const p = up[i - 1]!, q = up[i % up.length]!;
      b.polygon([foot, p, q]);
      b.polygon([[foot[0], -foot[1], foot[2]], [q[0], -q[1], q[2]], [p[0], -p[1], p[2]]]);
    }
    return b.build();
  });
}

export function barMesh(): MeshData {
  return cached('pour-bar', () => {
    const b = new MeshBuilder({ ink: 'lights-pour-bar' });
    const { thick, wide } = PIECE.bar, w = wide / 2, l = BAR_LONG / 2, y0 = -thick / 2, y1 = thick / 2, iw = w * 0.66, il = l * 0.86;
    const lo: Vec3[] = [[-w, y0, -l], [w, y0, -l], [w, y0, l], [-w, y0, l]], hi: Vec3[] = [[-iw, y1, -il], [iw, y1, -il], [iw, y1, il], [-iw, y1, il]];
    b.setPattern(PATTERN.none).setInk('side').setColor(E.gold);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.polygon([lo[j]!, lo[i]!, hi[i]!, hi[j]!]);
    }
    b.polygon(lo);
    b.setInk('top').setColor('#f9d873');
    b.polygon([...hi].reverse());
    b.setInk('stamp').setColor(E.goldDark);
    const y = y1 + 0.002, a = iw * 0.5, c = il * 0.45;
    b.polygon([[-a, y, c], [a, y, c], [a, y, -c], [-a, y, -c]]);
    b.setInk('stamp-in').setColor('#f7cf63');
    b.polygon([[-a * 0.6, y + 0.002, c * 0.82], [a * 0.6, y + 0.002, c * 0.82], [a * 0.6, y + 0.002, -c * 0.82], [-a * 0.6, y + 0.002, -c * 0.82]]);
    return b.build();
  });
}
