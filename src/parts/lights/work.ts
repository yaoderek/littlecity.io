// The town's work in "The lights went out" (Round A), meshes only: src/life/lights/work places them.
// Owner: Work.
//
//   wanted board   a small board on a post by a shut building's door: Hands wanted (a hand painted on
//                  it, beckoning; the words are the interface's, over it, through t())
//   stall cover    a canvas sheet tied down over a shut stall's counter, the goods under it
//   rim            the gold rim of a heavy ripe bubble: a ring round the card (src/parts/lights/art.ts)
//   seeds          what bursts out of a bursting bubble: a ring of little gold beads round the card
//   log pile       the woodcutter's logs stacked by the landing's fire, one to six
//
// Every mesh is built once and cached (art.ts's cache). Faces +Z unless said.

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stroke } from '@/parts/people/balloon';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached, CARD } from './art';
import { LIGHTS_LOOK as E } from './look';

type P2 = readonly [number, number];

const ell = (cx: number, cy: number, rx: number, ry: number, n = 24): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
};

/** A flat shape facing +Z at depth z (wound either way). */
function flat(b: MeshBuilder, ink: string, colour: string, pts: readonly P2[], z: number): void {
  b.setInk(ink).setColor(colour);
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % pts.length]!;
    area += x0 * y1 - x1 * y0;
  }
  const ccw = area >= 0 ? pts : [...pts].reverse();
  b.polygon(ccw.map(([x, y]): Vec3 => [x, y, z]));
}

/** Board sizes: the board's half width and height, its middle's height over the ground. */
export const WANTED = { hw: 0.19, hh: 0.135, cy: 0.52 } as const;

/**
 * Hands wanted: a whitewashed board on a stake, standing on the ground at the origin, the board facing +Z
 * (and painted the same on the back). A brown hand is painted on it, open and beckoning, with a little
 * red tick of a hammer under it: work to be had here.
 */
export function wantedBoardMesh(): MeshData {
  return cached('wanted-board', () => {
    const b = new MeshBuilder({ ink: 'lights-wanted' });
    const { hw, hh, cy } = WANTED;
    // The stake, and the board on it.
    b.setInk('stake').setColor(RAMPS.wood[3]!).setPattern(PATTERN.planks);
    // It stops under the board (the board is nailed to its top), so it never crosses the picture from behind.
    b.box([-0.018, 0, 0.012], [0.018, cy - hh, 0.048]);
    b.setInk('board').setColor(RAMPS.wood[5]!).setPattern(PATTERN.planks);
    b.box([-hw - 0.012, cy - hh - 0.012, 0.02], [hw + 0.012, cy + hh + 0.012, 0.04]);
    b.setPattern(PATTERN.none);
    for (const side of [1, -1]) {
      const z = side > 0 ? 0.041 : 0.019;
      const face = (fn: () => void): void => {
        if (side > 0) fn();
        else b.at([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0.06, 1], fn);
      };
      face(() => {
        const zz = side > 0 ? z : 0.041;
        flat(b, `paint${side}`, PALETTE.white, [[-hw, cy - hh], [hw, cy - hh], [hw, cy + hh], [-hw, cy + hh]], zz);
        // The hand, big and bold: a palm, four fingers up and spread a little, the thumb out to the side.
        const hx = -0.05, hy = cy - 0.045;
        const ink = PALETTE.redDark;
        flat(b, `palm${side}`, ink, ell(hx, hy, 0.058, 0.05, 18), zz + 0.002);
        for (let i = 0; i < 4; i++) {
          const fx = hx - 0.042 + i * 0.028;
          const lean = (i - 1.5) * 0.008;
          const top = hy + 0.112 - Math.abs(i - 1.5) * 0.014;
          flat(b, `finger${side}${i}`, ink, [[fx - 0.011, hy + 0.02], [fx + 0.011, hy + 0.02], [fx + 0.011 + lean, top], [fx + lean, top + 0.01], [fx - 0.011 + lean, top]], zz + 0.002);
        }
        flat(b, `thumb${side}`, ink, [[hx + 0.04, hy - 0.012], [hx + 0.056, hy + 0.002], [hx + 0.092, hy + 0.04], [hx + 0.08, hy + 0.052], [hx + 0.04, hy + 0.02]], zz + 0.002);
        // A little hammer beside it: work to be had here.
        b.setInk(`hammer${side}`).setColor(PALETTE.ink);
        stroke(b, [[0.1, cy - 0.095], [0.13, cy + 0.04]], 0.016, zz + 0.002);
        flat(b, `head${side}`, PALETTE.ink, [[0.1, cy + 0.035], [0.165, cy + 0.052], [0.158, cy + 0.08], [0.094, cy + 0.062]], zz + 0.002);
      });
    }
    return b.build();
  });
}

