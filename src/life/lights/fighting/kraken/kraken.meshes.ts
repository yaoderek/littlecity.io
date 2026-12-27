// The kraken's drawings (Fighting 14, 18; all of its body new in 28), in the game's own manner: smooth turned shapes in flat
// warm colours, one ink line round the whole of it, colour doing the rest.
//
//   a limb       laid in pieces along its chain (./limb.ts), all in one ink group, so no seam shows: a wine back with pale
//                rings of spots, a coral flank, a cream underside with two neat rows of cupped suckers. Each piece is its own
//                (its taper, its spots, its place in the colours), so a limb has no repeat in it. Hurt, darker and torn;
//                angry, hot.
//   its mantle   the same thing, fat: a soft sack in slices, so it can breathe, sway and lag behind its head.
//   its head     one smooth mass: a broad low dome, a mound for each eye under a heavy brow, a mouth ringed by a lip. Its eyes
//                (a big gold ball, a pupil), their lids, and its two beaks are their own, so it can look, glare and gape.
//   raw ends     where an arm was cut.
//   the rest     a wound, ink on the water, the dark of it under the surface, drops, and one stroke of a warning.

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { soft } from '@/gen/soft';
import { flat } from '@/parts/actors/boats/hull';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { CUTS, girth, LIMB } from './limb';

export type Rgb = [number, number, number];

/** Its colours: a deep wine back, coral flanks, a cream underside: warm against the sea, dark against the mist. */
export const HUE = {
  back: '#7e2f4b',
  deep: '#4f2140',
  skin: '#b8475a',
  flank: '#dd7467',
  belly: '#f6c3a2',
  spot: '#ef9f86',
  sucker: '#fff4de',
  cup: '#a9485a',
  hot: '#c4152c',
  bruise: '#4a2a44',
  gold: '#ffcf4a',
  ember: '#ff8a3c',
  horn: '#b98458',
  hornDark: '#33222c',
  maw: '#5e1f33',
  raw: '#f2a08f',
  gash: '#6b1f33',
  shade: '#23506d',
} as const;
/** Its skin, for what flies off it. */
export const SKIN = HUE.skin;
const FOE_RED = '#c8362f', UNDER = '#fff1d6';
/** Its ink in the water (a soft wash, never inked). */
const INK_CLOUD = mixColor(PALETTE.ink, RAMPS.roof[4]!, 0.25);
const NONE = airborne(PATTERN.none);
const TAU = Math.PI * 2;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A small sure hash (0 to 1) of a few whole numbers. */
const hash = (a: number, b: number, c: number): number => {
  const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return x - Math.floor(x);
};

/** How a part of it is now: `hurt` 0 whole to 2 near its end; `angry` its blood up. */
export interface Look {
  hurt: number;
  angry: boolean;
}
export const WHOLE: Look = { hurt: 0, angry: false };
const lookKey = (l: Look): string => `${l.hurt}${l.angry ? 'a' : ''}`;
/** A colour of it as it is now. */
function now(c: Rgb, l: Look, skin = 1): Rgb {
  const hot = l.angry ? mixColor(c, HUE.hot, 0.5 * skin) : c;
  return l.hurt > 0 ? mixColor(hot, HUE.bruise, (0.17 * l.hurt) * (0.4 + 0.6 * skin)) : hot;
}

/** Its skin at `v`: 1 along its back, 0 its flank, −1 underneath. */
const skinAt = (v: number): Rgb => {
  const up = mixColor(HUE.flank, HUE.skin, smooth(-0.35, 0.25, v));
  return mixColor(mixColor(up, HUE.back, smooth(0.2, 0.95, v)), HUE.belly, smooth(-0.4, -0.62, v));
};

// ── a round length of it: an arm's piece, a slice of its mantle ──

/** A spot on it: where along it (world units), round it (radians from its back), how big. */
interface Spot {
  l: number;
  a: number;
  r: number;
}
interface Round {
  /** From where to where along it (world units), its radius and its slope there. */
  l0: number;
  l1: number;
  rad(l: number): number;
  sides: number;
  rows: number;
  colour(v: number, l: number): Rgb;
  spots: readonly Spot[];
  spot(l: number): Rgb;
  /** How far it runs in under the piece before it, narrowing (its share of its length): where it bends, no gap opens. */
  tuck: number;
  /** The same on under the piece after it (seen from its far end, no gap opens either). */
  lead?: number;
  /** How narrow those run (1 not at all). */
  slim?: number;
}

