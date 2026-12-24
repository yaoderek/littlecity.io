// The explorer: a stout green ship that goes and looks. Owner: Sea.
//
//   the hull    short, round and high-sided, green over a cream line, a raised deck aft for the chart house
//   on deck     the chart house under its red roof, her own rowing boat across the waist, casks and crates for a long time out
//   the rig     a tall mainmast with a crow's nest, two square tan sails, and a tan sail aft; a great lantern at the bow
//
// From above: green and tan, a red roof aft, a little boat amidships.

import { compose, rotationY, translation } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick } from '../../../boats/hull';
import { finishShip } from '../../empire/finish';
import { drawShipHull, shipShape, smooth, type ShipHullSpec } from '../../hull';
import { drawMast, lantern, line, prism, shipsBoat, shrouds } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { boatMast, headsail, mainsail, type BoatDrawing } from '../define';

const spec: ShipHullSpec = {
  length: 4.9,
  beam: 1.62,
  draft: 0.34,
  widest: 0.48,
  widestY: 0.28,
  transom: 0.64,
  bowPoint: 0.7,
  stemRake: 0.4,
  transomRake: 0.12,
  round: 0.3,
  vee: 0.72,
  tumble: 0.1,
  rail: (t) => 0.6 + 0.36 * smooth((0.31 - t) / 0.05) + 0.26 * smooth((t - 0.8) / 0.06),
  decks: [
    { t0: 0, t1: 0.29, y: 0.78 },
    { t0: 0.29, t1: 0.82, y: 0.42 },
    { t0: 0.82, t1: 1, y: 0.68 },
  ],
  skin: 0.05,
  stations: [0, 0.05, 0.11, 0.18, 0.25, 0.29, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.79, 0.82, 0.86, 0.91, 0.95, 0.98, 1],
};
const GREEN = '#5fa07f', CREAM = RAMPS.wall[5]!, TAN = '#e3a866', TILE = RAMPS.roof[0]!;
const BANDS = { boot: 0.07, wale: [0.3, 0.36] as const, waleOut: 0.028 };
/** The crow's nest: how high on the mainmast. */
const NEST = 3.35;

