// The Serpent's Crest as it floats to be taken (Fighting 33): a scute of gold and scales, five coral rays webbed over it. About 1.7 high, its middle at the origin.
import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { HUE } from '../../serpent/serpent.meshes';

export const crestItemMesh = (): MeshData =>
  cached('item-serpents-crest', () => {
    const b = new MeshBuilder({ ink: 'item-serpents-crest' });
    b.setPattern(airborne(PATTERN.none));
    const rays = [-1.15, -0.6, 0, 0.6, 1.15], tip = (a: number, k = 1): Vec3 => { const l = (1.35 - 0.28 * Math.abs(a)) * k; return [Math.sin(a) * l, -0.35 + Math.cos(a) * l, 0]; };
    b.setInk('web');
    for (let i = 0; i + 1 < rays.length; i++) {
      const p: Vec3 = [0, -0.4, 0], q = tip(rays[i]!), r = tip(rays[i + 1]!), dip = tip((rays[i]! + rays[i + 1]!) / 2, 0.8);
      for (const [x, y, z] of [[p, q, dip], [p, dip, r]] as const) {
        const c = [mixColor(HUE.crest, HUE.crest, 0), mixColor(HUE.crest, HUE.crestEdge, 0.9), mixColor(HUE.crest, HUE.crestEdge, 0.9)] as const;
        b.tri(x, z, y, { colors: [c[0], c[1], c[2]] });
        b.tri(x, y, z, { colors: [c[0], c[1], c[2]] });
      }
    }
    b.setInk('rays').setColor(HUE.skin);
    for (const a of rays) tube(b, [tip(a, 0.1), tip(a, 0.6), tip(a, 1.06)], [0.09, 0.06, 0.008], { seg: 7 });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) {
      b.setInk(`scale${(row + i) % 2}`).setColor(mixColor(HUE.back, HUE.flank, 0.25 * row + 0.2 * (i % 2)));
      lump(b, (i - (3 - row) / 2) * 0.27, -0.42 - row * 0.2, 0, 0.18, 0.17, 0.15, { seg: 10, rings: 5 });
    }
    b.setInk('gilt').setColor(HUE.gold);
    tube(b, [[-0.6, -0.32, 0], [-0.32, -0.24, 0.12], [0, -0.21, 0.16], [0.32, -0.24, 0.12], [0.6, -0.32, 0]], [0.04, 0.07, 0.085, 0.07, 0.04], { seg: 8, capEnd: true });
    lump(b, 0, -0.24, 0.19, 0.12, 0.12, 0.08, { seg: 10, rings: 6 });
    return b.build();
  });