/** One length, along Y from 0 to 1, X and Z over its radius at its foot (what Skin.piece scales by); its back toward −Z. */
function round(b: MeshBuilder, o: Round): void {
  const len = o.l1 - o.l0, r0 = o.rad(o.l0) || 1e-3;
  const slope = (l: number): number => (o.rad(l + 0.01) - o.rad(Math.max(0, l - 0.01))) / (l < 0.01 ? 0.01 + l : 0.02);
  const at = (a: number, l: number, lift = 1): Vec3 => [(Math.sin(a) * o.rad(l) * lift) / r0, (l - o.l0) / len, (-Math.cos(a) * o.rad(l) * lift) / r0];
  // (The shader turns a normal by the piece's frame as it does a point: its slope is told so that it comes out right.)
  const nor = (a: number, l: number): Vec3 => {
    const ny = (-slope(l) * r0) / len, q = Math.hypot(1, ny);
    return [Math.sin(a) / q, ny / q, -Math.cos(a) / q];
  };
  const ls: number[] = [];
  for (let i = 0; i <= o.rows; i++) ls.push(o.l0 + (len * i) / o.rows);
  const quad = (a0: number, a1: number, la: number, lb: number, c: readonly Rgb[], lift = 1, l0 = la, l1 = lb): void => {
    b.quad(at(a0, la, lift), at(a0, lb, lift), at(a1, l1, lift), at(a1, l0, lift), { normals: [nor(a0, la), nor(a0, lb), nor(a1, l1), nor(a1, l0)], colors: [c[0]!, c[1]!, c[2]!, c[3]!] });
  };
  const slim = o.slim ?? 0.91, lead = o.lead ?? 0;
  for (let i = 0; i < o.sides; i++) {
    const a0 = (i / o.sides) * TAU, a1 = ((i + 1) / o.sides) * TAU, v0 = Math.cos(a0), v1 = Math.cos(a1);
    if (lead > 0) {
      const l = o.l1 + lead * len, c0 = o.colour(v0, o.l1), c1 = o.colour(v1, o.l1), n0 = nor(a0, o.l1), n1 = nor(a1, o.l1);
      b.quad(at(a0, o.l1), at(a0, l, slim * 0.96), at(a1, l, slim * 0.96), at(a1, o.l1), { normals: [n0, n0, n1, n1], colors: [c0, c0, c1, c1] });
    }
    if (o.tuck > 0) {
      // (With `slim` given it keeps under the skin of the piece before: where that is thinner, so is this.)
      const y = -o.tuck, in0 = o.slim ? (slim * o.rad(Math.max(0, o.l0 - o.tuck * len))) / r0 : slim, t = (a: number): Vec3 => [Math.sin(a) * in0, y, -Math.cos(a) * in0];
      const c0 = o.colour(v0, o.l0), c1 = o.colour(v1, o.l0);
      b.quad(t(a0), at(a0, o.l0), at(a1, o.l0), t(a1), { normals: [nor(a0, o.l0), nor(a0, o.l0), nor(a1, o.l0), nor(a1, o.l0)], colors: [c0, c0, c1, c1] });
    }
    for (let k = 0; k < o.rows; k++) quad(a0, a1, ls[k]!, ls[k + 1]!, [o.colour(v0, ls[k]!), o.colour(v0, ls[k + 1]!), o.colour(v1, ls[k + 1]!), o.colour(v1, ls[k]!)]);
  }
  // Its spots: rounds of paler skin with a ring, lying on it, cut a little past where the piece ends (the next one has the rest).
  for (const s of o.spots) {
    if (s.l + s.r <= o.l0 || s.l - s.r >= o.l1) continue;
    for (const [grow, lift, mixed] of [[1, 1.006, 1], [0.62, 1.012, 0]] as const) {
      const R = s.r * grow, lap = 0.12 * len, lo = Math.max(o.l0 - lap, s.l - R), hi = Math.min(o.l1 + lap, s.l + R);
      if (hi <= lo) continue;
      const n = 5, half = (l: number): number => Math.sqrt(Math.max(0, R * R - (l - s.l) ** 2)) / Math.max(0.02, o.rad(l));
      for (let k = 0; k < n; k++) {
        const la = lo + ((hi - lo) * k) / n, lb = lo + ((hi - lo) * (k + 1)) / n, wa = half(la), wb = half(lb);
        const c = mixed ? o.spot(la) : o.colour(Math.cos(s.a), la);
        for (let q = 0; q < 3; q++) {
          const f0 = -1 + (2 * q) / 3, f1 = -1 + (2 * (q + 1)) / 3;
          b.quad(at(s.a + wa * f0, la, lift), at(s.a + wb * f0, lb, lift), at(s.a + wb * f1, lb, lift), at(s.a + wa * f1, la, lift), { normals: [nor(s.a + wa * f0, la), nor(s.a + wb * f0, lb), nor(s.a + wb * f1, lb), nor(s.a + wa * f1, la)], colors: [c, c, c, c] });
        }
      }
    }
  }
}

