// The empire's lighthouses (Lighthouses 10), meshes only: src/life/lights/lighthouses/towers.show.ts places them.
//
// They are the Free game's own Lighthouse (src/gen/lighthouse/lighthouse.gen.ts: its tapering round tower in bands, the
// dark gallery and its rail, the glazed lantern room, the red cone roof, the slit windows and the door), built big: a
// storey here is 1.9 of the Free game's. Four kinds, by where they stand:
//
//   stripes   the Free game's red and white: a headland's (Firstlight)
//   stone     pale coursed stone with two red bands: the Fallen Tower, in the pieces it is put up from
//   rock      black and white, its foot flaring wide into the rock as a sea rock's tower does (Wreckers' Rock)
//   harbour   short and white with one broad red band, on a square stone base: a town's mole
//   great     the stripes again, half as tall once more, with a second gallery: an old world's Great one
//   pharos    the Great Lighthouse over its city (./great/pharos.ts)
//
// Dead: its paint weathered to dust and fallen off in patches down to the stone, a crack down the wall, its panes dark
// and some gone, its roof faded and slipped, ivy up its landward side. Solid always. Lit: its paint fresh, its panes and
// windows glowing.
//
// Frame: the tower's axis at the origin, its foot on the ground at y 0, its door on +Z. The rock it stands on goes down
// to y -1.2, for a headland that falls away under it.

import { compose, rotationX, rotationY, rotationZ, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData, type PatternId } from '@/gen/mesh';
import { mound } from '@/parts/ground/kit';
import { around, ball, ring, TAU } from '@/parts/monuments/kit';
import { slitWindow, towerDoor } from '@/parts/monuments/openings';
import { MONUMENTS } from '@/style/monuments';
import { PALETTE } from '@/style/palette';
import { DUSKY } from '@/style/animation';
import { cached } from './art';
import { FINDS_LOOK } from './finds';
import { PHAROS, PHAROS_FOOT, PHAROS_SHAPE, pharosMesh } from './great/pharos';

export type TowerLook = 'stripes' | 'stone' | 'rock' | 'harbour' | 'great' | 'pharos';

/** Those built here from one shape. */
type Built = Exclude<TowerLook, 'pharos'>;

/** The Free game's lighthouse, this many times over. */
const BIG = 1.9;
const SEG = 24;

interface Shape {
  /** Radius at the foot and under the gallery, and the gallery deck's height. */
  r0: number;
  r1: number;
  deck: number;
  bands: number;
  /** How far the foot flares out (rock). */
  flare: number;
  /** A second gallery's height, or 0. */
  second: number;
  /** Drawn this many times over in all. */
  scale: number;
}
const FOOT = MONUMENTS.lightRadiusFoot * BIG, TOP = MONUMENTS.lightRadiusTop * BIG;
const SHAPES: Readonly<Record<Built, Shape>> = {
  stripes: { r0: FOOT, r1: TOP, deck: 5.9, bands: 5, flare: 0, second: 0, scale: 1 },
  stone: { r0: FOOT * 1.04, r1: TOP * 1.06, deck: 5.7, bands: 3, flare: 0, second: 0, scale: 1 },
  rock: { r0: FOOT * 0.94, r1: TOP, deck: 6.2, bands: 6, flare: 0.42, second: 0, scale: 1 },
  harbour: { r0: FOOT * 0.92, r1: TOP * 1.05, deck: 4.3, bands: 3, flare: 0, second: 0, scale: 1 },
  great: { r0: FOOT, r1: TOP, deck: 6.4, bands: 7, flare: 0.12, second: 3.7, scale: 1.55 },
};
/** The lantern room over the gallery: its radius, sill, glass top and the tip of its roof. */
const ROOM = { r: 0.4, sill: 0.2, glass: 0.84, tip: 1.36 } as const;
const RAIL = MONUMENTS.railHeight * BIG, OUT = MONUMENTS.galleryOut * BIG;

