// (Look 10) The Red Sails' ship of the line: old, high-sterned, tarred and red, and far too many sails: four masts of them,
// four on each, wings of more sail run out on booms beside those, more on her bowsprit. Drawn with the Empire's own hull,
// ports and canvas (../hull.ts, ../empire). Each mast with all it carries is a piece of its own (`mastMesh`), so it can be
// braced to the wind, and go over the side. Never drawn in Free build. Owner: Look.
//
// Frame as ./plan.ts: the origin the middle of her hull, +Z the bow, +X port; a mast's own: its foot's axis, y = 0 the water.

import { compose, rotationX, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick } from '../../boats/hull';
import { sheet, squareCloth } from '../empire/cloth';
import { anchors, ports, seams, sheerStrake } from '../empire/finish';
import { livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { drawShipHull, shipShape, sidePanel, wale, type ShipHull, type ShipHullSpec } from '../hull';
import { drawMast, figurehead, lantern, line, prism, shipsBoat, shrouds } from '../kit';
import type { Mast, SailDef } from '../rig';
import { LAMP } from './iron';
import { drawnWhole, drawSome } from './steps';
import { WARSHIPS } from './plan';

const ease = (v: number): number => {
  const x = Math.min(1, Math.max(0, v));
  return x * x * (3 - 2 * x);
};
export const FIRSTRATE: ShipHullSpec = {
  length: 12, beam: 3, draft: 0.75, widest: 0.46, widestY: 0.62, transom: 0.66, bowPoint: 0.74, stemRake: 0.42, transomRake: 0.16,
  round: 0.28, vee: 0.62, tumble: 0.15,
  rail: (t) => 1.98 + 0.62 * ease((0.36 - t) / 0.07) + 0.72 * ease((0.17 - t) / 0.06) + 0.42 * ease((t - 0.8) / 0.06) + 0.12 * Math.max(0, t - 0.8) * 5,
  decks: [{ t0: 0, t1: 0.15, y: 2.95 }, { t0: 0.15, t1: 0.33, y: 2.3 }, { t0: 0.33, t1: 0.82, y: 1.62 }, { t0: 0.82, t1: 1, y: 2.12 }],
  skin: 0.08, stations: [0, 0.04, 0.09, 0.12, 0.15, 0.18, 0.24, 0.3, 0.33, 0.37, 0.45, 0.53, 0.61, 0.69, 0.76, 0.82, 0.87, 0.91, 0.94, 0.97, 1],
};
const WALE = [0.56, 0.66] as const;

/** Each mast: its head, its top, its sails from the course up as [height, head, foot, drop, belly]. */
export const MASTS: readonly { head: number; top: number; r: number; sails: readonly (readonly [number, number, number, number, number])[]; wings: number }[] = [
  { head: 9.5, top: 5.2, r: 0.15, wings: 2, sails: [[4.75, 3, 3.5, 2.05, 0.5], [6.65, 2.35, 2.95, 1.7, 0.42], [8.1, 1.7, 2.25, 1.25, 0.32], [9.15, 1.1, 1.55, 0.85, 0.22]] },
  { head: 10.4, top: 5.6, r: 0.17, wings: 2, sails: [[5.1, 3.3, 3.8, 2.3, 0.54], [7.2, 2.6, 3.2, 1.9, 0.46], [8.85, 1.9, 2.5, 1.4, 0.35], [10, 1.2, 1.75, 0.95, 0.24]] },
  { head: 9.7, top: 5.3, r: 0.15, wings: 1, sails: [[4.95, 2.9, 3.35, 1.8, 0.46], [6.85, 2.3, 2.85, 1.7, 0.4], [8.3, 1.65, 2.2, 1.25, 0.3], [9.35, 1.05, 1.5, 0.85, 0.2]] },
  { head: 8.7, top: 5.4, r: 0.12, wings: 0, sails: [[6.9, 1.7, 2.2, 1.25, 0.3], [8.2, 1.15, 1.6, 1.05, 0.22]] },
];

const RAKE = 0.025;
const mastOf = (i: number, z = 0): Mast => {
  const m = MASTS[i]!;
  return { z, foot: i === 3 ? 2.95 : i === 2 ? 2.3 : 1.62, head: m.head, r0: m.r, r1: m.r * 0.5, top: m.top, rake: RAKE } as Mast;
};

/** Her bowsprit: a point `f` of the way along it. */
const SPRIT = { elev: 0.42, long: 3.3 } as const;
const spritOf = (hull: ShipHull) => (f: number): Vec3 => [0, 2.5 + Math.sin(SPRIT.elev) * SPRIT.long * f, hull.z(0.95, 2.1) + Math.cos(SPRIT.elev) * SPRIT.long * f];

function* drawFirstrate(b: MeshBuilder): Generator<undefined, void> {
  const liv = livery(EMPIRE_STYLE.red), shape = shipShape(FIRSTRATE);
  const mid = (shape.z(0, FIRSTRATE.rail(0)) + shape.z(1, FIRSTRATE.rail(1))) / 2, plan = WARSHIPS.firstrate;
  let hull!: ShipHull;
  const here = (part: () => void): void => void b.at(translation(0, 0, -mid), part);
  here(() => {
    hull = drawShipHull(b, FIRSTRATE, liv, { boot: 0.12, wale: [...WALE], waleOut: 0.05 });
    seams(b, hull, [0.24, 0.4], liv.hull, 'planks');
  });
  yield;
  here(() => {
    // Two decks of guns, a cream band down each, a wale between; a third short row under her stern's castle.
    const rows: [number, number[]][] = [[0.93, []], [1.5, []], [2.25, [0.2, 0.26, 0.31]]];
    for (let i = 0; i < 9; i++) for (const r of [0, 1]) rows[r]![1].push(hull.t(mid + (i - 4) * plan.guns[0]!.gap - r * 0.3));
    wale(b, hull, 1.17, 1.23, 0.045, 0.02, 0.965, liv.wale, 'wale1');
    rows.forEach(([y, ts], r) => {
      if (r < 2) wale(b, hull, y - 0.17, y + 0.17, 0.022, 0.03, 0.95, liv.band!, `band${r}`);
      ports(b, hull, ts, y, liv, `ports${r}`, 0.26, 0.23);
      // Lanterns burn behind the open ports: by night, rows of embers.
      b.with({ color: LAMP.ember, ink: `ports${r}`, pattern: PATTERN.glow }, () => {
        for (const t of ts) for (const s of [1, -1]) sidePanel(b, hull, t, y, 0.17, 0.13, s, 0.04);
      });
      b.with({ color: '#3b3942', ink: `guns${r}` }, () => {
        for (const t of ts) for (const s of [1, -1]) {
          const x = hull.outer(t, y), z = hull.z(t, y);
          b.at(compose(translation(s * (x - 0.02), y - 0.03, z), rotationZ((-s * Math.PI) / 2)), () => b.lathe([[0.06, 0], [0.06, 0.35], [0, 0.35]], { segments: 6 }));
        }
      });
    });
    sheerStrake(b, hull, 0.09, liv.trim);
    anchors(b, hull, 0.9, 0.9);
  });
  yield;
  here(() => {
    // Her stern: three galleries of lit windows between cream mouldings, a great lantern at each quarter and one over all.
    const zs = (y: number): number => hull.z(0, y);
    for (const [y, n] of [[1.45, 6], [2.05, 6], [2.68, 5]] as const) {
      const half = hull.outer(0, y) * 0.86, w = (2 * half) / n;
      b.with({ color: liv.trim, ink: 'gallery' }, () => b.box([-half - 0.08, y - 0.27, zs(y) - 0.09], [half + 0.08, y - 0.2, zs(y) + 0.05]));
      b.with({ color: LAMP.warm, ink: 'stern-glass', pattern: PATTERN.glow }, () => {
        for (let i = 0; i < n; i++) {
          const x = -half + w * (i + 0.5), at = (dx: number, dy: number): Vec3 => [x + dx * w * 0.36, y + dy * 0.17, zs(y + dy * 0.17) - 0.012];
          flat(b, [at(-1, -1), at(1, -1), at(1, 0.6), at(0, 1), at(-1, 0.6)], [0, 0, -1]);
        }
      });
    }
    const r0 = FIRSTRATE.rail(0);
    for (const [x, y, r] of [[1, 0.42, 0.15], [-1, 0.42, 0.15], [0, 0.62, 0.19]] as const) {
      lantern(b, x * hull.outer(0, r0) * 0.82, r0 + y, zs(r0) - 0.02, r, `lantern${x}`);
      b.with({ color: PALETTE.metal, ink: `lantern-post${x}` }, () => stick(b, [x * hull.outer(0, r0) * 0.82, r0 - 0.05, zs(r0) - 0.02], [x * hull.outer(0, r0) * 0.82, r0 + y - 0.12, zs(r0) - 0.02], 0.045));
    }
    // The rudder; the beak under her bowsprit, and on it a red dragon.
    b.with({ color: liv.hull, ink: 'rudder' }, () => prism(b, [[zs(-0.5) - 0.42, -0.5], [zs(-0.5), -0.5], [zs(0.9), 0.9], [zs(0.9) - 0.14, 0.9], [zs(0.1) - 0.42, 0.1]], () => 0.06));
    const zb = hull.z(1, 1.4);
    b.with({ color: liv.hull, ink: 'beak' }, () => prism(b, [[zb - 0.35, 0.7], [zb + 0.75, 1.75], [zb + 0.8, 1.92], [zb - 0.25, 1.85]], (z) => 0.11 - 0.05 * Math.max(0, (z - zb) / 0.8)));
    b.at(compose(translation(0, 1.98, zb + 0.72), scaling(2.7)), () => figurehead(b, 2, [0, 0, 0], 'figurehead'));
    // The bowsprit, a yard under it with its own sail.
    const bs = spritOf(hull), foot = bs(0), { elev, long } = SPRIT;
    b.with({ color: liv.spar, ink: 'bowsprit' }, () => b.at(compose(translation(...foot), rotationX(Math.PI / 2 - elev)), () => b.lathe([[0.13, -0.6], [0.06, long], [0, long + 0.03]], { segments: 7 })));
    const sprit: SailDef = { kind: 'square', mast: 0, at: bs(0.62), head: 1.7, foot: 1.9, drop: 1.05, belly: 0.24, order: 0 } as SailDef;
    b.at(translation(sprit.at[0], sprit.at[1] - 0.1, sprit.at[2]), () => {
      b.with({ color: liv.spar, ink: 'sprit-yard' }, () => stick(b, [-0.95, 0, 0], [0.95, 0, 0], 0.06));
      squareCloth(b, sprit, liv);
    });
    for (const s of [1, -1]) shipsBoat(b, s * 0.5, 1.62, mid + 2.4, { topsides: liv.trim, strake: liv.cloth, seat: RAMPS.wood[5]! });
  });
}
const hullStart = () => {
  const b = new MeshBuilder({ ink: 'warship-firstrate' });
  return { b, parts: drawFirstrate(b) };
};
export const firstrateHullMesh = (): MeshData => drawnWhole('warship-firstrate', hullStart);
/** A part of it ahead of time (two before the last). */
export const firstrateHullSome = (): void => drawSome('warship-firstrate', hullStart);

/** What holds mast `i`, and falls with it: its shrouds, the stay to the mast before it; the foremost's jibs. In her own frame. */
export function riggingMesh(i: number): MeshData {
  return cached(`warship-firstrate-rigging${i}`, () => {
    const b = new MeshBuilder({ ink: 'warship-firstrate' }), liv = livery(EMPIRE_STYLE.red), hull = shipShape(FIRSTRATE), plan = WARSHIPS.firstrate;
    const mid = (hull.z(0, FIRSTRATE.rail(0)) + hull.z(1, FIRSTRATE.rail(1))) / 2, m = MASTS[i]!;
    b.at(translation(0, 0, -mid), () => {
      if (!i) {
        const bs = spritOf(hull);
        const fore = plan.hits[0]!.at[2] + mid;
        ([[1, 8.6, 0.0], [0.72, 6.9, 0.05], [0.42, 5.4, 0.1]] as const).forEach(([f, y, k], i) => {
          const tack = bs(f), head: Vec3 = [0, y, fore + 0.12], clew: Vec3 = [0, 3.1 + 0.35 * (2 - i), fore + 0.75 + k * 4];
          b.with({ color: liv.rope, ink: 'rigging' }, () => line(b, tack, head, 0.022));
          const low: Vec3 = [0, tack[1] + (head[1] - tack[1]) * 0.12, tack[2] + (head[2] - tack[2]) * 0.12], hi: Vec3 = [0, tack[1] + (head[1] - tack[1]) * 0.88, tack[2] + (head[2] - tack[2]) * 0.88];
          sheet(b, 4, 3, (u, v) => {
            const a: Vec3 = [0, hi[1] + (low[1] - hi[1]) * u, hi[2] + (low[2] - hi[2]) * u];
            return [0, a[1] + (clew[1] - a[1]) * v * 0.98, a[2] + (clew[2] - a[2]) * v * 0.98];
          }, [1, 0, 0], (u, v) => 0.02 + 0.42 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)), (u) => (u % 2 ? liv.emblem : liv.cloth), liv.seam, 'cloth', () => 0.05);
        });
      }
      b.with({ color: liv.rope, ink: 'rigging' }, () => {
        const z = plan.hits[i]!.at[2] + mid;
        shrouds(b, [0, m.top - 0.1, z], (dz) => {
          const t = hull.t(z + dz - 0.35), y = hull.rail(t);
          return [hull.outer(t, y) + 0.03, y, hull.z(t, y)];
        }, i === 3 ? 2 : 4, 0.5, 0.026);
        if (i) line(b, [0, m.top + 0.1, z], [0, i === 1 ? 1.75 : 2.6, plan.hits[i - 1]!.at[2] + mid - 0.1], 0.024);
      });
    });
    return b.build();
  });
}

