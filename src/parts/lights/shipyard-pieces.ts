// The things a shipyard of four pieces carries (Sea order 06), drawn once and set by ../../life/lights/ships/yard.system.ts.
// Owner: Sea. Each in its own frame: x across, +Z along (the slip's way out to sea, the quay's run), y up from the
// ground the piece stands on; one cell is one unit.
//
//   ways     two greased rails and their sleepers down the slip, from its head into the water (n cells long)
//   sign     the yard's board on two posts: a hull painted on it
//   sail     a new sail hung out to dry from a pole and a spar beside the loft
//   timber   a stack of squared timber and a few logs by the shed
//   crane    a timber crane on the quay: a post, a jib, a rope and a hook

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { slipTop } from '@/parts/ground/slipway.part';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';
import { drawLog } from './work-yard';

const TIMBER = RAMPS.wood[3]!;
const FRESH = RAMPS.wood[5]!;
/** Her canvas and its seams, as her sail at sea (src/life/lights/sea/meshes.ts). */
const CANVAS = '#e9e2d3';
const SEAM = '#b9b0a2';

/** The ways down a slip `n` cells long (heights in the world: the slip's deck is the dock's). */
export function waysMesh(n: number): MeshData {
  return cached(`lights-yard-ways-${n}`, () => {
    const b = new MeshBuilder();
    const end = n + 1.6;
    const steps = Math.ceil(end / 0.5);
    b.with({ color: RAMPS.wood[7]!, pattern: PATTERN.planks, ink: 'yard-ways' }, () => {
      for (const x of [-0.42, 0.42])
        for (let i = 0; i < steps; i++) {
          const u0 = (i * end) / steps, u1 = ((i + 1) * end) / steps;
          const top = Math.max(slipTop(u0, n), slipTop(u1, n));
          b.box([x - 0.07, top - 0.09, u0], [x + 0.07, top, u1 + 0.01]);
        }
    });
    b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'yard-sleepers' }, () => {
      for (let u = 0.3; u < end; u += 0.7) {
        const top = slipTop(u, n) - 0.08;
        b.box([-0.62, top - 0.05, u - 0.07], [0.62, top, u + 0.07]);
      }
    });
    return b.build();
  });
}

/** The yard's board: two posts, a board facing +Z with a ship on it. */
export function signMesh(): MeshData {
  return cached('lights-yard-sign', () => {
    const b = new MeshBuilder();
    b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'yard-sign-posts' }, () => {
      for (const x of [-0.32, 0.32]) b.box([x - 0.03, 0, -0.03], [x + 0.03, 0.95, 0.03], { skip: ['bottom'] });
    });
    b.with({ color: PALETTE.red, pattern: PATTERN.planks, ink: 'yard-sign-board' }, () => b.box([-0.42, 0.55, -0.025], [0.42, 0.92, 0.025]));
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'yard-sign-ship' }, () => {
      // A hull, a mast and a sail, painted on the board's face.
      b.box([-0.24, 0.63, 0.025], [0.24, 0.66, 0.035]);
      b.box([-0.29, 0.66, 0.025], [0.29, 0.7, 0.035]);
      b.box([-0.012, 0.7, 0.025], [0.012, 0.88, 0.035]);
      b.box([0.03, 0.73, 0.025], [0.16, 0.85, 0.035]);
    });
    return b.build();
  });
}

/**
 * A sail hung out to dry: two poles, a spar between them, and a new square sail bent to it, drawn as her sail at sea
 * is (src/life/lights/sea/meshes.ts `sailMesh`, Sea 06b): the cloth in panels with a belly where the breeze fills it,
 * pencil seams down it, its foot sagging soft between the corners with a hem along it, and her red band.
 */
