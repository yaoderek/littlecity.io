// The catamaran: two slim hulls and a net between them. Owner: Sea.
//
//   the hulls   side by side, turquoise, each as thin as a canoe, their bows sharp and high; they draw almost nothing
//   between     two beams across, a net forward to lie on, a planked bridge aft with the helm
//   the rig     a tall mast on the fore beam, a square-headed mainsail in bright stripes, a small jib between the bows
//
// From above there is no mistaking her: two hulls with the sea between them, under a striped sail.

import { compose, translation, type Vec3 } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { stick } from '../../../boats/hull';
import { drawShipHull, shipShape, type ShipHull, type ShipHullSpec } from '../../hull';
import { drawMast, line } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { boatMast, headsail, mainsail, type BoatDrawing } from '../define';

/** From her middle line to each hull's. */
export const TWIN = 0.86;
const spec: ShipHullSpec = {
  length: 4.3,
  beam: 0.46,
  draft: 0.1,
  widest: 0.46,
  widestY: 0.16,
  transom: 0.56,
  bowPoint: 0.95,
  stemRake: 0.5,
  transomRake: 0.25,
  round: 0.4,
  vee: 0.8,
  tumble: 0.02,
  rail: (t) => 0.32 + 0.1 * t * t,
  decks: [{ t0: 0, t1: 1, y: 0.29 }],
  skin: 0.03,
  stations: [0, 0.06, 0.14, 0.24, 0.34, 0.46, 0.58, 0.68, 0.78, 0.86, 0.92, 0.97, 1],
};
const SEA = '#4fa9a4', CORAL = '#ee7f62', SUN = PALETTE.yellow, CREAM = PALETTE.white;
export const CATAMARAN_STRIPES = [CORAL, CREAM, SUN, CREAM, CORAL, SUN, CREAM, CORAL] as const;
const DECK = 0.4;

/** Both hulls as one, for what is laid along her side (nets, guns, bands). */
function both(h: ShipHull): ShipHull {
  return { ...h, outer: (t, y) => TWIN + h.outer(t, y), inner: (t, y) => TWIN + h.inner(t, y) };
}

export const catamaran: BoatDrawing = {
  rig() {
    const one = shipShape(spec);
    const hull = both(one);
    const mast = boatMast(one, 0.63, 5.0, 0.05, 0.05, DECK);
    const tip: Vec3 = [0, 0.46, one.z(0.95, 0.4)];
    const rig: ShipRig = {
      kind: 'catamaran',
      spec,
      hull,
      twin: TWIN,
      stern: one.z(0, 0.3),
      bow: one.z(1, 0.4),
      halfBeam: TWIN + spec.beam / 2,
      masts: [mast],
      sails: [
        mainsail(mast, 0.85, { up: 3.5, aft: 2.2, top: 0.95, belly: 0.17, roach: 0.16, order: 0 }),
        headsail(tip, mast, 3.7, [0, 0.16, -1.05], 0.13, 1),
      ],
      pennant: { at: onMast(mast, mast.head), length: 0.9 },
      ensign: null,
      gangway: [hull.outer(0.4, 0.34), 0.34, one.z(0.4, 0.29)],
      lanterns: [],
      oars: null,
      crew: [[0.2, DECK, one.z(0.28, 0.3)], [-0.35, DECK, one.z(0.4, 0.3)]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: CREAM, boot: CREAM, hull: SEA, upper: SEA, wale: CREAM, rail: CREAM, deck: RAMPS.wood[5]!, bulkhead: SEA, cloth: CORAL, emblem: CREAM, spar: CREAM, strake: null, band: null }),
  draw(b, rig, liv) {
    for (const s of [1, -1]) b.at(translation(s * TWIN, 0, 0), () => drawShipHull(b, rig.spec, liv, { boot: 0.06, wale: [0.2, 0.235], waleOut: 0.012 }));
    const z = (t: number): number => rig.hull.z(t, 0.3);
    const fore = z(0.64), aft = z(0.12), mid = z(0.42), bow = z(0.95);
    // The beams across, and the slim one between the bows.
    b.with({ color: liv.spar, ink: 'beams' }, () => {
      for (const zz of [fore, mid, aft]) b.box([-TWIN - 0.1, 0.3, zz - 0.055], [TWIN + 0.1, DECK - 0.01, zz + 0.055]);
      stick(b, [-TWIN, 0.41, bow], [TWIN, 0.41, bow], 0.045);
    });
    // The bridge aft, planked; its helm and two low seats.
    b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.none, ink: 'bridge' }, () => {
      const n = 6, w = (2 * (TWIN - 0.2)) / n;
      for (let i = 0; i < n; i++) b.box([-TWIN + 0.2 + i * w + 0.012, DECK - 0.03, aft - 0.02], [-TWIN + 0.2 + (i + 1) * w - 0.012, DECK, mid + 0.04]);
    });
    b.with({ color: SUN, ink: 'seats' }, () => {
      for (const s of [1, -1]) b.boxAt([s * 0.42, DECK, aft + 0.26], [0.26, 0.1, 0.42], { skip: ['bottom'] });
    });
    b.with({ color: RAMPS.wood[7]!, ink: 'helm' }, () => {
      b.boxAt([0, DECK, aft + 0.62], [0.05, 0.26, 0.05]);
      b.at(compose(translation(0, DECK + 0.29, aft + 0.58), [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]), () => b.lathe([[0.13, -0.012], [0.13, 0.012], [0.1, 0.012], [0.1, -0.012]], { segments: 12 }));
    });
    // The net between the hulls, forward of the bridge: ropes both ways, the sea seen through.
    b.with({ color: CREAM, ink: 'net' }, () => {
      const x0 = -TWIN + 0.16, x1 = TWIN - 0.16, a = mid + 0.06, c = bow - 0.12;
      for (let i = 0; i <= 7; i++) {
        const x = x0 + ((x1 - x0) * i) / 7;
        b.box([x - 0.011, DECK - 0.045, a], [x + 0.011, DECK - 0.03, c]);
      }
      for (let i = 0; i <= 9; i++) {
        const zz = a + ((c - a) * i) / 9;
        if (Math.abs(zz - fore) > 0.08) b.box([x0, DECK - 0.05, zz - 0.011], [x1, DECK - 0.036, zz + 0.011]);
      }
    });
    // Rudders, one a hull, and the bar that joins their tillers.
    b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
      const r = z(0) - 0.05;
      for (const s of [1, -1]) {
        b.box([s * TWIN - 0.018, -0.12, r - 0.1], [s * TWIN + 0.018, 0.36, r + 0.03]);
        stick(b, [s * TWIN, 0.37, r], [s * TWIN * 0.95, 0.4, aft + 0.02], 0.028);
      }
      stick(b, [-TWIN * 0.95, 0.42, aft + 0.02], [TWIN * 0.95, 0.42, aft + 0.02], 0.024);
    });
    const m = rig.masts[0]!, tip = rig.sails[1]!.at;
    drawMast(b, m, liv.spar, liv.spar, 'mast');
    b.with({ color: liv.rope, ink: 'rigging' }, () => {
      for (const s of [1, -1]) line(b, onMast(m, 3.9), [s * (TWIN + 0.14), 0.34, z(0.52)], 0.014);
      line(b, onMast(m, 4.2), tip, 0.014);
      for (const s of [1, -1]) line(b, tip, [s * TWIN, 0.4, z(1) - 0.05], 0.014);
    });
  },
  past: { stern: 0.17, bow: 0.05, beam: 0.05 },
};
