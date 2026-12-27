// The finds the Shop never sells, as they stand on the ship she steers and are held up over the water (Sea 50). Owner: Sea.
// In half beams of her hull: +Z toward her bow, +Y up, the foot at the origin, as every piece of her dress
// (../../ships/dress.ts says where each stands). The golden net is her net's own drawing there, in gold.

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import type { RareId } from '@/empire/lights/sea/gear';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { soft } from '@/gen/soft';
import { stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { PATCHED_CLOTH } from '@/parts/actors/ships/empire/canvas';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { RAMPS } from '@/style/palette';

const WOOD = RAMPS.wood[5]!, IRON = '#45434a', GOLD = '#f0b93c', DEEP = '#c98a20', BRONZE = '#5f9a84', GINGER = '#e08a3c', PALE = '#fbf1dc', DARK = '#33303a';

function cat(b: MeshBuilder): void {
  // The town's own cat (src/parts/actors/small/cat.part.ts) grown up: one soft body, two points of ears, a striped coat, and its tail in the air; its face to her helm.
  b.at(rotationY(Math.PI * 0.9), () => {
    b.with({ color: GINGER, pattern: PATTERN.none }, () =>
      soft(b, { ink: 'cat' }, (s) => {
        s.b.setColor(GINGER).setPattern(PATTERN.none);
        s.ball(0, 0.25, -0.07, 0.2, 0.25, 0.24, 14, 9);
        s.ball(0, 0.42, 0.02, 0.14, 0.22, 0.14, 12, 8);
        s.ball(0, 0.71, 0.07, 0.185, 0.155, 0.16, 14, 9);
        for (const e of [1, -1]) {
          s.ball(e * 0.075, 0.2, 0.13, 0.05, 0.2, 0.055, 8, 7);
          s.at(compose(translation(e * 0.115, 0.79, 0.06), rotationX(-0.08)), () => s.b.lathe([[0.075, 0], [0, 0.2]], { segments: 4 }));
        }
      }));
    b.with({ color: GINGER, pattern: PATTERN.none, ink: 'cat-tail' }, () => tube(b, [[0.04, 0.07, -0.24], [0.24, 0.07, -0.27], [0.36, 0.2, -0.26], [0.36, 0.42, -0.24], [0.29, 0.6, -0.23], [0.33, 0.76, -0.22]], [0.05, 0.05, 0.05, 0.048, 0.046, 0.042], { seg: 8 }));
    b.with({ color: PALE, pattern: PATTERN.none, ink: 'cat-pale' }, () => {
      ball(b, 0.345, 0.79, -0.215, 0.045, 0.075, 0.045, 8, 6);
      ball(b, 0, 0.45, 0.1, 0.085, 0.14, 0.075, 10, 7);
      for (const e of [1, -1]) {
        ball(b, e * 0.04, 0.665, 0.205, 0.05, 0.038, 0.04, 8, 6);
        ball(b, e * 0.078, 0.035, 0.18, 0.055, 0.04, 0.07, 8, 6);
      }
    });
    // Its stripes: over the back, and between the ears.
    b.with({ color: '#b4602a', pattern: PATTERN.none, ink: 'cat-stripe' }, () => {
      for (const [y, r, d, c] of [[0.16, 0.19, 0.225, -0.07], [0.29, 0.2, 0.24, -0.07], [0.42, 0.165, 0.19, -0.035]] as const)
        tube(b, Array.from({ length: 9 }, (_, i): Vec3 => [Math.sin(-1.15 + (i / 8) * 2.3) * r, y, c - Math.cos(-1.15 + (i / 8) * 2.3) * d]), 0.018, { seg: 5 });
      for (const x of [-0.05, 0, 0.05]) tube(b, [[x, 0.815, 0.16], [x * 1.1, 0.862, 0.09], [x * 1.1, 0.855, 0.02]], 0.013, { seg: 5 });
    });
    b.with({ color: '#8fc06a', pattern: PATTERN.none, ink: 'cat-eyes' }, () => {
      for (const e of [1, -1]) ball(b, e * 0.075, 0.74, 0.205, 0.034, 0.036, 0.02, 8, 6);
    });
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'cat-pupils' }, () => {
      for (const e of [1, -1]) ball(b, e * 0.075, 0.74, 0.219, 0.013, 0.03, 0.012, 6, 5);
    });
    b.with({ color: '#e58c8c', pattern: PATTERN.none, ink: 'cat-nose' }, () => ball(b, 0, 0.695, 0.24, 0.02, 0.014, 0.014, 6, 5));
  });
}