/**
 * A canvas sheet thrown over a stall's counter and tied down: in the stall's own frame (+Z toward the
 * customer, +X along the counter, standing on the cell's floor), from the counter top up over the goods,
 * hanging a little down the front. Two ropes across it.
 */
export function stallCoverMesh(halfWidth: number, counter: number): MeshData {
  const w = Math.round(halfWidth * 1000) / 1000;
  return cached(`stall-cover:${w}:${counter}`, () => {
    const b = new MeshBuilder({ ink: 'lights-stall-cover' });
    const x0 = -w + 0.02, x1 = w - 0.02;
    const back = -0.14, front = 0.3, top = counter + 0.25, low = counter - 0.08;
    // Undyed canvas, a shade darker than an awning's white so the two never read as one.
    b.setInk('canvas').setColor('#d8c69c').setPattern(PATTERN.none);
    // A low ridge along the counter: the back and front slopes, the hanging front, and the two ends.
    const ridgeZ = 0.06;
    b.quad([x0, counter + 0.02, back], [x0, top, ridgeZ], [x1, top, ridgeZ], [x1, counter + 0.02, back]);
    b.quad([x1, counter + 0.04, front], [x1, top, ridgeZ], [x0, top, ridgeZ], [x0, counter + 0.04, front]);
    b.quad([x0, low, front + 0.012], [x0, counter + 0.04, front], [x1, counter + 0.04, front], [x1, low, front + 0.012]);
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) {
      const pts: Vec3[] = [[x, counter + 0.02, back], [x, counter + 0.04, front], [x, top, ridgeZ]];
      if (s > 0) b.tri(pts[0]!, pts[2]!, pts[1]!);
      else b.tri(pts[0]!, pts[1]!, pts[2]!);
    }
    // Ropes over it, tied down at the front.
    b.setInk('rope').setColor(RAMPS.wood[7]!);
    for (const x of [x0 + 0.16, x1 - 0.16]) {
      b.box([x - 0.008, counter + 0.02, back - 0.004], [x + 0.008, counter + 0.03, back + 0.004]);
      b.quad([x - 0.008, counter + 0.022, back - 0.002], [x - 0.008, top + 0.004, ridgeZ], [x + 0.008, top + 0.004, ridgeZ], [x + 0.008, counter + 0.022, back - 0.002]);
      b.quad([x + 0.008, counter + 0.042, front + 0.002], [x + 0.008, top + 0.004, ridgeZ], [x - 0.008, top + 0.004, ridgeZ], [x - 0.008, counter + 0.042, front + 0.002]);
      b.box([x - 0.008, low, front + 0.012], [x + 0.008, counter + 0.04, front + 0.02]);
    }
    return b.build();
  });
}

/** The gold rim of a heavy bubble: a ring just outside the card's edge (its tail's tip at the origin, like the card), both faces. */
export function rimMesh(): MeshData {
  return cached('bubble-rim', () => {
    const b = new MeshBuilder({ ink: 'lights-rim' });
    b.setPattern(PATTERN.glow).setInk('rim').setColor(E.gold);
    const { rx, ry, cy } = CARD;
    const ring = ell(0, cy, rx + 0.022, ry + 0.022, 40);
    for (const z of [0.002, -0.002]) stroke(b, [...ring, ring[0]!], 0.026, z);
    b.setPattern(PATTERN.none).setInk('rim-dark').setColor(E.goldDark);
    for (const z of [0.004, -0.004]) stroke(b, [...ell(0, cy, rx + 0.034, ry + 0.034, 40), [rx + 0.034, cy]], 0.006, z);
    return b.build();
  });
}

