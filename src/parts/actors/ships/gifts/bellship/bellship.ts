// The bell ship (Fighting 31): the Drowned Cathedral put to sea. A broad hull in the choir's sea green under a pale stone
// upper work with lit lancet windows between her few guns; amidships, where another ship has her mainmast, four stone piers and
// pointed arches carry an open crown of ribs to a gilt cross, and the great bell hangs in it (drawn apart, it swings: BELL_AT).
// The crown is open so that from the helm's high eye the bell is seen and not a roof. A rose window glows in her stern.

import type { Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { tube } from '@/parts/ground/kit';
import { RAMPS } from '@/style/palette';
import { flat } from '../../../boats/hull';
import { finishShip } from '../../empire/finish';
import type { Livery } from '../../empire/livery';
import { drawShipHull, shipShape, sidePanel, smooth, type ShipHull, type ShipHullSpec } from '../../hull';
import { drawMast, lantern, line, prism, shrouds } from '../../kit';
import { onMast, type SailDef, type ShipRig } from '../../rig';
import { giftMast, type GiftDrawing } from '../define';

const STONE = '#efe6d2', STONE_DARK = '#cfc4ae', TEAL = '#3f7f87', GREEN = '#7fae93', GOLD = '#e2b04a', WEED = '#5d8b5c';
const PANES = ['#ffd36e', '#e9705a', '#6fb9e6', '#f2a0b8'];

/** Station of the belfry's middle; half its width across and along; the height its arches spring from its deck and the crown's top. */
const BELFRY = { t: 0.46, hx: 0.5, hz: 0.56, spring: 1.75, arch: 2.2, crown: 3.7 } as const;
/** Where the bell hangs (its pivot, ship's frame), and its size against the drowned choir's bell. */
export const BELL_AT: { y: number; size: number } = { y: 2.24, size: 0.5 };

const spec: ShipHullSpec = {
  length: 5.4, beam: 1.72, draft: 0.36, widest: 0.47, widestY: 0.3, transom: 0.68, bowPoint: 0.76, stemRake: 0.36, transomRake: 0.12,
  round: 0.32, vee: 0.68, tumble: 0.12,
  rail: (t) => 0.68 + 0.5 * smooth((0.27 - t) / 0.055) + 0.24 * smooth((t - 0.8) / 0.05),
  decks: [{ t0: 0, t1: 0.25, y: 1.02 }, { t0: 0.25, t1: 0.8, y: 0.52 }, { t0: 0.8, t1: 1, y: 0.78 }],
  skin: 0.05,
  stations: [0, 0.04, 0.1, 0.16, 0.21, 0.25, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.76, 0.8, 0.85, 0.9, 0.94, 0.97, 1],
};

/** The belfry's middle, along her. */
export const bellZ = (): number => shipShape(spec).z(BELFRY.t, 0.52);

function rig(): ShipRig {
  const hull = shipShape(spec);
  const fore = giftMast(hull, 0.76, 3.8, 0.07, 2.4, 0.03), miz = giftMast(hull, 0.14, 3.5, 0.06, 2.45, 0.07);
  const sails: SailDef[] = [
    { kind: 'square', mast: 0, at: onMast(fore, 2.28), head: 1.65, foot: 1.95, drop: 1.2, belly: 0.3, order: 1 },
    { kind: 'square', mast: 0, at: onMast(fore, 3.42), head: 1.1, foot: 1.5, drop: 0.96, belly: 0.22, order: 0 },
    { kind: 'lateen', mast: 1, at: onMast(miz, 2.25), head: 0, foot: 0, drop: 0, belly: 0.2, yardFore: [0, -0.5, 0.8], yardAft: [0, 0.95, -1.4], order: 2 },
  ];
  const sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'bellship', spec, hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.5) + 0.4,
    halfBeam: spec.beam / 2,
    masts: [fore, miz],
    sails,
    pennant: { at: onMast(fore, fore.head - 0.02), length: 1.3 },
    ensign: { at: [0, spec.rail(0) + 0.6, sternZ - 0.12], length: 0.58 },
    gangway: [hull.outer(0.62, spec.rail(0.62)), spec.rail(0.62), hull.z(0.62, 0.52)],
    lanterns: [[-0.44, spec.rail(0) + 0.16, sternZ + 0.03], [0.44, spec.rail(0) + 0.16, sternZ + 0.03]],
    oars: null,
    crew: [[0.35, 0.52, hull.z(0.7, 0.52)], [-0.35, 0.52, hull.z(0.32, 0.52)], [0.15, 1.02, hull.z(0.12, 1.02)]],
  };
}

