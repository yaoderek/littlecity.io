// The fishing smack: a fat little red boat with her nets out on both sides. Owner: Sea.
//
//   the hull    short, round and full in the bow, red over white, blue below
//   on deck     a fish hold open amidships and full, floats and baskets, a small wheel aft
//   the rig     a rust-brown gaff sail, and two long booms out over the water either side, a net hung from each
//
// From above: a red bean with two arms spread wide, and brown nets at the ends of them.

import { translation } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../../kit';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, wale, type ShipHullSpec } from '../../hull';
import { drawMast, line } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { cask, coil, rudder } from '../bits';
import { boatMast, headsail, mainsail, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 3.7,
  beam: 1.42,
  draft: 0.28,
  widest: 0.5,
  widestY: 0.26,
  transom: 0.66,
  bowPoint: 0.6,
  stemRake: 0.35,
  transomRake: 0.15,
  round: 0.28,
  vee: 0.65,
  tumble: 0.04,
  rail: (t) => 0.42 + 0.3 * t ** 3 + 0.08 * (1 - t) ** 2,
  decks: [{ t0: 0, t1: 0.74, y: 0.24 }, { t0: 0.74, t1: 1, y: 0.44 }],
  skin: 0.05,
  stations: [0, 0.06, 0.14, 0.24, 0.36, 0.48, 0.6, 0.7, 0.74, 0.8, 0.86, 0.91, 0.95, 0.98, 1],
};
const RUST = '#c4694a', NET = '#8a6246', FISH = '#b9cfdc';
/** How far out her booms reach from her middle line. */
export const BOOMS = 2.05;

