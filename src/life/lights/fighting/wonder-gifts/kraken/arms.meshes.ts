// The two arms as they lie along her sides (Fighting 33), in the kraken's own colours: each comes up out of the water at her stern quarter,
// runs forward along her side in waves, over her rail and down again, and curls up beside her stem. One mesh a kind of ship. And the item
// as it floats to be taken: the end of one arm, curled.
import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import type { ShipRig } from '@/parts/actors/ships/rig';
import { HUE } from '../../kraken/kraken.meshes';

const NONE = airborne(PATTERN.none);
const sub = (a: Vec3, c: Vec3): Vec3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: Vec3, c: Vec3): Vec3 => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];

/** An arm along points: coral, wine along its back, two rows of suckers along the side that faces `under(i)`. */
function arm(b: MeshBuilder, pts: readonly Vec3[], rs: readonly number[], under: (i: number) => Vec3, ink: string, seg = 11): void {
  b.setInk(ink).setColor(HUE.skin);
  tube(b, pts, rs, { seg });
  pts.forEach((p, i) => {
    if (i === 0 || i === pts.length - 1) return;
    const way = unit(sub(pts[i + 1]!, pts[i - 1]!)), u0 = under(i), d = u0[0] * way[0] + u0[1] * way[1] + u0[2] * way[2], u = unit([u0[0] - d * way[0], u0[1] - d * way[1], u0[2] - d * way[2]]), side = cross(way, u), r = rs[i]!;
    b.setInk(`${ink}-back`).setColor(i % 2 ? HUE.back : mixColor(HUE.back, HUE.skin, 0.4));
    lump(b, p[0] - u[0] * r * 0.5, p[1] - u[1] * r * 0.5, p[2] - u[2] * r * 0.5, r * 0.7, r * 0.66, r * 0.7, { seg: 8, rings: 5 });
    for (const s of [1, -1]) {
      const at = (o: number): Vec3 => [p[0] + (u[0] * 0.86 + side[0] * 0.46 * s) * r * o, p[1] + (u[1] * 0.86 + side[1] * 0.46 * s) * r * o, p[2] + (u[2] * 0.86 + side[2] * 0.46 * s) * r * o];
      b.setInk(`${ink}-cups`).setColor(HUE.sucker);
      lump(b, ...at(0.94), r * 0.36, r * 0.36, r * 0.36, { seg: 8, rings: 4 });
      b.setInk(`${ink}-holes`).setColor(HUE.cup);
      lump(b, ...at(1.2), r * 0.17, r * 0.17, r * 0.17, { seg: 6, rings: 3 });
    }
  });
}

export const coilsMesh = (rig: ShipRig): MeshData =>
  cached(`gift-coils-${rig.kind}`, () => {
    const b = new MeshBuilder({ ink: 'gift-coils' });
    b.setPattern(NONE);
    const h = rig.hull, long = rig.spec.length, q = Math.min(1.45, long / 6), n = Math.round(long * 5);
    for (const s of [1, -1]) {
      const pts: Vec3[] = [[s * 0.5 * rig.halfBeam, -0.75, h.z(0, 0) - 0.5 * q], [s * 0.85 * rig.halfBeam, -0.2, h.z(0, 0) - 0.2 * q]], rs = [0.3 * q, 0.31 * q];
      for (let i = 0; i <= n; i++) {
        const u = i / n, t = 0.03 + 0.88 * u, r = (0.31 - 0.17 * u) * q, wave = 0.5 - 0.5 * Math.cos(u * Math.PI * 5 + (s > 0 ? 0 : 1.1)), y = 0.1 + (h.rail(t) + 0.06 * q) * (0.12 + 0.86 * wave);
        // (Over the rail at each crest, close along her side in each hollow.)
        pts.push([s * (h.outer(t, Math.min(y, h.rail(t))) + r * (0.72 - 0.95 * Math.max(0, wave - 0.72))), y, h.z(t, y)]);
        rs.push(r);
      }
      // Its tip, off beside her stem and curled up in a hook.
      const last = pts[pts.length - 1]!, R = 0.52 * q;
      for (let k = 1; k <= 13; k++) {
        const u = k / 13, a = u * 5.6, d = R * (1 - 0.68 * u);
        pts.push([last[0] + s * (0.16 * u + 0.12) * q, last[1] + R - Math.cos(a) * d + 0.22 * q * u, last[2] + 0.12 * q + Math.sin(a) * d]);
        rs.push((0.135 - 0.105 * u) * q);
      }
      arm(b, pts, rs, (i) => (i > n + 1 ? [0, pts[Math.min(pts.length - 1, i + 3)]![1] - pts[i]![1] + 0.01, 0.4] : [s * 0.9, 0.45, 0]), `coil${s}`);
    }
    return b.build();
  });

/** The item: an arm's end standing in a curl, its suckers inward, a torn root. About 1.7 high, its middle at the origin. */
export const armItemMesh = (): MeshData =>
  cached('item-krakens-arm', () => {
    const b = new MeshBuilder({ ink: 'item-krakens-arm' });
    b.setPattern(NONE);
    const pts: Vec3[] = [], rs: number[] = [], N = 30;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      if (u < 0.42) { const k = u / 0.42; pts.push([-0.5 + 0.2 * Math.sin(k * 3), -0.95 + 1.05 * k, 0.06 * Math.sin(k * 5)]); } else {
        const k = (u - 0.42) / 0.58, a = Math.PI - k * 7.6, d = 0.56 * (1 - 0.8 * k);
        pts.push([0.09 + 0.04 * k + Math.cos(a) * d, 0.12 + Math.sin(a) * d, 0.05 + 0.1 * k]);
      }
      rs.push(0.3 * (1 - u) ** 0.8 + 0.035);
    }
    arm(b, pts, rs, (i) => sub([0.12, 0.1, 0.1], pts[i]!), 'item-arm', 12);
    b.setInk('raw').setColor(HUE.raw);
    lump(b, -0.5, -0.96, 0, 0.28, 0.07, 0.28, { seg: 12, rings: 4 });
    return b.build();
  });
