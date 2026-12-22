// Iron for the wonders' fights (Fighting 25), in the game's own manner: flat warm greys, a rim of rust, one ink line round each part.
//
//   a link       one of a great chain: along +Z, about a unit long, seen flat (turned a quarter from its neighbours)
//   a shackle    a square band round a leg of stone, with a lug on each side; its broken half hangs open
//   a post       a mooring post standing in the water, a ring at its head
//   the ball     a prisoner's ball: round, belted, riveted, an eye on its top. Radius 1

import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, ring } from '@/parts/monuments/kit';
import { mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

export const IRON = { plate: '#6d6872', light: '#8b8590', dark: '#4c4852', rust: '#b0694a' } as const;
const NONE = airborne(PATTERN.none);

/** A closed loop of round iron through the points. */
function loop(b: MeshBuilder, pts: readonly Vec3[], r: number, seg = 6): void {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i]!, q = pts[(i + 1) % n]!;
    // (Each length runs a little into the next, so no corner is open.)
    const d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, k = (r * 0.45) / l;
    tube(b, [[p[0] - d[0] * k, p[1] - d[1] * k, p[2] - d[2] * k], [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k]], r, { seg });
  }
}

/** A link a unit long and 0.62 wide, along +Z. `tone`: every third a little rusted. */
export function linkMesh(tone: number): MeshData {
  return cached(`wonder-link-${tone}`, () => {
    const b = new MeshBuilder({ ink: `wonder-link-${tone}` });
    b.setPattern(NONE).setInk('link').setColor(tone === 1 ? mixColor(IRON.plate, IRON.rust, 0.45) : IRON.plate);
    const w = 0.22, pts: Vec3[] = [];
    for (const end of [1, -1]) for (let i = 0; i <= 4; i++) {
      const a = (i / 4 - 0.5) * Math.PI * end;
      pts.push([Math.sin(a) * w * end * end, 0, end * (0.28 + Math.cos(a) * w)]);
    }
    loop(b, pts, 0.095);
    return b.build();
  });
}

/** A band round a square leg `half` wide to each side, `high` tall, its lugs on ±Z. The origin its middle. */
export function shackleMesh(half: number, high: number): MeshData {
  return cached(`wonder-shackle-${half}-${high}`, () => {
    const b = new MeshBuilder({ ink: 'wonder-shackle' });
    b.setPattern(NONE).setInk('band').setColor(IRON.plate);
    const i = half + 0.06, o = half + 0.42, y = high / 2;
    b.box([-o, -y, i], [o, y, o]).box([-o, -y, -o], [o, y, -i]).box([i, -y, -i], [o, y, i]).box([-o, -y, -i], [-i, y, i]);
    // Rims, and a row of rivets on each side.
    b.setInk('rim').setColor(IRON.light);
    const p = o + 0.09;
    for (const at of [y, -y]) {
      const y0 = at - 0.14, y1 = at + 0.14;
      b.box([-p, y0, i], [p, y1, p]).box([-p, y0, -p], [p, y1, -i]).box([i, y0, -i], [p, y1, i]).box([-p, y0, -i], [-i, y1, i]);
    }
    b.setInk('rivet').setColor(mixColor(IRON.plate, IRON.rust, 0.5));
    for (const side of [0, 1, 2, 3]) for (const u of [-0.62, 0, 0.62]) {
      const a = (side * Math.PI) / 2, x = u * half, c = Math.cos(a), s = Math.sin(a);
      ball(b, x * c + o * s, 0, -x * s + o * c, 0.17, 0.17, 8);
    }
    // The lugs its chain hangs from.
    b.setInk('lug').setColor(IRON.dark);
    for (const s of [1, -1]) loop(b, Array.from({ length: 10 }, (_, k): Vec3 => [Math.cos((k / 10) * Math.PI * 2) * 0.42, Math.sin((k / 10) * Math.PI * 2) * 0.42, s * (o + 0.34)]), 0.13);
    return b.build();
  });
}

/** The post: its foot under the water (y 0 the water), 2.2 high, a ring through its head. */
export function postMesh(): MeshData {
  return cached('wonder-post', () => {
    const b = new MeshBuilder({ ink: 'wonder-post' });
    b.setPattern(NONE).setInk('post').setColor(IRON.plate);
    b.lathe([[0.62, -0.8], [0.62, 0.25], [0.46, 0.5], [0.4, 1.35], [0.66, 1.6], [0.66, 1.95], [0.42, 2.2], [0, 2.26]], { segments: 12, smooth: true });
    b.setInk('belt').setColor(IRON.rust);
    b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0.62, 0, 1], () => ring(b, 0.5, 0, 0.12, 0.2, 14));
    b.setInk('eye').setColor(IRON.dark);
    loop(b, Array.from({ length: 12 }, (_, k): Vec3 => [Math.cos((k / 12) * Math.PI * 2) * 0.62, 1.28 + Math.sin((k / 12) * Math.PI * 2) * 0.3, Math.sin((k / 12) * Math.PI * 2) * 0.62]), 0.11);
    return b.build();
  });
}

