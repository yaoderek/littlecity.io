// The Great Lighthouse as it stands over its city (Lighthouses 11), a mesh only: src/life/lights/lighthouses places it on
// the plateau of its island (src/life/lights/wonders/great-lighthouse.ts). Owner: Lighthouses.
//
// A stepped palace of a tower. A podium with a gate in each of its eight sides, a turret at each corner; a stage of eight
// sides, a giant's niche in each, piers at its corners; from the piers flying buttresses to a round stage in the Free
// game's own red and white, arcade over arcade; a colonnade opening out into the gallery; the lantern house, a hall of glass
// ten columns across; a ribbed dome, and on it a gold armillary. Its foot is on the plateau, its first gate faces +Z.
//
// Dead: its paint faded, its glass dark with panes gone, cracks, ivy up the podium and the piers. Lit: fresh, the great
// lamp burning, windows warm.

import { compose, rotationX, rotationZ, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, TAU } from '@/parts/monuments/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from '../art';
import { FINDS_LOOK } from '../finds';
import { archBand, bay, corbels, cornice, crack, hoop, ivy, paint, pane, parapet, rib, sides, strap, turned, turret, type Paint } from './kit';

/** Its stages' feet and the middles of their sides, over the plateau. */
const PODIUM = { r: 10, top: 4.6 }, HALL = { r: 8, y: 5.6, h: 19.4 }, DRUM = { r: 6.3, y: 26.2, tiers: [6.2, 5.6, 5] as const, belt: 0.8 }, NECK = { r: 5.1, h: 6.4 };
const NECK_Y = DRUM.y + DRUM.tiers.reduce((a, h) => a + h + DRUM.belt, 0);
const HOUSE = { r: 5.2, y: NECK_Y + NECK.h + 0.6, h: 9.2, out: 2.7 };
const DOME = { foot: HOUSE.y + HOUSE.h + 0.8, h: 5.6 };

/** The lamp's middle and its highest point, over the plateau. */
export const PHAROS = { lamp: HOUSE.y + HOUSE.h * 0.55, top: DOME.foot + DOME.h + 7.6 } as const;
/** Columns round its middle where nothing else may stand. */
export const PHAROS_FOOT = 12.2;
/** Its drawn shape for what strikes it: [radius, height] from its foot up, a hair inside the stone. */
export const PHAROS_SHAPE: readonly (readonly [number, number])[] = [
  [PODIUM.r + 0.5, 0], [PODIUM.r + 0.5, 5.6], [HALL.r + 0.5, 5.6], [HALL.r + 0.5, DRUM.y], [DRUM.r, DRUM.y], [DRUM.r, NECK_Y], [NECK.r, NECK_Y], [NECK.r, HOUSE.y - 2.4],
  [HOUSE.r + HOUSE.out, HOUSE.y - 0.4], [HOUSE.r + HOUSE.out, HOUSE.y], [HOUSE.r, HOUSE.y], [HOUSE.r, DOME.foot], [HOUSE.r * 0.7, DOME.foot + DOME.h * 0.7], [0.6, DOME.foot + DOME.h], [0.4, PHAROS.top],
];

const mix = (c: string, to: string, k: number): string => {
  const h = (q: string): number[] => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16));
  const a = h(c), z = h(to);
  return `#${a.map((v, i) => Math.round(v + (z[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`;
};

function colours(dead: boolean) {
  const old = (c: string, k = 0.3, to = '#a59c92'): string => (dead ? mix(c, to, k) : c);
  return {
    stone: { color: old('#f7f0e2'), pattern: PATTERN.stone, ink: 'stone' }, plain: { color: old('#f9f3e8', 0.26), pattern: PATTERN.stone, ink: 'plain' },
    shade: { color: old('#e5d7bf'), pattern: PATTERN.stone, ink: 'shade' }, trim: { color: old(PALETTE.white, 0.22), ink: 'trim' },
    deep: { color: old('#d2bf9f', 0.34), ink: 'deep' }, dark: { color: old('#ab9788', 0.2), ink: 'dark' },
    red: { color: old(PALETTE.red, 0.42), pattern: PATTERN.stone, ink: 'red' }, band: { color: old(PALETTE.red, 0.42), ink: 'band' },
    roof: { color: old(RAMPS.roof[3]!, 0.34, '#8b9a90'), pattern: PATTERN.shingles, ink: 'roof' }, gold: { color: old('#f3c44e', 0.42, '#97794a'), ink: 'gold' },
    iron: { color: old('#5b5963', 0.3, '#7d6353'), ink: 'iron' }, glass: { color: dead ? '#6f7892' : PALETTE.glass, pattern: PATTERN.glass, ink: 'glass' },
    warm: { color: '#ffd27a', pattern: PATTERN.glow, ink: 'warm' }, crack: { color: '#4a413e', ink: 'crack' },
  } satisfies Record<string, Paint>;
}
type Colours = ReturnType<typeof colours>;