export function sailMesh(): MeshData {
  return cached('lights-yard-sail-2', () => {
    const b = new MeshBuilder();
    const H = 1.3, W = 0.42, half = W - 0.06, drop = 0.82, rows = 6, cols = 6;
    b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'yard-sail-poles' }, () => {
      for (const x of [-W, W]) b.box([x - 0.03, 0, -0.03], [x + 0.03, H + 0.06, 0.03], { skip: ['bottom'] });
      b.box([-W - 0.05, H, -0.025], [W + 0.05, H + 0.05, 0.025]);
    });
    // u across (0..1), v down from the spar (0..1, the foot sagging a little at its middle); `sheet` lifts a face
    // off the cloth (the back face below it, the seams over each).
    const at = (u: number, v: number, sheet: number): Vec3 => {
      const sag = 1 + 0.07 * Math.sin(u * Math.PI);
      const belly = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.1 + 0.12) * Math.PI) * 0.1;
      // The foot's corners drawn in a touch: the cloth hangs, its edge soft, not a board.
      const pinch = 0.05 * v * v;
      return [(-half + 2 * half * u) * (1 - pinch), H - 0.02 - v * drop * sag, 0.04 + belly + sheet * 0.006];
    };
    b.with({ pattern: PATTERN.none, ink: 'yard-sail-cloth' }, () => {
      for (let j = 0; j < rows; j++) {
        b.setColor(j === 4 ? PALETTE.red : CANVAS);
        for (let i = 0; i < cols; i++) {
          const u0 = i / cols, u1 = (i + 1) / cols, v0 = j / rows, v1 = (j + 1) / rows;
          b.quad(at(u0, v0, 1), at(u0, v1, 1), at(u1, v1, 1), at(u1, v0, 1));
          b.quad(at(u1, v0, -1), at(u1, v1, -1), at(u0, v1, -1), at(u0, v0, -1));
        }
      }
    });
    b.with({ color: SEAM, pattern: PATTERN.none, ink: 'yard-sail-seams' }, () => {
      // Two seams in pencil down the cloth, and the hem along its foot (both faces).
      for (const u of [1 / 3, 2 / 3])
        for (let j = 0; j < rows; j++) {
          const v0 = j / rows, v1 = (j + 1) / rows;
          for (const sheet of [1.6, -1.6]) {
            const a = at(u - 0.008, v0, sheet), c = at(u + 0.008, v1, sheet);
            if (sheet > 0) b.quad(a, [a[0], c[1], c[2]], c, [c[0], a[1], a[2]]);
            else b.quad([c[0], a[1], a[2]], c, [a[0], c[1], c[2]], a);
          }
        }
      for (let i = 0; i < cols * 2; i++) {
        const u0 = i / (cols * 2), u1 = (i + 1) / (cols * 2);
        for (const sheet of [1.6, -1.6]) {
          const a = at(u0, 0.94, sheet), c = at(u1, 0.94, sheet), d = at(u1, 1, sheet), e = at(u0, 1, sheet);
          if (sheet > 0) b.quad(a, e, d, c);
          else b.quad(c, d, e, a);
        }
      }
    });
    return b.build();
  });
}

/** Squared timber in a stack and three logs beside it. */
export function timberMesh(): MeshData {
  return cached('lights-yard-timber', () => {
    const b = new MeshBuilder();
    b.with({ color: FRESH, pattern: PATTERN.planks, ink: 'yard-timber' }, () => {
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 4 - row; i++) {
          const x = -0.42 + i * 0.2 + row * 0.1, y = row * 0.11;
          b.box([x, y, -0.55], [x + 0.17, y + 0.1, 0.55]);
        }
    });
    drawLog(b, 0.45, 0.09, -0.5, 0.5, 0.09);
    drawLog(b, 0.65, 0.09, -0.45, 0.55, 0.09);
    drawLog(b, 0.55, 0.25, -0.48, 0.5, 0.085);
    return b.build();
  });
}

/** A timber crane: a post on a footing, a jib out along +Z, its rope and a hook. */
export function craneMesh(): MeshData {
  return cached('lights-yard-crane', () => {
    const b = new MeshBuilder();
    b.with({ color: TIMBER, pattern: PATTERN.planks, ink: 'yard-crane' }, () => {
      b.box([-0.2, 0, -0.2], [0.2, 0.12, 0.2], { skip: ['bottom'] });
      b.box([-0.06, 0.12, -0.06], [0.06, 1.9, 0.06]);
      b.at(compose(translation(0, 1.45, 0), rotationX(-0.75)), () => b.box([-0.04, 0, -0.04], [0.04, 1.25, 0.04]));
      b.box([-0.045, 1.82, -0.25], [0.045, 1.9, 1.05]);
      b.box([-0.08, 1.2, -0.12], [0.08, 1.36, -0.04]);
    });
    b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'yard-crane-rope' }, () => {
      b.box([-0.008, 1.0, 0.98], [0.008, 1.82, 0.996]);
      b.at(compose(translation(0, 0.96, 0.99), rotationY(0)), () => b.box([-0.03, 0, -0.01], [0.03, 0.05, 0.01]));
    });
    return b.build();
  });
}