function wheel(b: MeshBuilder): void {
  const y = 0.72, r = 0.46, n = 24;
  b.with({ color: WOOD, pattern: PATTERN.planks, ink: 'post' }, () => b.box([-0.09, 0, 0.06], [0.09, y + 0.05, 0.22]));
  b.with({ color: '#9a5a34', pattern: PATTERN.none, ink: 'wheel' }, () => {
    const rim: Vec3[] = Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r, 0]);
    tube(b, rim, 0.05, { seg: 7 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a);
      stick(b, [0, y, 0], [c * r, y + s * r, 0], 0.05);
      stick(b, [c * r, y + s * r, 0], [c * (r + 0.19), y + s * (r + 0.19), 0], 0.075);
    }
  });
  b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'hub' }, () => ball(b, 0, y, -0.02, 0.1, 0.1, 0.09, 10, 7));
}

function coin(b: MeshBuilder): void {
  // Nailed to her mast, its face to the helm: one great old coin with a star on it.
  b.at(compose(translation(0, 0.4, 0), rotationX(Math.PI / 2)), () => {
    b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'coin' }, () => b.lathe([[0, -0.05], [0.36, -0.05], [0.4, -0.07], [0.4, 0.07], [0.36, 0.05], [0, 0.05]], { segments: 22 }));
    b.with({ color: DEEP, pattern: PATTERN.none, ink: 'star' }, () => {
      const p = (i: number, y: number): Vec3 => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? 0.11 : 0.27;
        return [Math.cos(a) * q, y, Math.sin(a) * q];
      };
      for (let i = 0; i < 10; i++) {
        b.tri([0, 0.062, 0], p(i + 1, 0.062), p(i, 0.062));
        b.tri([0, -0.062, 0], p(i, -0.062), p(i + 1, -0.062));
      }
    });
  });
}

function bell(b: MeshBuilder): void {
  b.with({ color: WOOD, pattern: PATTERN.planks, ink: 'belfry' }, () => {
    for (const s of [1, -1]) b.box([s * 0.4 - 0.05, 0, -0.07], [s * 0.4 + 0.05, 0.98, 0.07]);
    b.box([-0.5, 0.96, -0.09], [0.5, 1.08, 0.09]);
  });
  b.at(translation(0, 0.34, 0), () => {
    b.with({ color: BRONZE, pattern: PATTERN.metal, ink: 'bell' }, () => b.lathe([[0.26, 0.04], [0.31, 0], [0.33, 0.03], [0.23, 0.2], [0.18, 0.42], [0.1, 0.52], [0, 0.55]], { segments: 16 }));
    b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'bell-band' }, () => b.lathe([[0.215, 0.24], [0.235, 0.24], [0.225, 0.3], [0.205, 0.3]], { segments: 16 }));
    b.with({ color: IRON, pattern: PATTERN.metal, ink: 'clapper' }, () => {
      stick(b, [0, 0.3, 0], [0, 0, 0], 0.04);
      ball(b, 0, -0.03, 0, 0.07, 0.07, 0.07, 8, 6);
      stick(b, [0, 0.52, 0], [0, 0.64, 0], 0.06);
    });
  });
}

function flag(b: MeshBuilder): void {
  b.with({ color: WOOD, pattern: PATTERN.none, ink: 'staff' }, () => tube(b, [[0, -0.2, 0], [0, 2.5, 0]], [0.06, 0.04], { seg: 7, capEnd: true }));
  // (Blown out over her quarter, so that its face is seen from her helm.)
  b.at(compose(translation(0, 1.42, 0), rotationY(0.6)), () => {
    const long = 1.5, tall = 0.98, n = 7, wave = (u: number): number => 0.09 * Math.sin(u * 6) * u;
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'flag' }, () => {
      for (let i = 0; i < n; i++) {
        const u = i / n, v = (i + 1) / n, p: Vec3[] = [[u * long, tall, wave(u)], [u * long, 0, wave(u)], [v * long, 0, wave(v)], [v * long, tall, wave(v)]];
        b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
        b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
      }
    });
    b.with({ color: PALE, pattern: PATTERN.none, ink: 'skull' }, () => {
      ball(b, 0.72, 0.6, 0, 0.2, 0.19, 0.1, 10, 7);
      b.box([0.62, 0.34, -0.08], [0.82, 0.47, 0.08]);
      stick(b, [0.4, 0.14, 0], [1.04, 0.36, 0], 0.09);
      stick(b, [0.4, 0.36, 0], [1.04, 0.14, 0], 0.09);
    });
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'skull-eyes' }, () => {
      for (const s of [1, -1]) for (const x of [0.64, 0.8]) ball(b, x, 0.6, s * 0.085, 0.048, 0.055, 0.025, 6, 5);
    });
  });
}