/** Seeds bursting out of a bursting bubble: eight gold beads in a ring round the card, both faces. */
export function seedsMesh(): MeshData {
  return cached('bubble-seeds', () => {
    const b = new MeshBuilder({ ink: 'lights-seeds' });
    b.setPattern(PATTERN.glow).setInk('seed').setColor(PALETTE.yellow);
    const { rx, ry, cy } = CARD;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const x = Math.cos(a) * (rx + 0.075), y = cy + Math.sin(a) * (ry + 0.07);
      const r = i % 2 ? 0.016 : 0.022;
      for (const z of [0.002, -0.002]) flat(b, `seed${i}${z}`, PALETTE.yellow, ell(x, y, r, r, 10), z);
    }
    return b.build();
  });
}

/**
 * A bubble's pop (Derek: "it's just a bubble": not a puff of smoke): the bubble's outline breaking into eight
 * short ink dashes flying out from where it hung, with three small drops of its white. Three poses on twos:
 * just burst, flying, nearly gone. Centred like the card (its tail's tip at the origin), both faces.
 */
export function popMesh(pose: 0 | 1 | 2): MeshData {
  return cached(`bubble-pop:${pose}`, () => {
    const b = new MeshBuilder({ ink: 'lights-pop' });
    const { rx, ry, cy } = CARD;
    const out = [1.02, 1.3, 1.55][pose]!, len = [0.07, 0.085, 0.04][pose]!, thick = [0.014, 0.011, 0.007][pose]!;
    b.setPattern(PATTERN.none).setInk('pop').setColor(PALETTE.ink);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      const c = Math.cos(a), sn = Math.sin(a);
      const r0x = rx * out, r0y = ry * out;
      const p0: P2 = [c * r0x, cy + sn * r0y];
      const p1: P2 = [c * (r0x + len), cy + sn * (r0y + len)];
      for (const z of [0.003, -0.003]) stroke(b, [p0, p1], thick, z);
    }
    if (pose < 2) {
      const dr = [0.022, 0.014][pose]!;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 1.2;
        const d = [0.55, 1.15][pose]!;
        const x = Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d - (pose ? 0.03 : 0);
        for (const z of [0.002, -0.002]) flat(b, `drop${i}${z}`, PALETTE.white, ell(x, y, dr, dr * 1.25, 10), z);
      }
    }
    return b.build();
  });
}

/** Logs stacked by the fire: `n` (1–6) lengths of trunk lying along X, a bottom row of three, then two, then one. */
export function logPileMesh(n: number): MeshData {
  const k = Math.max(1, Math.min(6, Math.round(n)));
  return cached(`log-pile:${k}`, () => {
    const b = new MeshBuilder({ ink: 'lights-log-pile' });
    const rows: [number, number][] = [[3, 0], [2, 1], [1, 2]];
    let i = 0;
    for (const [count, row] of rows) {
      for (let j = 0; j < count && i < k; j++, i++) {
        const z = (j - (count - 1) / 2) * 0.1;
        const y = 0.045 + row * 0.08;
        // A trunk's length about the lathe's Y axis, laid along X.
        b.at([0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, y, z, 1], () => {
          b.setInk('bark').setColor(PALETTE.trunk).setPattern(PATTERN.bark);
          b.lathe([[0.045, -0.24], [0.045, 0.24]], { segments: 8 });
          // The cut ends, pale wood.
          b.setInk('end').setColor(RAMPS.wood[5]!).setPattern(PATTERN.none);
          b.lathe([[0.045, 0.24], [0, 0.24]], { segments: 8 });
          b.lathe([[0, -0.24], [0.045, -0.24]], { segments: 8 });
        });
      }
    }
    return b.build();
  });
}


/**
 * The woodcutter's axe, the size of the town's people (a person is about 0.5 tall): its hands at the
 * origin, the hickory haft up +Y, the iron head at its top facing +Z.
 */
export function axeMesh(): MeshData {
  return cached('wood-axe', () => {
    const b = new MeshBuilder({ ink: 'lights-axe' });
    b.setInk('haft').setColor(RAMPS.wood[5]!).setPattern(PATTERN.none);
    b.box([-0.008, -0.02, -0.008], [0.008, 0.2, 0.008]);
    b.setInk('head').setColor('#8f939e').setPattern(PATTERN.none);
    b.box([-0.007, 0.16, -0.012], [0.007, 0.205, 0.05]);
    b.setInk('edge').setColor('#d9dce3');
    b.box([-0.006, 0.152, 0.044], [0.006, 0.212, 0.056]);
    return b.build();
  });
}