/** The lamp's middle and the roof's tip over a tower's foot, and its wall's radius at the foot. */
export function towerSize(look: TowerLook): { lamp: number; top: number; r: number } {
  if (look === 'pharos') return { ...PHAROS, r: PHAROS_FOOT };
  const s = SHAPES[look];
  return { lamp: (s.deck + (ROOM.sill + ROOM.glass) / 2) * s.scale, top: (s.deck + ROOM.tip + 0.1) * s.scale, r: (s.r0 + s.flare) * s.scale };
}

/** A tower's drawn shape: how wide it stands at each height, [radius, height] from its foot up. Not `whole`: a stump. */
export function towerOutline(look: TowerLook, whole = true): readonly (readonly [number, number])[] {
  if (look === 'pharos') return PHAROS_SHAPE;
  const s = SHAPES[look], k = s.scale;
  if (!whole) return [[(s.r0 + s.flare) * k, 0], [wall(s, 1.2) * k, 1.2 * k]];
  const out: [number, number][] = [0, 0.15, 0.3, 0.5, 1].map((u) => [wall(s, s.deck * u) * k, s.deck * u * k]);
  return [...out, [ROOM.r * 1.2 * k, s.deck * k], [ROOM.r * 1.2 * k, (s.deck + ROOM.glass) * k], [0.05, (s.deck + ROOM.tip) * k]];
}

const wall = (s: Shape, y: number): number => {
  const u = Math.max(0, Math.min(1, y / s.deck));
  return s.r0 + (s.r1 - s.r0) * u + s.flare * (1 - Math.min(1, y / (s.deck * 0.5))) ** 2.4;
};

