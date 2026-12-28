// The treasure hunt's own drawings (Sea 42): the map in its bottle and its chest, the
// red X and the light over it, the chest that comes up open, the hidden pool, the old whale's garden. Meshes only, each made once. Owner: Sea.
// Columns; an origin at the foot, on the water or the sand; +Z forward. The bottle, the chest, the firs and the tower are
// the game's own (src/parts/lights), drawn larger where they are the thing looked at.

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { fly, place } from '@/life/motion/pose';
import { seaInk } from '@/parts/actors/kit';
import { lump, mixColor, mound, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { bottleMesh, firMesh } from '@/parts/lights/finds';
import { towerMesh } from '@/parts/lights/lighthouse';
import { PALETTE, RAMPS } from '@/style/palette';
import { fin, lying } from '../life/sealife.meshes';
import { CROSS, GOLD, PARCHMENT } from './inks';

const IRON = '#4a423b';

// ── a map to be found ──

/** A map rolled and tied with red thread, about 0.8 long, along X. */
export function scroll(b: MeshBuilder, len = 0.8, r = 0.1): void {
  b.at(compose(translation(-len / 2, 0, 0), rotationY(Math.PI / 2)), () => {
    b.setPattern(airborne(PATTERN.none)).setColor(PARCHMENT).setInk('scroll');
    b.at(rotationX(Math.PI / 2), () => b.lathe([[r * 0.9, 0], [r, 0.02], [r, len - 0.02], [r * 0.9, len]], { segments: 12, capTop: true, capBottom: true }));
    b.setColor(CROSS).setInk('thread');
    b.at(compose(translation(0, 0, len / 2 - 0.03), rotationX(Math.PI / 2)), () => b.lathe([[r * 1.08, 0], [r * 1.08, 0.06]], { segments: 12 }));
  });
}
export const scrollMesh = (): MeshData =>
  cached('treasure-scroll', () => {
    const b = new MeshBuilder({ ink: 'treasure-scroll' });
    scroll(b);
    return b.build();
  });

/** The bottle, big enough to be seen from her helm: about 1.5 long, lying in the water. */
export const bigBottleMesh = (): MeshData =>
  cached('treasure-bottle', () => {
    const b = new MeshBuilder({ ink: 'treasure-bottle' });
    b.add(bottleMesh(), place(0, 0.05, 0, 0, 3.1));
    return b.build();
  });

/** Her open chest's halves share this body: 1.5 long (along X), 0.9 deep, its rim at BODY. */
const L = 1.5, D = 0.94, BODY = 0.62;
export const CHEST = { long: L, deep: D, rim: BODY } as const;

/** The sea chest without its lid: planks bound in iron, dark within, a heap of glitter in it. */
export function chestBodyMesh(): MeshData {
  return cached('treasure-chest', () => {
    const b = new MeshBuilder({ ink: 'treasure-chest' });
    const t = 0.08;
    b.setPattern(PATTERN.planks).setColor(RAMPS.wood[4]!).setInk('chest');
    b.boxAt([0, 0, 0], [L, t, D]);
    for (const s of [1, -1]) {
      b.boxAt([0, 0, s * (D / 2 - t / 2)], [L, BODY, t]);
      b.boxAt([s * (L / 2 - t / 2), 0, 0], [t, BODY, D - 2 * t]);
    }
    b.setPattern(PATTERN.none).setColor(IRON).setInk('bands');
    for (const x of [-L * 0.34, L * 0.34]) for (const s of [1, -1]) b.boxAt([x, 0, s * (D / 2 + 0.012)], [0.13, BODY + 0.02, 0.05]);
    b.setColor(GOLD).setInk('lock');
    b.boxAt([0, BODY * 0.5, D / 2 + 0.03], [0.22, 0.26, 0.07]);
    b.setColor(IRON).setInk('ring');
    for (const s of [1, -1]) tube(b, [[s * L * 0.5, 0.3, -0.16], [s * (L * 0.5 + 0.1), 0.24, 0], [s * L * 0.5, 0.3, 0.16]], 0.035, { seg: 6 });
    // What glitters in it: a bed of coins, lit from within.
    b.setPattern(PATTERN.glow).setColor('#ffd772').setInk('hoard');
    mound(b, 0, BODY * 0.55, 0, L * 0.44, 0.16, D * 0.38, { seg: 14, rings: 4 });
    return b.build();
  });
}

/** Its lid, hinged on its back edge at the origin: a half drum over +Z. */
export function chestLidMesh(): MeshData {
  return cached('treasure-chest-lid', () => {
    const b = new MeshBuilder({ ink: 'treasure-chest-lid' });
    const n = 8, r = D / 2;
    const arc = (k: number, out: number): [number, number] => {
      const a = Math.PI * (k / n);
      return [r - Math.cos(a) * (r + out), Math.sin(a) * (r * 0.72 + out)];
    };
    const drum = (x0: number, x1: number, out: number): void => {
      for (let k = 0; k < n; k++) {
        const [z0, y0] = arc(k, out), [z1, y1] = arc(k + 1, out);
        b.quad([x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0]);
        b.quad([x1, y0 - 0.02, z0], [x1, y1 - 0.02, z1], [x0, y1 - 0.02, z1], [x0, y0 - 0.02, z0]);
        for (const [x, w] of [[x0, -1], [x1, 1]] as const) {
          const c: Vec3 = [x, 0, r], p: Vec3 = [x, y0, z0], q: Vec3 = [x, y1, z1];
          if (w < 0) b.tri(c, q, p);
          else b.tri(c, p, q);
          if (w < 0) b.tri(c, p, q);
          else b.tri(c, q, p);
        }
      }
    };
    b.setPattern(PATTERN.planks).setColor(RAMPS.wood[4]!).setInk('chest');
    drum(-L / 2, L / 2, 0);
    b.setPattern(PATTERN.none).setColor(IRON).setInk('bands');
    for (const x of [-L * 0.34, L * 0.34]) drum(x - 0.065, x + 0.065, 0.02);
    return b.build();
  });
}

/** The chest shut (a wreck's, a captain's): afloat or on the sand. */
export const chestShutMesh = (): MeshData =>
  cached('treasure-chest-shut', () => {
    const b = new MeshBuilder({ ink: 'treasure-chest-shut' });
    b.add(chestBodyMesh());
    b.add(chestLidMesh(), place(0, BODY, -D / 2));
    return b.build();
  });

/** A town's gift: a little raft of planks with a lantern on it, the map tied with a ribbon lying across. */
export function giftMesh(): MeshData {
  return cached('treasure-gift', () => {
    const b = new MeshBuilder({ ink: 'treasure-gift' });
    b.setPattern(PATTERN.bark).setColor(RAMPS.wood[3]!).setInk('logs');
    for (let i = 0; i < 5; i++) tube(b, [[-0.75 + 0.04 * (i % 2), 0.02, -0.5 + i * 0.25], [0.75 - 0.05 * (i % 3), 0.02, -0.5 + i * 0.25]], 0.125, { seg: 8, capStart: true, capEnd: true });
    b.setPattern(PATTERN.none).setColor('#b99a6b').setInk('lashing');
    for (const x of [-0.5, 0.5]) b.boxAt([x, 0.12, 0], [0.07, 0.04, 1.2]);
    b.at(translation(0, 0.27, 0.15), () => scroll(b, 1, 0.13));
    // The lantern on its post.
    b.setPattern(PATTERN.none).setColor(RAMPS.wood[5]!).setInk('post');
    b.boxAt([-0.45, 0.1, -0.32], [0.07, 0.85, 0.07]);
    b.boxAt([-0.33, 0.88, -0.32], [0.32, 0.05, 0.05]);
    b.setPattern(PATTERN.glow).setColor('#ffc04d').setInk('glass');
    b.boxAt([-0.2, 0.6, -0.32], [0.17, 0.2, 0.17]);
    b.setPattern(PATTERN.none).setColor(IRON).setInk('iron');
    b.boxAt([-0.2, 0.8, -0.32], [0.22, 0.05, 0.22]);
    b.boxAt([-0.2, 0.56, -0.32], [0.22, 0.04, 0.22]);
    return b.build();
  });
}

// ── the X ──

/**
 * A stroke of the pen or the brush lying flat, along +Z about the origin: round at its ends, a little unsteady; `rim`: a
 * pale edge round it, or none. The edge lies beside the ink and never under it, so nothing flickers from far off.
 */
function stroke(b: MeshBuilder, long: number, half: number, rim: number, ink: string, seed: number, n: number, bend: number): void {
  const row = (i: number): { z: number; x: number; w: number; r: number } => {
    const t = i / n, d = Math.min(t, 1 - t) * long;
    // Round at both ends, as wide as the pen all along.
    const thick = d >= half ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / half) ** 2));
    return { z: (t - 0.5) * long, x: bend * Math.sin(t * 2.7 + seed * 1.9), w: half * (0.3 + 0.7 * thick) * (0.93 + 0.14 * rand(seed, 'stroke', Math.round(i))), r: rim };
  };
  // (Rows close together at the ends, where it rounds off.)
  const rows = Array.from({ length: n + 1 }, (_, i) => row((n * (1 - Math.cos((i / n) * Math.PI))) / 2));
  const quad = (p: (typeof rows)[number], q: (typeof rows)[number], l: (r: typeof p) => number, m: (r: typeof p) => number): void => lying(b, [[l(p), p.z], [l(q), q.z], [m(q), q.z], [m(p), p.z]]);
  b.setColor(ink);
  for (let i = 0; i < n; i++) quad(rows[i]!, rows[i + 1]!, (r) => r.x - r.w, (r) => r.x + r.w);
  if (!rim) return;
  b.setColor(PARCHMENT);
  for (let i = 0; i < n; i++) {
    quad(rows[i]!, rows[i + 1]!, (r) => r.x - r.w - r.r, (r) => r.x - r.w);
    quad(rows[i]!, rows[i + 1]!, (r) => r.x + r.w, (r) => r.x + r.w + r.r);
  }
  for (const [r, d] of [[rows[0]!, -1], [rows[n]!, 1]] as const) lying(b, [[r.x - r.w - r.r, r.z], [r.x - r.w * 0.6, r.z + d * r.r], [r.x + r.w * 0.6, r.z + d * r.r], [r.x + r.w + r.r, r.z]]);
}