/** A lancet: a tall panel with a pointed head on her side at station t. */
function lancet(b: MeshBuilder, hull: ShipHull, t: number, y: number, w: number, h: number, out: number, side: number): void {
  const z0 = hull.z(t, y);
  const p = (dz: number, dy: number): Vec3 => [side * (hull.outer(hull.t(z0 + dz), y + dy) + out), y + dy, z0 + dz];
  flat(b, [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h * 0.12), p(w * 0.3, h * 0.36), p(0, h / 2), p(-w * 0.3, h * 0.36), p(-w / 2, h * 0.12)], [side, 0, 0]);
}

/** A pointed arch between two piers, from (a) to (c) at the springing height, `up` high. */
function arch(b: MeshBuilder, a: Vec3, c: Vec3, up: number, r: number): void {
  const n = 5, m: Vec3 = [(a[0] + c[0]) / 2, a[1] + up, (a[2] + c[2]) / 2];
  for (const e of [a, c]) {
    const pts: Vec3[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, s = 1 - (1 - k) ** 1.7;
      pts.push([e[0] + (m[0] - e[0]) * k, e[1] + up * s, e[2] + (m[2] - e[2]) * k]);
    }
    tube(b, pts, r, { seg: 6 });
  }
}

function belfry(b: MeshBuilder, hull: ShipHull): void {
  const cz = hull.z(BELFRY.t, 0.52), y0 = 0.5, { hx, hz, spring, arch: top, crown } = BELFRY;
  const corners: Vec3[] = [[hx, 0, cz + hz], [-hx, 0, cz + hz], [-hx, 0, cz - hz], [hx, 0, cz - hz]];
  // Its floor: a step of stone, the sea's weed on it.
  b.with({ color: STONE_DARK, pattern: PATTERN.none, ink: 'belfry-step' }, () => b.boxAt([0, y0, cz], [hx * 2 + 0.3, 0.12, hz * 2 + 0.3], { skip: ['bottom'] }));
  // Four piers, each with its little pinnacle.
  b.with({ color: STONE, pattern: PATTERN.none, ink: 'belfry' }, () => {
    for (const [x, , z] of corners) {
      b.boxAt([x, y0 + 0.1, z], [0.2, spring - y0 - 0.1, 0.2], { skip: ['bottom'] });
      b.boxAt([x, y0 + 0.1, z], [0.28, 0.16, 0.28], { skip: ['bottom'] });
      b.boxAt([x, spring - 0.04, z], [0.27, 0.12, 0.27]);
    }
    for (let i = 0; i < 4; i++) {
      const a = corners[i]!, c = corners[(i + 1) % 4]!;
      arch(b, [a[0], spring, a[2]], [c[0], spring, c[2]], top - spring, 0.075);
    }
  });
  // (The cornice over the arches, which the crown springs from.)
  b.with({ color: STONE_DARK, pattern: PATTERN.none, ink: 'cornice' }, () => {
    for (const s of [1, -1]) {
      b.boxAt([s * hx, top, cz], [0.17, 0.1, hz * 2 + 0.24]);
      b.boxAt([0, top, cz + s * hz], [hx * 2 + 0.24, 0.1, 0.17]);
    }
  });
  b.with({ color: GREEN, pattern: PATTERN.none, ink: 'pinnacles' }, () => {
    for (const [x, , z] of corners) b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1], () => b.lathe([[0.15, top + 0.08], [0.11, top + 0.22], [0.02, top + 0.74], [0, top + 0.76]], { segments: 6 }));
  });
  // The open crown: four ribs of green bronze leaning in to the lantern under the cross.
  b.with({ color: GREEN, pattern: PATTERN.none, ink: 'crown' }, () => {
    for (const [x, , z] of corners) {
      const pts: Vec3[] = [];
      for (let i = 0; i <= 6; i++) {
        const k = i / 6, w = Math.cos(k * Math.PI * 0.5) ** 0.8;
        pts.push([x * (0.12 + 0.88 * w), top + 0.08 + (crown - top - 0.35) * Math.sin(k * Math.PI * 0.5), cz + (z - cz) * (0.12 + 0.88 * w)]);
      }
      tube(b, pts, [0.075, 0.072, 0.068, 0.064, 0.06, 0.055, 0.05], { seg: 6 });
    }
    b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, cz, 1], () => b.lathe([[0.17, crown - 0.36], [0.19, crown - 0.28], [0.13, crown - 0.2], [0.03, crown + 0.32], [0, crown + 0.33]], { segments: 8, capBottom: true }));
  });
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'cross' }, () => {
    b.boxAt([0, crown + 0.28, cz], [0.07, 0.52, 0.07]);
    b.boxAt([0, crown + 0.54, cz], [0.34, 0.07, 0.07]);
    smoothBall(b, 0, crown + 0.3, cz, 0.075, 0.075, 0.075, 8, 5);
  });
  // The beam the bell hangs from, across her.
  b.with({ color: RAMPS.wood[7]!, pattern: PATTERN.none, ink: 'bell-beam' }, () => b.boxAt([0, BELL_AT.y - 0.03, cz], [hx * 2 + 0.1, 0.13, 0.15]));
}