const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** A colour gone to dust: part way to the weathered stone. */
const worn = (c: string, k: number, to = '#a69c8e'): string => {
  const a = hex(c), b = hex(to);
  return `#${a.map((v, i) => Math.round(v + (b[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
/** What lies under the paint. */
const BARE = '#8d8478';
const CRACK = '#3b3533';
const NAVY = '#46495c';

interface Paint {
  color: string;
  pattern: PatternId;
}
function bandPaint(look: Built, i: number, n: number, dead: boolean): Paint {
  const fromTop = n - 1 - i;
  let color: string, pattern: PatternId = PATTERN.plaster;
  if (look === 'stone') {
    color = fromTop % 2 === 0 ? PALETTE.stone : PALETTE.stoneShade;
    pattern = PATTERN.stone;
  } else if (look === 'rock') color = fromTop % 2 === 0 ? NAVY : PALETTE.white;
  else if (look === 'harbour') color = fromTop === 1 ? PALETTE.red : PALETTE.white;
  else color = fromTop % 2 === 0 ? PALETTE.red : PALETTE.white;
  return { color: dead ? worn(color, look === 'stone' ? 0.34 : 0.44) : color, pattern };
}

/** The wall from y0 to y1, in its bands. */
function shaft(b: MeshBuilder, look: Built, y0: number, y1: number, dead: boolean): void {
  const s = SHAPES[look];
  const h = s.deck / s.bands;
  for (let i = 0; i < s.bands; i++) {
    const a = Math.max(y0, i * h), z = Math.min(y1, (i + 1) * h);
    if (z - a < 1e-3) continue;
    const p = bandPaint(look, i, s.bands, dead);
    b.with({ color: p.color, pattern: p.pattern, ink: `band${i}` }, () => {
      const pts: [number, number][] = [];
      const n = s.flare > 0 && a < s.deck * 0.5 ? 4 : 1;
      for (let k = 0; k <= n; k++) pts.push([wall(s, a + ((z - a) * k) / n), a + ((z - a) * k) / n]);
      b.lathe(pts, { segments: SEG });
    });
    // The Fallen Tower's red: a slim painted course under each joint of its stone.
    if (look === 'stone' && i > 0 && i * h > y0 + 0.05 && i * h < y1 - 0.05) {
      const y = i * h;
      b.with({ color: dead ? worn(PALETTE.red, 0.45) : PALETTE.red, pattern: PATTERN.plaster, ink: `course${i}` }, () => b.lathe([[wall(s, y - 0.2) + 0.012, y - 0.2], [wall(s, y - 0.2) + 0.03, y - 0.18], [wall(s, y + 0.16) + 0.03, y + 0.16], [wall(s, y + 0.18), y + 0.18]], { segments: SEG }));
    }
  }
}

/** A patch of the wall a hair proud of it: from angle `a`, `w` radians wide, y0 to y1, its edges uneven. */
function patch(b: MeshBuilder, s: Shape, a: number, w: number, y0: number, y1: number, proud = 0.014): void {
  const n = 4;
  const jag = (k: number, m: number): number => (Math.sin(k * 12.9 + m * 4.7 + a * 9) * 0.5) * (y1 - y0) * 0.32;
  const at = (k: number, y: number): [number, number, number] => {
    const t = a + (w * k) / n, r = wall(s, y) + proud;
    return [r * Math.sin(t), y, r * Math.cos(t)];
  };
  for (let k = 0; k < n; k++) {
    const lo0 = y0 + (k === 0 ? (y1 - y0) * 0.35 : jag(k, 1)), lo1 = y0 + (k + 1 === n ? (y1 - y0) * 0.3 : jag(k + 1, 1));
    const hi0 = y1 - (k === 0 ? (y1 - y0) * 0.35 : jag(k, 2)), hi1 = y1 - (k + 1 === n ? (y1 - y0) * 0.3 : jag(k + 1, 2));
    b.quad(at(k, lo0), at(k + 1, lo1), at(k + 1, hi1), at(k, hi0));
  }
}

/** The years on a dead tower between y0 and y1: paint gone down to the stone, and a crack running down the wall. */
function years(b: MeshBuilder, look: Built, y0: number, y1: number): void {
  const s = SHAPES[look];
  const inside = (y: number): boolean => y > y0 + 0.1 && y < y1 - 0.1;
  if (look !== 'stone')
    b.with({ color: BARE, pattern: PATTERN.stone, ink: 'bare' }, () => {
      for (const [a, w, lo, hi] of [[0.55, 0.85, 0.5, 1.35], [2.5, 0.6, 1.9, 2.5], [-0.9, 0.95, 2.6, 3.5], [1.2, 0.7, 3.7, 4.35], [-2.3, 0.8, 0.9, 1.7], [3.6, 0.9, 4.3, 5.1]] as const) {
        const f = s.deck / 5.9;
        if (inside(lo * f) && inside(hi * f)) patch(b, s, a, w, lo * f, hi * f);
      }
    });
  b.with({ color: CRACK, pattern: PATTERN.none, ink: 'crack' }, () => {
    for (const [a0, from, to, seed] of [[0.95, 0.97, 0.5, 1], [-1.5, 0.62, 0.2, 5], [2.9, 0.92, 0.6, 9]] as const) {
      const n = 7;
      let a: number = a0;
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n;
        const ya = s.deck * (from + (to - from) * u0), yb = s.deck * (from + (to - from) * u1);
        const next = a + Math.sin(i * 7.3 + seed) * 0.16 + (i % 2 ? 0.07 : -0.07);
        if (inside(ya) && inside(yb)) {
          const wa = 0.045 * (1 - u0 * 0.8), wb = 0.045 * (1 - u1 * 0.8);
          const at = (t: number, y: number, d: number): [number, number, number] => {
            const r = wall(s, y) + 0.022;
            return [r * Math.sin(t + d), y, r * Math.cos(t + d)];
          };
          b.quad(at(next, yb, -wb), at(next, yb, wb), at(a, ya, wa), at(a, ya, -wa));
        }
        a = next;
      }
    }
  });
}

/** Ivy climbing the wall up to `high`, thick at the foot, fingers higher. */
function ivy(b: MeshBuilder, look: Built, high: number): void {
  const s = SHAPES[look];
  b.setPattern(PATTERN.leaves);
  const rnd = (i: number, k: number): number => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < 46; i++) {
    const u = i / 46;
    const y = high * u ** 1.25;
    // Three fingers, drawing together as they climb and wandering round the wall.
    const arm = i % 3;
    const a = Math.PI + (arm - 1) * (0.75 - 0.3 * u) + Math.sin(u * 7 + arm * 2.1) * 0.22 + (rnd(i, 3) - 0.5) * 0.5 * (1 - u);
    if (arm === 1 ? u > 1 : u > (arm === 0 ? 0.62 : 0.8)) continue;
    const r = wall(s, y) + 0.015, size = 0.2 - 0.1 * u + 0.05 * rnd(i, 5);
    b.setColor(i % 3 === 0 ? FINDS_LOOK.ivyDark : FINDS_LOOK.ivy).setInk(i % 3 === 0 ? 'ivy-dark' : 'ivy');
    b.at(compose(rotationY(a), translation(0, y, r)), () => ball(b, 0, 0, 0, size, size * 0.8, 6));
  }
}

function gallery(b: MeshBuilder, s: Shape, y: number, dead: boolean): void {
  const r = wall(s, y), R = r + OUT;
  const iron = dead ? worn(PALETTE.metal, 0.35, '#7d6353') : PALETTE.metal;
  b.at(translation(0, y, 0), () => {
    b.with({ color: iron, pattern: PATTERN.none, ink: 'deck' }, () => b.lathe([[r, -0.3], [R - 0.03, -0.1], [R, -0.08], [R, 0], [0, 0]], { segments: SEG }));
    b.with({ color: iron, pattern: PATTERN.none, ink: 'rail' }, () => {
      const n = 12;
      around(b, n, R - 0.04, Math.PI / n, (i) => {
        // (Dead: two posts gone, one leaning out.)
        if (dead && (i === 3 || i === 4)) return;
        b.at(rotationX(dead && i === 5 ? 0.5 : 0), () => b.boxAt([0, 0, 0], [0.045, RAIL, 0.045], { skip: ['bottom', 'top'] }));
      });
      if (dead) b.lathe([[R - 0.07, RAIL - 0.02], [R - 0.01, RAIL - 0.02], [R - 0.01, RAIL + 0.03], [R - 0.07, RAIL + 0.03], [R - 0.07, RAIL - 0.02]], { segments: 18, start: -0.15, sweep: TAU * 0.8 });
      else ring(b, R - 0.04, RAIL - 0.01, 0.06, 0.05, SEG);
    });
  });
}

/** The lantern room and its roof, its floor at y 0. */
function lantern(b: MeshBuilder, look: Built, dead: boolean): void {
  const { r, sill, glass, tip } = ROOM;
  const red = dead ? worn(PALETTE.red, 0.5, '#7f6a60') : PALETTE.red;
  b.with({ color: dead ? worn(PALETTE.white, 0.5) : PALETTE.white, pattern: PATTERN.none, ink: 'kerb' }, () => b.lathe([[r + 0.06, 0], [r + 0.06, sill], [r, sill]], { segments: 16 }));
  if (dead) {
    // Dark inside, a few panes of old glass still in the bars.
    b.with({ color: '#2c2a30', pattern: PATTERN.none, ink: 'inside' }, () => b.lathe([[r - 0.09, sill], [r - 0.09, glass]], { segments: 12 }));
    b.with({ color: '#56607a', pattern: PATTERN.glass, ink: 'panes' }, () => {
      for (const i of [0, 1, 4, 6]) b.lathe([[r - 0.01, sill], [r - 0.01, i === 4 ? glass - 0.3 : glass]], { segments: 1, start: (i / 8) * TAU, sweep: TAU / 8 });
    });
  } else b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'lantern' }, () => b.lathe([[r, sill], [r, glass]], { segments: 16 }));
  b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'lantern' }, () => around(b, 8, r, 0, () => b.box([-0.022, sill, -0.02], [0.022, glass, 0.02], { skip: ['bottom', 'top', 'n'] })));
  const roof = (): void => {
    b.with({ color: look === 'rock' && !dead ? PALETTE.red : red, pattern: PATTERN.none, ink: 'roof' }, () => b.lathe([[r - 0.02, glass], [r + 0.19, glass - 0.04], [r + 0.19, glass + 0.02], [(r + 0.19) * 0.58, glass + 0.27], [0, tip - 0.08]], { segments: 18 }));
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'finial' }, () => ball(b, 0, tip - 0.02, 0, 0.075, 0.075, 8));
  };
  // (Dead: the roof has slipped on its bars.)
  if (dead) b.at(compose(translation(0.05, -0.02, 0), translation(0, glass, 0), rotationZ(-0.13), rotationX(0.05), translation(0, -glass, 0)), roof);
  else roof();
}

/** What it stands on: the headland's own rock, gathered round its foot and running down past the ground. */
function footing(b: MeshBuilder, look: Built, dead: boolean): void {
  const s = SHAPES[look];
  const r = s.r0 + s.flare;
  if (look === 'harbour') {
    b.with({ color: dead ? worn(PALETTE.stoneShade, 0.35) : PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'base' }, () => b.box([-r - 0.16, -1.2, -r - 0.16], [r + 0.16, 0.34, r + 0.16], { skip: ['bottom'] }));
    return;
  }
  b.with({ color: dead ? worn(PALETTE.stoneShade, 0.35) : PALETTE.stoneShade, pattern: PATTERN.stone, ink: 'plinth' }, () => b.lathe([[r + 0.2, -1.2], [r + 0.2, 0.12], [r + 0.13, 0.18], [r + 0.13, 0.26], [wall(s, 0.26), 0.3]], { segments: SEG }));
  b.with({ color: '#8b857d', pattern: PATTERN.rock, ink: 'rocks' }, () => {
    for (const [a, d, w, h] of [[0.7, 0.3, 0.34, 0.34], [2.2, 0.26, 0.42, 0.26], [3.7, 0.3, 0.3, 0.42], [5.2, 0.34, 0.38, 0.24]] as const) mound(b, Math.sin(a) * (r + d), -0.06, Math.cos(a) * (r + d), w, h, w * 0.8, { seg: 7, rings: 2, twist: a });
  });
}

function openings(b: MeshBuilder, look: Built, y0: number, y1: number, dead: boolean): void {
  const s = SHAPES[look];
  const frame = dead ? worn(PALETTE.white, 0.45) : PALETTE.white;
  const foot = look === 'harbour' ? 0.34 : 0.26;
  if (y0 <= foot) b.at(compose(translation(0, foot, wall(s, foot + 0.2) - 0.05)), () => b.at([BIG, 0, 0, 0, 0, BIG, 0, 0, 0, 0, BIG, 0, 0, 0, 0, 1], () => towerDoor(b, frame, dead ? '#5b5048' : PALETTE.glass, 0)));
  const n = Math.round(s.deck / 1.7);
  for (let i = 1; i <= n; i++) {
    const y = foot + (i * (s.deck - 0.9)) / n - 0.15;
    if (y < y0 + 0.15 || y + 0.6 > y1) continue;
    b.at(compose(rotationY((i % 2 ? 0.9 : -0.75) + i * 0.12), translation(0, y, wall(s, y + 0.25) - 0.03), rotationX(-0.02)), () => {
      b.at([1.5, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, 1], () => slitWindow(b, `w${i}`, frame, 1));
      // Lit: the keeper is home, the pane warm.
      if (!dead) b.with({ color: '#ffd27a', pattern: PATTERN.glow, ink: `w${i}-pane` }, () => b.box([-0.07, 0.06, 0.05], [0.07, 0.33, 0.07], { skip: ['bottom', 'top', 'n'] }));
    });
  }
}

const scaled = (b: MeshBuilder, k: number, draw: () => void): void => void b.at([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1], draw);

/** A whole tower, dead or lit. */
export function towerMesh(look: TowerLook, state: 'dead' | 'lit'): MeshData {
  if (look === 'pharos') return pharosMesh(state);
  return cached(`lighthouse-${look}-${state}`, () => {
    const s = SHAPES[look], dead = state === 'dead';
    const b = new MeshBuilder({ ink: `lighthouse-${look}` });
    scaled(b, s.scale, () => {
      footing(b, look, dead);
      shaft(b, look, 0, s.deck, dead);
      if (dead) {
        years(b, look, 0, s.deck);
        ivy(b, look, s.deck * 0.72);
      }
      openings(b, look, 0, s.deck, dead);
      if (s.second) gallery(b, s, s.second, dead);
      gallery(b, s, s.deck, dead);
      b.at(translation(0, s.deck, 0), () => lantern(b, look, dead));
    });
    return b.build();
  });
}

// ─────────────────────────────────────────── the Fallen Tower, in its pieces ──

/** Where the stump is broken off, and each of the pieces on it: three drums of wall, then the gallery and its lantern room. */
const STUMP = 1.5;
const JOINT = (i: number): number => STUMP + ((SHAPES.stone.deck - STUMP) * i) / 3;
/** Pieces in all: as many as the rules' courses (src/life/lights/lighthouses/fallen-tower). */
export const PIECES = 4;
/** A piece's own size: the height it stands at when it is up, how tall it is and its radius. */
export function pieceSize(i: number): { y: number; tall: number; r: number } {
  const s = SHAPES.stone;
  if (i >= 3) return { y: s.deck, tall: ROOM.tip, r: s.r1 + OUT };
  return { y: JOINT(i), tall: JOINT(i + 1) - JOINT(i), r: wall(s, JOINT(i)) };
}

/** A broken rim: the wall's thickness seen from above, its stones standing uneven, dark inside. */
function rim(b: MeshBuilder, y: number, jagged: boolean): void {
  const r = wall(SHAPES.stone, y);
  b.with({ color: worn(PALETTE.stone, 0.4), pattern: PATTERN.stone, ink: 'rim' }, () => b.lathe([[r, y - 0.001], [r - 0.17, y]], { segments: SEG }));
  b.with({ color: '#35302e', pattern: PATTERN.none, ink: 'hollow' }, () => b.lathe([[r - 0.17, y], [r - 0.18, y - 0.5], [0, y - 0.5]], { segments: SEG }));
  if (!jagged) return;
  b.with({ color: worn(PALETTE.stone, 0.32), pattern: PATTERN.stone, ink: 'teeth' }, () =>
    around(b, 9, r - 0.09, 0.2, (i) => {
      const h = [0.42, 0.2, 0.55, 0, 0.3, 0.16, 0, 0.36, 0.24][i]!;
      if (h > 0) b.boxAt([0, y - 0.03, 0], [0.4, h, 0.17], { skip: ['bottom'] });
    }),
  );
}

/** The stump still standing (`jagged`: nothing on it yet). */
export function stumpMesh(jagged: boolean): MeshData {
  return cached(`lighthouse-stump-${jagged ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: 'lighthouse-stump' });
    footing(b, 'stone', true);
    shaft(b, 'stone', 0, STUMP, true);
    openings(b, 'stone', 0, STUMP, true);
    ivy(b, 'stone', STUMP * 0.9);
    rim(b, STUMP, jagged);
    return b.build();
  });
}