/** The X: two strokes of a full red brush crossed, about 3 columns across. Flat, facing up, square to +Z. */
export function crossMesh(): MeshData {
  return cached('treasure-cross', () => {
    const b = new MeshBuilder({ ink: 'treasure-dash' });
    b.setPattern(airborne(PATTERN.none)).setInkId(seaInk());
    b.at(rotationY(-0.74), () => stroke(b, 3.5, 0.29, 0.1, CROSS, 1, 14, 0.12));
    b.at(compose(translation(0, 0.012, 0), rotationY(0.82)), () => stroke(b, 3.4, 0.3, 0.1, CROSS, 2, 14, -0.1));
    return b.build();
  });
}

/** The light that stands over the X and over a map adrift: a column of gold haze and a paler one within, soft at the sides (a round
 *  wall turns away there), rising out of nothing and thinning to nothing at its head. 1 tall, 1 across; seen by day too. */
export function shaftMesh(): MeshData {
  return cached('treasure-shaft', () => {
    const b = new MeshBuilder({ ink: 'treasure-shine' });
    b.setPattern(MIST).setInk('shine');
    const n = 16, rows = 8;
    for (const [color, wide, tall] of [['#ffc02e', 0.5, 1], ['#fff3bd', 0.2, 0.88]] as const) {
      b.setColor(color);
      const round = (i: number): Vec3 => [Math.cos((i / n) * Math.PI * 2), 0, Math.sin((i / n) * Math.PI * 2)];
      const row = (k: number): { y: number; r: number; on: number } => ({ y: (k / rows) * tall, r: wide * (0.8 + (0.2 * k) / rows), on: Math.min(1, k * 0.8 + 0.2, (1.15 * (rows - k)) / rows) });
      for (let k = 0; k < rows; k++)
        for (let i = 0; i < n; i++) {
          const p = row(k), q = row(k + 1), u = round(i), v = round(i + 1);
          const at = (o: { y: number; r: number }, d: Vec3): Vec3 => [d[0] * o.r, o.y, d[2] * o.r];
          b.quad(at(p, u), at(q, u), at(q, v), at(p, v), { normals: [u, u, v, v], edge: [p.on, q.on, q.on, p.on] });
        }
    }
    return b.build();
  });
}

