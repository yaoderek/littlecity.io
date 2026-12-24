// The submersible: a copper fish with a glass eye, that sails under everything. Owner: Sea.
//
//   the hull    round and riveted, tapering to a tail, copper with a green back where the sea has been at it
//   forward     one great round window, lit, like an eye; a pair of fins under it
//   on top      a little tower with a hatch and a periscope, a brass rail; a cross of tail fins and a screw astern
//
// From above: a copper fish.

import { rotationX, translation, type Mat4 } from '@/core/mat4';
import { PATTERN } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { ball } from '../../../kit';
import { flat, stick } from '../../../boats/hull';
import { shipShape, type ShipHullSpec } from '../../hull';
import { prism } from '../../kit';
import type { ShipRig } from '../../rig';
import { railing } from '../bits';
import { boatMast, type BoatDrawing } from '../define';

/** Her hull by the kit's reckoning (her ribs on the slip, her mooring ropes, her sides): the copper is turned to the same size. */
const spec: ShipHullSpec = {
  length: 3.9,
  beam: 1.1,
  draft: 0.36,
  widest: 0.56,
  widestY: 0.1,
  transom: 0.14,
  bowPoint: 0.5,
  stemRake: 0,
  transomRake: 0,
  round: 0.4,
  vee: 0.45,
  tumble: 0.9,
  rail: () => 0.44,
  decks: [{ t0: 0, t1: 1, y: 0.4 }],
  skin: 0.04,
  stations: [0, 0.08, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.88, 0.95, 1],
};
const COPPER = '#d98a58', DARK = '#a8623f', VERDIGRIS = '#5fa896', BRASS = '#f0c35c';
/** Y along her keel line: her hull is turned on it, the bow to +Z. */
const ALONG: Mat4 = rotationX(Math.PI / 2);
const AXIS = 0.08;
/** Radius along her, stern to bow. */
const BODY: readonly (readonly [number, number])[] = [[0.07, -1.95], [0.2, -1.6], [0.36, -1.15], [0.48, -0.6], [0.54, 0], [0.54, 0.55], [0.5, 1.05], [0.42, 1.42], [0.36, 1.6]];
const TOWER = { z: 0.05, y: 0.56, r: 0.25, top: 1.02 } as const;
const radius = (z: number): number => {
  for (let i = 0; i + 1 < BODY.length; i++) {
    const [r0, a] = BODY[i]!, [r1, c] = BODY[i + 1]!;
    if (z >= a && z <= c) return r0 + ((r1 - r0) * (z - a)) / (c - a);
  }
  return 0;
};

