// (Sea 40) The iron works of her shipyard, and what her ironclad wears as she is launched: meshes only, set by
// ../../life/lights/ships/yard.system.ts. Owner: Sea. Each in its own frame, y up from what it stands on, one cell one unit.
//
//   forge     against the works' wall (its back at z = 0, +Z out): an iron canopy on two posts over a brick hearth whose
//             fire glows, its hood up the wall, an anvil on a block before it and a rack of bars beside
//   plates    a stack of armour plates on the quay, and a few leaning on a trestle, riveted
//   flags     signal flags from the stem over her mastheads to the stern (in her hull's own frame): the day she is launched
//
// The stacks and the crane are the Iron City's own (src/life/lights/fighting/iron-city/iron-works.meshes.ts).

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { onMast, type ShipRig } from '@/parts/actors/ships/rig';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';

const IRON = '#4b4a55', PLATE = '#7d7a86', PLATE_EDGE = '#5d5a66', OXIDE = '#b0573f', BRICK = '#cf8062', SOOT = '#443c42', COPPER = RAMPS.roof[3]!;
const FIRE = '#ff9a3c', HOT = '#ffd36e';

/** A face both ways: seen from either side. */
function both(b: MeshBuilder, p: readonly Vec3[], n: Vec3): void {
  flat(b, [...p], n);
  flat(b, [...p].reverse(), [-n[0], -n[1], -n[2]]);
}

export function forgeMesh(): MeshData {
  return cached('yard-forge', () => {
    const b = new MeshBuilder({ ink: 'yard-forge' });
    // The hearth: a brick block with an arched mouth, the fire in it, the coals heaped on its sill.
    b.with({ color: BRICK, pattern: PATTERN.brick, ink: 'hearth' }, () => {
      b.box([-0.52, 0, 0], [-0.34, 0.62, 0.34], { skip: ['bottom'] });
      b.box([0.34, 0, 0], [0.52, 0.62, 0.34], { skip: ['bottom'] });
      b.box([-0.52, 0.62, 0], [0.52, 0.8, 0.34]);
      b.box([-0.34, 0, 0], [0.34, 0.2, 0.36], { skip: ['bottom'] });
    });
    b.with({ color: FIRE, pattern: PATTERN.glow, ink: 'fire' }, () => flat(b, [[-0.34, 0.2, 0.1], [0.34, 0.2, 0.1], [0.34, 0.62, 0.1], [-0.34, 0.62, 0.1]], [0, 0, 1]));
    b.with({ color: HOT, pattern: PATTERN.glow, ink: 'coals' }, () => {
      for (const [x, r] of [[-0.18, 0.09], [0, 0.12], [0.17, 0.085]] as const) b.boxAt([x, 0.2 + r * 0.6, 0.22], [r * 1.7, r * 1.2, r * 1.6]);
    });
    // The hood drawing up the wall to its pipe.
    b.with({ color: SOOT, ink: 'hood' }, () => {
      const lo: Vec3[] = [[-0.5, 0.8, 0], [0.5, 0.8, 0], [0.5, 0.8, 0.36], [-0.5, 0.8, 0.36]], hi: Vec3[] = [[-0.14, 1.2, 0], [0.14, 1.2, 0], [0.14, 1.2, 0.2], [-0.14, 1.2, 0.2]];
      flat(b, [lo[3]!, lo[2]!, hi[2]!, hi[3]!], [0, 0.4, 1]);
      flat(b, [lo[2]!, lo[1]!, hi[1]!, hi[2]!], [1, 0.4, 0]);
      flat(b, [lo[0]!, lo[3]!, hi[3]!, hi[0]!], [-1, 0.4, 0]);
      b.box([-0.12, 1.2, 0.01], [0.12, 2.35, 0.19], { skip: ['bottom'] });
    });
    // The canopy: two iron posts, a copper sheet on a red girder.
    b.with({ color: IRON, ink: 'posts' }, () => {
      for (const x of [-0.86, 0.86]) stick(b, [x, 0, 0.82], [x, 1.18, 0.82], 0.07);
    });
    b.with({ color: OXIDE, ink: 'girder' }, () => b.box([-0.94, 1.14, 0.78], [0.94, 1.24, 0.86]));
    b.with({ color: COPPER, ink: 'canopy' }, () => {
      for (const [x0, x1] of [[-0.98, -0.16], [0.16, 0.98]] as const) both(b, [[x0, 1.5, 0], [x1, 1.5, 0], [x1, 1.25, 0.95], [x0, 1.25, 0.95]], [0, 1, 0.25]);
      both(b, [[-0.16, 1.449, 0.2], [0.16, 1.449, 0.2], [0.16, 1.25, 0.95], [-0.16, 1.25, 0.95]], [0, 1, 0.25]);
    });
    // The anvil on its block, a hot bar on it.
    b.with({ color: RAMPS.wood[5]!, ink: 'block' }, () => b.box([-0.14, 0, 0.56], [0.14, 0.2, 0.8], { skip: ['bottom'] }));
    b.with({ color: IRON, ink: 'anvil' }, () => {
      b.box([-0.08, 0.2, 0.61], [0.08, 0.28, 0.75]);
      b.box([-0.2, 0.28, 0.6], [0.16, 0.36, 0.76]);
      b.box([0.16, 0.3, 0.64], [0.28, 0.36, 0.72]);
    });
    b.with({ color: HOT, pattern: PATTERN.glow, ink: 'bar' }, () => b.box([-0.1, 0.36, 0.66], [0.2, 0.39, 0.7]));
    // A rack of bars on the wall beside it.
    b.with({ color: PLATE, ink: 'bars' }, () => {
      for (let i = 0; i < 4; i++) stick(b, [0.62 + i * 0.08, 0, 0.3 - i * 0.03], [0.6 + i * 0.08, 0.95 + (i % 2) * 0.12, 0.04], 0.035);
    });
    return b.build();
  });
}