/** The lantern house, its gallery's floor at HOUSE.y: the glass in its bars, the dome in its ribs, the armillary. */
function lanternHouse(b: MeshBuilder, c: Colours, dead: boolean): void {
  const { r, y, h, out } = HOUSE, n = 20, R = r + out;
  corbels(b, n, NECK.r + 0.1, R, y - 0.6, 3, 0.62, c.trim);
  paint(b, c.trim, () => turned(b, 40, [[NECK.r, y - 0.6], [R, y - 0.6], [R + 0.2, y - 0.4], [R + 0.2, y], [r - 0.5, y]]));
  parapet(b, n, R, y, 1.2, c.iron, 'rail', 3);
  paint(b, c.band, () => turned(b, n, [[r + 0.45, y], [r + 0.45, y + 0.9], [r + 0.15, y + 1.1], [r - 0.4, y + 1.1]]));
  const y0 = y + 1.1, tall = h - 1.1, rows = 3;
  // (Dead: the dark inside, and the old panes that are left.)
  if (dead) paint(b, { color: '#393843', ink: 'inside' }, () => turned(b, n, [[r - 0.55, y0], [r - 0.55, y0 + tall]]));
  else paint(b, { color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'lamp' }, () => turned(b, n, [[r - 0.1, y0], [r - 0.1, y0 + tall]]));
  sides(b, n, r - 0.1, y0, (i, w) => {
    if (dead) for (let k = 0; k < rows; k++) {
      const v = (i * 7 + k * 5) % 11;
      if (v === 0 || v === 4) continue;
      const lo = (tall * k) / rows, hi = v === 7 ? lo + (tall / rows) * 0.45 : (tall * (k + 1)) / rows;
      paint(b, { color: v % 3 ? '#5d6884' : '#6b7996', pattern: PATTERN.glass, ink: 'pane' }, () => b.quad([-w / 2, lo, 0], [w / 2, lo, 0], [w / 2, v === 7 ? lo + 0.5 : hi, 0], [-w / 2, hi, 0]));
    }
    paint(b, c.iron, () => b.box([-w / 2 - 0.15, 0, -0.1], [-w / 2 + 0.15, tall, 0.22], { skip: ['bottom', 'top', 'n'] }));
  });
  paint(b, c.iron, () => {
    for (let k = 1; k < rows; k++) turned(b, n, [[r, y0 + (tall * k) / rows - 0.1], [r + 0.14, y0 + (tall * k) / rows - 0.08], [r + 0.14, y0 + (tall * k) / rows + 0.08], [r, y0 + (tall * k) / rows + 0.1]]);
  });
  cornice(b, n, r + 0.1, y + h - 0.2, 1, 1, c.trim, 0);
  const D = r + 0.85, F = DOME.foot, H = DOME.h, k = 1 / Math.cos(Math.PI / n);
  const curve = [...Array(11).keys()].map((i): [number, number] => [i === 10 ? 0.9 : D * Math.cos((i / 10) * (Math.PI / 2)) ** 0.78, F + H * Math.sin((i / 10) * (Math.PI / 2))]);
  paint(b, c.roof, () => turned(b, n, curve));
  for (let i = 0; i < n; i += 2) rib(b, ((i + 0.5) / n) * TAU, curve.map(([q, yy]) => [Math.max(0, q * k - 0.3), q * k + 0.16, yy + 0.05, 0.3] as const), c.gold);
  // Round windows at the dome's foot.
  sides(b, n / 2, D * 0.93, F + 1, () => b.at(rotationX(-0.42), () => {
    paint(b, c.gold, () => b.at(rotationX(Math.PI / 2), () => b.lathe([[0.62, 0], [0.62, 0.25], [0.42, 0.25]], { segments: 12 })));
    paint(b, dead ? c.glass : c.warm, () => b.at(rotationX(Math.PI / 2), () => b.lathe([[0.42, 0.2], [0, 0.2]], { segments: 12 })));
  }));
  const f = F + H;
  paint(b, c.gold, () => b.lathe([[1.3, f - 0.35], [1.3, f + 0.1], [0.8, f + 0.5], [0.42, f + 0.8], [0.36, f + 1.9], [0.75, f + 2.1], [0.75, f + 2.4], [0.2, f + 2.6], [0.17, f + 7.2], [0, f + 7.6]], { segments: 12 }));
  b.at(compose(translation(0, f + 4.7, 0), rotationZ(dead ? 0.24 : 0)), () => {
    hoop(b, 2, 0.15, c.gold);
    b.at(rotationX(Math.PI / 2), () => hoop(b, 2, 0.15, c.gold));
    b.at(rotationZ(Math.PI / 2), () => hoop(b, 2, 0.15, c.gold));
    b.at(rotationZ(0.41), () => hoop(b, 2.35, 0.2, c.gold));
    paint(b, dead ? c.gold : { color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'sun' }, () => ball(b, 0, 0, 0, 0.82, 0.82, 12));
  });
}