export const submersible: BoatDrawing = {
  rig() {
    const hull = shipShape(spec);
    const mast = { ...boatMast(hull, 0.5, 1.75, 0.03, 0, TOWER.top), z: TOWER.z - 0.1 };
    const rig: ShipRig = {
      kind: 'submersible',
      spec,
      hull,
      stern: -1.98,
      bow: 1.95,
      halfBeam: 0.56,
      masts: [mast],
      sails: [],
      pennant: null,
      ensign: { at: [0, 1.12, TOWER.z - 0.32], length: 0.36 },
      gangway: [0.42, 0.44, 0.3],
      lanterns: [],
      oars: null,
      crew: [[0, TOWER.top - 0.12, TOWER.z]],
    };
    return rig;
  },
  livery: (her) => ({ ...her, bottom: DARK, boot: DARK, hull: COPPER, upper: COPPER, wale: BRASS, rail: BRASS, deck: COPPER, bulkhead: COPPER, cloth: PALETTE.white, emblem: VERDIGRIS, spar: BRASS, strake: null, band: null }),
  draw(b) {
    b.at(translation(0, AXIS, 0), () => {
      b.at(ALONG, () => {
        b.with({ color: COPPER, pattern: PATTERN.none, ink: 'hull' }, () => b.lathe(BODY, { segments: 18 }));
        // Her plates' joints, standing a little proud, with their rivets' line inked.
        for (const z of [-1.15, -0.6, 0.55, 1.05]) {
          const r = radius(z);
          b.with({ color: DARK, pattern: PATTERN.none, ink: `joint${z}` }, () => b.lathe([[r, z - 0.03], [r + 0.018, z - 0.03], [r + 0.018, z + 0.03], [r, z + 0.03]], { segments: 18 }));
        }
        // The eye: a brass ring, the lit glass swelling out of it.
        b.with({ color: BRASS, pattern: PATTERN.none, ink: 'eye-ring' }, () => b.lathe([[0.4, 1.52], [0.42, 1.62], [0.34, 1.68], [0.3, 1.62]], { segments: 18 }));
        b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'eye' }, () => b.lathe([[0.32, 1.62], [0.27, 1.78], [0.15, 1.88], [0, 1.92]], { segments: 16 }));
      });
      // Her back, green with the sea.
      b.with({ color: VERDIGRIS, pattern: PATTERN.none, ink: 'back' }, () => prism(b, [[-1.5, 0.22], [-1.1, 0.38], [-0.5, 0.52], [0.5, 0.56], [1.1, 0.5], [1.1, 0.53], [0.5, 0.62], [-0.5, 0.585], [-1.1, 0.46], [-1.55, 0.3]], (z) => 0.1 + 0.14 * Math.max(0, 1 - (z / 1.6) ** 2)));
    });
    // Tail fins in a cross, and the screw.
    b.with({ color: VERDIGRIS, pattern: PATTERN.none, ink: 'fins' }, () => {
      prism(b, [[-1.95, AXIS + 0.02], [-1.3, AXIS + 0.3], [-1.55, AXIS + 0.62], [-2.0, AXIS + 0.7]], () => 0.03);
      for (const s of [1, -1]) {
        flat(b, [[s * 0.1, AXIS + 0.03, -1.4], [s * 0.72, AXIS + 0.03, -1.75], [s * 0.72, AXIS + 0.03, -2.0], [s * 0.05, AXIS + 0.03, -1.9]], [0, 1, 0]);
        flat(b, [[s * 0.1, AXIS - 0.01, -1.4], [s * 0.72, AXIS - 0.01, -1.75], [s * 0.72, AXIS - 0.01, -2.0], [s * 0.05, AXIS - 0.01, -1.9]], [0, -1, 0]);
        // (Her fore fins, like a fish's.)
        flat(b, [[s * 0.46, AXIS + 0.03, 1.05], [s * 0.92, AXIS + 0.03, 0.72], [s * 0.88, AXIS + 0.03, 0.5], [s * 0.5, AXIS + 0.03, 0.62]], [0, 1, 0]);
        flat(b, [[s * 0.46, AXIS - 0.01, 1.05], [s * 0.92, AXIS - 0.01, 0.72], [s * 0.88, AXIS - 0.01, 0.5], [s * 0.5, AXIS - 0.01, 0.62]], [0, -1, 0]);
      }
    });
    b.with({ color: BRASS, pattern: PATTERN.none, ink: 'screw' }, () => {
      ball(b, 0, AXIS, -2.02, 0.07, 0.07, 0.1, 7, 5);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.5;
        stick(b, [0, AXIS, -2.02], [Math.cos(a) * 0.3, AXIS + Math.sin(a) * 0.3, -2.05], 0.07, 0.03);
      }
    });
    // Portholes along both sides.
    for (const s of [1, -1]) for (const z of [-0.25, 0.3, 0.8]) {
      const y = AXIS + 0.2, x = Math.sqrt(Math.max(0, radius(z) ** 2 - 0.2 ** 2));
      b.with({ color: BRASS, pattern: PATTERN.none, ink: `port${s}${z}` }, () => ball(b, s * (x - 0.02), y, z, 0.06, 0.1, 0.1, 9, 6));
      b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: `port-lit${s}${z}` }, () => ball(b, s * (x + 0.012), y, z, 0.05, 0.066, 0.066, 8, 5));
    }
    // The tower: its hatch, a rail before it, the periscope.
    b.at(translation(0, 0, TOWER.z), () => {
      b.with({ color: COPPER, pattern: PATTERN.none, ink: 'tower' }, () => b.lathe([[TOWER.r * 1.12, TOWER.y], [TOWER.r, TOWER.y + 0.1], [TOWER.r, TOWER.top]], { segments: 14 }));
      b.with({ color: BRASS, pattern: PATTERN.none, ink: 'hatch' }, () => b.lathe([[TOWER.r * 1.14, TOWER.top], [TOWER.r * 1.14, TOWER.top + 0.05], [TOWER.r * 0.7, TOWER.top + 0.12], [0, TOWER.top + 0.14]], { segments: 14 }));
      b.with({ color: BRASS, pattern: PATTERN.none, ink: 'periscope' }, () => {
        stick(b, [0, TOWER.top, -0.15], [0, 1.72, -0.15], 0.05);
        b.boxAt([0, 1.68, -0.09], [0.09, 0.09, 0.2]);
      });
    });
    railing(b, [[0.2, 0.62, 0.42], [0.2, 0.6, 0.85], [0, 0.6, 1.02], [-0.2, 0.6, 0.85], [-0.2, 0.62, 0.42]], 0.2, RAMPS.wood[7]!, 'rails');
  },
  past: { stern: 0.12, bow: 0.05, beam: 0.8 },
  lastUp: ['periscope'],
};