/** A cupped sucker on the underside at (angle `a` from the back, `y` along), `r` big over the piece's radius; `k`: its length over its radius. */
function sucker(b: MeshBuilder, a: number, y: number, rad: number, r: number, k: number, seg: number, torn: boolean, l: Look): void {
  const n: Vec3 = [Math.sin(a), 0, -Math.cos(a)], s: Vec3 = [Math.cos(a), 0, Math.sin(a)];
  const p = (t: number, q: number, up: number): Vec3 => {
    const c = Math.cos(t) * q, h = Math.sin(t) * q;
    return [n[0] * (rad + up) + s[0] * c, y + h / k, n[2] * (rad + up) + s[2] * c];
  };
  const rim = now(mixColor(HUE.sucker, HUE.sucker, 0), l, 0.3), cup = now(mixColor(HUE.cup, HUE.cup, 0), l, 0.4), raw = mixColor(HUE.gash, HUE.gash, 0);
  for (let i = 0; i < seg; i++) {
    const t0 = (i / seg) * TAU, t1 = ((i + 1) / seg) * TAU;
    const side = (t: number): Vec3 => [n[0] * 0.55 + s[0] * Math.cos(t) * 0.84, Math.sin(t) * 0.5, n[2] * 0.55 + s[2] * Math.cos(t) * 0.84];
    const flat4 = { normals: [n, n, n, n] as const };
    b.setColor(torn ? raw : rim);
    if (!torn) b.quad(p(t0, r, -0.06), p(t1, r, -0.06), p(t1, r * 0.94, 0.1), p(t0, r * 0.94, 0.1), { normals: [side(t0), side(t1), side(t1), side(t0)] });
    const up = torn ? 0.02 : 0.1;
    b.quad(p(t0, r * 0.94, up), p(t1, r * 0.94, up), p(t1, r * 0.58, up * 0.7), p(t0, r * 0.58, up * 0.7), flat4);
    b.setColor(torn ? raw : cup);
    b.tri(p(t0, r * 0.58, up * 0.7), p(t1, r * 0.58, up * 0.7), p(0, 0, up * 0.4), { normals: [n, n, n] });
  }
}

/** An arm's spots: two wandering rows down its back, smaller and closer toward its tip. */
const spotsOf = (arm: number): Spot[] => {
  const out: Spot[] = [], L = LIMB.length;
  let l = 0.15;
  for (let i = 0; i < 40 && l < L * 0.93; i++) {
    const r = girth(l / L) * LIMB.r, big = 0.2 + 0.16 * hash(arm, i, 1);
    out.push({ l, a: (i % 2 ? 1 : -1) * (0.3 + 0.5 * hash(arm, i, 2)), r: r * big });
    l += r * (0.55 + 0.35 * hash(arm, i, 3));
  }
  return out;
};
const armSpots = new Map<number, Spot[]>();

/** The ink group a whole arm is in (its root, its pieces), its own among the arms, so two that cross keep their lines. */
const armInk = (arm: number): string => `kraken-limb-${arm}`;

/** Piece `i` of arm `arm` (0 its foot): not kept, each is used once. */
export function pieceMesh(arm: number, i: number, look: Look): MeshData {
  const b = new MeshBuilder({ ink: armInk(arm) });
  b.setPattern(NONE).setInk('skin');
  const L = LIMB.length, l0 = CUTS[i]! * L, l1 = CUTS[i + 1]! * L, tip = i === LIMB.pieces - 1;
  let spots = armSpots.get(arm);
  if (!spots) armSpots.set(arm, (spots = spotsOf(arm)));
  const u = i / LIMB.pieces;
  const rad = (l: number): number => (tip ? girth(l0 / L) * LIMB.r * Math.sqrt(Math.max(0, 1 - ((l - l0) / (l1 - l0)) ** 2 * 0.98)) : girth(l / L) * LIMB.r);
  // (Brighter toward its tip.)
  const bright = (l: number): number => 0.45 * smooth(0.45, 1, l / L);
  // (Hurt, its back blotches.)
  const blotch = (v: number, l: number): number => (look.hurt > 0 ? 0.22 * look.hurt * smooth(0.55, 0.75, hash(Math.round(l * 2.2), Math.round(v * 2), arm)) : 0);
  round(b, {
    l0, l1, rad, sides: u < 0.5 ? 18 : u < 0.8 ? 14 : 10, rows: tip ? 4 : 1, tuck: 1,
    colour: (v, l) => mixColor(now(mixColor(skinAt(v), v < -0.5 ? HUE.belly : HUE.flank, bright(l) * (v > -0.4 ? 1 : 0)), look, v > -0.5 ? 1 : 0.4), HUE.bruise, blotch(v, l)),
    spots: u < 0.86 ? spots : [],
    spot: (l) => now(mixColor(HUE.spot, HUE.flank, bright(l)), look),
  });
  if (!tip) {
    b.setInk('suckers');
    const r0 = rad(l0), k = (l1 - l0) / r0, mid = rad((l0 + l1) / 2) / r0;
    for (const s of [-1, 1]) sucker(b, Math.PI + s * 0.44, 0.5 + s * 0.02, mid * 0.975, Math.min(0.34, k * 0.47) * mid, k, u < 0.45 ? 10 : u < 0.75 ? 8 : 6, hash(i, s + 2, arm) < 0.22 * look.hurt, look);
  }
  return b.build();
}