/** The light that stands out of the open chest: a soft cone, widening up (drawn as a beam). About 1 tall, 1 across at its head. */
export function shineMesh(): MeshData {
  return cached('treasure-shine', () => {
    const b = new MeshBuilder({ ink: 'treasure-shine' });
    b.setPattern(PATTERN.beam).setColor('#ffe08a').setInk('shine');
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, w = 0.14 + 0.05 * (i % 3);
      const c = Math.cos(a), s = Math.sin(a), r0 = 0.12, r1 = 0.5 + 0.14 * (i % 2);
      const p = (r: number, y: number, o: number): Vec3 => [c * r - s * o, y, s * r + c * o];
      const y1 = 0.85 + 0.15 * ((i * 3) % 4) / 3;
      b.quad(p(r0, 0, -w * 0.4), p(r0, 0, w * 0.4), p(r1, y1, w), p(r1, y1, -w), { edge: [0, 0, 1, 1] });
      b.quad(p(r1, y1, -w), p(r1, y1, w), p(r0, 0, w * 0.4), p(r0, 0, -w * 0.4), { edge: [1, 1, 0, 0] });
    }
    return b.build();
  });
}

// ── the Moon Pool ──

/** One water lily of the pool: a glowing cup of petals on its pad, about 1.1 across. `k`: which of three. */
export function lilyMesh(k: number): MeshData {
  return cached(`treasure-lily-${k}`, () => {
    const b = new MeshBuilder({ ink: 'treasure-lily' });
    const r = 0.52 + 0.08 * k;
    b.setPattern(PATTERN.none).setColor(k === 1 ? '#6fae86' : '#5a9c80').setInk('pad');
    const rim: [number, number][] = [[0, 0]];
    for (let i = 0; i <= 14; i++) {
      const a = 0.25 + (i / 14) * (Math.PI * 2 - 0.5);
      rim.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    lying(b, rim, 0.02);
    const petal = (n: number, out: number, up: number, w: number, color: string, turn: number): void => {
      b.setPattern(PATTERN.glow).setColor(color).setInk(`petal-${n}-${turn}`);
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const p = (d: number, y: number, o: number): Vec3 => [c * d - s * o, y, s * d + c * o];
        fin(b, [p(0.04, 0.05, 0), p(out * 0.55, up * 0.45, -w), p(out, up, 0), p(out * 0.55, up * 0.45, w)], color, color);
      }
    };
    const tint = ['#dff4ff', '#e9e0ff', '#d8fff0'][k % 3]!;
    petal(7, 0.36, 0.2, 0.1, tint, 0);
    petal(5, 0.22, 0.32, 0.08, mixTo(tint, '#ffffff', 0.5), 0.4);
    b.setColor('#ffe08a').setInk('heart');
    lump(b, 0, 0.14, 0, 0.07, 0.06, 0.07, { seg: 8, rings: 4 });
    return b.build();
  });
}
const mixTo = (a: string, c: string, t: number): string => {
  const v = mixColor(a, c, t) as readonly number[];
  return `#${v.map((q) => Math.round(q <= 1 ? q * 255 : q).toString(16).padStart(2, '0')).join('')}`;
};