/** The rose window: a ring of coloured panes round a gold heart, glowing, on her stern board. */
function rose(b: MeshBuilder, hull: ShipHull, y: number, r: number): void {
  const at = (a: number, q: number, out: number): Vec3 => [Math.cos(a) * q, y + Math.sin(a) * q, hull.z(0, y + Math.sin(a) * q) - out];
  const N = 8;
  const disc = (q: number, out: number): void => flat(b, Array.from({ length: 20 }, (_, i) => at((i / 20) * Math.PI * 2, q, out)), [0, 0, -1]);
  b.with({ color: STONE, pattern: PATTERN.none, ink: 'rose-frame' }, () => disc(r + 0.06, 0.014));
  for (let i = 0; i < N; i++) {
    const a0 = ((i + 0.1) / N) * Math.PI * 2, a1 = ((i + 0.9) / N) * Math.PI * 2;
    b.with({ color: PANES[i % PANES.length]!, pattern: PATTERN.glow, ink: 'rose' }, () => flat(b, [at(a0, r * 0.4, 0.024), at(a0, r, 0.024), at((a0 + a1) / 2, r * 1.02, 0.024), at(a1, r, 0.024), at(a1, r * 0.4, 0.024)], [0, 0, -1]));
  }
  b.with({ color: GOLD, pattern: PATTERN.glow, ink: 'rose' }, () => disc(r * 0.3, 0.026));
}

