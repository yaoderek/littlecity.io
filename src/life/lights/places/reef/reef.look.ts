// What a reef looks like (World card K1b). Owner: World.
//
// The reef's land (./reef.place.ts) is all rock at height 1, the lowest the terrain has: that is what holds her
// hull. Its look is drawn here over it, one still mesh in the world's own frame, from the world's heights in the
// reef's box (so it follows the place however it was turned):
//
//   the water    one sheet over the reef and round it. On the rock it is the awash top: clear pale turquoise just
//                over the land, the dark rock under it seen through it in slow soft patches (Look 09). At its rim it pours off to the
//                sea, whitening at its foot. Round the rock, on the sea, a band of clear turquoise shallows fading
//                out to the sea's blue; inside the reef, where the water is widest (the ways through), it deepens to
//                a darker blue to steer by. Where the band ends the sheet dips under the sea, and it shares the sea's
//                ink, so no line is drawn round it: its edge is the sea's.
//   the rock     many low broken heads of warm dark stone (umber, rust, ochre), dark and wet at the foot, in short
//                ridges by a slow seeded field, with water between; a few tall jagged heads deep in the rock, two
//                or three of them with a gull standing on top.
//   the weed     dabs of pink and orange coral at the foot of the rock where it meets the water.
//
// Nothing moves (the surf's foam pattern turns by itself in the shader). Pure: heights in, mesh out.

