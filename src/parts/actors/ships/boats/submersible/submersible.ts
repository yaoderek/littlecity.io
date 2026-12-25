// The submersible: a real little submarine, in copper and brass. Owner: Sea.
//
//   the hull    round and riveted, straight along her sides, copper; a cream band at her bow, a red one behind it
//   forward     one great round window, lit, like an eye
//   on top      a deck of boards from end to end, the conning tower standing on it with its lit windows, its open bridge,
//               periscope and air pipe; behind it the great brass hatch her missile leaves by (Fighting 36)
//   astern      a cross of red planes and a brass screw in its ring
//
// From above: a copper cigar with a pale deck, a tower and a big round hatch.

import { rotationX, scaling, translation, type Mat4 } from '@/core/mat4';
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
const COPPER = '#d98a58', DARK = '#a8623f', VERDIGRIS = '#5fa896', BRASS = '#f0c35c', RED = '#d8503f', CREAM = '#f6ead2', INSIDE = '#6d5a52';
/** Y along her keel line: her hull is turned on it, the bow to +Z. */
const ALONG: Mat4 = rotationX(Math.PI / 2);
const AXIS = 0.08;
/** Radius along her, stern to bow. */
const BODY: readonly (readonly [number, number])[] = [[0.07, -1.95], [0.22, -1.7], [0.38, -1.38], [0.49, -1.0], [0.54, -0.5], [0.55, 0], [0.55, 0.85], [0.52, 1.18], [0.45, 1.42], [0.36, 1.6]];
const TOWER = { z: 0.18, r: 0.25, long: 1.5, top: 1.16 } as const;
/** Her deck's top, and the hatch her missile leaves by (src/life/lights/sea/missile/missile.show.ts opens it). */
const DECK = 0.68;
export const MISSILE_HATCH = { z: -0.72, y: DECK, r: 0.24 } as const;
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
      ensign: { at: [0, 1.0, -1.42], length: 0.4 },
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
        // Her plates' joints, standing a little proud; at her bow a cream band and a red one.
        for (const z of [-1.0, -0.5, 0.35]) {
          const r = radius(z);
          b.with({ color: DARK, pattern: PATTERN.none, ink: `joint${z}` }, () => b.lathe([[r, z - 0.025], [r + 0.018, z - 0.025], [r + 0.018, z + 0.025], [r, z + 0.025]], { segments: 18 }));
        }
        for (const [z, w, c] of [[0.98, 0.09, CREAM], [0.8, 0.07, RED]] as const)
          b.with({ color: c, pattern: PATTERN.none, ink: `band${z}` }, () => b.lathe([[radius(z - w), z - w], [radius(z - w) + 0.014, z - w], [radius(z + w) + 0.014, z + w], [radius(z + w), z + w]], { segments: 18 }));
        // The eye: a brass ring, the lit glass swelling out of it.
        b.with({ color: BRASS, pattern: PATTERN.none, ink: 'eye-ring' }, () => b.lathe([[0.4, 1.52], [0.42, 1.62], [0.34, 1.68], [0.3, 1.62]], { segments: 18 }));
        b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'eye' }, () => b.lathe([[0.32, 1.62], [0.27, 1.78], [0.15, 1.88], [0, 1.92]], { segments: 16 }));
      });
    });
    // Her deck, of boards, on a low copper casing, narrowing to its ends.
    const across = (z: number): number => 0.25 * Math.sqrt(Math.max(0.05, 1 - (Math.abs(z + 0.05) / 1.48) ** 4));
    b.with({ color: DARK, pattern: PATTERN.none, ink: 'casing' }, () => prism(b, [[-1.4, 0.36], [1.3, 0.36], [1.22, DECK - 0.03], [-1.32, DECK - 0.03]], (z) => across(z) + 0.02));
    b.with({ color: RAMPS.wood[7]!, pattern: PATTERN.none, ink: 'deck' }, () => prism(b, [[-1.34, DECK - 0.04], [-0.8, DECK - 0.04], [0, DECK - 0.04], [0.7, DECK - 0.04], [1.24, DECK - 0.04], [1.24, DECK], [0.7, DECK], [0, DECK], [-0.8, DECK], [-1.34, DECK]], across));
    // Tail fins in a cross, and the screw.
    b.with({ color: RED, pattern: PATTERN.none, ink: 'fins' }, () => {
      prism(b, [[-1.95, AXIS + 0.02], [-1.3, AXIS + 0.3], [-1.55, AXIS + 0.62], [-2.0, AXIS + 0.7]], () => 0.03);
      for (const s of [1, -1]) {
        flat(b, [[s * 0.1, AXIS + 0.03, -1.4], [s * 0.72, AXIS + 0.03, -1.75], [s * 0.72, AXIS + 0.03, -2.0], [s * 0.05, AXIS + 0.03, -1.9]], [0, 1, 0]);
        flat(b, [[s * 0.1, AXIS - 0.01, -1.4], [s * 0.72, AXIS - 0.01, -1.75], [s * 0.72, AXIS - 0.01, -2.0], [s * 0.05, AXIS - 0.01, -1.9]], [0, -1, 0]);
      }
    });
    b.with({ color: BRASS, pattern: PATTERN.none, ink: 'screw' }, () => {
      ball(b, 0, AXIS, -2.02, 0.07, 0.07, 0.1, 7, 5);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.5;
        stick(b, [0, AXIS, -2.02], [Math.cos(a) * 0.3, AXIS + Math.sin(a) * 0.3, -2.05], 0.07, 0.03);
      }
      b.at(translation(0, AXIS, 0), () => b.at(ALONG, () => b.lathe([[0.33, -2.1], [0.36, -2.1], [0.36, -1.98], [0.33, -1.98]], { segments: 16 })));
    });
    // Portholes along both sides.
    for (const s of [1, -1]) for (const z of [-0.75, -0.25, 0.25]) {
      const y = AXIS + 0.2, x = Math.sqrt(Math.max(0, radius(z) ** 2 - 0.2 ** 2));
      b.with({ color: BRASS, pattern: PATTERN.none, ink: `port${s}${z}` }, () => ball(b, s * (x - 0.02), y, z, 0.06, 0.1, 0.1, 9, 6));
      b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: `port-lit${s}${z}` }, () => ball(b, s * (x + 0.012), y, z, 0.05, 0.066, 0.066, 8, 5));
    }
    // The tower: longer than wide, a brass band, lit windows round its front, its bridge open at the top.
    b.at(translation(0, 0, TOWER.z), () => {
      b.at(scaling(1, 1, TOWER.long), () => {
        b.with({ color: COPPER, pattern: PATTERN.none, ink: 'tower' }, () => b.lathe([[TOWER.r * 1.14, DECK - 0.04], [TOWER.r, DECK + 0.1], [TOWER.r, TOWER.top]], { segments: 18 }));
        b.with({ color: BRASS, pattern: PATTERN.none, ink: 'rim' }, () => b.lathe([[TOWER.r, TOWER.top - 0.05], [TOWER.r * 1.16, TOWER.top - 0.03], [TOWER.r * 1.16, TOWER.top + 0.05], [TOWER.r * 0.86, TOWER.top + 0.05], [TOWER.r * 0.86, TOWER.top - 0.03]], { segments: 18 }));
        b.with({ color: INSIDE, pattern: PATTERN.none, ink: 'bridge' }, () => b.lathe([[TOWER.r * 0.87, TOWER.top - 0.03], [0, TOWER.top - 0.03]], { segments: 18 }));
      });
      for (const a of [-1.9, -0.95, 0, 0.95, 1.9]) {
        const x = Math.sin(a) * TOWER.r, z = Math.cos(a) * TOWER.r * TOWER.long, y = TOWER.top - 0.2;
        b.with({ color: BRASS, pattern: PATTERN.none, ink: `sill${a}` }, () => ball(b, x * 0.97, y, z * 0.97, 0.075, 0.075, 0.075, 8, 5));
        b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: `pane${a}` }, () => ball(b, x * 1.08, y, z * 1.06, 0.052, 0.052, 0.052, 8, 5));
      }
      b.with({ color: BRASS, pattern: PATTERN.none, ink: 'periscope' }, () => {
        stick(b, [0, TOWER.top - 0.03, -0.16], [0, 1.82, -0.16], 0.05);
        b.boxAt([0, 1.79, -0.1], [0.09, 0.09, 0.2]);
      });
      b.with({ color: RED, pattern: PATTERN.none, ink: 'pipe' }, () => {
        stick(b, [0.08, TOWER.top - 0.03, -0.27], [0.08, 1.5, -0.27], 0.045);
        stick(b, [0.08, 1.48, -0.27], [0.08, 1.48, -0.38], 0.06);
      });
    });
    // The missile's hatch: a red ring, the brass lid, its wheel.
    b.at(translation(0, 0, MISSILE_HATCH.z), () => {
      const { y, r } = MISSILE_HATCH;
      b.with({ color: RED, pattern: PATTERN.none, ink: 'hatch-ring' }, () => b.lathe([[r * 1.22, y - 0.06], [r * 1.22, y + 0.04], [r, y + 0.05]], { segments: 18 }));
      b.with({ color: BRASS, pattern: PATTERN.none, ink: 'hatch' }, () => b.lathe([[r, y + 0.03], [r, y + 0.07], [r * 0.6, y + 0.12], [0, y + 0.13]], { segments: 18 }));
      b.with({ color: DARK, pattern: PATTERN.none, ink: 'wheel' }, () => {
        stick(b, [-0.1, y + 0.15, 0], [0.1, y + 0.15, 0], 0.03);
        stick(b, [0, y + 0.15, -0.1], [0, y + 0.15, 0.1], 0.03);
      });
    });
    railing(b, [[0.17, DECK, 0.66], [0.17, DECK, 1.0], [0, DECK, 1.2], [-0.17, DECK, 1.0], [-0.17, DECK, 0.66]], 0.2, BRASS, 'rails');
  },
  past: { stern: 0.12, bow: 0.05, beam: 0.8 },
  lastUp: ['periscope'],
};