function draw(b: MeshBuilder, r: ShipRig, liv: Livery): void {
  const hull = drawShipHull(b, r.spec, liv, { boot: 0.07, wale: [0.36, 0.43], waleOut: 0.03 });
  // Three guns a side low in the green, lit lancets over them in the stone.
  b.with({ color: liv.port, pattern: PATTERN.none, ink: 'ports' }, () => {
    for (const t of [0.34, 0.5, 0.66]) for (const s of [1, -1]) sidePanel(b, hull, t, 0.235, 0.15, 0.13, s, 0.018);
  });
  for (const t of [0.07, 0.14, 0.21]) for (const s of [1, -1]) {
    b.with({ color: STONE_DARK, pattern: PATTERN.none, ink: 'lancet-frame' }, () => lancet(b, hull, t, 0.78, 0.19, 0.5, 0.012, s));
    b.with({ color: '#ffd36e', pattern: PATTERN.glow, ink: 'lancets' }, () => lancet(b, hull, t, 0.775, 0.115, 0.4, 0.022, s));
  }
  rose(b, hull, 0.76, 0.27);
  // The rudder; the beak.
  b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.3) - 0.2, -0.3], [zs(-0.3), -0.3], [zs(0.42), 0.42], [zs(0.42) - 0.08, 0.42], [zs(0.15) - 0.2, 0.15]], () => 0.035);
  });
  b.with({ color: TEAL, ink: 'beak' }, () => {
    const zs = (y: number): number => hull.z(1, y);
    prism(b, [[zs(0.2) - 0.15, 0.2], [zs(0.5) + 0.34, 0.5], [zs(0.6) + 0.36, 0.6], [zs(0.78) - 0.1, 0.78]], () => 0.06);
  });
  belfry(b, hull);
  r.masts.forEach((m, i) => drawMast(b, m, liv.spar, GREEN, `mast${i}`));
  const [fore, miz] = r.masts as [ShipRig['masts'][0], ShipRig['masts'][0]];
  const y0 = 0.86, bs: Vec3 = [0, y0, hull.z(0.93, y0)];
  const tip = (f: number): Vec3 => [0, bs[1] + 0.62 * f, bs[2] + 1.55 * f];
  b.with({ color: liv.spar, ink: 'bowsprit' }, () => tube(b, [[0, y0 - 0.08, bs[2] - 0.2], tip(1)], [0.055, 0.03], { seg: 7, capEnd: true }));
  b.with({ color: liv.rope, ink: 'rigging' }, () => {
    for (const m of r.masts) shrouds(b, onMast(m, m.top! - 0.04), (dz) => {
      const t = Math.max(0.03, hull.t(m.z + dz - 0.15)), y = hull.rail(t);
      return [hull.outer(t, y) + 0.03, y, hull.z(t, y)];
    }, 2, 0.18);
    line(b, onMast(fore, fore.top! + 0.05), tip(0.62));
    line(b, onMast(fore, fore.head - 0.1), tip(0.97));
    line(b, onMast(miz, miz.top!), [0, BELFRY.crown - 0.2, hull.z(BELFRY.t, 0.5)]);
    line(b, onMast(fore, fore.top!), [0, BELFRY.crown - 0.2, hull.z(BELFRY.t, 0.5)]);
  });
  // Weed still hanging from her rail, from her years under the sea.
  b.with({ color: WEED, pattern: PATTERN.none, ink: 'weed' }, () => {
    [0.3, 0.42, 0.58, 0.73, 0.9].forEach((t, i) => {
      for (const s of [1, -1]) {
        const y = hull.rail(t) - 0.01, l = 0.24 + 0.14 * ((i * 7 + (s > 0 ? 1 : 3)) % 3) * 0.5;
        const p = (dy: number, dz: number): Vec3 => [s * (hull.outer(t, y - dy) + 0.03), y - dy, hull.z(t, y) + dz];
        tube(b, [p(-0.02, 0), p(l * 0.5, 0.03), p(l, -0.02)], [0.045, 0.035, 0.008], { seg: 5 });
      }
    });
  });
  r.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, 0.08, `lantern${i}`));
  finishShip(b, hull, liv, { boot: 0.07, wale: [0.36, 0.43] }, { anchor: [0.86, 0.36] });
}

export const bellship: GiftDrawing = {
  rig,
  livery: (her) => ({ ...her, hull: TEAL, upper: STONE, wale: GOLD, rail: STONE_DARK, deck: RAMPS.wood[5]!, bulkhead: STONE_DARK, spar: RAMPS.wood[7]!, trim: STONE, cloth: '#eaf3ea', emblem: '#4f949c', seam: '#b9cdc4', mark: 1, strake: null, band: null }),
  draw,
  past: { stern: 0.17, bow: 0, beam: 0.06 },
  lastUp: ['belfry-step', 'belfry', 'cornice', 'pinnacles', 'crown', 'cross', 'bell-beam'],
};