/** Its roots: from its head out over the water and down into it, thick; `i` of ROOT.pieces, the arm's own ink. */
export const ROOT = { pieces: 9, r: 0.74, len: 3.3 } as const;
/** A root's radius `u` along it: fat where it leaves the head. */
export const rootGirth = (u: number): number => 1 + 0.22 * (1 - smooth(0, 0.45, u)) - 0.1 * u;
export function rootMesh(arm: number, i: number, look: Look): MeshData {
  const b = new MeshBuilder({ ink: armInk(arm) });
  b.setPattern(NONE).setInk('skin');
  const n = ROOT.pieces, L = ROOT.len, l0 = (i / n) * L, l1 = ((i + 1) / n) * L;
  const spots: Spot[] = [];
  for (let q = 0; q < 7; q++) spots.push({ l: 0.35 + q * 0.42, a: (q % 2 ? 1 : -1) * (0.2 + 0.5 * hash(arm, q, 9)), r: 0.12 + 0.1 * hash(arm, q, 8) });
  round(b, {
    l0, l1, rad: (l) => rootGirth(l / L) * ROOT.r, sides: 18, rows: 1, tuck: 0.9,
    // (Out of its head's own skin into the arm's.)
    colour: (v, l) => now(mixColor(skinAt(v), HUE.skin, 0.6 * (1 - smooth(0, 0.3, l / L)) * (v > -0.4 ? 1 : 0)), look, v > -0.5 ? 1 : 0.4),
    spots,
    spot: () => now(mixColor(HUE.spot, HUE.spot, 0), look),
  });
  return b.build();
}

// ── its mantle ──

