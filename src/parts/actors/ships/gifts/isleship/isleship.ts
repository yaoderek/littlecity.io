// The isle ship (Fighting 31): a tender of the Floating Isles, white and sky blue, low and light. No gun: amidships a great gilt
// winch in a painted cradle, and from it a chain goes up to a little floating isle that travels over her (drawn apart, it flies:
// WINCH_AT). One mast right aft with a striped sail, so nothing stands under the isle.

import type { Vec3 } from '@/core/mat4';
import { compose, rotationZ, translation } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { tube } from '@/parts/ground/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { finishShip } from '../../empire/finish';
import type { Livery } from '../../empire/livery';
import { drawShipHull, shipShape, sidePanel, smooth, type ShipHullSpec } from '../../hull';
import { drawMast, lantern, line, prism, shrouds } from '../../kit';
import { onMast, type ShipRig } from '../../rig';
import { giftMast, type GiftDrawing } from '../define';

const SKY = '#6fb4e0', DEEP = '#3f86bd', WHITE = '#fbf6ea', GOLD = '#e2b04a', IRON = '#5b5760';

const spec: ShipHullSpec = {
  length: 5.0, beam: 1.6, draft: 0.28, widest: 0.52, widestY: 0.24, transom: 0.62, bowPoint: 0.9, stemRake: 0.62, transomRake: 0.3,
  round: 0.3, vee: 0.74, tumble: 0.04,
  rail: (t) => 0.52 + 0.3 * smooth((0.2 - t) / 0.06) + 0.32 * smooth((t - 0.76) / 0.24),
  decks: [{ t0: 0, t1: 0.18, y: 0.7 }, { t0: 0.18, t1: 0.82, y: 0.38 }, { t0: 0.82, t1: 1, y: 0.56 }],
  skin: 0.05,
  stations: [0, 0.04, 0.09, 0.14, 0.18, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.78, 0.82, 0.87, 0.91, 0.95, 0.98, 1],
};
const WINCH_T = 0.55;
/** The winch's drum (its middle, ship's frame): the isle's chain goes up from here. */
export const WINCH_AT: Vec3 = [0, 0.78, shipShape(spec).z(WINCH_T, 0.38)];

function rig(): ShipRig {
  const hull = shipShape(spec), m = giftMast(hull, 0.2, 3.7, 0.075, null, 0.1), sternZ = hull.z(0, spec.rail(0));
  return {
    kind: 'isleship', spec, hull,
    stern: hull.z(0, 0) - 0.05,
    bow: hull.z(1, 0.5) + 0.12,
    halfBeam: spec.beam / 2,
    masts: [m],
    sails: [{ kind: 'lateen', mast: 0, at: onMast(m, 2.75), head: 0, foot: 0, drop: 0, belly: 0.3, yardFore: [0, -1.15, 1.25], yardAft: [0, 1.15, -1.45], order: 0 }],
    pennant: { at: onMast(m, m.head - 0.02), length: 1.4 },
    ensign: { at: [0, spec.rail(0) + 0.5, sternZ - 0.1], length: 0.48 },
    gangway: [hull.outer(0.4, spec.rail(0.4)), spec.rail(0.4), hull.z(0.4, 0.38)],
    lanterns: [[0, spec.rail(1) + 0.3, hull.z(1, spec.rail(1)) - 0.12]],
    oars: null,
    crew: [[0.4, 0.38, WINCH_AT[2] - 0.5], [-0.4, 0.38, WINCH_AT[2] + 0.5], [0, 0.7, hull.z(0.08, 0.7)]],
  };
}

function winch(b: MeshBuilder): void {
  const [, y, z] = WINCH_AT;
  // Two cheeks like a chapel's gable, painted, and a ring of cloud-white steps under them.
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'winch-bed' }, () => b.boxAt([0, 0.37, z], [1.02, 0.08, 1.0], { skip: ['bottom'] }));
  for (const s of [1, -1]) {
    b.with({ color: DEEP, pattern: PATTERN.none, ink: 'winch-cheek' }, () => {
      b.at(translation(s * 0.4, 0, z), () => prism(b, [[-0.42, 0.44], [0.42, 0.44], [0.16, y + 0.16], [-0.16, y + 0.16]], () => 0.05));
    });
    // Its wheel, gilt, with its handles.
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'winch-wheel' }, () => {
      const c: Vec3 = [s * 0.53, y, z];
      const ring: Vec3[] = Array.from({ length: 13 }, (_, i) => [c[0], c[1] + 0.27 * Math.sin((i / 12) * Math.PI * 2), c[2] + 0.27 * Math.cos((i / 12) * Math.PI * 2)]);
      for (let i = 0; i < 12; i++) tube(b, [ring[i]!, ring[i + 1]!], 0.03, { seg: 5 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        tube(b, [c, [c[0], c[1] + 0.36 * Math.sin(a), c[2] + 0.36 * Math.cos(a)]], 0.022, { seg: 5, capEnd: true });
      }
    });
  }
  // The drum, the chain laid on it in turns.
  b.at(compose(translation(0, y, z), rotationZ(Math.PI / 2)), () => {
    b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.none, ink: 'drum' }, () => b.lathe([[0.17, -0.36], [0.17, 0.36]], { segments: 12 }));
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'turns' }, () => {
      for (let i = 0; i < 6; i++) b.lathe([[0.16, -0.27 + i * 0.1], [0.225, -0.23 + i * 0.1], [0.16, -0.19 + i * 0.1]], { segments: 12 });
    });
  });
}