import type { Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { mound } from '@/parts/ground/kit';
import { PALETTE } from '@/style/palette';

type Rgb = [number, number, number];

/** The world's waterline, and the land's top at height 1 (src/core/grid.ts SEA_Y, CELL_H). */
const SEA = 0.4, LAND = 0.8;
/** The awash top: just over the land's own top, so the land never shows through. */
const AWASH = LAND + 0.03;
/** The shallows' sheet on the sea, and where it dips under it. */
const SHEET = SEA + 0.015, UNDER = SEA - 0.06;
/** The awash top runs this far past the rock (it covers the land's rounded corners), then pours off to the sea, evenly
 * and so gently that from the helm its far side is seen too: hidden, it would be inked as a brink. */
const TOP_OUT = 0.26, LIP_OUT = 1.2;
/** How far round the rock the band of shallows reaches on the open sea (columns), give or take its wobble. */
const BAND = 1.7;
/** Columns of water round the reef's box drawn too. */
const PAD = 3;
/** The sheet's fine grid near the rock (a column is cut into this many each way). */
const FINE = 4;
const UP: Vec3 = [0, 1, 0];
/** The sea's own ink: no line is drawn between it and what wears it. */
const SEA_INK = new MeshBuilder({ ink: 'terrain' }).inkOf('sea');

const hex = (s: string): Rgb => {
  const n = Number.parseInt(s.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => {
  const k = Math.min(1, Math.max(0, t));
  return [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k)];
};
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const C = {
  awash: hex('#a6e6da'),
  awashDeep: hex('#8fd8cf'),
  awashSand: hex('#cfe6c4'),
  foam: hex(PALETTE.foam),
  shallow: hex('#9fe0dc'),
  mid: hex('#94cbe6'),
  deep: hex('#7eaedd'),
  sea: hex(PALETTE.sea),
  /** The rock's back seen through the clear water over it: near its top, and lower down. */
  under: hex('#5fb0b0'),
  underDeep: hex('#3f8c98'),
  wet: hex('#5b4033'),
  umber: hex('#7d5843'),
  rust: hex('#985a3d'),
  ochre: hex('#b5834f'),
  sandstone: hex('#c79a68'),
  coral: [hex('#f19a9c'), hex('#f3a65c'), hex('#e9847a'), hex('#f6bf7a')] as Rgb[],
  gull: hex('#fbf8f2'),
  gullBack: hex('#c9cdd3'),
  beak: hex('#e9a23b'),
};

/** Smooth seeded noise in [0, 1] over the world (columns), at a scale of `s` columns. */
function noise(seed: number, key: string, x: number, z: number, s: number): number {
  const u = x / s, v = z / s, ix = Math.floor(u), iz = Math.floor(v);
  const fx = u - ix, fz = v - iz, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = rand(seed, key, ix, iz), b = rand(seed, key, ix + 1, iz), c = rand(seed, key, ix, iz + 1), d = rand(seed, key, ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/**
 * A craggy head of rock standing on `base`: an irregular faceted stack of rings narrowing to a broken top, every
 * ring's corners pushed in or out and its top tilted, dark and wet at the foot. Six to seven sides, as the game's
 * stones are drawn (src/parts/props/wild.ts `rock`), but standing up in broken facets rather than rounded.
 */
function crag(b: MeshBuilder, x: number, z: number, r: number, base: number, top: number, seed: number, key: string, water: (x: number, z: number) => Rgb): void {
  const roll = (...k: (string | number)[]): number => rand(seed, key, ...k);
  const sides = 6 + (roll('n') < 0.5 ? 1 : 0), twist = roll('t') * Math.PI * 2;
  const tall = top - base;
  // Rings: the foot just under the water, the wet band, the shoulder, the broken top.
  const rings = [
    { y: base - 0.06, r: 1 },
    { y: Math.min(base + 0.1, base + tall * 0.3), r: 0.96 },
    { y: base + tall * 0.62, r: tall > 0.6 ? 0.72 : 0.82 },
    { y: top, r: tall > 0.6 ? 0.36 : 0.5 },
  ];
  const tiltX = (roll('tx') - 0.5) * 0.5 * r, tiltZ = (roll('tz') - 0.5) * 0.5 * r;
  const lean = tall > 0.6 ? [(roll('lx') - 0.5) * 0.3 * r, (roll('lz') - 0.5) * 0.3 * r] : [0, 0];
  const pts: Vec3[][] = rings.map((ring, i) =>
    Array.from({ length: sides }, (_, j) => {
      const a = twist + ((j + (roll('a', i, j) - 0.5) * 0.5) / sides) * Math.PI * 2;
      const rr = r * ring.r * (0.78 + roll('r', i, j) * 0.44);
      const up = i / (rings.length - 1);
      const dx = Math.cos(a) * rr, dz = Math.sin(a) * rr;
      // The top ring's corners at their own heights: a broken top, not a flat one.
      const dy = i === rings.length - 1 ? (dx * tiltX + dz * tiltZ) / (r * r) * 0.5 * Math.min(tall, 0.5) + (roll('y', j) - 0.5) * Math.min(0.12, tall * 0.25) : 0;
      return [x + dx + lean[0]! * up, ring.y + dy, z + dz + lean[1]! * up] as Vec3;
    }),
  );
  // The surf round its foot: white against the rock, going out softly into the water's own colour. It slopes down to the
  // water, so that where two stones stand close their surf runs together and no edge of the one lies on the other.
  const foot = pts[1]!, wide = 0.13 + roll('fw') * 0.09;
  const out = foot.map((p): Vec3 => {
    const dx = p[0] - x, dz = p[2] - z, k = 1 + wide / Math.max(0.05, Math.hypot(dx, dz));
    return [x + dx * k, base + 0.002, z + dz * k];
  });
  const tint = out.map((p) => water(p[0], p[2])), white = mix(C.awash, C.foam, 0.8);
  b.setPattern(PATTERN.none).setInkId(SEA_INK);
  for (let j = 0; j < sides; j++) {
    const i = (j + 1) % sides, p0 = foot[j]!, p1 = foot[i]!;
    b.quad([p0[0], base + 0.025, p0[2]], [p1[0], base + 0.025, p1[2]], out[i]!, out[j]!, { colors: [white, white, tint[i]!, tint[j]!], normals: [UP, UP, UP, UP] });
  }
  b.setInk(0);
  const tone = mix(C.umber, roll('c') < 0.5 ? C.rust : C.ochre, roll('c2') * 0.9);
  const face = (i: number): Rgb => (i === 0 ? C.wet : i === 1 ? mix(C.wet, tone, 0.45) : mix(tone, C.sandstone, (i - 1) * 0.18));
  b.setPattern(PATTERN.rock);
  for (let i = 0; i < rings.length - 1; i++) {
    b.setColor(face(i));
    const lo = pts[i]!, hi = pts[i + 1]!;
    for (let j = 0; j < sides; j++) b.quad(lo[j]!, hi[j]!, hi[(j + 1) % sides]!, lo[(j + 1) % sides]!);
  }
  const t = pts[rings.length - 1]!;
  const cx = t.reduce((n, p) => n + p[0], 0) / sides, cz = t.reduce((n, p) => n + p[2], 0) / sides;
  const cy = Math.max(...t.map((p) => p[1])) + Math.min(0.08, tall * 0.15);
  b.setColor(mix(tone, C.sandstone, 0.55));
  for (let j = 0; j < sides; j++) b.tri([cx, cy, cz], t[(j + 1) % sides]!, t[j]!);
}

/** A gull standing on a head, facing `yaw`: a white body, a grey back, a small head with a yellow beak. */
function gull(b: MeshBuilder, x: number, y: number, z: number, yaw: number): void {
  b.push().translate(x, y, z).rotateY(yaw);
  b.setPattern(PATTERN.none);
  b.with({ color: C.gull }, () => {
    mound(b, 0, 0.05, 0, 0.11, 0.08, 0.065, { seg: 6, rings: 2 });
    mound(b, 0.09, 0.11, 0, 0.045, 0.05, 0.04, { seg: 6, rings: 2 });
  });
  b.with({ color: C.gullBack }, () => mound(b, -0.02, 0.1, 0, 0.1, 0.035, 0.06, { seg: 6, rings: 1 }));
  b.with({ color: C.beak }, () => b.box([0.13, 0.135, -0.008], [0.17, 0.15, 0.008]));
  b.with({ color: C.beak }, () => {
    b.box([-0.01, 0, -0.03], [0.01, 0.05, -0.015]);
    b.box([-0.01, 0, 0.015], [0.01, 0.05, 0.03]);
  });
  b.pop();
}

/**
 * The reef's look over its box `[x0, z0, x1, z1]` (world columns, x1 and z1 past the end). `land(x, z)`: the
 * world's height at a column (0 water). `seed`: the reef's own (its look never changes).
 */
export function reefLook(land: (x: number, z: number) => number, box: readonly [number, number, number, number], seed: number): MeshData {
  const X0 = box[0] - PAD, Z0 = box[1] - PAD, W = box[2] - box[0] + PAD * 2, D = box[3] - box[1] + PAD * 2;
  const solid = new Uint8Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) solid[x + z * W] = land(X0 + x, Z0 + z) > 0 ? 1 : 0;
  const isSolid = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < W && z < D && solid[x + z * W] === 1;

  // How far a point (the box's own columns) is from the nearest rock, to 4.
  const dist = (px: number, pz: number): number => {
    let best = 4;
    const cx = Math.floor(px), cz = Math.floor(pz);
    for (let z = cz - 4; z <= cz + 4; z++) {
      for (let x = cx - 4; x <= cx + 4; x++) {
        if (!isSolid(x, z)) continue;
        const dx = Math.max(x - px, 0, px - (x + 1)), dz = Math.max(z - pz, 0, pz - (z + 1));
        best = Math.min(best, Math.hypot(dx, dz));
      }
    }
    return best;
  };
  // How much of the ground round a column is rock (radius 5): inside the reef, its water is the reef's.
  const within = new Float32Array((W + 1) * (D + 1));
  for (let z = 0; z <= D; z++) {
    for (let x = 0; x <= W; x++) {
      let n = 0, all = 0;
      for (let dz = -5; dz < 5; dz++) for (let dx = -5; dx < 5; dx++) {
        if (dx * dx + dz * dz > 25) continue;
        all++;
        if (isSolid(x + dx, z + dz)) n++;
      }
      within[x + z * (W + 1)] = n / all;
    }
  }
  const inside = (px: number, pz: number): number => {
    const x = Math.min(W - 1e-6, Math.max(0, px)), z = Math.min(D - 1e-6, Math.max(0, pz));
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const at = (a: number, c: number): number => within[a + c * (W + 1)]!;
    const v = (at(ix, iz) * (1 - fx) + at(ix + 1, iz) * fx) * (1 - fz) + (at(ix, iz + 1) * (1 - fx) + at(ix + 1, iz + 1) * fx) * fz;
    return smooth(0.16, 0.3, v);
  };

  const wx = (x: number): number => X0 + x, wz = (z: number): number => Z0 + z;
  /** The sheet at a point: its height and colour. */
  const sheet = (px: number, pz: number): { y: number; c: Rgb; foam: boolean } => {
    // The distance wobbled off the rock, so the water's edge is a broken line, not the grid's steps (never within
    // 0.25 of the rock: the land's own rounded corners reach 0.21 out, and the top must stay over them).
    const n = noise(seed, 'w', wx(px), wz(pz), 1.6);
    const d0 = dist(px, pz);
    const d = d0 + (noise(seed, 'edge', wx(px), wz(pz), 0.9) - 0.5) * 0.7 * smooth(0.25, 0.6, d0);
    if (d <= TOP_OUT) {
      // The awash top: clear turquoise over the rock, whose dark back is seen through it in slow soft patches.
      const p = noise(seed, 'p', wx(px), wz(pz), 2.3);
      const bare = noise(seed, 'bare', wx(px), wz(pz), 1.1) * 0.6 + noise(seed, 'bare2', wx(px), wz(pz), 3.1) * 0.4;
      const water = mix(mix(C.awash, C.awashDeep, smooth(0.5, 0.8, p)), C.awashSand, smooth(0.62, 0.9, n) * 0.4);
      return { y: AWASH, c: mix(water, mix(C.under, C.underDeep, p), smooth(0.44, 0.74, bare) * 0.8), foam: false };
    }
    if (d < LIP_OUT) {
      // Pouring off the rock: the turquoise easing down to the sea, whitening a little at its foot.
      const k = smooth(TOP_OUT, LIP_OUT, d);
      return { y: AWASH + (SHEET - AWASH) * ((d - TOP_OUT) / (LIP_OUT - TOP_OUT)), c: mix(mix(C.awash, C.shallow, k), C.foam, smooth(0.75, 1, k) * 0.6), foam: false };
    }
    const inn = inside(px, pz);
    const band = BAND + (n - 0.5) * 0.9;
    const out = 1 - inn;
    let c = mix(C.foam, C.shallow, smooth(LIP_OUT - 0.05, LIP_OUT + 0.3, d));
    c = mix(c, C.mid, smooth(1.0, 1.9, d) * (0.4 + 0.6 * inn));
    c = mix(c, C.deep, smooth(1.8, 2.6, d) * inn);
    c = mix(c, C.sea, smooth(band - 0.8, band, d) * out);
    // Off the rock, on the open sea: past the band the sheet eases under the sea, so its edge is a smooth line.
    const under = smooth(band, band + 0.45, d) * smooth(0.35, 0.65, out);
    return { y: SHEET + (UNDER - SHEET) * under, c, foam: d < LIP_OUT + 0.08 };
  };

  const b = new MeshBuilder({ ink: 'reef' });
  // The water is the sea's own surface for the pen: no line where the shallows meet it.
  b.setInkId(SEA_INK);
  // The sheet: a column at a time; a column whose every point is alike (on the rock, or the open water inside
  // the reef) is one square, the rest cut fine (the rock's own in quarters, for its soft patches).
  b.setPattern(PATTERN.none);
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      const corners = [sheet(x, z), sheet(x, z + 1), sheet(x + 1, z + 1), sheet(x + 1, z)];
      const rock = isSolid(x, z), fine = rock ? 2 : FINE;
      const plain = corners.every((k) => k.y === UNDER) || (corners.every((k) => k.y === SHEET && !k.foam) && dist(x + 0.5, z + 0.5) > 1.6 && inside(x + 0.5, z + 0.5) > 0.99);
      if (plain) {
        if (corners.every((k) => k.y === UNDER)) continue;
        const y = corners[0]!.y;
        b.quad([wx(x), y, wz(z)], [wx(x), y, wz(z + 1)], [wx(x + 1), y, wz(z + 1)], [wx(x + 1), y, wz(z)], { colors: corners.map((k) => k.c), normals: [UP, UP, UP, UP] });
        continue;
      }
      const g: { y: number; c: Rgb; foam: boolean }[] = [];
      for (let j = 0; j <= fine; j++) for (let i = 0; i <= fine; i++) g.push(sheet(x + i / fine, z + j / fine));
      for (let j = 0; j < fine; j++) {
        for (let i = 0; i < fine; i++) {
          const k = [g[i + j * (fine + 1)]!, g[i + (j + 1) * (fine + 1)]!, g[i + 1 + (j + 1) * (fine + 1)]!, g[i + 1 + j * (fine + 1)]!];
          if (k.every((v) => v.y === UNDER)) continue;
          const at = (di: number, dj: number, v: { y: number }): Vec3 => [wx(x + (i + di) / fine), v.y, wz(z + (j + dj) / fine)];
          b.setPattern(k.some((v) => v.foam) ? PATTERN.foam : PATTERN.none);
          b.quad(at(0, 0, k[0]!), at(0, 1, k[1]!), at(1, 1, k[2]!), at(1, 0, k[3]!), { colors: k.map((v) => v.c), normals: [UP, UP, UP, UP] });
        }
      }
      b.setPattern(PATTERN.none);
    }
  }

  const water = (px: number, pz: number): Rgb => sheet(px - X0, pz - Z0).c;
  // The rock: low broken heads in ridges along a slow field, with water between.
  b.setInk(0);
  const rimOf = (x: number, z: number): number => {
    let n = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (!isSolid(x + dx, z + dz)) n++;
    return n;
  };
  const heads: { x: number; z: number; room: number }[] = [];
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      if (!isSolid(x, z)) continue;
      const ridge = noise(seed, 'ridge', wx(x), wz(z), 3.2) * 0.75 + noise(seed, 'ridge2', wx(x), wz(z), 1.3) * 0.25;
      // The rim (where she is stopped) is lined with rock, so what holds her is what she sees.
      const want = smooth(0.42, 0.66, ridge) * 0.95 + (rimOf(x, z) ? 0.55 : 0.04);
      const k = `${x},${z}`;
      if (rand(seed, 'rock', k) < want) {
        const count = 1 + (rand(seed, 'more', k) < want * 0.6 ? 1 : 0);
        // On the rim a head keeps to its own column, so what holds her hull is what she sees.
        const rim = rimOf(x, z) > 0, jog = rim ? 0.2 : 0.7;
        for (let i = 0; i < count; i++) {
          const r = (rim ? 0.26 : 0.3) + rand(seed, 'rr', k, i) * (rim ? 0.12 : 0.26);
          const px = wx(x) + 0.5 + (rand(seed, 'px', k, i) - 0.5) * jog, pz = wz(z) + 0.5 + (rand(seed, 'pz', k, i) - 0.5) * jog;
          crag(b, px, pz, r, AWASH, AWASH + 0.1 + rand(seed, 'h', k, i) * 0.3 * (0.5 + ridge), seed, `r${k}.${i}`, water);
        }
      } else if (rimOf(x, z) || rand(seed, 'stone', k) < 0.3) {
        // An awash stone: a flat wet back just breaking the water.
        const px = wx(x) + 0.5 + (rand(seed, 'sx', k) - 0.5) * 0.6, pz = wz(z) + 0.5 + (rand(seed, 'sz', k) - 0.5) * 0.6;
        crag(b, px, pz, 0.22 + rand(seed, 'sr', k) * 0.16, AWASH, AWASH + 0.05, seed, `s${k}`, water);
      }
      // Room for a tall head: rock all round, two columns deep.
      let room = 0;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (isSolid(x + dx, z + dz)) room++;
      if (room >= 22) heads.push({ x, z, room: room + rand(seed, 'head', k) * 6 });
    }
  }

  // A few tall jagged heads, apart from one another; gulls on the tallest.
  heads.sort((a, b2) => b2.room - a.room);
  const tall: { x: number; z: number; top: number }[] = [];
  const want = Math.max(3, Math.round((W - PAD * 2) / 5));
  for (const h of heads) {
    if (tall.length >= want) break;
    if (tall.some((t) => Math.hypot(t.x - h.x, t.z - h.z) < 5)) continue;
    const k = `${h.x},${h.z}`;
    const px = wx(h.x) + 0.5, pz = wz(h.z) + 0.5;
    const top = AWASH + 1.0 + rand(seed, 'tall', k) * 1.4;
    crag(b, px, pz, 0.62 + rand(seed, 'tr', k) * 0.2, AWASH, top, seed, `t${k}`, water);
    // Its shoulders: a lower crag leaning on it, and broken pieces at its foot.
    const a = rand(seed, 'sa', k) * Math.PI * 2;
    crag(b, px + Math.cos(a) * 0.5, pz + Math.sin(a) * 0.5, 0.45, AWASH, AWASH + (top - AWASH) * (0.45 + rand(seed, 'sh', k) * 0.2), seed, `u${k}`, water);
    for (let i = 0; i < 3; i++) {
      const aa = a + 1.6 + i * 1.5 + rand(seed, 'fa', k, i);
      crag(b, px + Math.cos(aa) * 0.85, pz + Math.sin(aa) * 0.85, 0.2 + rand(seed, 'fr', k, i) * 0.12, AWASH, AWASH + 0.12 + rand(seed, 'fh', k, i) * 0.15, seed, `f${k}.${i}`, water);
    }
    tall.push({ x: h.x, z: h.z, top });
  }
  tall.sort((a, b2) => b2.top - a.top);
  for (const [i, t] of tall.slice(0, 3).entries()) {
    const k = `${t.x},${t.z}`;
    gull(b, wx(t.x) + 0.5, t.top + 0.04, wz(t.z) + 0.5, rand(seed, 'gy', k) * Math.PI * 2);
    if (i === 0) gull(b, wx(t.x) + 0.5 + 0.2, t.top - 0.02, wz(t.z) + 0.5 - 0.16, rand(seed, 'gy2', k) * Math.PI * 2);
  }

  // Coral and weed at the foot of the rock, where it meets the water.
  for (let z = 0; z < D; z++) {
    for (let x = 0; x < W; x++) {
      if (!isSolid(x, z) || !rimOf(x, z)) continue;
      const k = `${x},${z}`;
      if (rand(seed, 'coral', k) > 0.3) continue;
      const n = 2 + Math.floor(rand(seed, 'cn', k) * 3);
      for (let i = 0; i < n; i++) {
        const px = wx(x) + 0.5 + (rand(seed, 'cx', k, i) - 0.5) * 0.9, pz = wz(z) + 0.5 + (rand(seed, 'cz', k, i) - 0.5) * 0.9;
        const r = 0.07 + rand(seed, 'cr', k, i) * 0.07;
        b.with({ color: C.coral[Math.floor(rand(seed, 'cc', k, i) * C.coral.length)]!, pattern: PATTERN.none }, () =>
          mound(b, px, AWASH - 0.01, pz, r, r * (0.6 + rand(seed, 'ch', k, i) * 0.6), r * 0.85, { seg: 5, rings: 2, twist: rand(seed, 'ct', k, i) * 3 }),
        );
      }
    }
  }
  return b.build();
}