/** Where its mantle grows from its head, how it lies back, its length and its slices. */
export const MANTLE = { y: 0.75, z: -0.55, lean: 0.62, len: 3.75, slices: 13 } as const;
/** Its radius along it (0 its neck, 1 its crown's point). */
const SACK: readonly (readonly [number, number])[] = [[0, 1.12], [0.1, 1.24], [0.25, 1.46], [0.42, 1.58], [0.58, 1.5], [0.72, 1.24], [0.84, 0.86], [0.93, 0.5], [0.98, 0.24], [1, 0.001]];
export function sack(u: number): number {
  const p = SACK, n = p.length;
  let i = 0;
  while (i < n - 2 && u > p[i + 1]![0]) i++;
  // (A smooth curve through its points: Hermite, each point's slope between its neighbours'.)
  const slope = (j: number): number => {
    const a = p[Math.max(0, j - 1)]!, c = p[Math.min(n - 1, j + 1)]!;
    return (c[1] - a[1]) / (c[0] - a[0]);
  };
  const [u0, r0] = p[i]!, [u1, r1] = p[i + 1]!, h = u1 - u0, t = Math.max(0, Math.min(1, (u - u0) / h)), t2 = t * t, t3 = t2 * t;
  return Math.max(0.01, (2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * r1 + (t3 - t2) * h * slope(i + 1));
}
const sackSpots: Spot[] = (() => {
  const out: Spot[] = [];
  for (let i = 0; i < 150 && out.length < 46; i++) {
    const l = (0.08 + 0.84 * hash(i, 1, 21)) * MANTLE.len, a = hash(i, 2, 21) * TAU, r = (0.1 + 0.17 * hash(i, 3, 21) ** 1.6) * (0.65 + 0.35 * sack(l / MANTLE.len));
    const near = out.some((o) => Math.hypot(o.l - l, Math.atan2(Math.sin(o.a - a), Math.cos(o.a - a)) * sack(l / MANTLE.len)) < (o.r + r) * 1.25);
    if (!near) out.push({ l, a, r });
  }
  return out;
})();
export function sackMesh(i: number, look: Look): MeshData {
  return cached(`kraken28-sack-${i}-${lookKey(look)}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-head' });
    b.setPattern(NONE).setInk('skin');
    const L = MANTLE.len, n = MANTLE.slices;
    round(b, {
      l0: (i / n) * L, l1: ((i + 1) / n) * L, rad: (l) => sack(l / L), sides: 34, rows: i >= n - 2 ? 4 : 2, tuck: i === 0 ? 0.6 : 1.5, lead: i === n - 1 ? 0 : 0.5, slim: 0.955,
      // Wine at its crown, coral at its neck, its throat paler.
      colour: (v, l) => {
        const u = l / L, base = mixColor(mixColor(HUE.flank, HUE.skin, smooth(0, 0.2, u)), HUE.back, smooth(0.2, 0.7, u + 0.14 * v));
        // (Darker down its back and toward its crown, in soft uneven bands.)
        return now(mixColor(base, HUE.deep, 0.5 * smooth(0.3, 1, u + 0.25 * v) + 0.16 * smooth(0.1, 0.9, Math.sin(l * 5.2 + Math.sin(v * 5) * 1.6))), look);
      },
      spots: sackSpots,
      spot: (l) => now(mixColor(HUE.spot, HUE.skin, 0.25 + 0.35 * smooth(0.4, 1, l / L)), look),
    });
    return b.build();
  });
}

// ── its head ──

/** Its eyes on its head (its own frame, +Z its front, y 0 the water): where, how far each looks out and up, how big. */
export const EYES = { x: 1.04, y: 1.12, z: 0.86, out: 0.42, up: 0.5, r: 0.5 } as const;
/** Its lower beak's hinge, its mouth's middle. */
export const JAW = { y: 0.2, z: 1.5 } as const;
/** Where its roots leave it: how far from its middle, how high. */
export const HIP = { r: 1.18, y: 0.12 } as const;

/** Paints a drawn body by where each point of it lies. */
function paint(m: MeshData, ink: number, fn: (x: number, y: number, z: number, ny: number) => Rgb): MeshData {
  for (let i = 0; i < m.inkId.length; i++) {
    if (m.inkId[i] !== ink) continue;
    const j = i * 3, c = fn(m.position[j]!, m.position[j + 1]!, m.position[j + 2]!, m.normal[j + 1]!);
    m.color[j] = c[0];
    m.color[j + 1] = c[1];
    m.color[j + 2] = c[2];
  }
  return m;
}

/** Its head, whole: modelled once (it is slow to), painted again for each look. Its skin's ink, and its lip's. */
let headInk = -1, lipInk = -1;
export function headForm(): MeshData {
  return cached('kraken28-head-form', () => {
    const b = new MeshBuilder({ ink: 'kraken-head' });
    b.setPattern(NONE);
    const id = b.inkOf('skin');
    soft(b, { inkId: id, sharpness: 5 }, (s) => {
      s.b.setColor(HUE.skin).setPattern(NONE);
      s.ball(0, 0.34, -0.1, 1.72, 0.95, 1.42, 40, 22);
      s.ball(0, -1.5, -0.15, 1.5, 2.1, 1.35, 30, 16);
      s.ball(0, 0.72, -0.6, 1.24, 0.86, 1.0, 30, 16);
      s.ball(0, 0.16, 0.86, 1.02, 0.66, 0.78, 30, 16);
      for (const e of [-1, 1]) {
        s.ball(e * 0.98, 0.98, 0.68, 0.72, 0.62, 0.66, 28, 16);
        // Its brow: a heavy roll over the eye, low toward its middle.
        s.ball(e * 0.74, 1.4, 0.7, 0.5, 0.24, 0.42, 22, 12);
      }
    });
    // Its mouth: a lip all round it, dark within.
    const lip = 16;
    headInk = id;
    lipInk = b.inkOf('lip');
    b.setInk('lip').setColor(mixColor(HUE.flank, HUE.spot, 0.4));
    const ring: Vec3[] = [];
    for (let i = 0; i <= lip; i++) ring.push([Math.cos((i / lip) * TAU) * 0.52, JAW.y + 0.04 + Math.sin((i / lip) * TAU) * 0.4, JAW.z + 0.1 - 0.12 * Math.cos((i / lip) * TAU) ** 2]);
    for (let i = 0; i < lip; i++) tube(b, [ring[i]!, ring[i + 1]!], 0.14, { seg: 10 });
    b.setColor(HUE.maw).setInk('maw');
    lump(b, 0, JAW.y + 0.04, JAW.z + 0.02, 0.5, 0.38, 0.16, { seg: 18, rings: 6 });
    // Its upper beak: a great hooked horn over its mouth, a pale edge to it.
    b.setInk('beak');
    hook(b, [[0, JAW.y + 0.16, JAW.z - 0.2], [0, JAW.y + 0.27, JAW.z + 0.12], [0, JAW.y + 0.24, JAW.z + 0.4], [0, JAW.y + 0.02, JAW.z + 0.6], [0, JAW.y - 0.3, JAW.z + 0.56]], [0.34, 0.36, 0.31, 0.19, 0.01]);
    return b.build();
  });
}
export function headMesh(look: Look): MeshData {
  return cached(`kraken28-head-${lookKey(look)}`, () => {
    const form = headForm(), m: MeshData = { ...form, color: form.color.slice() }, lip = mixColor(HUE.flank, HUE.spot, 0.4);
    paint(m, lipInk, () => now(lip, look));
    // Its skin: wine over its crown and brows, coral down its cheeks, cream round its mouth and at the water.
    return paint(m, headInk, (x, y, z) => {
      const low = smooth(0.45, -0.25, y), front = smooth(0.6, 1.5, z);
      let c = mixColor(HUE.skin, HUE.back, 0.75 * smooth(0.55, 1.45, y) * (0.5 + 0.5 * smooth(0.4, 1.1, Math.abs(x))));
      c = mixColor(c, HUE.flank, 0.75 * low);
      c = mixColor(c, HUE.belly, 0.62 * low * front);
      return now(c, look);
    });
  });
}

/** A horn along `at` in one smooth piece, amber at its root and dark down to its point. */
function hook(b: MeshBuilder, at: readonly Vec3[], r: readonly number[]): void {
  const n = at.length - 1, rows = 18, seg = 16;
  // (A curve through its points, narrower across than it is deep, a ridge along its top.)
  const pt = (u: number, q: (i: number) => number): number => {
    const s = u * n, i = Math.min(n - 1, Math.floor(s)), f = s - i, p0 = q(Math.max(0, i - 1)), p1 = q(i), p2 = q(i + 1), p3 = q(Math.min(n, i + 2));
    return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
  };
  const row = (k: number): { p: Vec3[]; n: Vec3[]; c: Rgb } => {
    const u = k / rows, y = pt(u, (i) => at[i]![1]), z = pt(u, (i) => at[i]![2]), rr = Math.max(0.004, pt(u, (i) => r[i]!));
    const ty = pt(Math.min(1, u + 0.02), (i) => at[i]![1]) - pt(Math.max(0, u - 0.02), (i) => at[i]![1]), tz = pt(Math.min(1, u + 0.02), (i) => at[i]![2]) - pt(Math.max(0, u - 0.02), (i) => at[i]![2]), l = Math.hypot(ty, tz) || 1;
    const p: Vec3[] = [], nn: Vec3[] = [];
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU, c = Math.cos(a), h = Math.sin(a), up = h > 0 ? 1.12 : 0.9;
      p.push([c * rr * 0.86, y + (tz / l) * h * rr * up, z - (ty / l) * h * rr * up]);
      nn.push([c, (tz / l) * h, -(ty / l) * h]);
    }
    return { p, n: nn, c: mixColor(HUE.horn, HUE.hornDark, smooth(0.12, 0.72, u)) };
  };
  for (let k = 0; k < rows; k++) {
    const a = row(k), c = row(k + 1);
    for (let j = 0; j < seg; j++) b.quad(a.p[j]!, c.p[j]!, c.p[j + 1]!, a.p[j + 1]!, { normals: [a.n[j]!, c.n[j]!, c.n[j + 1]!, a.n[j + 1]!], colors: [a.c, c.c, c.c, a.c] });
  }
}

/** One eye at the origin looking along +Z: a big gold ball, darker at its rim, a tall pupil, a glint. `side` 1: its left one (+X). */
export function eyeMesh(side: 1 | -1, angry: boolean): MeshData {
  return cached(`kraken28-eye-${side}${angry ? 'a' : ''}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-eye' });
    const r = EYES.r, gold = angry ? mixColor(HUE.gold, HUE.ember, 0.7) : HUE.gold;
    const face: Vec3 = [0, 0.45, 0.89];
    b.setPattern(NONE).setColor(mixColor(gold, HUE.maw, 0.32)).setInk('eye');
    lump(b, 0, 0, 0, r, r, r, { seg: 24, rings: 14, normal: face });
    // (Its iris, laid on the ball.)
    const cap = (reach: number, lift: number, c: Rgb | string): void => {
      b.setColor(c);
      const rings = 4, seg = 24;
      const p = (i: number, j: number): Vec3 => {
        const a = (i / rings) * reach, t = (j / seg) * TAU;
        return [Math.sin(a) * Math.cos(t) * r * lift, Math.sin(a) * Math.sin(t) * r * lift, Math.cos(a) * r * lift];
      };
      for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) b.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { normals: [face, face, face, face] });
    };
    cap(0.98, 1.012, gold);
    cap(0.62, 1.022, mixColor(gold, PALETTE.white, angry ? 0.25 : 0.45));
    // Its pupil: a tall leaf, leaning in at its top: it glares.
    b.setInk('pupil').setColor('#2a1720');
    const leaf = (w: number, h: number, lift: number, x0: number, y0: number): void => {
      const n = 16, pt = (t: number, q: number): Vec3 => {
        const c = Math.cos(t), y = Math.sin(t) * h * q, x = Math.sign(c) * Math.abs(c) ** 1.25 * w * q - side * y * 0.22;
        const X = x0 + x, Y = y0 + y;
        return [X * lift, Y * lift, Math.sqrt(Math.max(0.0001, r * r - X * X - Y * Y)) * lift];
      };
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * TAU, t1 = ((i + 1) / n) * TAU;
        b.tri(pt(0, 0), pt(t0, 0.55), pt(t1, 0.55), { normals: [face, face, face] });
        b.quad(pt(t0, 0.55), pt(t0, 1), pt(t1, 1), pt(t1, 0.55), { normals: [face, face, face, face] });
      }
    };
    leaf(angry ? 0.1 : 0.145, 0.33, 1.06, 0, 0);
    b.setInk('glint').setColor(PALETTE.white);
    leaf(0.062, 0.075, 1.075, -0.13, 0.19);
    return b.build();
  });
}