export function pharosMesh(state: 'dead' | 'lit'): MeshData {
  return cached(`great-lighthouse-${state}`, () => {
    const dead = state === 'dead', c = colours(dead), b = new MeshBuilder({ ink: 'great-lighthouse' });
    /** A window: some of them warm while it burns. */
    const win = (x: number, y: number, w: number, h: number, i: number): void => pane(b, x, y, w, h, c.trim, !dead && i % 3 !== 1 ? c.warm : c.glass);
    const corner = (n: number, i: number): number => ((i + 0.5) / n) * TAU;
    const O = 1 / Math.cos(Math.PI / 8);

    // The podium, a gate in each side, its skirt down past the plateau into the city's top terrace.
    paint(b, c.shade, () => turned(b, 8, [[10.9, -3.2], [10.5, 0], [PODIUM.r, 0.3]]));
    sides(b, 8, PODIUM.r, 0, (i, w) => {
      const gate = { w: 3.2, sill: 0, top: 3.8, deep: 1.3 };
      bay(b, w, PODIUM.top, gate, c.stone, c.deep, c.dark);
      archBand(b, gate, 0.42, 0.2, c.band);
      for (const x of [-2.75, 2.75]) win(x, 1.5, 0.62, 1.4, i);
      if (dead && i % 2) ivy(b, -2.6, 4.4, 2.4, 26, i, (k) => ({ color: k % 3 ? FINDS_LOOK.ivy : FINDS_LOOK.ivyDark, pattern: PATTERN.leaves, ink: 'ivy' }));
    });
    cornice(b, 8, PODIUM.r, PODIUM.top, 1, 0.7, c.trim, HALL.r - 0.4);
    parapet(b, 8, PODIUM.r + 0.55, 5.6, 1.1, c.trim, 'rail', 9);
    for (let i = 0; i < 8; i++) {
      const a = corner(8, i), R = (PODIUM.r + 0.1) * O;
      turret(b, Math.sin(a) * R, Math.cos(a) * R, -3, 1.25, 10.4, 3.5, c.stone, c.trim, c.roof, c.gold, 12);
    }

    // The hall: a giant's niche in every side, three floors of windows in it; a row of windows over it.
    sides(b, 8, HALL.r, HALL.y, (i, w) => {
      const niche = { w: 4, sill: 0.9, top: 14.6, deep: 1.7, cuts: 14 };
      bay(b, w, HALL.h, niche, c.stone, c.deep, c.shade);
      archBand(b, niche, 0.5, 0.26, c.band);
      b.at(translation(0, 0, -niche.deep), () => {
        for (const [k, y] of [1.9, 5.9, 9.9].entries()) {
          for (const x of [-0.95, 0.95]) win(x, y, 0.95, 2.3, i + k + (x > 0 ? 1 : 0));
          paint(b, c.trim, () => b.box([-2, y - 0.8, 0], [2, y - 0.42, 0.95], { skip: ['n', 'e', 'w'] }));
        }
      });
      for (const [k, x] of [-1.7, 0, 1.7].entries()) win(x, 16.2, 0.85, 1.8, i + k);
      if (dead && i % 3 === 0) crack(b, 2.6, 17.5, 6.5, i, c.crack);
    });
    for (let i = 0; i < 8; i++) {
      const a = corner(8, i), R = HALL.r * O;
      turret(b, Math.sin(a) * R, Math.cos(a) * R, HALL.y - 1, 1.15, HALL.h + 3.6, 4.4, c.plain, c.trim, c.roof, c.gold, 12);
      if (dead && i % 3 === 1) b.at(compose([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, Math.sin(a) * (R + 1), HALL.y, Math.cos(a) * (R + 1), 1]), () => ivy(b, 0, 11, 1.7, 30, i, (k) => ({ color: k % 3 ? FINDS_LOOK.ivy : FINDS_LOOK.ivyDark, pattern: PATTERN.leaves, ink: 'ivy' })));
      // The flying buttress from it to the drum.
      const path = [...Array(8).keys()].map((k): [number, number] => {
        const u = k / 7;
        return [R - 0.7 + (DRUM.r - 0.1 - R + 0.7) * u, DRUM.y + 1.6 + 5.2 * u ** 0.62];
      });
      strap(b, a, path, 0.85, 0.72, c.trim);
    }
    cornice(b, 8, HALL.r, HALL.y + HALL.h, 1.2, 0.95, c.trim, DRUM.r - 0.5);
    parapet(b, 8, HALL.r + 0.8, DRUM.y, 1.1, c.trim, 'rail', 7);

    // The drum: red and white, arcade over arcade.
    let y = DRUM.y;
    DRUM.tiers.forEach((h, k) => {
      const red = k % 2 === 0;
      sides(b, 16, DRUM.r, y, (i, w) => {
        const a = { w: w * 0.56, sill: 0.7, top: h - 0.8, deep: 0.95 };
        bay(b, w, h, a, red ? c.red : c.stone, c.deep, c.shade);
        archBand(b, a, 0.2, 0.13, c.trim);
        b.at(translation(0, 0, -0.95), () => win(0, 1.4, 0.62, h - 3.2, i + k));
        if (dead && (i + k * 5) % 7 === 0) crack(b, w * 0.4, h - 0.2, h * 0.7, i, c.crack);
      });
      y += h;
      cornice(b, 16, DRUM.r, y, DRUM.belt, 0.55, c.trim, NECK.r - 0.5);
      y += DRUM.belt;
    });
    parapet(b, 16, DRUM.r + 0.45, NECK_Y, 1, c.trim, 'rail', 3);

    // The neck: a colonnade under the gallery.
    paint(b, c.shade, () => turned(b, 20, [[NECK.r - 0.7, NECK_Y], [NECK.r - 0.7, HOUSE.y - 0.6]]));
    sides(b, 20, NECK.r - 0.7, NECK_Y, (i) => (i % 2 ? undefined : win(0, 1, 0.8, 2.6, i / 2)));
    sides(b, 20, NECK.r - 0.15, NECK_Y, () => paint(b, c.plain, () => b.lathe([[0.36, 0], [0.36, 0.3], [0.24, 0.45], [0.22, NECK.h - 2.6], [0.4, NECK.h - 2.3], [0.4, NECK.h - 2]], { segments: 8 })), Math.PI / 20);
    paint(b, c.band, () => turned(b, 40, [[NECK.r - 0.7, HOUSE.y - 2.7], [NECK.r + 0.25, HOUSE.y - 2.6], [NECK.r + 0.25, HOUSE.y - 0.6]]));

    lanternHouse(b, c, dead);
    return b.build();
  });
}