/** Mast `i` (0 the foremost) with its yards, its sails set and the wings run out beside them, about its own axis. */
export function mastMesh(i: number): MeshData {
  return cached(`warship-firstrate-mast${i}`, () => {
    const b = new MeshBuilder({ ink: `warship-firstrate-mast${i}` }), liv = livery(EMPIRE_STYLE.red), m = MASTS[i]!;
    drawMast(b, mastOf(i), liv.spar, RAMPS.wood[7]!, 'mast');
    const zAt = (y: number): number => m.r + 0.05 - Math.sin(RAKE) * (y - 1.6);
    m.sails.forEach(([y, head, foot, drop, belly], k) => {
      const z = zAt(y), sail = { kind: 'square', mast: 0, at: [0, y, z], head, foot, drop, belly, order: 0 } as SailDef;
      b.at(translation(0, y, z), () => {
        b.with({ color: liv.spar, ink: `yard${k}` }, () => {
          for (const s of [1, -1]) b.at(rotationZ((-s * Math.PI) / 2), () => b.lathe([[0.075 - k * 0.012, 0], [0.035, head / 2 + 0.12], [0, head / 2 + 0.13]], { segments: 6 }));
        });
        // (The two highest are cut from fewer cloths: they are small, and far up.)
        if (k < 2 && i < 3) squareCloth(b, sail, liv);
        else sheet(b, 5, 3, (u, v) => [(u - 0.5) * (head + (foot - head) * v), -0.05 - v * drop * (1 - 0.12 * Math.sin(Math.PI * u) * v ** 3), 0], [0, 0, 1],
          (u, v) => 0.02 + belly * 1.45 * (Math.sin(Math.PI * u) ** 0.85 * (1 - 0.25 * v) + 0.25 * v) * (0.08 + 0.92 * Math.sin(Math.PI * 0.78 * v)), (u) => (u % 2 ? liv.emblem : liv.cloth), liv.seam, 'cloth', (yy) => 0.1 + 0.3 * Math.min(1, Math.max(0, -yy / drop)) ** 2);
      });
      // The wings: a narrow sail run out on a boom beyond each end of the yard.
      if (k >= m.wings) return;
      for (const s of [1, -1]) {
        const x0 = head / 2 + 0.18, w = 0.85 - k * 0.12;
        b.with({ color: liv.spar, ink: `boom${k}` }, () => stick(b, [s * (head / 2 - 0.3), y + 0.07, z], [s * (x0 + w + 0.08), y + 0.07, z], 0.045));
        sheet(b, 2, 3, (u, v) => [s * (x0 + (foot - head) * 0.5 * v + w * u), y - v * drop * 0.9, z], [0, 0, 1], (u, v) => 0.02 + belly * 0.75 * Math.sin(Math.PI * (0.12 + 0.76 * u)) * Math.sin(Math.PI * 0.8 * v), (u) => ((s > 0 ? u : 1 - u) === 0 ? liv.emblem : liv.cloth), liv.seam, 'cloth', (yy) => 0.1 + 0.02 * Math.abs(yy - y));
      }
    });
    if (i === 3) {
      // Her spanker abaft the last mast, from a long gaff down to a boom out over her stern.
      const gaff: Vec3 = [0, 6.1, -1.9], jaw: Vec3 = [0, 5.35, -0.15], tack: Vec3 = [0, 3.75, -0.15], clew: Vec3 = [0, 3.75, -2.15];
      b.with({ color: liv.spar, ink: 'gaff' }, () => {
        stick(b, [0, jaw[1] - 0.03, 0], gaff, 0.07);
        stick(b, [0, tack[1] - 0.05, 0], [0, clew[1] - 0.05, clew[2] - 0.15], 0.07);
      });
      sheet(b, 5, 4, (u, v) => {
        const a: Vec3 = [0, jaw[1] + (gaff[1] - jaw[1]) * u, jaw[2] + (gaff[2] - jaw[2]) * u], c: Vec3 = [0, tack[1], tack[2] + (clew[2] - tack[2]) * u];
        return [0, a[1] + (c[1] - a[1]) * v - 0.04, a[2] + (c[2] - a[2]) * v];
      }, [1, 0, 0], (u, v) => 0.02 + 0.32 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.8)), (u) => (u % 2 ? liv.emblem : liv.cloth), liv.seam, 'cloth', () => 0.08);
    }
    return b.build();
  });
}