function lamp(b: MeshBuilder): void {
  b.with({ color: IRON, pattern: PATTERN.metal, ink: 'crook' }, () => tube(b, [[0, -0.2, 0], [0, 1.15, 0], [0.08, 1.38, 0], [0.26, 1.44, 0], [0.4, 1.34, 0]], 0.04, { seg: 6, capEnd: true }));
  b.at(translation(0.4, 0.62, 0), () => {
    b.with({ color: IRON, pattern: PATTERN.metal, ink: 'frame' }, () => {
      b.lathe([[0, 0], [0.2, 0], [0.2, 0.06], [0, 0.07]], { segments: 10 });
      b.at(translation(0, 0.48, 0), () => b.lathe([[0.22, 0], [0.09, 0.15], [0.03, 0.23], [0, 0.24]], { segments: 10 }));
      for (let i = 0; i < 4; i++) stick(b, [Math.cos(i * 1.571) * 0.18, 0.05, Math.sin(i * 1.571) * 0.18], [Math.cos(i * 1.571) * 0.18, 0.5, Math.sin(i * 1.571) * 0.18], 0.035);
    });
    b.with({ color: '#7dffb4', pattern: airborne(PATTERN.glow), ink: 'ghost' }, () => ball(b, 0, 0.28, 0, 0.15, 0.2, 0.15, 10, 8));
  });
}

/** A sail let fall from its yard, `patches` sewn on: 1.5 across, 1.3 tall, both its faces. */
export function sailShape(b: MeshBuilder, cloths: readonly string[], patches: readonly (readonly [number, number, number, number, string])[] = []): void {
  const wide = 1.5, tall = 1.25, belly = (v: number): number => 0.26 * Math.sin(Math.PI * Math.min(1, v * 1.05)), n = 6;
  const at = (u: number, v: number, off = 0): Vec3 => [(u - 0.5) * wide * (0.86 + 0.14 * v), tall * (1 - v) + 0.06, belly(v) * (1 - 0.5 * (2 * u - 1) ** 2) + off];
  const sheet = (u0: number, u1: number, v0: number, v1: number, off: number): void => {
    for (let i = 0; i < n; i++) {
      const a = v0 + ((v1 - v0) * i) / n, c = v0 + ((v1 - v0) * (i + 1)) / n;
      b.quad(at(u0, a, off), at(u0, c, off), at(u1, c, off), at(u1, a, off));
      b.quad(at(u1, a, -off), at(u1, c, -off), at(u0, c, -off), at(u0, a, -off));
    }
  };
  cloths.forEach((c, i) => b.with({ color: c, pattern: PATTERN.none, ink: `cloth${i}` }, () => sheet(i / cloths.length, (i + 1) / cloths.length, 0, 1, 0.004)));
  for (const [u, v, w, h, c] of patches) b.with({ color: c, pattern: PATTERN.none, ink: `patch${u}` }, () => sheet(u, u + w, v, v + h, 0.02));
  b.with({ color: WOOD, pattern: PATTERN.planks, ink: 'yard' }, () => stick(b, [-wide * 0.55, tall + 0.08, 0], [wide * 0.55, tall + 0.08, 0], 0.1));
}

/** One of the finds, but the golden net (../../ships/dress.ts draws it over her rails; ./things.meshes.ts gathers it up). */
export function rareMesh(id: Exclude<RareId, 'goldnet'>): MeshData {
  return cached(`wreck-rare:${id}`, () => {
    const b = new MeshBuilder({ ink: `wreck-rare-${id}` });
    if (id === 'cat') cat(b);
    else if (id === 'wheel') wheel(b);
    else if (id === 'luckycoin') coin(b);
    else if (id === 'oldbell') bell(b);
    else if (id === 'pirateflag') flag(b);
    else if (id === 'ghostlamp') lamp(b);
    else {
      const { cloth, emblem, seam } = PATCHED_CLOTH;
      sailShape(b, [cloth, emblem, cloth], [[0.08, 0.2, 0.2, 0.22, PALE], [0.55, 0.5, 0.3, 0.26, seam], [0.36, 0.1, 0.2, 0.2, GOLD]]);
    }
    return b.build();
  });
}