/** (Fighting 38) How it breaks: its stages from the foot up, each in so many rings of so many blocks. */
const PHAROS_STAGES = [
  { name: 'podium', y0: -3.2, y1: 5.6, rings: 2, round: 10, r: PODIUM.r, wall: 1.1 },
  { name: 'hall', y0: 5.6, y1: DRUM.y, rings: 6, round: 9, r: HALL.r, wall: 0.95 },
  { name: 'drum', y0: DRUM.y, y1: NECK_Y, rings: 6, round: 8, r: DRUM.r, wall: 0.8 },
  { name: 'neck', y0: NECK_Y, y1: HOUSE.y, rings: 2, round: 7, r: NECK.r - 0.7, wall: 0.6 },
  { name: 'lantern', y0: HOUSE.y, y1: DOME.foot - 0.8, rings: 2, round: 9, r: HOUSE.r, wall: 0 },
  { name: 'dome', y0: DOME.foot - 0.8, y1: DOME.foot + DOME.h, rings: 1, round: 7, r: HOUSE.r, wall: 0 },
  { name: 'crown', y0: DOME.foot + DOME.h, y1: PHAROS.top, rings: 1, round: 1, r: 1, wall: 0 },
] as const;
export const PHAROS_CUT = { scale: 1, stages: PHAROS_STAGES } as const;