export function ballMesh(): MeshData {
  return cached('wonder-ball', () => {
    const b = new MeshBuilder({ ink: 'wonder-ball' });
    b.setPattern(NONE).setInk('ball').setColor(IRON.plate);
    const n = 14, pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) pts.push([Math.max(0, Math.sin((i / n) * Math.PI)), -Math.cos((i / n) * Math.PI)]);
    b.lathe(pts, { segments: 22, smooth: true });
    // Its belt and its rivets.
    b.setInk('belt').setColor(IRON.dark);
    b.lathe([[0.96, -0.17], [1.07, -0.15], [1.07, 0.15], [0.96, 0.17]], { segments: 22 });
    b.setInk('rivet').setColor(IRON.light);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ball(b, Math.cos(a) * 1.07, 0, Math.sin(a) * 1.07, 0.1, 0.1, 8);
    }
    // Rust run down from its eye.
    b.setInk('rust').setColor(mixColor(IRON.plate, IRON.rust, 0.6));
    b.lathe([[0.44, 0.905], [0.42, 0.96], [0.2, 1.05], [0, 1.06]], { segments: 14, smooth: true });
    b.setInk('eye').setColor(IRON.dark);
    loop(b, Array.from({ length: 10 }, (_, k): Vec3 => [Math.cos((k / 10) * Math.PI * 2) * 0.24, 1.26 + Math.sin((k / 10) * Math.PI * 2) * 0.24, 0]), 0.085);
    return b.build();
  });
}

// ── a great wave ──

const SEA = { back: '#8cc3ea', face: '#6fb0dd', deep: '#5a9ccd', foam: PALETTE.foam } as const;

/**
 * A length of a great wave's crest: a unit wide (X), running along +Z, a unit high; its back a long slope, its face hollow and
 * steep, its lip foam. Laid side by side they are one wave (one ink group). `look`: its lip's ragged edge, 0 to 2.
 */
export function crestMesh(look: number): MeshData {
  return cached(`wonder-crest-${look}`, () => {
    const b = new MeshBuilder({ ink: 'wonder-crest' });
    b.setPattern(NONE).setInk('wave');
    // (From its back over the lip and down its hollow face to the water before it: z, y.)
    const rows: { z: number; y: number; c: string }[] = [
      { z: -2.3, y: 0, c: SEA.back }, { z: -1.5, y: 0.14, c: SEA.back }, { z: -0.8, y: 0.45, c: SEA.back }, { z: -0.28, y: 0.8, c: SEA.back },
      { z: 0.02, y: 0.97, c: SEA.foam }, { z: 0.34, y: 1.0, c: SEA.foam }, { z: 0.56, y: 0.84, c: SEA.foam },
      { z: 0.4, y: 0.62, c: SEA.deep }, { z: 0.36, y: 0.36, c: SEA.face }, { z: 0.52, y: 0.12, c: SEA.face }, { z: 0.86, y: 0, c: SEA.foam },
    ];
    const n = 4;
    const p = (i: number, j: number): Vec3 => {
      const r = rows[i]!, x = j / n - 0.5;
      // (The lip hangs in tongues; the edges where two lengths meet are the same on both.)
      const tongue = i >= 5 && i <= 6 && j > 0 && j < n ? 0.1 * Math.sin(j * 2.1 + look * 1.9 + i) : 0;
      return [x, r.y - Math.max(0, tongue) * 1.2, r.z + tongue];
    };
    const nor = (i: number): Vec3 => {
      const a = rows[Math.max(0, i - 1)]!, c = rows[Math.min(rows.length - 1, i + 1)]!, dz = c.z - a.z, dy = c.y - a.y, l = Math.hypot(dz, dy) || 1;
      return [0, dz / l, -dy / l];
    };
    for (let i = 0; i + 1 < rows.length; i++) {
      b.setColor(rows[i + 1]!.c === SEA.foam && rows[i]!.c !== SEA.foam && i < 4 ? mixColor(SEA.back, SEA.foam, 0.6) : rows[i]!.c === SEA.foam ? SEA.foam : rows[i + 1]!.c === SEA.foam && i > 6 ? mixColor(SEA.face, SEA.foam, 0.5) : rows[i]!.c);
      for (let j = 0; j < n; j++) b.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { normals: [nor(i), nor(i + 1), nor(i + 1), nor(i)] });
    }
    return b.build();
  });
}