export function platesMesh(): MeshData {
  return cached('yard-plates', () => {
    const b = new MeshBuilder({ ink: 'yard-plates' });
    for (let i = 0; i < 4; i++) {
      const y = i * 0.075, o = [0, 0.05, -0.04, 0.03][i]!;
      b.with({ color: i === 2 ? OXIDE : i % 2 ? PLATE_EDGE : PLATE, ink: `plate${i}` }, () => b.box([-0.42 + o, y, -0.62 - o], [0.42 + o, y + 0.06, 0.62 - o]));
    }
    b.with({ color: SOOT, ink: 'plate3', pattern: PATTERN.none }, () => {
      for (const x of [-0.3, 0.36]) for (let k = 0; k < 6; k++) b.boxAt([x, 0.289, -0.55 + k * 0.21], [0.045, 0.012, 0.045], { skip: ['bottom'] });
    });
    return b.build();
  });
}

const FLAGS = [PALETTE.red, '#f3ecdc', '#3f6fa8', PALETTE.yellow] as const;

/** Signal flags strung stem to mastheads to stern on a hull of this rig, in its own frame. */
export function flagsMesh(rig: ShipRig): MeshData {
  return cached(`yard-flags:${rig.kind}`, () => {
    const b = new MeshBuilder({ ink: 'yard-flags' });
    const h = rig.hull, r1 = h.rail(1), r0 = h.rail(0);
    const heads = rig.masts.map((m) => onMast(m, m.head - 0.05)).sort((a, c) => c[2] - a[2]);
    const at: Vec3[] = [[0, r1 + 0.1, h.z(1, r1)], ...heads, [0, r0 + 0.1, h.z(0, r0)]];
    let n = 0;
    for (let s = 0; s + 1 < at.length; s++) {
      const p = at[s]!, q = at[s + 1]!, long = Math.hypot(q[1] - p[1], q[2] - p[2]), k = Math.max(3, Math.round(long / 0.42));
      const on = (u: number): Vec3 => [0, p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * long * 0.07, p[2] + (q[2] - p[2]) * u];
      b.with({ color: SOOT, ink: 'line' }, () => {
        for (let i = 0; i < k; i++) stick(b, on(i / k), on((i + 1) / k), 0.018);
      });
      for (let i = 0; i < k; i++, n++) {
        const a = on((i + 0.16) / k), c = on((i + 0.84) / k), drop = 0.26, fly = (n % 2 ? 1 : -1) * 0.05;
        b.with({ color: FLAGS[n % FLAGS.length]!, pattern: PATTERN.none, ink: `flag${n % 2}` }, () => both(b, [a, c, [fly, c[1] - drop, c[2]], [fly, a[1] - drop, a[2]]], [1, 0, 0]));
      }
    }
    return b.build();
  });
}