export const explorer: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const main = boatMast(hull, 0.6, 4.75, 0.08, 0.03);
    const miz = boatMast(hull, 0.24, 3.5, 0.055, 0.06);
    const bowY = spec.rail(1), tip: [number, number, number] = [0, bowY + 0.4, hull.z(1, bowY) + 0.7];
    const rig: ShipRig = {
      kind: 'explorer',
      spec,
      hull,
      stern: hull.z(0, 0) - 0.08,
      bow: hull.z(1, 0.5) + 0.05,
      halfBeam: spec.beam / 2,
      masts: [main, miz],
      sails: [
        { kind: 'square', mast: 0, at: onMast(main, 3.1), head: 1.75, foot: 2.0, drop: 1.75, belly: 0.34, order: 1 },
        { kind: 'square', mast: 0, at: onMast(main, 4.45), head: 1.05, foot: 1.45, drop: 0.86, belly: 0.22, order: 0 },
        mainsail(miz, 1.6, { up: 1.7, aft: 1.35, top: 0.5, belly: 0.16, order: 2 }),
        headsail(tip, main, 3.5, [0, 0.2, -1.35], 0.15, 3),
      ],
      pennant: { at: onMast(main, main.head - 0.02), length: 1.3 },
      ensign: { at: [0, spec.rail(0) + 0.42, hull.z(0, spec.rail(0)) - 0.04], length: 0.45 },
      gangway: [hull.outer(0.5, 0.6), 0.6, hull.z(0.5, 0.42)],
      lanterns: [[0, bowY + 0.3, hull.z(1, bowY) - 0.08], [0.3, spec.rail(0) + 0.2, hull.z(0, spec.rail(0)) + 0.05]],
      oars: null,
      crew: [[0.42, 0.42, hull.z(0.68, 0.42)], [-0.45, 0.42, hull.z(0.36, 0.42)], [0.38, 0.78, hull.z(0.06, 0.78)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: PALETTE.redDark, boot: CREAM, hull: GREEN, upper: GREEN, wale: CREAM, rail: RAMPS.wood[3]!, deck: RAMPS.wood[5]!, bulkhead: CREAM, trim: CREAM, cloth: TAN, seam: '#c48b4e', emblem: CREAM, spar: RAMPS.wood[7]!, strake: null, band: null }),
  draw(b, rig, liv) {
    const hull = drawShipHull(b, rig.spec, liv, BANDS);
    finishShip(b, shipShape(rig.spec), liv, BANDS, { anchor: [0.87, 0.3], stern: [0.6, 3, 0.1] });
    // The rudder.
    b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
      const zs = (y: number): number => hull.z(0, y);
      prism(b, [[zs(-0.28) - 0.24, -0.28], [zs(-0.28), -0.28], [zs(0.6), 0.6], [zs(0.6) - 0.06, 0.6], [zs(0.1) - 0.22, 0.1]], () => 0.03);
    });
    // The chart house: cream boards, a red roof, lit windows on both sides and forward.
    const z0 = hull.z(0.09, 0.78), z1 = hull.z(0.2, 0.78), w = 0.33, y0 = 0.78, e = y0 + 0.4, r = y0 + 0.62;
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'house' }, () => {
      b.box([-w, y0, z0], [w, e, z1], { skip: ['bottom', 'top'] });
      for (const [zz, d] of [[z0, -1], [z1, 1]] as const) flat(b, [[-w, e, zz], [w, e, zz], [0, r, zz]], [0, 0, d]);
    });
    b.with({ color: TILE, pattern: PATTERN.none, ink: 'house-roof' }, () => {
      for (const s of [1, -1]) {
        flat(b, [[0, r + 0.03, z0 - 0.06], [0, r + 0.03, z1 + 0.06], [s * (w + 0.07), e - 0.02, z1 + 0.06], [s * (w + 0.07), e - 0.02, z0 - 0.06]], [s, 1, 0]);
        flat(b, [[0, r, z0 - 0.06], [0, r, z1 + 0.06], [s * (w + 0.07), e - 0.05, z1 + 0.06], [s * (w + 0.07), e - 0.05, z0 - 0.06]], [-s, -1, 0]);
      }
    });
    b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'house-lights' }, () => {
      for (const s of [1, -1]) b.boxAt([s * (w + 0.004), y0 + 0.15, (z0 + z1) / 2], [0.012, 0.14, 0.16]);
    });
    // Her own boat lying in the waist, casks and crates lashed by it.
    b.at(compose(translation(0, 0, hull.z(0.44, 0.42)), rotationY(0)), () => shipsBoat(b, 0.02, 0.42, 0, { topsides: PALETTE.white, strake: TILE, seat: RAMPS.wood[2]! }));
    b.with({ color: RAMPS.wood[4]!, ink: 'casks' }, () => {
      for (const [x, t] of [[0.46, 0.38], [0.46, 0.46], [-0.48, 0.52]] as const) b.at(translation(x, 0.42, hull.z(t, 0.42)), () => b.lathe([[0.085, 0], [0.11, 0.1], [0.085, 0.2], [0, 0.2]], { segments: 9 }));
    });
    b.with({ color: RAMPS.wood[2]!, ink: 'crates' }, () => {
      b.boxAt([-0.47, 0.42, hull.z(0.4, 0.42)], [0.22, 0.2, 0.24], { skip: ['bottom'] });
      b.boxAt([0.34, 0.68, hull.z(0.88, 0.68)], [0.18, 0.15, 0.18], { skip: ['bottom'] });
    });
    // The masts, the crow's nest (a cask with a white band), the bowsprit and the lines.
    const [main, miz] = [rig.masts[0]!, rig.masts[1]!], tip = rig.sails[3]!.at;
    b.with({ color: liv.spar, ink: 'bowsprit' }, () => stick(b, [0, spec.rail(1) - 0.02, hull.z(0.9, 0.85)], [0, tip[1], tip[2] + 0.05], 0.075));
    drawMast(b, main, liv.spar, liv.spar, 'mast0');
    drawMast(b, miz, liv.spar, liv.spar, 'mast1');
    const n = onMast(main, NEST);
    b.at(translation(0, 0, n[2]), () => {
      b.with({ color: RAMPS.wood[2]!, ink: 'nest' }, () => b.lathe([[0.02, NEST - 0.06], [0.17, NEST], [0.21, NEST + 0.28], [0.17, NEST + 0.28], [0.15, NEST + 0.04], [0, NEST + 0.04]], { segments: 12 }));
      b.with({ color: PALETTE.white, ink: 'nest-band' }, () => b.lathe([[0.19, NEST + 0.1], [0.203, NEST + 0.1], [0.216, NEST + 0.19], [0.2, NEST + 0.19]], { segments: 12 }));
    });
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      shrouds(b, onMast(main, NEST - 0.1), (dz) => {
        const t = hull.t(main.z + dz - 0.2), y = hull.rail(t);
        return [hull.outer(t, y) + 0.02, y, hull.z(t, y)];
      }, 3, 0.28);
      shrouds(b, onMast(miz, 2.9), (dz) => {
        const t = hull.t(miz.z + dz - 0.12), y = hull.rail(t);
        return [hull.outer(t, y) + 0.02, y, hull.z(t, y)];
      }, 2, 0.14);
      line(b, onMast(main, main.head - 0.1), tip);
      line(b, onMast(main, main.head - 0.1), onMast(miz, miz.head - 0.05));
    });
    rig.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, i === 0 ? 0.12 : 0.065, `lantern${i}`));
  },
  past: { stern: 0.2, bow: 0.1, beam: 0.06 },
  lastUp: ['nest', 'nest-band'],
};