/** A lid: half a cap of skin over an eye at the origin looking along +Z; turned back about X it is open. `low`: the under one, paler. */
export function lidMesh(low: boolean, look: Look): MeshData {
  return cached(`kraken28-lid-${low ? 'low' : 'up'}-${lookKey(look)}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-lid' });
    b.setPattern(NONE).setInk('lid');
    const r = EYES.r * (low ? 1.07 : 1.13), seg = 24, rings = 7, c0 = now(mixColor(low ? HUE.flank : HUE.back, HUE.skin, 0.3), look), c1 = now(mixColor(low ? HUE.spot : HUE.skin, HUE.flank, 0.4), look);
    // (The upper half of the ball, its edge level with its middle: a quarter from the back over the top to the front.)
    const p = (i: number, j: number): Vec3 => {
      const a = (i / rings) * (Math.PI / 2), t = (j / seg) * TAU;
      return [Math.sin(a) * Math.cos(t), Math.cos(a), Math.sin(a) * Math.sin(t)];
    };
    const at = (q: Vec3): Vec3 => [q[0] * r, q[1] * r, q[2] * r];
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
      const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)] as const, c = i === rings - 1 ? c1 : c0;
      if (i === 0) b.tri(at(q[0]), at(q[2]), at(q[3]), { normals: [q[0], q[2], q[3]], colors: [c, c, c] });
      else b.quad(at(q[0]), at(q[1]), at(q[2]), at(q[3]), { normals: [q[0], q[1], q[2], q[3]], colors: [c, c, c, c] });
    }
    return b.build();
  });
}

/** Its lower beak, hinged at the origin: a hooked horn reaching forward (+Z) and up, its dark inside behind. */
export function jawMesh(): MeshData {
  return cached('kraken28-jaw', () => {
    const b = new MeshBuilder({ ink: 'kraken-jaw' });
    b.setPattern(NONE).setInk('beak');
    hook(b, [[0, -0.16, -0.1], [0, -0.26, 0.22], [0, -0.2, 0.5], [0, 0.02, 0.66]], [0.33, 0.29, 0.18, 0.01]);
    return b.build();
  });
}

/** Where it was cut: a raw round, its dark heart, facing +Y, radius 1. */
export function rawMesh(arm: number): MeshData {
  return cached(`kraken28-raw-${arm}`, () => {
    const b = new MeshBuilder({ ink: armInk(arm) });
    b.setPattern(NONE).setInk('raw').setColor(HUE.raw);
    lump(b, 0, 0, 0, 1.02, 0.3, 1.02, { seg: 18, rings: 6 });
    b.setColor(HUE.gash).setInk('heart');
    lump(b, 0, 0.24, 0, 0.42, 0.1, 0.42, { seg: 12, rings: 4, normal: [0, 1, 0] });
    return b.build();
  });
}

/** A wound: a ragged gash facing +Z at the origin, about a unit across (scaled by its frame). */
export function woundMesh(kind: number): MeshData {
  return cached(`kraken28-wound-${kind}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-wound' });
    b.setPattern(NONE).setInk('wound');
    const n = 14, up: Vec3 = [0, 0, 1];
    const p = (i: number, q: number, z: number): Vec3 => {
      const a = (i / n) * TAU, j = 0.78 + 0.34 * hash(i % n, kind, 5);
      return [Math.cos(a) * 0.52 * j * q, Math.sin(a) * (0.3 + 0.08 * kind) * j * q, z - 0.16 * Math.cos(a) ** 2 * q * q];
    };
    for (let i = 0; i < n; i++) {
      b.setColor(HUE.raw);
      b.quad(p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0.66, 0.05), p(i, 0.66, 0.05), { normals: [up, up, up, up] });
      b.setColor(HUE.gash);
      b.tri(p(i, 0.66, 0.05), p(i + 1, 0.66, 0.05), [0, 0, 0.03], { normals: [up, up, up] });
    }
    return b.build();
  });
}

