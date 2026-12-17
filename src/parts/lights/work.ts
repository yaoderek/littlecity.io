// The town's work in "The lights went out" (Round A), meshes only. Owner: Work.
//
//   pop            a ripe bubble's pop (src/life/lights/ripe.system.ts)
//
// (Platform 26 and 29: the Hands wanted board, the shut stall's cover, the woodcutter's log pile and the felling axe
// are cut with what drew them.)
//
// Every mesh is built once and cached (art.ts's cache). Faces +Z unless said.

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stroke } from '@/parts/people/balloon';
import { PALETTE } from '@/style/palette';
import { cached, CARD } from './art';

type P2 = readonly [number, number];

const ell = (cx: number, cy: number, rx: number, ry: number, n = 24): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
};

/** A flat shape facing +Z at depth z (wound either way). */
function flat(b: MeshBuilder, ink: string, colour: string, pts: readonly P2[], z: number): void {
  b.setInk(ink).setColor(colour);
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % pts.length]!;
    area += x0 * y1 - x1 * y0;
  }
  const ccw = area >= 0 ? pts : [...pts].reverse();
  b.polygon(ccw.map(([x, y]): Vec3 => [x, y, z]));
}

/**
 * A bubble's pop (Derek: "it's just a bubble": not a puff of smoke): the bubble's outline breaking into eight
 * short ink dashes flying out from where it hung, with three small drops of its white. Three poses on twos:
 * just burst, flying, nearly gone. Centred like the card (its tail's tip at the origin), both faces.
 */
export function popMesh(pose: 0 | 1 | 2): MeshData {
  return cached(`bubble-pop:${pose}`, () => {
    const b = new MeshBuilder({ ink: 'lights-pop' });
    const { rx, ry, cy } = CARD;
    const out = [1.02, 1.3, 1.55][pose]!, len = [0.07, 0.085, 0.04][pose]!, thick = [0.014, 0.011, 0.007][pose]!;
    b.setPattern(PATTERN.none).setInk('pop').setColor(PALETTE.ink);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      const c = Math.cos(a), sn = Math.sin(a);
      const r0x = rx * out, r0y = ry * out;
      const p0: P2 = [c * r0x, cy + sn * r0y];
      const p1: P2 = [c * (r0x + len), cy + sn * (r0y + len)];
      for (const z of [0.003, -0.003]) stroke(b, [p0, p1], thick, z);
    }
    if (pose < 2) {
      const dr = [0.022, 0.014][pose]!;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 1.2;
        const d = [0.55, 1.15][pose]!;
        const x = Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d - (pose ? 0.03 : 0);
        for (const z of [0.002, -0.002]) flat(b, `drop${i}${z}`, PALETTE.white, ell(x, y, dr, dr * 1.25, 10), z);
      }
    }
    return b.build();
  });
}