function draw(b: MeshBuilder, r: ShipRig, liv: Livery): void {
  const bands = { boot: 0.06, wale: [0.27, 0.33] as [number, number] };
  const hull = drawShipHull(b, r.spec, liv, { ...bands, waleOut: 0.03 });
  // Round portholes along her side: nothing to run a gun out of.
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'port-rims' }, () => { for (const t of [0.3, 0.42, 0.68]) for (const s of [1, -1]) sidePanel(b, hull, t, 0.17, 0.15, 0.15, s, 0.014); });
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: 'portholes' }, () => { for (const t of [0.3, 0.42, 0.68]) for (const s of [1, -1]) sidePanel(b, hull, t, 0.17, 0.095, 0.095, s, 0.024); });
  b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.24) - 0.2, -0.24], [zs(-0.24), -0.24], [zs(0.8), 0.8], [zs(0.8) - 0.08, 0.8], [zs(0.15) - 0.2, 0.15]], () => 0.035);
  });
  // Her stem curls up into a gilt cloud.
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'scroll' }, () => {
    const z = hull.z(1, 0.84);
    tube(b, [[0, 0.5, hull.z(1, 0.5) - 0.02], [0, 0.86, z + 0.05], [0, 1.08, z + 0.05], [0, 1.16, z - 0.08], [0, 1.07, z - 0.17], [0, 0.99, z - 0.1]], [0.07, 0.065, 0.06, 0.055, 0.05, 0.05], { seg: 7, capEnd: true });
    for (const s of [1, -1]) tube(b, [[s * 0.02, 0.62, hull.z(1, 0.62)], [s * 0.2, 0.7, hull.z(0.95, 0.6)], [s * 0.36, 0.66, hull.z(0.9, 0.6)]], [0.05, 0.04, 0.02], { seg: 6, capEnd: true });
  });
  winch(b);
  // Two bombs in their rack abaft the winch, striped as the one the isle carries.
  for (const s of [1, -1]) {
    const z = hull.z(0.32, 0.38);
    b.with({ color: IRON, pattern: PATTERN.none, ink: `spare${s}` }, () => smoothBall(b, s * 0.26, 0.58, z, 0.18, 0.18, 0.18, 12, 8));
    b.with({ color: PALETTE.red, pattern: PATTERN.none, ink: `spare-cap${s}` }, () => b.at(translation(s * 0.26, 0, z), () => b.lathe([[0.08, 0.74], [0.08, 0.8], [0, 0.8]], { segments: 8 })));
  }
  const m = r.masts[0]!;
  drawMast(b, m, liv.spar, RAMPS.wood[3]!, 'mast0');
  b.with({ color: liv.rope, ink: 'rigging' }, () => {
    shrouds(b, onMast(m, 3.0), (dz) => {
      const t = Math.max(0.03, hull.t(m.z + dz - 0.1)), y = hull.rail(t);
      return [hull.outer(t, y) + 0.03, y, hull.z(t, y)];
    }, 2, 0.25);
    line(b, onMast(m, m.head - 0.1), [0, hull.rail(0) + 0.05, hull.z(0, 0.8)]);
  });
  r.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, 0.08, `lantern${i}`));
  finishShip(b, hull, liv, bands, { anchor: [0.86, 0.3], stern: [0.56, 3, 0.1] });
}

export const isleship: GiftDrawing = {
  rig,
  livery: (her) => ({ ...her, hull: WHITE, upper: SKY, wale: GOLD, rail: WHITE, deck: RAMPS.wood[1]!, bulkhead: WHITE, trim: GOLD, spar: RAMPS.wood[3]!, cloth: WHITE, emblem: SKY, seam: '#a9c4d6', mark: 2, strake: null, band: null }),
  draw,
  past: { stern: 0.17, bow: 0, beam: 0.06 },
  lastUp: ['winch-bed', 'winch-cheek', 'winch-wheel', 'drum', 'turns'],
};