/** Piece `i` (0 to PIECES - 1), its own foot at y 0. */
export function pieceMesh(i: number): MeshData {
  return cached(`lighthouse-piece-${i}`, () => {
    const b = new MeshBuilder({ ink: `lighthouse-piece-${i}` });
    const { y } = pieceSize(i);
    b.at(translation(0, -y, 0), () => {
      if (i >= 3) {
        gallery(b, SHAPES.stone, SHAPES.stone.deck, true);
        b.at(translation(0, SHAPES.stone.deck, 0), () => lantern(b, 'stone', true));
        return;
      }
      const top = JOINT(i + 1);
      shaft(b, 'stone', y, top, true);
      openings(b, 'stone', y, top, true);
      rim(b, top, false);
      b.with({ color: '#35302e', pattern: PATTERN.none, ink: 'under' }, () => b.lathe([[0, y + 0.02], [wall(SHAPES.stone, y), y]], { segments: SEG }));
    });
    return b.build();
  });
}

// ───────────────────────────────────────────────────────────── its light ──

/** A beam's reach (columns): seen from far off, by day too (its draw's param c, src/render/shaders/surface.ts). */
export const BEAM = { reach: 46, back: 0.6 } as const;

/**
 * The great beam, the Free game's own (src/parts/actors/dusk/lighthouse-beam.part.ts) grown to the sea: a long shaft
 * along +Z from the lamp and a shorter one out of its back.
 */