// ── what lies on the water ──

/**
 * The dark of a limb under the water, a corner of a ribbon: the triangle (0, 0), (1, 0), (0, 1) lying flat (MIST; param a its
 * strength). (Look 09) Full along the limb's middle, nothing at its rim: `heart` says whether it is (1, 0) that lies on the
 * middle and the others at the rim, or the other way about.
 */
export function underMesh(heart: boolean): MeshData {
  return cached(`kraken28-under-${heart}`, () => {
    const b = new MeshBuilder({ ink: 'kraken-under' }), up: Vec3 = [0, 1, 0], one = heart ? 1 : 0;
    b.setColor(HUE.shade).setPattern(MIST).setInk('under');
    b.tri([0, 0, 0], [0, 0, 1], [1, 0, 0], { normals: [up, up, up], edge: [1 - one, 1 - one, one] });
    return b.build();
  });
}
/** The dark of its body under the water: about a unit round, its mantle behind it (−Z), soft at its edge (MIST, laid in five; param a the strength of each). */
export function shadeMesh(): MeshData {
  return cached('kraken28-shade', () => {
    const b = new MeshBuilder({ ink: 'kraken-under' });
    b.setColor(HUE.shade).setPattern(MIST).setInk('shade');
    const n = 48, up: Vec3 = [0, 1, 0];
    for (let q = 0; q < 5; q++) {
      const grow = 1.12 - q * 0.1, y = q * 0.002;
      const p = (i: number): Vec3 => {
        const a = (i / n) * TAU, back = Math.max(0, -Math.cos(a)), w = grow * (1 + 0.035 * Math.sin(a * 5 + q) + 0.03 * Math.sin(a * 3 - q * 1.7));
        return [Math.sin(a) * w * (1 - 0.1 * back), y, Math.cos(a) * w * (1 + 0.42 * back * back)];
      };
      for (let i = 0; i < n; i++) b.tri([0, y, 0], p(i), p(i + 1), { normals: [up, up, up] });
    }
    return b.build();
  });
}

