// (Look 10) The Iron Fleet's cruiser and battleship: steel, a generation past its ironclads and in the same paint (iron,
// brass and rust, buff funnels: ../ironclad.ts, ../empire/livery.ts), in the same pen. Both are one drawing by two sets of
// numbers; where everything stands is ./plan.ts's. Never drawn in Free build. Owner: Look.
//
//   the hull      a long raked bow that rises, one deck stem to stern, a brass wale, plates' butts, two rows of lit scuttles;
//                 the fleet's brass sun at each bow and a red lamp under it: from ahead, two eyes
//   the turrets   each a piece that turns, and its barrels a piece that lifts and kicks (`turretMesh`, `barrelsMesh`); the
//                 drums they stand on are the hull's
//   the bridge    a tower of tiers, each its own width and set a little before or behind the one under it, a gallery between
//                 each two; a brow over the great window; the long arm that finds the range across its top
//   the funnels   raked, buff, a rust band and a black top; boats beside them; a smaller tower and the mainmast abaft
//
// Frame as ./plan.ts: the origin the middle of her hull, +Z the bow, +X port.

import { compose, rotationX, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { mixColor } from '@/parts/ground/kit';
import { MeshBuilder, PATTERN, type ColorInput, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick } from '../../boats/hull';
import { livery, type Livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { drawShipHull, shipShape, type ShipHull, type ShipHullSpec } from '../hull';
import { bowCrest, BUFF, cowl, handRail, hullButts, plateHouse } from '../ironclad';
import { line, prism, shipsBoat } from '../kit';
import { WARSHIPS, type WarGun } from './plan';
import { drawnWhole, drawSome } from './steps';

export type IronKind = 'cruiser' | 'battleship';

const SOOT = '#2f2c30', CANVAS = '#ece5d6', STEEL = '#3b3942';
/** Her lamps: warm in the windows, red at the bows and the masthead, embers behind gun ports. */
export const LAMP = { warm: '#ffd98a', red: '#ff5a3c', ember: '#c8552e' } as const;

export interface Tier {
  /** The middle of it along her, half its length, half its breadth, its foot and its top. */
  z: number;
  l: number;
  w: number;
  y0: number;
  y1: number;
  /** A gallery round its foot this much wider than it (none: 0), and how high its lit windows stand (none: 0). */
  gallery: number;
  windows: number;
}

export interface Steel {
  spec: ShipHullSpec;
  wale: readonly [number, number];
  /** The deckhouse the bridge and funnels stand on: from, to, half its breadth, its top. */
  house: readonly [number, number, number, number];
  bridge: readonly Tier[];
  after: readonly Tier[];
  /** The range finder across the top of the bridge: height, half its span, how thick. */
  finder: readonly [number, number, number];
  funnels: readonly { z: number; h: number; r: number; rake: number }[];
  /** The drums the turrets stand on: radius, foot. */
  drum: number;
  mast: { z: number; foot: number; head: number; spread: number };
  boats: readonly (readonly [number, number])[];
  scuttles: readonly (readonly [number, number, number])[];
  lampY: number;
}

/** The deck's line: near level aft and amidships, rising to the bow. */
const sheer = (mid: number, aft: number, bow: number) => (t: number): number => {
  const f = Math.max(0, (t - 0.5) / 0.5), a = Math.max(0, (0.5 - t) / 0.5);
  return mid + (bow - mid) * f ** 2.2 + (aft - mid) * a * a * (3 - 2 * a);
};
const STATIONS = [0, 0.025, 0.07, 0.14, 0.23, 0.33, 0.43, 0.53, 0.62, 0.7, 0.77, 0.83, 0.88, 0.925, 0.965, 1];

export const STEELS: Record<IronKind, Steel> = {
  battleship: {
    spec: {
      length: 23, beam: 4.3, draft: 0.9, widest: 0.45, widestY: 1.15, transom: 0.42, bowPoint: 1.05, stemRake: 0.95, transomRake: 0.08,
      round: 0.16, vee: 0.95, tumble: 0, rail: sheer(1.3, 1.15, 2.05), decks: [], skin: 0.09, stations: STATIONS,
    },
    wale: [0.86, 0.96],
    house: [-5.5, 2.45, 1.15, 2.15],
    bridge: [
      { z: 1.25, l: 0.98, w: 0.92, y0: 2.15, y1: 3.2, gallery: 0, windows: 0.55 },
      { z: 1.12, l: 0.84, w: 0.78, y0: 3.2, y1: 4.15, gallery: 0.42, windows: 0.5 },
      { z: 1.3, l: 0.72, w: 0.68, y0: 4.15, y1: 5.05, gallery: 0.3, windows: 0.48 },
      { z: 1.1, l: 0.6, w: 0.54, y0: 5.05, y1: 5.9, gallery: 0.42, windows: 0.45 },
      { z: 1.22, l: 0.48, w: 0.44, y0: 5.9, y1: 6.55, gallery: 0.22, windows: 0.34 },
    ],
    after: [
      { z: -4.95, l: 0.5, w: 0.62, y0: 2.15, y1: 3.1, gallery: 0, windows: 0.5 },
      { z: -4.95, l: 0.36, w: 0.42, y0: 3.1, y1: 3.75, gallery: 0.24, windows: 0 },
    ],
    finder: [6.85, 1.25, 0.17],
    funnels: [{ z: -1.35, h: 4, r: 0.62, rake: 0.11 }, { z: -3.7, h: 3.5, r: 0.56, rake: 0.11 }],
    drum: 0.98,
    mast: { z: -4.95, foot: 3.75, head: 7.2, spread: 0.36 },
    boats: [[0.86, -2.55], [0.86, -4.35]],
    scuttles: [[0.62, 0.1, 0.9], [1.1, 0.2, 0.86]],
    lampY: 1.28,
  },
  cruiser: {
    spec: {
      length: 14.5, beam: 2.7, draft: 0.62, widest: 0.45, widestY: 0.85, transom: 0.4, bowPoint: 1.1, stemRake: 0.95, transomRake: 0.08,
      round: 0.18, vee: 0.98, tumble: 0, rail: sheer(0.95, 0.85, 1.5), decks: [], skin: 0.07, stations: STATIONS,
    },
    wale: [0.62, 0.7],
    house: [-3.3, 1.55, 0.78, 1.5],
    bridge: [
      { z: 0.75, l: 0.64, w: 0.6, y0: 1.5, y1: 2.35, gallery: 0, windows: 0.42 },
      { z: 0.68, l: 0.52, w: 0.5, y0: 2.35, y1: 3.1, gallery: 0.34, windows: 0.4 },
      { z: 0.8, l: 0.4, w: 0.38, y0: 3.1, y1: 3.7, gallery: 0.22, windows: 0.32 },
    ],
    after: [{ z: -3.05, l: 0.3, w: 0.4, y0: 1.5, y1: 2.15, gallery: 0, windows: 0.36 }],
    finder: [3.92, 0.78, 0.12],
    funnels: [{ z: -0.85, h: 2.55, r: 0.36, rake: 0.13 }, { z: -2.25, h: 2.3, r: 0.36, rake: 0.13 }],
    drum: 0.66,
    mast: { z: -3.05, foot: 2.15, head: 5, spread: 0.24 },
    boats: [[0.6, -1.55]],
    scuttles: [[0.44, 0.12, 0.88], [0.8, 0.22, 0.86]],
    lampY: 0.95,
  },
};

/** Her hull in its own frame, and how far that lies from the middle of her length. */
export const hullOf = (s: Steel): { hull: ShipHull; mid: number } => {
  const hull = shipShape(s.spec), a = hull.z(0, s.spec.rail(0)), c = hull.z(1, s.spec.rail(1));
  return { hull, mid: (a + c) / 2 };
};

/** A ring of plan: a rectangle about (0, z) with its corners cut. */
export const cut = (z: number, l: number, w: number, c: number): [number, number][] =>
  [[w - c, z - l], [w, z - l + c], [w, z + l - c], [w - c, z + l], [c - w, z + l], [-w, z + l - c], [-w, z - l + c], [c - w, z - l]];

/** Lit windows along the front and the two sides of a house: a row of small warm panes in a dark band. */
function panes(b: MeshBuilder, z: number, l: number, w: number, c: number, y: number, h: number, ink: string): void {
  const out = 0.012, row = (from: Vec3, to: Vec3, n: Vec3, count: number): void => {
    const at = (f: number, dy: number, o: number): Vec3 => [from[0] + (to[0] - from[0]) * f + n[0] * o, y + dy, from[2] + (to[2] - from[2]) * f + n[2] * o];
    b.with({ color: SOOT, ink, pattern: PATTERN.none }, () => flat(b, [at(0, -h * 0.72, out), at(1, -h * 0.72, out), at(1, h * 0.72, out), at(0, h * 0.72, out)], n));
    b.with({ color: LAMP.warm, ink, pattern: PATTERN.glow }, () => {
      for (let i = 0; i < count; i++) {
        const f0 = (i + 0.2) / count, f1 = (i + 0.8) / count;
        flat(b, [at(f0, -h / 2, out * 2), at(f1, -h / 2, out * 2), at(f1, h / 2, out * 2), at(f0, h / 2, out * 2)], n);
      }
    });
  };
  row([-(w - c) * 0.92, 0, z + l], [(w - c) * 0.92, 0, z + l], [0, 0, 1], Math.max(2, Math.round((w - c) / 0.15)));
  for (const s of [1, -1]) row([s * w, 0, z - (l - c) * 0.8], [s * w, 0, z + (l - c) * 0.9], [s, 0, 0], Math.max(2, Math.round((l - c) / 0.2)));
}

function tier(b: MeshBuilder, t: Tier, liv: Livery, ink: string): void {
  const c = t.w * 0.3, lean = 0.05;
  if (t.gallery) {
    const g = t.gallery, plan = cut(t.z + g * 0.12, t.l + g * 0.62, t.w + g, c + g * 0.4), n = plan.length;
    b.with({ color: liv.hull, ink: `${ink}-gallery` }, () => b.extrude(plan, t.y0 - 0.05, t.y0 + 0.02));
    // The canvas dodger laced round it, a brass cap on top.
    b.with({ color: CANVAS, ink: `${ink}-dodger` }, () => {
      for (let i = 0; i < n; i++) {
        const p = plan[i]!, q = plan[(i + 1) % n]!, nx = q[1] - p[1], nz = p[0] - q[0], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2 - t.z, s = nx * mx + nz * mz > 0 ? 1 : -1;
        const pts: Vec3[] = [[p[0], t.y0 + 0.02, p[1]], [q[0], t.y0 + 0.02, q[1]], [q[0], t.y0 + 0.2, q[1]], [p[0], t.y0 + 0.2, p[1]]];
        flat(b, pts, [nx * s, 0, nz * s]);
        flat(b, pts.map(([x, y, z]): Vec3 => [x * 0.985, y, t.z + (z - t.z) * 0.985]), [-nx * s, 0, -nz * s]);
      }
    });
  }
  plateHouse(b, cut(t.z, t.l, t.w, c), cut(t.z, t.l - lean, t.w - lean, c), t.y0, t.y1, liv.upper, mixColor(liv.upper, PALETTE.ink, 0.22), ink);
  if (t.windows) panes(b, t.z, t.l - lean * 0.6, t.w - lean * 0.6, c, t.y0 + (t.y1 - t.y0) * 0.62, 0.22 * Math.min(1, t.windows / 0.42), ink);
}

function funnel(b: MeshBuilder, foot: number, f: Steel['funnels'][number], liv: Livery, i: number): void {
  const { h, r } = f, segments = 14;
  b.at(compose(translation(0, foot, f.z), rotationX(-f.rake)), () => {
    b.with({ color: liv.hull, ink: `funnel-foot${i}` }, () => b.lathe([[r * 1.32, -0.05], [r * 1.26, h * 0.12], [r, h * 0.16]], { segments }));
    b.with({ color: BUFF, ink: `funnel${i}` }, () => b.lathe([[r, h * 0.15], [r, h * 0.78]], { segments }));
    b.with({ color: liv.emblem, ink: `funnel-band${i}` }, () => b.lathe([[r + 0.015, h * 0.56], [r + 0.015, h * 0.7]], { segments }));
    b.with({ color: liv.trim, ink: `funnel-ring${i}` }, () => b.lathe([[r + 0.035, h * 0.7], [r + 0.035, h * 0.725], [r, h * 0.725]], { segments }));
    b.with({ color: SOOT, ink: `funnel-top${i}` }, () => b.lathe([[r, h * 0.78], [r * 1.02, h * 0.8], [r * 1.16, h * 0.97], [r * 1.16, h], [r * 0.92, h], [r * 0.88, h - 0.12], [0, h - 0.12]], { segments }));
    b.with({ color: liv.trim, ink: `steam-pipe${i}` }, () => {
      for (const s of [1, -1]) stick(b, [s * r * 0.45, h * 0.14, r * 0.95 + 0.04], [s * r * 0.45, h * 0.88, r * 0.95 + 0.04], r * 0.1);
    });
  });
}

/** A searchlight on its post: a dark drum with a bright face ahead. */
function searchlight(b: MeshBuilder, x: number, y: number, z: number, r: number, ink: string): void {
  b.with({ color: STEEL, ink }, () => {
    b.boxAt([x, y, z], [r * 0.5, r * 1.2, r * 0.5], { skip: ['bottom'] });
    b.at(compose(translation(x, y + r * 1.9, z - r * 0.6), rotationX(Math.PI / 2)), () => b.lathe([[0, 0], [r * 0.8, r * 0.1], [r, r * 0.5], [r, r * 1.4]], { segments: 8 }));
  });
  b.with({ color: LAMP.warm, ink: `${ink}-face`, pattern: PATTERN.glow }, () => b.at(compose(translation(x, y + r * 1.9, z + r * 0.8), rotationX(Math.PI / 2)), () => b.lathe([[r * 0.88, 0], [0, 0.01]], { segments: 8 })));
}

function* drawIron(b: MeshBuilder, kind: IronKind): Generator<undefined, void> {
  const s = STEELS[kind], liv = livery(EMPIRE_STYLE.iron), plan = WARSHIPS[kind], { mid } = hullOf(s), k = plan.beam / 4.3;
  const colors = { ...liv, deck: RAMPS.wood[5]!, rail: liv.hull };
  let hull!: ShipHull;
  b.at(translation(0, 0, -mid), () => {
    hull = drawShipHull(b, s.spec, colors, { boot: 0.16 * k, wale: s.wale, waleOut: 0.05 * k, flush: true });
  });
  yield;
  b.at(translation(0, 0, -mid), () => {
    const seam = mixColor(liv.upper, PALETTE.ink, 0.45);
    const butts: number[] = [];
    for (let t = 0.09; t < 0.95; t += 0.071) butts.push(t);
    hullButts(b, hull, butts, s.wale[1] + 0.02, 9, seam);
    // Lit scuttles: a dark ring and its warm glass, six-sided.
    for (const [y, t0, t1] of s.scuttles) {
      const r = 0.095 * (0.4 + 0.6 * k), n = 12;
      for (let i = 0; i < n; i++) {
        const t = t0 + ((t1 - t0) * i) / (n - 1);
        for (const side of [1, -1]) {
          const disc = (rr: number, out: number): Vec3[] => Array.from({ length: 6 }, (_, j): Vec3 => {
            const a = (j / 6) * Math.PI * 2, yy = y + Math.sin(a) * rr;
            return [side * (hull.outer(t, yy) + out), yy, hull.z(t, y) + Math.cos(a) * rr];
          });
          b.with({ color: liv.trim, ink: 'hull', pattern: PATTERN.none }, () => flat(b, disc(r, 0.012), [side, 0, 0]));
          b.with({ color: LAMP.warm, ink: 'hull', pattern: PATTERN.glow }, () => flat(b, disc(r * 0.6, 0.024), [side, 0, 0]));
        }
      }
    }
    // The fleet's brass sun high on each bow, its heart a red lamp: from ahead, two eyes.
    const tc = 0.9, R = 0.5 * k;
    bowCrest(b, hull, tc, s.lampY, R, liv);
    for (const side of [1, -1]) {
      const c: Vec3 = [side * (hull.outer(tc, s.lampY) + 0.03), s.lampY, hull.z(tc, s.lampY)];
      b.with({ color: LAMP.red, ink: 'crest-lamp', pattern: PATTERN.glow }, () => flat(b, Array.from({ length: 8 }, (_, j): Vec3 => {
        const a = (j / 8) * Math.PI * 2, yy = c[1] + Math.sin(a) * R * 0.4;
        return [side * (hull.outer(tc, yy) + 0.05), yy, c[2] + Math.cos(a) * R * 0.4];
      }), [side, 0, 0.4]));
    }
    // The stem shod in brass from the water to the rail.
    b.with({ color: liv.trim, ink: 'stem' }, () => {
      const y1 = s.spec.rail(1), z = (y: number): number => hull.z(1, y);
      prism(b, [[z(0) - 0.12 * k, -0.1], [z(0) + 0.07 * k, -0.1], [z(y1) + 0.07 * k, y1 + 0.03], [z(y1) - 0.24 * k, y1 + 0.03]], () => 0.05 * k);
    });
  });

  yield;
  // ── on her bare decks, seen from above: a breakwater across the bow, the cables to it, capstans, hatches ──
  const deckY = (z: number): number => s.spec.rail(Math.min(1, Math.max(0, z / s.spec.length + 0.5)));
  const zw = plan.guns[0]!.at[2] + 1.75 * k + 0.1, bowZ = plan.long * 0.44;
  b.with({ color: liv.hull, ink: 'breakwater' }, () => {
    for (const sd of [1, -1]) flat(b, [[0, deckY(zw), zw + 0.5 * k], [sd * 0.95 * k, deckY(zw), zw], [sd * 0.95 * k, deckY(zw) + 0.26 * k, zw - 0.08], [0, deckY(zw) + 0.3 * k, zw + 0.42 * k]], [0, 0.3, 1]);
    for (const sd of [1, -1]) flat(b, [[0, deckY(zw), zw + 0.47 * k], [sd * 0.95 * k, deckY(zw), zw - 0.03], [sd * 0.95 * k, deckY(zw) + 0.26 * k, zw - 0.11], [0, deckY(zw) + 0.3 * k, zw + 0.39 * k]], [0, 0.3, -1]);
  });
  b.with({ color: STEEL, ink: 'cables' }, () => {
    for (const sd of [1, -1]) {
      stick(b, [sd * 0.3 * k, deckY(zw + 0.7 * k) + 0.02, zw + 0.7 * k], [sd * 0.26 * k, deckY(bowZ) + 0.03, bowZ], 0.075 * k);
      b.at(translation(sd * 0.3 * k, deckY(zw + 0.75 * k), zw + 0.75 * k), () => b.lathe([[0.19 * k, 0], [0.13 * k, 0.1 * k], [0.18 * k, 0.24 * k], [0, 0.26 * k]], { segments: 7 }));
    }
  });
  const aft = plan.guns[2]!.at[2];
  for (const [i, z] of [aft - 1.9 * k - 0.1, aft - 2.9 * k - 0.1].entries()) {
    b.with({ color: liv.hull, ink: `hatch${i}` }, () => b.boxAt([0, deckY(z) - 0.03, z], [0.8 * k, 0.13, 0.55 * k], { skip: ['bottom'] }));
    b.with({ color: RAMPS.wood[7]!, ink: `hatch-top${i}` }, () => b.boxAt([0, deckY(z) + 0.1, z], [0.62 * k, 0.03, 0.38 * k], { skip: ['bottom'] }));
  }

  // ── the drums the turrets stand on, down to her deck ──
  const deckAt = (z: number): number => s.spec.rail(Math.min(1, Math.max(0, z / s.spec.length + 0.5)));
  for (const g of plan.guns) {
    const big = g.at[0] === 0, r = big ? s.drum : 0.4, top = g.at[1] - (big ? 0.42 * (s.drum / 0.98) : 0.2);
    b.with({ color: liv.hull, ink: `drum-${g.part}` }, () => b.at(translation(g.at[0], 0, g.at[2]), () => b.lathe([[r * 1.06, deckAt(g.at[2]) - 0.1], [r * 1.06, top - 0.07], [r, top - 0.02], [r * 0.5, top - 0.02]], { segments: big ? 16 : 10 })));
  }

  yield;
  // ── the deckhouse, the bridge on it, the funnels, the after tower ──
  const [z0, z1, w, roof] = s.house;
  plateHouse(b, cut((z0 + z1) / 2, (z1 - z0) / 2, w, w * 0.4), cut((z0 + z1) / 2, (z1 - z0) / 2 - 0.05, w - 0.05, w * 0.4), s.spec.rail(0.5) - 0.12, roof, liv.upper, RAMPS.wood[5]!, 'house');
  s.after.forEach((t, i) => tier(b, t, liv, `after${i}`));
  // (The bridge, the funnels and the stays between them are pieces of their own: `bridgeMesh`, `funnelMesh`, `staysMesh`.)
  // ── boats, cowls, the mainmast on its three legs, the stays between the masts ──
  for (const [x, z] of s.boats) for (const sd of [1, -1]) shipsBoat(b, sd * x, roof, z, { topsides: CANVAS, strake: liv.emblem, seat: RAMPS.wood[5]! });
  for (const sd of [1, -1]) cowl(b, sd * w * 0.72, roof, s.funnels[0]!.z + s.funnels[0]!.r * 1.9, 0.42 * k + 0.1, `cowl${sd}`, sd * 0.4);
  const m = s.mast;
  b.with({ color: STEEL, ink: 'mainmast' }, () => {
    const join = m.foot + (m.head - m.foot) * 0.55;
    stick(b, [0, m.foot, m.z + m.spread * 0.4], [0, m.head, m.z], 0.07 * k + 0.02);
    for (const sd of [1, -1]) stick(b, [sd * m.spread, m.foot, m.z - m.spread * 0.6], [0, join, m.z + m.spread * 0.2], 0.055 * k + 0.02);
    stick(b, [-0.7 * k, join + 0.3 * k, m.z + 0.03], [0.7 * k, join + 0.3 * k, m.z + 0.03], 0.04 * k + 0.015);
  });
  b.with({ color: liv.rope, ink: 'stays' }, () => {
    line(b, [0, m.head - 0.1, m.z], [0, s.spec.rail(0.01) + 0.05, -plan.long * 0.49], 0.018);
  });
  // A rail of thin iron round her bow and her stern.
  const edge = (from: number, to: number, n: number): void => {
    const { hull } = hullOf(s);
    for (const sd of [1, -1]) {
      handRail(b, Array.from({ length: n }, (_, i): Vec3 => {
        const t = from + ((to - from) * i) / (n - 1), y = s.spec.rail(t);
        return [sd * Math.max(0.03, hull.outer(t, y) - 0.05), y, hull.z(t, y) - mid];
      }), 0.2 * k + 0.05, liv.hull, `rail${sd}${from}`);
    }
  };
  edge(0.86, 0.985, 4);
  edge(0.012, 0.14, 4);
}

/** Her bridge from the deckhouse's roof up, foremast and searchlights with it. In her own frame. */
function drawBridge(b: MeshBuilder, kind: IronKind): void {
  const s = STEELS[kind], liv = livery(EMPIRE_STYLE.iron), plan = WARSHIPS[kind], k = plan.beam / 4.3;
  s.bridge.forEach((t, i) => tier(b, t, liv, `bridge${i}`));
  const last = s.bridge[s.bridge.length - 1]!, [fy, span, thick] = s.finder;
  // A brow over the bridge's great window.
  const brow = s.bridge[Math.min(2, s.bridge.length - 1)]!;
  b.with({ color: liv.hull, ink: 'brow' }, () => prism(b, [[brow.z + brow.l - 0.1, brow.y1 - 0.09], [brow.z + brow.l + 0.24 * k + 0.05, brow.y1 - 0.12], [brow.z + brow.l + 0.24 * k + 0.05, brow.y1 - 0.05], [brow.z + brow.l - 0.1, brow.y1 + 0.03]], () => brow.w * 0.92));
  // The range finder: a round head and the long arm across it, a brass cap at each end.
  b.with({ color: liv.hull, ink: 'finder-post' }, () => b.at(translation(0, last.y1, last.z), () => b.lathe([[last.w * 0.72, 0], [last.w * 0.72, fy - last.y1 + thick], [last.w * 0.5, fy - last.y1 + thick * 1.8], [0, fy - last.y1 + thick * 2]], { segments: 10 })));
  b.with({ color: liv.upper, ink: 'finder' }, () => b.at(compose(translation(span, fy, last.z + last.l * 0.4), rotationZ(Math.PI / 2)), () => b.lathe([[thick, 0], [thick, span * 2]], { segments: 8 })));
  for (const sd of [1, -1]) b.with({ color: liv.trim, ink: `finder-cap${sd}` }, () => b.at(compose(translation(sd * (span - thick * 0.6), fy, last.z + last.l * 0.4), rotationZ((-sd * Math.PI) / 2)), () => b.lathe([[thick * 1.25, 0], [thick * 1.25, thick], [0, thick]], { segments: 8 })));
  // The foremast above it, a red lamp at its head.
  const headY = plan.top;
  b.with({ color: STEEL, ink: 'foremast' }, () => {
    stick(b, [0, fy + thick * 1.5, last.z - last.l * 0.4], [0, headY, last.z - last.l * 0.4], 0.06 * k + 0.02);
    stick(b, [-span * 0.7, headY - 0.5 * k, last.z - last.l * 0.4], [span * 0.7, headY - 0.5 * k, last.z - last.l * 0.4], 0.04 * k + 0.015);
  });
  b.with({ color: LAMP.red, ink: 'mast-lamp', pattern: PATTERN.glow }, () => b.at(translation(0, headY, last.z - last.l * 0.4), () => b.lathe([[0, -0.02], [0.09 * k + 0.03, 0.07], [0, 0.17]], { segments: 6 })));
  // Searchlights on the galleries' wings.
  const wing = s.bridge[1]!;
  for (const sd of [1, -1]) searchlight(b, sd * (wing.w + wing.gallery * 0.62), wing.y0 + 0.02, wing.z + 0.1, 0.15 * k + 0.03, `light${sd}`);
}

/** Where a piece of her stands: its foot, on the deckhouse's roof. Its mesh is drawn round this. */
export const footOf = (kind: IronKind, part: 'bridge' | 'funnel-1' | 'funnel-2'): Vec3 => {
  const s = STEELS[kind];
  return [0, s.house[3], part === 'bridge' ? s.bridge[0]!.z : s.funnels[part === 'funnel-1' ? 0 : 1]!.z];
};
export function bridgeMesh(kind: IronKind): MeshData {
  return cached(`warship-bridge-${kind}`, () => {
    const b = new MeshBuilder({ ink: `warship-${kind}` }), [x, y, z] = footOf(kind, 'bridge');
    b.at(translation(-x, -y, -z), () => drawBridge(b, kind));
    return b.build();
  });
}
export function funnelMesh(kind: IronKind, i: number): MeshData {
  return cached(`warship-funnel-${kind}-${i}`, () => {
    const b = new MeshBuilder({ ink: `warship-${kind}` });
    funnel(b, 0, { ...STEELS[kind].funnels[i]!, z: 0 }, livery(EMPIRE_STYLE.iron), i);
    return b.build();
  });
}
/** The lines from her foremast to her mainmast and her bow: they go when the bridge goes. */
export function staysMesh(kind: IronKind): MeshData {
  return cached(`warship-stays-${kind}`, () => {
    const s = STEELS[kind], plan = WARSHIPS[kind], k = plan.beam / 4.3, b = new MeshBuilder({ ink: `warship-${kind}` }), m = s.mast;
    const last = s.bridge[s.bridge.length - 1]!, [fy, span, thick] = s.finder, y = plan.top - 0.5 * k;
    b.with({ color: livery(EMPIRE_STYLE.iron).rope, ink: 'stays' }, () => {
      for (const sd of [1, -1]) line(b, [sd * span * 0.6, y, last.z - last.l * 0.4], [sd * 0.55 * k, m.foot + (m.head - m.foot) * 0.55 + 0.3 * k, m.z], 0.018);
      line(b, [0, fy + thick * 2, last.z + 0.1], [0, s.spec.rail(0.99) + 0.05, plan.long * 0.49], 0.018);
    });
    return b.build();
  });
}

const hullStart = (kind: IronKind) => () => {
  const b = new MeshBuilder({ ink: `warship-${kind}` });
  return { b, parts: drawIron(b, kind) };
};
/** Her whole but for what moves; and a part of it ahead of time (three before the last). */
export const ironHullMesh = (kind: IronKind): MeshData => drawnWhole(`warship-${kind}`, hullStart(kind));
export const ironHullSome = (kind: IronKind): void => drawSome(`warship-${kind}`, hullStart(kind));

/** A great turret's house about its axis, its barrels' hinge at y = 0, facing +Z: `k` its size (the battleship's 1). */
function house(b: MeshBuilder, g: WarGun, k: number, liv: Livery): void {
  const w = 1.08 * k, back = -1.42 * k, front = 1.12 * k, y0 = -0.42 * k, y1 = 0.42 * k;
  const lower: [number, number][] = [[w * 0.55, back], [w, back + 0.55 * k], [w, front - 0.5 * k], [w * 0.74, front], [-w * 0.74, front], [-w, front - 0.5 * k], [-w, back + 0.55 * k], [-w * 0.55, back]];
  const upper = lower.map(([x, z], i): [number, number] => [x * 0.88, i > 1 && i < 6 ? z - 0.36 * k : z + 0.08 * k]);
  const plate = liv.upper;
  b.with({ color: liv.hull, ink: 'turret-foot' }, () => b.extrude(lower.map(([x, z]): [number, number] => [x * 1.03, z * 1.03]), y0 - 0.02 * k, y0 + 0.1 * k, { cap: 'both' }));
  plateHouse(b, lower, upper, y0 + 0.1 * k, y1, plate, mixColor(plate, PALETTE.ink, 0.2), 'turret');
  // A brass band under the roof at the sides and the back; the sighting ears; a hood and two hatches on the roof.
  b.with({ color: liv.trim, ink: 'turret-band', pattern: PATTERN.none }, () => {
    const f0 = 0.76, f1 = 0.9, at = (i: number, f: number): Vec3 => {
      const p = lower[i]!, q = upper[i]!;
      return [(p[0] + (q[0] - p[0]) * f) * 1.012, y0 + 0.1 * k + (y1 - y0 - 0.1 * k) * f, (p[1] + (q[1] - p[1]) * f) * 1.012];
    };
    for (const [i, j] of [[0, 1], [1, 2], [5, 6], [6, 7], [7, 0]] as const) flat(b, [at(i, f0), at(j, f0), at(j, f1), at(i, f1)], [(lower[i]![0] + lower[j]![0]) / 2, 0, i === 7 ? -1 : 0]);
  });
  b.with({ color: liv.hull, ink: 'turret-ears' }, () => b.at(compose(translation(w * 1.16, y1 - 0.12 * k, back + 0.62 * k), rotationZ(Math.PI / 2)), () => b.lathe([[0, 0], [0.13 * k, 0], [0.13 * k, w * 2.32], [0, w * 2.32]], { segments: 8 })));
  b.with({ color: plate, ink: 'turret-hood' }, () => b.at(translation(-w * 0.42, y1, back + 0.8 * k), () => b.lathe([[0.2 * k, 0], [0.2 * k, 0.12 * k], [0.12 * k, 0.2 * k], [0, 0.21 * k]], { segments: 8 })));
  b.with({ color: liv.trim, ink: 'turret-hatch' }, () => b.at(translation(w * 0.38, y1, back + 0.72 * k), () => b.lathe([[0.15 * k, 0], [0.15 * k, 0.04 * k], [0, 0.05 * k]], { segments: 8 })));
  // The fleet's sun painted on its roof: it is mostly seen from above.
  b.with({ color: liv.trim, ink: 'turret-roof-sun', pattern: PATTERN.none }, () => {
    const pts: Vec3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = (i % 2 ? 0.17 : 0.36) * k;
      pts.push([Math.cos(a) * r, y1 + 0.012, Math.sin(a) * r - 0.12 * k]);
    }
    flat(b, pts, [0, 1, 0]);
  });
  // The slits the barrels lift in, dark up the sloping face.
  b.with({ color: SOOT, ink: 'turret', pattern: PATTERN.none }, () => {
    const face = (y: number): number => front - 0.36 * k * ((y - (y0 + 0.1 * k)) / (y1 - y0 - 0.1 * k)) + 0.012;
    for (let i = 0; i < g.barrels; i++) {
      const x = (i - (g.barrels - 1) / 2) * g.gap, h = 0.14 * k, lo = -0.16 * k, hi = y1 - 0.02 * k;
      flat(b, [[x - h, lo, face(lo)], [x + h, lo, face(lo)], [x + h, hi, face(hi)], [x - h, hi, face(hi)]], [0, 0.3, 1]);
    }
  });
}

/** One barrel from the origin along +Z: its canvas boot, the tube stepped twice, a brass-ringed muzzle with its dark bore. */
export function barrel(b: MeshBuilder, x: number, tube: number, r: number, boot: ColorInput | null, liv: Livery, segments = 8): void {
  b.at(compose(translation(x, 0, 0), rotationX(Math.PI / 2)), () => {
    b.with({ color: STEEL, ink: 'barrel' }, () => b.lathe([[r * 1.25, -0.05], [r * 1.25, tube * 0.36], [r, tube * 0.42], [r * 0.74, tube * 0.93]], { segments }));
    b.with({ color: liv.trim, ink: 'muzzle' }, () => b.lathe([[r * 0.95, tube * 0.93], [r * 0.95, tube], [r * 0.55, tube]], { segments }));
    b.with({ color: SOOT, ink: 'muzzle' }, () => b.lathe([[r * 0.55, tube - 0.02], [0, tube - 0.02]], { segments }));
    if (boot !== null) b.with({ color: boot, ink: 'boot' }, () => b.lathe([[r * 1.5, tube * 0.02], [r * 1.75, tube * 0.07], [r * 1.35, tube * 0.15]], { segments }));
  });
}

/** What turns: a great turret's house, or a small turret whole (its barrels do not lift). */
export function turretMesh(kind: IronKind, great: boolean): MeshData {
  return cached(`warship-turret-${kind}-${great}`, () => {
    const b = new MeshBuilder({ ink: `warship-turret-${kind}-${great}` }), liv = livery(EMPIRE_STYLE.iron);
    if (great) {
      house(b, WARSHIPS[kind].guns[0]!, STEELS[kind].drum / 0.98, liv);
      return b.build();
    }
    const g = WARSHIPS[kind].guns.find((x) => x.at[0] !== 0)!;
    const plan = cut(-0.04, 0.4, 0.36, 0.14);
    plateHouse(b, plan, plan.map(([x, z]): [number, number] => [x * 0.84, z * 0.8 - 0.03]), -0.2, 0.2, liv.upper, mixColor(liv.upper, PALETTE.ink, 0.2), 'turret');
    b.with({ color: liv.trim, ink: 'turret-hatch' }, () => b.at(translation(0, 0.2, -0.12), () => b.lathe([[0.1, 0], [0.1, 0.04], [0, 0.05]], { segments: 6 })));
    b.at(translation(0, 0, g.hinge), () => {
      for (const x of [-g.gap / 2, g.gap / 2]) barrel(b, x, g.tube, 0.06, null, liv, 6);
    });
    return b.build();
  });
}

/** What lifts and kicks: a great turret's barrels, their hinge at the origin. */
export function barrelsMesh(kind: IronKind): MeshData {
  return cached(`warship-barrels-${kind}`, () => {
    const b = new MeshBuilder({ ink: `warship-barrels-${kind}` }), liv = livery(EMPIRE_STYLE.iron), g = WARSHIPS[kind].guns[0]!;
    for (let i = 0; i < g.barrels; i++) barrel(b, (i - (g.barrels - 1) / 2) * g.gap, g.tube, g.tube * 0.05 + 0.005, CANVAS, liv);
    return b.build();
  });
}

/** Coal smoke: the guns' own drawn cloud (src/parts/lights/battle.ts), dark. */
export function coalMesh(look: number): MeshData {
  return cached(`warship-coal-${look % 4}`, () => {
    const m = powderSmokeMesh(look), color = m.color.slice();
    for (let i = 0; i < color.length; i += 3) {
      color[i] = 0x6a;
      color[i + 1] = 0x64;
      color[i + 2] = 0x6e;
    }
    return { ...m, color };
  });
}