/** The pool's own light on the water: a pale round, fading to its rim (MIST: param a its strength). One unit in radius. */
export function poolMesh(): MeshData {
  return cached('treasure-pool', () => {
    const b = new MeshBuilder({ ink: 'treasure-pool' });
    b.setPattern(MIST).setColor('#cfeaff').setInk('pool');
    const pts: [number, number][] = [[0, 0]];
    for (let i = 0; i <= 28; i++) pts.push([Math.cos((i / 28) * Math.PI * 2), Math.sin((i / 28) * Math.PI * 2)]);
    lying(b, pts);
    return b.build();
  });
}

const unit = (x: number, y: number, z: number): Vec3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** The moon the pool keeps: a pale round stone that shines, 1 across. */
export const moonMesh = (): MeshData =>
  cached('treasure-moon', () => {
    const b = new MeshBuilder({ ink: 'treasure-moon' });
    b.setPattern(airborne(PATTERN.glow)).setColor('#fdf6dc').setInk('moon');
    lump(b, 0, 0, 0, 0.5, 0.5, 0.5, { seg: 28, rings: 18 });
    // Its seas: patches lying in its face, no line round them (the same ink), so its edge stays round.
    b.setColor('#eadcae');
    for (const [x, y, z, r] of [[0.4, 0.75, 0.5, 0.2], [-0.5, 0.6, 0.62, 0.27], [0.1, 0.3, 0.95, 0.15], [0.75, 0.62, -0.2, 0.17], [-0.2, 0.86, -0.46, 0.24], [-0.88, 0.45, -0.1, 0.16], [0.35, 0.5, -0.8, 0.2], [0.85, 0.2, 0.5, 0.13]] as const) {
      const n = unit(x, y, z), u = unit(n[2], 0, -n[0]), v: Vec3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const on = (a: number, k: number): Vec3 => {
        const c = Math.cos(a) * r * k, w = Math.sin(a) * r * k * 0.86;
        const q = unit(n[0] + u[0] * c + v[0] * w, n[1] + u[1] * c + v[1] * w, n[2] + u[2] * c + v[2] * w);
        return [q[0] * 0.507, q[1] * 0.507, q[2] * 0.507];
      };
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, c = ((i + 1) / 14) * Math.PI * 2;
        b.tri(on(0, 0), on(a, 0.5), on(c, 0.5), { normals: [n, n, n] });
        b.quad(on(a, 0.5), on(a, 1), on(c, 1), on(c, 0.5), { normals: [n, n, n, n] });
      }
    }
    return b.build();
  });