/** A puff of ink in the water: a soft dark wash, a wavering round of radius 1 lifted a little in the middle. */
export function inkMesh(): MeshData {
  return cached('kraken-ink', () => {
    const b = new MeshBuilder({ ink: 'kraken-ink' });
    b.setColor(INK_CLOUD).setPattern(MIST).setInk('ink');
    lump(b, 0, 0, 0, 1, 0.45, 1, { seg: 18, rings: 5 });
    return b.build();
  });
}

/** A bubble: a small pale round with its ink line. */
export function bubbleMesh(): MeshData {
  return cached('kraken-bubble', () => {
    const b = new MeshBuilder({ ink: 'kraken-bubble' });
    b.setColor(PALETTE.foam).setPattern(airborne(PATTERN.none)).setInk('bubble');
    lump(b, 0, 0, 0, 1, 0.8, 1, { seg: 8, rings: 4 });
    return b.build();
  });
}

/** A drop of its ink, spat or thrown from a wound: a small dark round. */
export function dropMesh(): MeshData {
  return cached('kraken-drop', () => {
    const b = new MeshBuilder({ ink: 'kraken-drop' });
    b.setColor(mixColor(PALETTE.ink, RAMPS.roof[4]!, 0.3)).setPattern(airborne(PATTERN.none)).setInk('drop');
    lump(b, 0, 0, 0, 1, 0.85, 1, { seg: 8, rings: 4 });
    return b.build();
  });
}

/** One stroke of a warning on the water: a unit length along X lying flat, the foe's red over the pale line (the duel's). */
export function strokeMesh(): MeshData {
  return cached('kraken-ring-stroke', () => {
    const b = new MeshBuilder({ ink: 'kraken-ring' });
    b.setPattern(NONE).setInk('ring');
    const strip = (w: number, y: number): Vec3[] => [[-0.5, y, -w / 2], [0.5, y, -w / 2], [0.5, y, w / 2], [-0.5, y, w / 2]];
    b.setColor(UNDER);
    flat(b, strip(0.085, 0), [0, 1, 0]);
    b.setColor(FOE_RED);
    flat(b, strip(0.038, 0.012), [0, 1, 0]);
    return b.build();
  });
}

// ── (Fighting 23) the kraken spear ──

/** Its colours: a pale ash shaft, a dark iron head, a tarred hemp lashing. */
const ASH = '#9c6a3c';
const SPEAR_IRON = '#3b3632';
const LASHING = '#b39563';

/**
 * A harpoon laid along +Z from its butt at the origin, `long` long: a round ash shaft, a lashing at its neck, a long
 * iron head with two barbs swept back, and an eye at its butt for the rope. Drawn into `b` (the ship's rack, the throw).
 */
export function harpoon(b: MeshBuilder, long: number, r: number): void {
  const neck = long * 0.76;
  b.with({ color: ASH, pattern: PATTERN.planks, ink: 'spear-shaft' }, () => tube(b, [[0, 0, 0], [0, 0, neck * 0.5], [0, 0, neck]], [r * 0.9, r, r * 0.95], { seg: 6 }));
  b.with({ color: LASHING, pattern: PATTERN.none, ink: 'spear-lash' }, () => {
    tube(b, [[0, 0, neck - r * 3], [0, 0, neck + r * 0.5]], r * 1.35, { seg: 6 });
    tube(b, [[0, 0, -r * 0.4], [0, 0, r * 2.2]], r * 1.25, { seg: 6 });
  });
  b.with({ color: SPEAR_IRON, pattern: PATTERN.metal, ink: 'spear-head' }, () => {
    // Its socket and long point.
    tube(b, [[0, 0, neck], [0, 0, neck + (long - neck) * 0.45], [0, 0, long]], [r * 1.1, r * 0.75, r * 0.08], { seg: 6 });
    // Two barbs swept back from the point.
    for (const side of [1, -1]) {
      const at = neck + (long - neck) * 0.55;
      tube(b, [[0, 0, at + r * 2], [side * r * 2.4, 0, at - r * 1.5], [side * r * 3.2, 0, at - r * 3.4]], [r * 0.6, r * 0.45, r * 0.08], { seg: 4 });
    }
  });
}

/** The thrown spear: a harpoon 1 long, its butt at the origin, its point toward +Z. */
export function spearMesh(): MeshData {
  return cached('kraken-spear', () => {
    const b = new MeshBuilder({ ink: 'kraken-spear' });
    harpoon(b, 1, 0.03);
    return b.build();
  });
}

