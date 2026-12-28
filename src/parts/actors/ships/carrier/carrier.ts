// (Look 10, for Fighting 48) Her aircraft carrier: the biggest ship she can build. Her own ships' hand and paint
// (../empire/livery.ts): blue topsides under a cream strake, a red bottom, a wooden wale, a gilt lion at the stem; over it a
// long planked deck on cream arches, bare from end to end. Everything that stands up is on its starboard edge: a cream house
// with a blue roof and lit windows, a buff funnel with her red band, her mast and flags, and on the house a small lighthouse:
// she carries her own light. Under the deck the hangar, its doors open aft and lit. Numbers: ./plan.ts. Owner: Look.

import { compose, rotationX, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { ball } from '@/parts/monuments/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick } from '../../boats/hull';
import { livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { drawShipHull, shipShape, type ShipHullSpec } from '../hull';
import { BUFF, cowl, handRail, plateHouse } from '../ironclad';
import { figurehead, line, prism, shipsBoat } from '../kit';
import { cut } from '../warships/iron';
import { CARRIER as C } from './plan';

const L = livery(EMPIRE_STYLE.hers), CREAM = RAMPS.wall[5]!, BLUE = RAMPS.roof[1]!, RED = PALETTE.red, WOOD = RAMPS.wood, WARM = '#ffd98a', DARK = '#4b4044', BRASS = '#d9a441';
const rail = (t: number): number => 1.2 + 0.55 * Math.max(0, (t - 0.55) / 0.45) ** 2.2 + 0.12 * Math.max(0, (0.3 - t) / 0.3) ** 2;
export const SPEC: ShipHullSpec = {
  length: C.long, beam: C.beam, draft: 0.85, widest: 0.46, widestY: 1, transom: 0.62, bowPoint: 0.95, stemRake: 0.85, transomRake: 0.1,
  round: 0.2, vee: 0.95, tumble: 0, rail, decks: [], skin: 0.09, stations: [0, 0.03, 0.08, 0.15, 0.24, 0.34, 0.44, 0.54, 0.63, 0.71, 0.78, 0.84, 0.89, 0.93, 0.97, 1],
};
const HULL = shipShape(SPEC);
export const MID = (HULL.z(0, rail(0)) + HULL.z(1, rail(1))) / 2;
/** Her side: half her breadth at `z` along her, at height y. */
const sideAt = (z: number, y: number): number => HULL.outer(Math.min(1, Math.max(0, HULL.t(z + MID))), y);

/** Her deck's outline, its breadth drawn in at the bow and a little at the stern. */
const D = C.deck;
const EDGE: readonly [number, number][] = [
  [D.half - 0.6, D.z0], [D.half, D.z0 + 0.7], [D.half, D.z1 - 4], [D.half - 0.35, D.z1 - 1.6], [D.half - 1, D.z1 - 0.3], [D.half - 1.5, D.z1],
  [1.5 - D.half, D.z1], [1 - D.half, D.z1 - 0.3], [0.35 - D.half, D.z1 - 1.6], [-D.half, D.z1 - 4], [-D.half, D.z0 + 0.7], [0.6 - D.half, D.z0],
];
/** Half her deck's breadth at z. */
const halfAt = (z: number): number => {
  for (let i = 0; i < 5; i++) {
    const [x0, a] = EDGE[i]!, [x1, c] = EDGE[i + 1]!;
    if (z >= a && z <= c) return x0 + ((x1 - x0) * (z - a)) / (c - a || 1);
  }
  return D.half;
};
/** A flat strip on her deck, `up` over it (paint: no pen line round it). */
function paint(b: MeshBuilder, x0: number, x1: number, z0: number, z1: number, up: number): void {
  flat(b, [[x0, D.y + up, z0], [x1, D.y + up, z0], [x1, D.y + up, z1], [x0, D.y + up, z1]], [0, 1, 0]);
}

function hull(b: MeshBuilder): void {
  b.at(translation(0, 0, -MID), () => {
    drawShipHull(b, SPEC, { ...L, deck: WOOD[5]! }, { boot: 0.16, wale: [0.72, 0.82], waleOut: 0.06, flush: true });
    // Two rows of lit scuttles in brass.
    for (const [y, t0, t1, n] of [[0.45, 0.1, 0.88, 17], [1.02, 0.2, 0.84, 14]] as const) for (let i = 0; i < n; i++) {
      const t = t0 + ((t1 - t0) * i) / (n - 1);
      for (const s of [1, -1]) {
        const disc = (r: number, out: number): Vec3[] => Array.from({ length: 6 }, (_, j): Vec3 => {
          const a = (j / 6) * Math.PI * 2, yy = y + Math.sin(a) * r;
          return [s * (HULL.outer(t, yy) + out), yy, HULL.z(t, y) + Math.cos(a) * r];
        });
        b.with({ color: BRASS, ink: 'hull', pattern: PATTERN.none }, () => flat(b, disc(0.095, 0.012), [s, 0, 0]));
        b.with({ color: WARM, ink: 'hull', pattern: PATTERN.glow }, () => flat(b, disc(0.058, 0.024), [s, 0, 0]));
      }
    }
    // Under her stern, for the day it comes up out of the sea: two brass screws on their shafts, the rudder between them.
    const zs = HULL.z(0, -0.3);
    for (const s of [1, -1]) {
      b.with({ color: DARK, ink: 'shafts' }, () => stick(b, [s * 0.62, -0.42, zs + 2.4], [s * 0.62, -0.42, zs + 0.3], 0.13));
      b.with({ color: BRASS, ink: 'screws' }, () => {
        b.at(compose(translation(s * 0.62, -0.42, zs + 0.34), rotationX(-Math.PI / 2)), () => b.lathe([[0.13, 0], [0.1, 0.16], [0, 0.22]], { segments: 6 }));
        for (let i = 0; i < 4; i++) {
          const a = i * (Math.PI / 2) + 0.4, u = Math.cos(a), v = Math.sin(a), at = (r: number, w: number, d: number): Vec3 => [s * 0.62 + u * r - v * w, -0.42 + v * r + u * w, zs + 0.24 + d];
          // (Its two faces a blade's thickness apart.)
          for (const f of [1, -1]) flat(b, [at(0.08, -0.05, f * 0.01), at(0.34, -0.17, -0.05 + f * 0.01), at(0.48, 0, f * 0.01), at(0.34, 0.17, 0.05 + f * 0.01), at(0.08, 0.05, f * 0.01)], [0, 0, f]);
        }
      });
    }
    b.with({ color: L.bottom, ink: 'rudder' }, () => prism(b, [[zs - 0.3, -0.85], [zs + 0.32, -0.85], [zs + 0.32, 0.1], [zs - 0.22, 0.1]], () => 0.06));
    const y1 = rail(1), z1 = HULL.z(1, y1);
    b.at(compose(translation(0, y1 - 0.16, z1 + 0.1), scaling(2.4, 2.4, 2.4)), () => figurehead(b, 0, [0, 0, 0], 'lion'));
  });
}

/** What carries her deck: the hangar's walls, lit, and an arch out from the side at every frame. */
function hangar(b: MeshBuilder): void {
  const w = 1.42, z0 = -10.2, z1 = 7.6, y0 = 1.1, y1 = D.y - 0.14;
  b.with({ color: CREAM, ink: 'hangar' }, () => {
    for (const s of [1, -1]) flat(b, [[s * w, y0, z0], [s * w, y0, z1], [s * w, y1, z1], [s * w, y1, z0]], [s, 0, 0]);
    flat(b, [[-w, y0, z1], [w, y0, z1], [w, y1, z1], [-w, y1, z1]], [0, 0, 1]);
  });
  // Its doors open aft: a dark mouth, warm within.
  b.with({ color: DARK, ink: 'mouth', pattern: PATTERN.none }, () => flat(b, [[-w, y0, z0], [w, y0, z0], [w, y1, z0], [-w, y1, z0]], [0, 0, -1]));
  b.with({ color: '#e9a55a', ink: 'mouth', pattern: PATTERN.glow }, () => flat(b, [[-w * 0.82, y0, z0 - 0.02], [w * 0.82, y0, z0 - 0.02], [w * 0.7, y1 - 0.12, z0 - 0.02], [-w * 0.7, y1 - 0.12, z0 - 0.02]], [0, 0, -1]));
  for (const s of [1, -1]) {
    b.with({ color: WARM, ink: 'hangar', pattern: PATTERN.glow }, () => {
      for (let i = 0; i < 11; i++) {
        const z = z0 + 0.95 + i * 1.6, x = s * (w + 0.015);
        flat(b, [[x, y0 + 0.36, z - 0.2], [x, y0 + 0.36, z + 0.2], [x, y0 + 0.6, z + 0.2], [x, y0 + 0.6, z - 0.2]], [s, 0, 0]);
      }
    });
    // Arches: a flat cream knee from her rail out to the deck's edge.
    b.with({ color: CREAM, ink: 'knees' }, () => {
      for (let i = 0; i < 12; i++) {
        const z = z0 + 0.15 + i * 1.6, t = HULL.t(z + MID), foot = rail(t), x0 = sideAt(z, foot) - 0.05, x1 = halfAt(z) - 0.1, e = 0.09;
        const pts: [number, number][] = [[x0, foot - 0.02], [x0 + 0.05, foot + 0.3], [x0 + (x1 - x0) * 0.55, D.y - 0.26], [x1, D.y - 0.16], [x0 - 0.34, D.y - 0.16], [x0 - 0.22, foot - 0.02]];
        for (const f of [1, -1]) flat(b, pts.map(([x, y]): Vec3 => [s * x, y, z + f * e]), [0, 0, f]);
        for (let k = 0; k < 3; k++) {
          const [p, q] = [pts[k]!, pts[k + 1]!];
          flat(b, [[s * p[0], p[1], z - e], [s * q[0], q[1], z - e], [s * q[0], q[1], z + e], [s * p[0], p[1], z + e]], [s, -0.6, 0]);
        }
      }
    });
  }
  // Her boats, under the deck's overhang where there is room for them.
  for (const z of [-3.8, 1, 5.7]) for (const s of [1, -1]) shipsBoat(b, s * 1.72, rail(0.5) - 0.06, z, { topsides: CREAM, strake: RED, seat: WOOD[5]! });
}

function deck(b: MeshBuilder): void {
  b.with({ color: CREAM, ink: 'deck-edge' }, () => b.extrude(EDGE, D.y - 0.16, D.y - 0.01, { cap: 'bottom' }));
  b.with({ color: WOOD[4]!, ink: 'flight-deck' }, () => flat(b, EDGE.map(([x, z]): Vec3 => [x, D.y, z]), [0, 1, 0]));
  // Planks: long boards in three warm woods, their ends broken.
  const tones = [WOOD[4]!, WOOD[5]!, mixColor(WOOD[4]!, WOOD[5]!, 0.5), mixColor(WOOD[4]!, CREAM, 0.16)];
  const wide = 0.36, n = Math.floor((D.half * 2 - 0.3) / wide);
  for (let i = 0; i < n; i++) {
    const x0 = -(n * wide) / 2 + i * wide, x1 = x0 + wide - 0.028, far = Math.max(Math.abs(x0), Math.abs(x1));
    let z = D.z0 + 0.2, k = 0;
    while (halfAt(z) - 0.12 < far && z < 0) z += 0.1;
    let end = D.z1 - 0.2;
    while (halfAt(end) - 0.12 < far && end > 0) end -= 0.1;
    while (z < end - 0.2) {
      const to = Math.min(end, z + 3.1 + ((i * 7 + k * 5) % 5) * 0.55);
      b.with({ color: tones[(i * 5 + k * 3) % 4]!, ink: 'flight-deck', pattern: PATTERN.none }, () => paint(b, x0, x1, z, to - 0.03, 0.006));
      z = to;
      k++;
    }
  }
  // Her paint: the strip's two cream lines, dashes down its middle, red and cream across each end; her star amidships.
  const S = C.strip, mid = (S.x0 + S.x1) / 2;
  b.with({ color: CREAM, ink: 'flight-deck', pattern: PATTERN.none }, () => {
    for (const x of [S.x0, S.x1]) paint(b, x - 0.05, x + 0.05, -10.4, 7.2, 0.014);
    for (let z = -9.9; z < 9.4; z += 1.5) if (Math.abs(z + 0.45 - C.lift.at[2]) > 2) paint(b, mid - 0.055, mid + 0.055, z, z + 0.85, 0.014);
  });
  for (let i = 0; i < 8; i++) b.with({ color: i % 2 ? CREAM : RED, ink: 'flight-deck', pattern: PATTERN.none }, () => {
    const u = S.x0 + ((S.x1 - S.x0) * i) / 8, v = S.x0 + ((S.x1 - S.x0) * (i + 1)) / 8;
    paint(b, u, v, -10.95, -10.55, 0.014);
  });
  // The lift: a square of paler boards in a red line, her star on it.
  const { at, l, w } = C.lift;
  b.with({ color: RED, ink: 'flight-deck', pattern: PATTERN.none }, () => paint(b, at[0] - w, at[0] + w, at[2] - l, at[2] + l, 0.012));
  b.with({ color: mixColor(WOOD[4]!, CREAM, 0.3), ink: 'lift' }, () => paint(b, at[0] - w + 0.07, at[0] + w - 0.07, at[2] - l + 0.07, at[2] + l - 0.07, 0.018));
  const disc = (r: number, up: number): Vec3[] => Array.from({ length: 24 }, (_, j): Vec3 => [at[0] + Math.cos((j / 12) * Math.PI) * r, D.y + up, at[2] + Math.sin((j / 12) * Math.PI) * r]);
  b.with({ color: BLUE, ink: 'lift', pattern: PATTERN.none }, () => flat(b, disc(0.92, 0.024), [0, 1, 0]));
  b.with({ color: CREAM, ink: 'lift', pattern: PATTERN.none }, () => flat(b, Array.from({ length: 10 }, (_, j): Vec3 => {
    const a = (j / 10) * Math.PI * 2, r = j % 2 ? 0.33 : 0.8;
    return [at[0] + Math.sin(a) * r, D.y + 0.03, at[2] + Math.cos(a) * r];
  }), [0, 1, 0]));
  // The ropes that stop her planes, on their little posts.
  for (const z of C.ropes) {
    b.with({ color: L.rope, ink: 'ropes' }, () => line(b, [S.x0 - 0.1, D.y + 0.07, z], [S.x1 + 0.1, D.y + 0.07, z], 0.03));
    b.with({ color: RED, ink: 'rope-posts' }, () => {
      for (const x of [S.x0 - 0.12, S.x1 + 0.12]) b.boxAt([x, D.y, z], [0.12, 0.16, 0.12], { skip: ['bottom'] });
    });
  }
  // Lamps let into the boards down both sides of the strip, a red one at each corner of its ends.
  for (const x of [S.x0, S.x1]) for (let i = 0; i < 15; i++) {
    const z = -10.2 + i * 1.24, end = i === 0 || i === 14;
    b.with({ color: end ? '#ff5a3c' : WARM, ink: 'flight-deck', pattern: PATTERN.glow }, () => flat(b, Array.from({ length: 8 }, (_, j): Vec3 => [x + Math.cos((j / 4) * Math.PI) * 0.15, D.y + 0.022, z + Math.sin((j / 4) * Math.PI) * 0.15]), [0, 1, 0]));
  }
  // Lamps all along both edges.
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    const z = -10.2 + i * 2.4, x = s * (halfAt(z) - 0.09);
    if (s < 0 && z > -2.5 && z < 2.8) continue;
    b.with({ color: DARK, ink: 'lamps' }, () => b.boxAt([x, D.y, z], [0.07, 0.1, 0.07], { skip: ['bottom'] }));
    b.with({ color: WARM, ink: 'lamps-lit', pattern: PATTERN.glow }, () => ball(b, x, D.y + 0.18, z, 0.12, 0.12, 6));
  }
}

/** A row of lit panes round a house's front, back and sides. */
function panes(b: MeshBuilder, x: number, z: number, w: number, l: number, y: number, h: number, ink: string): void {
  const row = (p: Vec3, q: Vec3, n: Vec3, count: number): void => {
    const at = (f: number, dy: number, o: number): Vec3 => [p[0] + (q[0] - p[0]) * f + n[0] * o, y + dy, p[2] + (q[2] - p[2]) * f + n[2] * o];
    b.with({ color: DARK, ink, pattern: PATTERN.none }, () => flat(b, [at(0, -h * 0.7, 0.012), at(1, -h * 0.7, 0.012), at(1, h * 0.7, 0.012), at(0, h * 0.7, 0.012)], n));
    b.with({ color: WARM, ink, pattern: PATTERN.glow }, () => {
      for (let i = 0; i < count; i++) flat(b, [at((i + 0.14) / count, -h / 2, 0.024), at((i + 0.86) / count, -h / 2, 0.024), at((i + 0.86) / count, h / 2, 0.024), at((i + 0.14) / count, h / 2, 0.024)], n);
    });
  };
  const c = Math.min(w, l) * 0.3;
  for (const s of [1, -1]) {
    row([x - (w - c) * 0.95, 0, z + s * l], [x + (w - c) * 0.95, 0, z + s * l], [0, 0, s], Math.max(2, Math.round((w - c) / 0.14)));
    row([x + s * w, 0, z - (l - c) * 0.95], [x + s * w, 0, z + (l - c) * 0.95], [s, 0, 0], Math.max(2, Math.round((l - c) / 0.17)));
  }
}

/** All that stands on her starboard edge. */
function island(b: MeshBuilder): void {
  const x = C.light[0], y = D.y, box = (z: number, l: number, w: number, y0: number, y1: number, ink: string, roof: string = BLUE): void => {
    const plan = cut(0, l, w, w * 0.32).map(([px, pz]): [number, number] => [px + x, pz + z]);
    plateHouse(b, plan, plan, y0, y1, CREAM, roof, ink);
  };
  const eaves = (z: number, l: number, w: number, y0: number, ink: string): void => {
    b.with({ color: BLUE, ink }, () => b.extrude(cut(z, l, w, w * 0.32).map(([px, pz]): [number, number] => [px + x, pz]), y0, y0 + 0.09));
  };
  // (No wider inboard than x -1.45: a glider's wing passes at -1.43 on its run, level with the house's eaves.)
  // The long house, a blue skirt and a red door; the bridge on it with its gallery; the lamp room over all.
  b.with({ color: BLUE, ink: 'skirt' }, () => b.extrude(cut(0, 2.3, 0.5, 0.16).map(([px, pz]): [number, number] => [px + x, pz]), y, y + 0.22, { cap: 'none' }));
  box(0, 2.27, 0.47, y, y + 1.1, 'house');
  panes(b, x, 0, 0.47, 2.27, y + 0.68, 0.24, 'house');
  eaves(0, 2.42, 0.57, y + 1.1, 'house-eaves');
  box(0.75, 1, 0.45, y + 1.19, y + 2.15, 'bridge');
  panes(b, x, 0.75, 0.45, 1, y + 1.78, 0.32, 'bridge');
  eaves(0.75, 1.22, 0.58, y + 2.15, 'bridge-eaves');
  const ring = cut(0.75, 1.16, 0.53, 0.18).map(([px, pz]): Vec3 => [px + x, y + 2.24, pz]);
  handRail(b, ring, 0.24, RED, 'gallery', true);
  // Her light: a little white lighthouse with a red band, its lamp under a red cap.
  b.at(translation(x, y + 2.24, 0.75), () => {
    b.with({ color: CREAM, ink: 'tower' }, () => b.lathe([[0.4, 0], [0.3, 1.15]], { segments: 12 }));
    b.with({ color: RED, ink: 'tower-band' }, () => b.lathe([[0.372, 0.42], [0.342, 0.78]], { segments: 12 }));
    b.with({ color: DARK, ink: 'tower-sill' }, () => b.lathe([[0.3, 1.12], [0.43, 1.16], [0.43, 1.22], [0, 1.22]], { segments: 12 }));
    b.with({ color: WARM, ink: 'tower-lamp', pattern: PATTERN.glow }, () => b.lathe([[0.25, 1.22], [0.25, 1.66]], { segments: 10 }));
    b.with({ color: DARK, ink: 'tower-bars' }, () => {
      for (let i = 0; i < 5; i++) stick(b, [Math.cos(i * 1.257) * 0.27, 1.22, Math.sin(i * 1.257) * 0.27], [Math.cos(i * 1.257) * 0.27, 1.68, Math.sin(i * 1.257) * 0.27], 0.03);
    });
    b.with({ color: RED, ink: 'tower-cap' }, () => b.lathe([[0.4, 1.66], [0.36, 1.74], [0.1, 2.02], [0, 2.04]], { segments: 12 }));
    b.with({ color: BRASS, ink: 'tower-knob' }, () => ball(b, 0, 2.08, 0, 0.07, 0.07, 6));
  });
  // The funnel, raked, her red round it.
  b.at(compose(translation(x, y + 1.15, -1.35), rotationX(-0.1)), () => {
    const h = 2.15, r = 0.42;
    b.with({ color: BLUE, ink: 'funnel-foot' }, () => b.lathe([[r * 1.25, 0], [r * 1.2, 0.18], [r, 0.26]], { segments: 14 }));
    b.with({ color: BUFF, ink: 'funnel' }, () => b.lathe([[r, 0.24], [r, h * 0.84]], { segments: 14 }));
    b.with({ color: RED, ink: 'funnel-band' }, () => b.lathe([[r + 0.012, h * 0.5], [r + 0.012, h * 0.7]], { segments: 14 }));
    b.with({ color: DARK, ink: 'funnel-top' }, () => b.lathe([[r, h * 0.84], [r * 1.14, h * 0.96], [r * 1.14, h], [r * 0.88, h], [r * 0.85, h - 0.1], [0, h - 0.1]], { segments: 14 }));
  });
  cowl(b, x + 0.2, y + 1.19, -0.55, 0.42, 'cowl-a', 0.5);
  cowl(b, x - 0.22, y + 1.19, -0.55, 0.42, 'cowl-b', -0.5);
  // Her mast abaft the bridge, on three legs; a yard for her signal flags.
  const mz = -0.42, foot = y + 1.19;
  b.with({ color: WOOD[5]!, ink: 'mast' }, () => {
    stick(b, [x, foot, mz], [x, C.top, mz], 0.085);
    for (const s of [1, -1]) stick(b, [x + s * 0.4, foot, mz - 0.35], [x, foot + 2.7, mz], 0.055);
    stick(b, [x - 0.85, C.top - 1.2, mz], [x + 0.85, C.top - 1.2, mz], 0.05);
  });
  b.with({ color: '#ff5a3c', ink: 'mast-lamp', pattern: PATTERN.glow }, () => ball(b, x, C.top + 0.06, mz, 0.08, 0.08, 6));
  b.with({ color: L.rope, ink: 'stays' }, () => {
    line(b, [x, C.top - 0.1, mz], [x, D.y + 0.05, -5.4], 0.02);
    line(b, [x, C.top - 0.1, mz], [x, D.y + 0.05, 5], 0.02);
  });
  // Signal flags up the after stay, her colours.
  const flags = [RED, CREAM, BLUE, PALETTE.yellow, RED, BLUE, CREAM];
  flags.forEach((color, i) => {
    const f = 0.16 + i * 0.115, fy = C.top - 0.1 - (C.top - D.y - 0.15) * f, fz = mz + (-5.4 - mz) * f;
    b.with({ color, ink: `signal${i}` }, () => { for (const s of [1, -1]) flat(b, [[x + s * 0.004, fy, fz], [x + s * 0.004, fy + 0.2, fz + 0.18], [x + s * 0.004, fy - 0.28, fz + 0.26], [x + s * 0.004, fy - 0.46, fz + 0.08]], [s, 0, 0]); });
  });
}

/** Where a blimp is made fast: a lattice mast at the stern, a brass cup at its head; and the windsock forward. */
function mooring(b: MeshBuilder): void {
  const [x, top, z] = C.mooring, y = D.y, legs = [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const, at = (i: number, f: number): Vec3 => {
    const w = 0.34 - 0.24 * f, [sx, sz] = legs[i % 4]!;
    return [x + sx * w, y + (top - 0.3 - y) * f, z + sz * w];
  };
  b.with({ color: RED, ink: 'mooring' }, () => {
    for (let i = 0; i < 4; i++) stick(b, at(i, 0), at(i, 1), 0.1);
  });
  b.with({ color: CREAM, ink: 'mooring-ties' }, () => {
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) stick(b, at(i + (k % 2), k / 4), at(i + ((k + 1) % 2), (k + 1) / 4), 0.055);
  });
  b.with({ color: BRASS, ink: 'mooring-cup' }, () => b.at(translation(x, top - 0.3, z), () => b.lathe([[0.18, 0], [0.18, 0.08], [0.07, 0.12], [0.07, 0.2], [0.2, 0.36], [0.14, 0.36], [0, 0.22]], { segments: 10 })));
  const sx = -halfAt(8.6) + 0.14, sy = D.y + 1.35;
  b.with({ color: CREAM, ink: 'sock-post' }, () => stick(b, [sx, D.y, 8.6], [sx, sy + 0.1, 8.6], 0.05));
  for (let i = 0; i < 4; i++) b.with({ color: i % 2 ? CREAM : RED, ink: 'sock' }, () => b.at(compose(translation(sx, sy, 8.6 - i * 0.24), rotationX(-Math.PI / 2 - 0.12)), () => b.lathe([[0.17 - i * 0.022, 0], [0.148 - i * 0.022, 0.24]], { segments: 8 })));
}

/** Her, whole, but for her planes and her flags, into `b`. */
export function drawCarrier(b: MeshBuilder): void {
  hull(b);
  hangar(b);
  deck(b);
  island(b);
  mooring(b);
}
export function carrierMesh(): MeshData {
  return cached('her-carrier', () => {
    const b = new MeshBuilder({ ink: 'her-carrier' });
    drawCarrier(b);
    return b.build();
  });
}