// ── the great one: the old whale with a garden on its back ──

/** The whale's own length is 4.4 of its mesh; it is drawn this many times over. */
export const OLD = { size: 3.5 } as const;

/** Its back as a garden: moss and grass over the hump of it, firs, a little white lighthouse, flowers, a bench and a gate. The whale's own frame (its mesh's units). */
export function gardenMesh(): MeshData {
  return cached('treasure-garden', () => {
    const b = new MeshBuilder({ ink: 'treasure-garden' });
    const top = (z: number): number => 0.47 - 0.05 * Math.abs(z - 0.3) ** 1.6;
    b.setPattern(PATTERN.grass).setColor(PALETTE.grassSide).setInk('turf');
    // The turf lies along the back in three soft swells.
    mound(b, 0, 0.3, 0.75, 0.44, 0.24, 0.6, { seg: 16, rings: 5 });
    mound(b, 0, 0.3, 0.05, 0.47, 0.22, 0.7, { seg: 16, rings: 5 });
    mound(b, 0, 0.24, -0.6, 0.32, 0.2, 0.46, { seg: 14, rings: 5 });
    // Moss hanging down its sides.
    b.setPattern(PATTERN.leaves).setColor(PALETTE.leafDark).setInk('moss');
    for (const [x, y, z, r] of [[0.46, 0.26, 0.5, 0.12], [-0.47, 0.24, 0.2, 0.13], [0.45, 0.22, -0.25, 0.12], [-0.42, 0.24, 0.9, 0.1], [-0.36, 0.2, -0.55, 0.1]] as const) lump(b, x, y, z, r * 0.6, r, r * 1.3, { seg: 9, rings: 5 });
    // An old skin: barnacles in clusters along its brow and its flanks.
    b.setPattern(PATTERN.none).setColor('#d9d2c0').setInk('barnacles');
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, z = i < 12 ? 1.25 + 0.5 * rand(i, 'barnacle', 'z') : -1.1 + 1.9 * rand(i, 'barnacle', 'z');
      const x = side * (i < 12 ? 0.08 + 0.22 * rand(i, 'barnacle', 'x') : 0.4 + 0.05 * rand(i, 'barnacle', 'x')), r = 0.02 + 0.022 * rand(i, 'barnacle', 'r');
      lump(b, x, i < 12 ? 0.33 - 0.6 * x * x : 0.2, z, r, r, r, { seg: 6, rings: 3 });
    }
    b.add(firMesh(0), fly(-0.17, top(0.62) - 0.02, 0.95, 0.4, 0, 0, 0.24));
    b.add(firMesh(1), fly(0.2, top(0.7) - 0.02, 0.72, 1.2, 0, 0, 0.19));
    b.add(firMesh(2), fly(-0.2, top(-0.4) - 0.02, -0.42, 2, 0, 0, 0.21));
    b.add(firMesh(0), fly(0.12, top(-0.7) - 0.03, -0.72, 0.8, 0, 0, 0.16));
    b.add(towerMesh('stripes', 'lit'), fly(0.02, top(0.1) - 0.02, 0.16, 0, 0, 0, 0.066));
    // Flowers in the grass, and a crooked fence at the fore end.
    const colours = ['#f3a6b8', '#ffd45e', '#ffffff', '#e8745c'];
    for (let i = 0; i < 26; i++) {
      const z = -0.75 + 1.9 * rand(i, 'garden', 'z'), x = (rand(i, 'garden', 'x') - 0.5) * 0.56;
      if (Math.hypot(x - 0.02, z - 0.16) < 0.17) continue;
      b.setPattern(PATTERN.none).setColor(colours[i % 4]!).setInk(`flower-${i % 4}`);
      lump(b, x, top(z) + 0.035 - x * x * 0.5, z, 0.028, 0.024, 0.028, { seg: 6, rings: 3 });
    }
    b.setPattern(PATTERN.none).setColor(PALETTE.white).setInk('fence');
    for (let i = -2; i <= 2; i++) b.boxAt([i * 0.1, top(1.2) - 0.07 - Math.abs(i) * 0.012, 1.18], [0.02, 0.12, 0.02]);
    b.boxAt([0, top(1.2) - 0.01, 1.18], [0.44, 0.014, 0.012]);
    return b.build();
  });
}