export function towerBeamMesh(): MeshData {
  return cached('lighthouse-great-beam', () => {
    const b = new MeshBuilder({ ink: 'lighthouse-beam' });
    b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('beam');
    const go = (length: number, from: number): void => {
      const n = 14, r0 = 0.24, r1 = length * Math.tan(DUSKY.beamWidth) * 0.9 + r0, cuts = 4;
      for (let k = 0; k < cuts; k++)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, c = ((i + 1) / n) * TAU;
          const u0 = k / cuts, u1 = (k + 1) / cuts;
          const p = (t: number, u: number): [number, number, number] => [Math.cos(t) * (r0 + (r1 - r0) * u), Math.sin(t) * 0.62 * (r0 + (r1 - r0) * u), length * u];
          const e0 = from + (1 - from) * u0, e1 = from + (1 - from) * u1;
          b.quad(p(a, u0), p(c, u0), p(c, u1), p(a, u1), { edge: [e0, e0, e1, e1] });
        }
    };
    b.at(rotationX(0.02), () => go(BEAM.reach, 0));
    b.at(rotationY(Math.PI), () => go(BEAM.reach * BEAM.back, 0.12));
    return b.build();
  });
}

/** One ray of the Great Lighthouse's crown: a straight shaft along +Z from its foot at the lamp, one unit long and a tenth as wide at its end. */
export function rayMesh(): MeshData {
  return cached('lighthouse-ray', () => {
    const b = new MeshBuilder({ ink: 'lighthouse-ray' });
    b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('ray');
    const n = 14, cuts = 4;
    const r = (u: number): number => 0.008 + 0.055 * u;
    const p = (i: number, u: number): [number, number, number] => [Math.cos((i / n) * TAU) * r(u), Math.sin((i / n) * TAU) * r(u), u];
    for (let k = 0; k < cuts; k++) for (let i = 0; i < n; i++) b.quad(p(i, k / cuts), p(i + 1, k / cuts), p(i + 1, (k + 1) / cuts), p(i, (k + 1) / cuts), { edge: [k / cuts, k / cuts, (k + 1) / cuts, (k + 1) / cuts] });
    return b.build();
  });
}

/** The lamp's glow: a soft round of light, flat, turned to the eye (one unit across its middle; drawn by param c -2). */
export function lampGlowMesh(): MeshData {
  return cached('lighthouse-glow', () => {
    const b = new MeshBuilder({ ink: 'lighthouse-glow' });
    b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('glow');
    const n = 28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, c = ((i + 1) / n) * TAU;
      b.tri([0, 0, 0], [Math.cos(a), Math.sin(a), 0], [Math.cos(c), Math.sin(c), 0], { edge: [0, 1, 1] });
    }
    return b.build();
  });
}