export const smack: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = boatMast(hull, 0.62, 3.7, 0.07, 0.02);
    const tip: [number, number, number] = [0, spec.rail(1) + 0.16, hull.z(1, 0.7) + 0.5];
    const rig: ShipRig = {
      kind: 'smack',
      spec,
      hull,
      stern: hull.z(0, 0.2) - 0.05,
      bow: hull.z(1, 0.5) + 0.04,
      halfBeam: spec.beam / 2,
      masts: [mast],
      sails: [
        mainsail(mast, 1.0, { up: 1.7, aft: 1.7, top: 0.85, belly: 0.2, roach: 0.06, order: 0 }),
        headsail(tip, mast, 2.9, [0, 0.14, -1.15], 0.14, 1),
      ],
      pennant: { at: onMast(mast, mast.head), length: 0.7 },
      ensign: null,
      gangway: [hull.outer(0.4, 0.42), 0.42, hull.z(0.4, 0.24)],
      lanterns: [],
      oars: null,
      crew: [[0.3, 0.24, hull.z(0.2, 0.24)], [-0.4, 0.24, hull.z(0.5, 0.24)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: RAMPS.roof[1]!, boot: PALETTE.white, hull: PALETTE.red, upper: PALETTE.red, wale: PALETTE.white, rail: RAMPS.wood[2]!, deck: RAMPS.wood[5]!, bulkhead: PALETTE.red, cloth: RUST, seam: '#a3543a', emblem: RUST, spar: RAMPS.wood[7]!, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, { boot: 0.08, wale: [0.27, 0.32], waleOut: 0.02 });
    wale(b, hull, 0.37, 0.41, 0.014, 0.03, 0.95, RAMPS.roof[1]!, 'band');
    rudder(b, hull, -0.24, 0.2);
    const z = (t: number): number => hull.z(t, 0.24);
    // The hold: a coaming round a heap of fish.
    const h0 = z(0.32), h1 = z(0.5);
    b.with({ color: RAMPS.wood[7]!, ink: 'hold' }, () => {
      for (const s of [1, -1]) b.box([s > 0 ? 0.3 : -0.36, 0.24, h0], [s > 0 ? 0.36 : -0.3, 0.4, h1], { skip: ['bottom'] });
      for (const zz of [h0, h1]) b.box([-0.36, 0.24, zz - 0.03], [0.36, 0.4, zz + 0.03], { skip: ['bottom'] });
    });
    b.with({ color: FISH, ink: 'fish' }, () => {
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4, r = 0.05 + 0.2 * Math.sqrt(i / 12);
        b.at(translation(Math.cos(a) * r, 0.36 + (i % 3) * 0.025, (h0 + h1) / 2 + Math.sin(a) * r * 1.1), () => ball(b, 0, 0, 0, i % 2 ? 0.1 : 0.045, 0.035, i % 2 ? 0.045 : 0.1, 6, 4));
      }
    });
    // Baskets and floats, a coil, the wheel aft.
    b.with({ color: RAMPS.wood[2]!, ink: 'baskets' }, () => {
      cask(b, -0.44, 0.24, z(0.24), 0.11, 0.15);
      cask(b, 0.45, 0.24, z(0.56), 0.1, 0.14);
    });
    b.with({ color: PALETTE.yellow, ink: 'floats' }, () => {
      for (const [x, t] of [[0.44, 0.27], [0.47, 0.32], [0.38, 0.3], [-0.47, 0.6]] as const) ball(b, x, 0.29, z(t), 0.06, 0.06, 0.06, 7, 5);
    });
    coil(b, 0.05, 0.44, hull.z(0.84, 0.44), 0.12);
    b.with({ color: RAMPS.wood[7]!, ink: 'helm' }, () => {
      b.boxAt([0, 0.24, z(0.1)], [0.05, 0.28, 0.05]);
      b.at([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0.56, z(0.1) + 0.05, 1], () => b.lathe([[0.14, -0.012], [0.14, 0.012], [0.105, 0.012], [0.105, -0.012]], { segments: 12 }));
    });
    // The booms and the nets hung from them: a bag of mesh, corks along its lip, its foot just over the water.
    const m = rig.masts[0]!, zm = m.z, yb = 0.98;
    b.with({ color: liv.spar, ink: 'booms' }, () => {
      for (const s of [1, -1]) stick(b, [s * 0.06, 0.72, zm], [s * BOOMS, yb, zm - 0.1], 0.055);
      stick(b, [0, spec.rail(1) - 0.02, hull.z(0.9, 0.6)], [0, rig.sails[1]!.at[1], rig.sails[1]!.at[2] + 0.04], 0.06);
    });
    for (const s of [1, -1]) {
      const x0 = s * 1.02, x1 = s * (BOOMS - 0.06), za = zm - 0.08, zb = zm - 1.15;
      b.with({ color: NET, ink: `net${s}` }, () => {
        const nu = 6, nv = 5;
        const p = (i: number, j: number): [number, number, number] => {
          const u = i / nu, v = j / nv;
          return [x0 + (x1 - x0) * (0.08 * v + u * (1 - 0.16 * v)), yb - 0.12 - 0.72 * v ** 0.7 - 0.16 * Math.sin(Math.PI * u) * (0.4 + v), za + (zb - za) * v];
        };
        for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) stick(b, p(i, j), p(i, j + 1), 0.02);
        for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) stick(b, p(i, j), p(i + 1, j), 0.02);
      });
      b.with({ color: PALETTE.red, pattern: PATTERN.none, ink: `corks${s}` }, () => {
        for (let i = 0; i <= 4; i++) ball(b, x0 + ((x1 - x0) * i) / 4, yb - 0.12 - 0.09 * Math.sin((Math.PI * i) / 4), za, 0.05, 0.045, 0.05, 6, 4);
      });
      b.with({ color: liv.rope, ink: 'rigging' }, () => {
        line(b, onMast(m, 3.0), [s * BOOMS, yb, zm - 0.1], 0.016);
        const y = hull.rail(0.5);
        line(b, onMast(m, 3.0), [s * hull.outer(0.5, y), y, hull.z(0.5, y)], 0.016);
      });
    }
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.rope, ink: 'rigging' }, () => line(b, onMast(m, 3.2), rig.sails[1]!.at, 0.016));
  },
  past: { stern: 0.2, bow: 0.05, beam: 0.05 },
  lastUp: ['booms', 'net1', 'net-1', 'corks1', 'corks-1'],
};
