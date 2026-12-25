// The chain's three towers near home (Lighthouses 11), meshes only: src/life/lights/lighthouses places them on their
// headlands. Each half as tall again as any lighthouse she builds and more, on a broad stepped base, and each known from
// far by one thing of its own. Owner: Lighthouses.
//
//   Firstlight        white with a red ribbon wound up it, and round its lantern a crown of golden rays, a sun coming up
//   the Fallen Tower  honey stone, arch over arch with the sky through them, and at the top a ball of glass held up in four
//                     stone horns. In pieces: a stump, three drums, the crown (`fallenPart`)
//   Wreckers' Rock    black and white on a heap of rock, wrecked ships' ribs standing round it, a ship's bow run into its side,
//                     a broken mast and yard over its iron cage of a lantern
//
// Dead: faded, cracked, ivy, panes and a few rays gone, the lamp dark. Lit: fresh, windows warm, the lamp burning.
// Drawn on the giant's scale of ./kit.ts and set down at S of it. Foot at the origin; the door side is +Z (inland).

import { compose, rotationX, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, TAU } from '@/parts/monuments/kit';
import { PALETTE } from '@/style/palette';
import { cached } from '../art';
import { FINDS_LOOK } from '../finds';
import { archBand, bay, corbels, cornice, crack, hoop, ivy, paint, pane, parapet, rib, sides, strap, turned, type Arch, type Paint } from './kit';

export type ChainLook = 'stripes' | 'stone' | 'rock';

/** What the drawing is set down at: world units for each of its own. */
const S = 0.27;

/** [radius, height] from the foot up, the lamp's middle and the highest point, in the drawing's units. */
const SIZE: Readonly<Record<ChainLook, { lamp: number; top: number; outline: readonly (readonly [number, number])[] }>> = {
  stripes: { lamp: 36.2, top: 49, outline: [[5.6, 0], [5.6, 1.2], [4.2, 3.4], [3.9, 3.4], [3.9, 11], [3.1, 11], [2.4, 32], [3.9, 33], [3.9, 34], [2.2, 34], [2.6, 39.5], [5.6, 46], [1.4, 49]] },
  stone: { lamp: 42.2, top: 51, outline: [[5.6, 0], [5.6, 1.2], [4.8, 3.4], [4.8, 11], [4.1, 11], [4.1, 19.4], [3.6, 19.4], [3.6, 27.8], [3.2, 27.8], [3.2, 35], [4.3, 36], [4.3, 37], [2.9, 37], [3.4, 43], [2, 51]] },
  rock: { lamp: 34, top: 53, outline: [[6.4, 0], [5.2, 4], [5.4, 9], [3.6, 19], [2.7, 29], [4, 30], [4, 31], [2.4, 31], [2.4, 37.5], [0.4, 41], [0.3, 53]] },
};
/** The same in world units. */
export function chainSize(look: ChainLook): { lamp: number; top: number; r: number } {
  const s = SIZE[look];
  return { lamp: s.lamp * S, top: s.top * S, r: s.outline[0]![0] * S };
}
/** Its drawn shape for what strikes it; `upTo`: only so high (the Fallen Tower's stump). */
export function chainOutline(look: ChainLook, upTo = Infinity): readonly (readonly [number, number])[] {
  return SIZE[look].outline.map(([r, y]) => [r * S, y * S] as const).filter(([, y]) => y <= upTo + 1e-6);
}

const mix = (c: string, to: string, k: number): string => {
  const h = (q: string): number[] => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16));
  const a = h(c), z = h(to);
  return `#${a.map((v, i) => Math.round(v + (z[i]! - v) * k).toString(16).padStart(2, '0')).join('')}`;
};

function colours(dead: boolean) {
  const old = (c: string, k = 0.32, to = '#a59c92'): string => (dead ? mix(c, to, k) : c);
  return {
    white: { color: old('#fbf5ea'), pattern: PATTERN.plaster, ink: 'white' }, step: { color: old('#e8dcc6'), pattern: PATTERN.stone, ink: 'step' },
    honey: { color: old('#f0d6a4', 0.26), pattern: PATTERN.stone, ink: 'honey' }, honeyDark: { color: old('#d8b27c', 0.26), pattern: PATTERN.stone, ink: 'honey-dark' },
    navy: { color: old('#434759', 0.24), pattern: PATTERN.plaster, ink: 'navy' }, rock: { color: old('#8f8790', 0.12), pattern: PATTERN.stone, ink: 'rock' },
    trim: { color: old(PALETTE.white, 0.22), ink: 'trim' }, deep: { color: old('#cdb898', 0.34), ink: 'deep' }, dark: { color: '#5a4c4c', ink: 'dark' },
    red: { color: old(PALETTE.red, 0.36), pattern: PATTERN.plaster, ink: 'red' }, gold: { color: old('#f7c948', 0.4, '#94774c'), ink: 'gold' },
    ray: dead ? { color: '#a98c58', ink: 'ray' } : { color: '#ffd257', pattern: PATTERN.glow, ink: 'ray' },
    iron: { color: old('#55535f', 0.3, '#7d6353'), ink: 'iron' }, wood: { color: old('#9a6a45', 0.3, '#8b8078'), pattern: PATTERN.planks, ink: 'wood' }, woodDark: { color: old('#6f4c37', 0.25, '#7b7069'), ink: 'wood-dark' },
    cloth: { color: old('#e9dcc4', 0.2), ink: 'cloth' }, glass: { color: dead ? '#6f7892' : PALETTE.glass, pattern: PATTERN.glass, ink: 'glass' },
    lamp: dead ? { color: '#4a4a58', ink: 'lamp' } : { color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'lamp' }, warm: { color: '#ffd27a', pattern: PATTERN.glow, ink: 'warm' }, crack: { color: '#4a413e', ink: 'crack' },
  } satisfies Record<string, Paint>;
}
type Colours = ReturnType<typeof colours>;
const LEAF = (k: number): Paint => ({ color: k % 3 ? FINDS_LOOK.ivy : FINDS_LOOK.ivyDark, pattern: PATTERN.leaves, ink: 'ivy' });
const window = (b: MeshBuilder, c: Colours, dead: boolean, x: number, y: number, w: number, h: number): void => pane(b, x, y, w, h, c.trim, dead ? c.glass : c.warm);

/** The stepped base: three broad steps, its skirt going down past the headland's edge. */
function steps(b: MeshBuilder, n: number, stone: Paint, trim: Paint, r = 5.6): void {
  paint(b, stone, () => turned(b, n, [[r + 0.9, -7], [r, 0], [r, 0.9]]));
  for (const [k, q] of [r, r - 0.75, r - 1.5].entries()) {
    if (k) paint(b, stone, () => turned(b, n, [[q, k * 1.1], [q, k * 1.1 + 0.9]]));
    paint(b, trim, () => turned(b, n, [[q, k * 1.1 + 0.75], [q + 0.16, k * 1.1 + 0.8], [q + 0.16, k * 1.1 + 1.1], [q - 1.2, k * 1.1 + 1.1]]));
  }
}
/** Its door in side 0, up the steps. */
const DOOR: Arch = { w: 1.7, sill: 0, top: 3.6, deep: 0.8 };

/** A lantern of glass in iron bars from y to y + h: dead, the dark in it and the panes that are left. */
function glasshouse(b: MeshBuilder, c: Colours, dead: boolean, r: number, y: number, h: number, n = 10): void {
  paint(b, c.trim, () => turned(b, n, [[r + 0.3, y], [r + 0.3, y + 0.7], [r - 0.3, y + 0.7]]));
  paint(b, dead ? { color: '#393843', ink: 'inside' } : c.lamp, () => turned(b, n, [[r - (dead ? 0.35 : 0.08), y + 0.7], [r - (dead ? 0.35 : 0.08), y + h]]));
  sides(b, n, r - 0.05, y + 0.7, (i, w) => {
    if (dead && i % 4 !== 1) paint(b, c.glass, () => b.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, i % 3 ? h - 0.7 : h * 0.4, 0], [-w / 2, h - 0.7, 0]));
    paint(b, c.iron, () => b.box([-w / 2 - 0.12, 0, -0.1], [-w / 2 + 0.12, h - 0.7, 0.18], { skip: ['bottom', 'top', 'n'] }));
  });
  paint(b, c.iron, () => turned(b, n, [[r, y + h * 0.55], [r + 0.14, y + h * 0.55 + 0.05], [r + 0.14, y + h * 0.55 + 0.25], [r, y + h * 0.55 + 0.3]]));
}
/** A gallery at y on corbels from r out to R, railed. */
function gallery(b: MeshBuilder, c: Colours, r: number, R: number, y: number, floor: Paint, rail: Paint): void {
  corbels(b, 12, r - 0.1, R, y - 0.5, 2, 0.5, floor);
  paint(b, floor, () => turned(b, 24, [[r - 0.4, y - 0.5], [R, y - 0.5], [R + 0.15, y - 0.35], [R + 0.15, y], [0.4, y]]));
  parapet(b, 12, R, y, 1.15, rail, 'rail', 3);
}

function firstlight(b: MeshBuilder, dead: boolean): void {
  const c = colours(dead);
  steps(b, 8, c.step, c.trim);
  // The hall at its foot.
  sides(b, 8, 3.8, 3.3, (i, w) => {
    const a: Arch = i === 0 ? DOOR : { w: 1.35, sill: 1.4, top: 5, deep: 0.5 };
    bay(b, w, 6.8, a, c.white, c.deep, i === 0 ? c.dark : dead ? c.glass : c.warm);
    archBand(b, a, 0.24, 0.14, c.red);
    if (dead && i % 3 === 2) ivy(b, 0.9, 7, 1.7, 26, i, LEAF);
  });
  cornice(b, 8, 3.8, 10.1, 1, 0.7, c.trim, 2);
  parapet(b, 8, 4.2, 11.1, 1, c.trim, 'rail', 4);
  // The shaft, a red ribbon wound three times up it.
  const y0 = 11, y1 = 32, at = (y: number): number => 3.05 - 0.75 * ((y - y0) / (y1 - y0));
  paint(b, c.white, () => turned(b, 28, [[at(y0), y0], [at(y1), y1]]));
  const N = 96, turns = 3, wide = 3.5, rise = (y1 - y0 - wide) / N;
  paint(b, c.red, () => {
    for (let i = 0; i < N; i++) {
      const p = (k: number, up: number): [number, number, number] => {
        const y = y0 + k * rise + up, a = (k / N) * turns * TAU, r = at(y) + 0.09;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      };
      b.quad(p(i, 0), p(i + 1, 0), p(i + 1, wide), p(i, wide));
    }
  });
  for (const [a, y] of ([[0.35, 16], [2.5, 19], [4.4, 17], [1.2, 24.5], [3.4, 26.5], [5.5, 25]] as const))
    b.at(compose(rotationY(a), translation(0, y, at(y) + 0.1)), () => window(b, c, dead, 0, 0, 0.8, 1.7));
  if (dead) for (const [a, y, l] of [[0.9, 30, 6], [3.9, 22, 5], [5.1, 31, 4]] as const) b.at(compose(rotationY(a), translation(0, y, at(y) + 0.12)), () => crack(b, 0, 0, l, a, c.crack));
  gallery(b, c, 2.3, 3.75, 33.6, c.trim, c.iron);
  glasshouse(b, c, dead, 1.95, 33.6, 5.4);
  // The sun coming up: a dome of gold on a red collar, and its rays standing out all round.
  paint(b, c.red, () => turned(b, 24, [[1.9, 38.9], [2.75, 38.8], [2.75, 39.6], [2.1, 39.9]]));
  for (let i = 0; i < 14; i++) {
    if (dead && (i === 3 || i === 8)) continue;
    const long = (i % 2 ? 0.68 : 1) * (dead && i === 9 ? 0.5 : 1), a = (i / 14) * TAU;
    rib(b, a, [[1.6, 2.7, 39.2, 0.75], [2.7, 3.75, 39.2 + 3.1 * long, 0.62], [3.4 + long * 1.5, 3.55 + long * 1.7, 39.2 + 7.2 * long, 0.08]], c.ray, true);
  }
  paint(b, c.gold, () => turned(b, 24, [[2.1, 39.7], [2.2, 41], [1.9, 42.6], [1.1, 43.9], [0.4, 44.3], [0.26, 45], [0.62, 45.4], [0.62, 45.8], [0.2, 46.1], [0.14, 48.4], [0, 49]], { round: true }));
}

/** Where the Fallen Tower is broken: its stump's top, then the top of each drum, in the drawing's units. */
const BREAK = [11, 19.4, 27.8, 35] as const;
/** Radius of the stump's hall and of each drum. */
const DRUMS = [4.7, 4, 3.5, 3.05] as const;
/** The Fallen Tower's stump (0), its drums (1 to 3) and its crown (4), each where it stands. */
function fallenPart(b: MeshBuilder, part: number, dead: boolean): void {
  const c = colours(dead);
  if (part === 0) {
    steps(b, 8, c.step, c.trim, 5.9);
    sides(b, 8, DRUMS[0], 3.3, (i, w) => {
      const a: Arch = i === 0 ? DOOR : { w: 2, sill: 0.8, top: 5.8, deep: 0.9 };
      bay(b, w, BREAK[0] - 3.3, a, c.honey, c.deep, i === 0 || dead || i % 2 ? c.dark : c.warm);
      archBand(b, a, 0.36, 0.2, c.honeyDark);
      if (dead && i % 3 === 1) ivy(b, 1.2, 6.8, 2, 30, i, LEAF);
    });
    return;
  }
  if (part < 4) {
    const y = BREAK[part - 1]!, r = DRUMS[part]!, h = BREAK[part]! - y, n = 8;
    cornice(b, n, r, y, 1, 0.75, c.honeyDark, r - 1);
    // Giant arches right through it, the sky between them; the stair's core in the middle.
    const a: Arch = { w: r * 0.52, sill: 0.6, top: h - 2, deep: 0.75, cuts: 10 };
    sides(b, n, r, y + 1, (i, w) => {
      bay(b, w, h - 1, a, c.honey, c.deep);
      archBand(b, a, 0.26, 0.15, c.trim);
      if (dead && (i + part) % 4 === 0) crack(b, w * 0.4, h - 1.2, h * 0.6, i, c.crack);
    });
    paint(b, c.honeyDark, () => turned(b, 10, [[r - 0.75, y + 1], [r - 0.75, y + 1.6], [1, y + 1.6], [0.9, y + h - 1.6], [r - 0.75, y + h - 0.9], [r - 0.75, y + h]]));
    if (!dead) sides(b, 5, 0.95, y + 2.6, () => window(b, c, dead, 0, 0, 0.6, 1.8));
    return;
  }
  const y = BREAK[3];
  gallery(b, c, DRUMS[3], 4.2, y + 1.6, c.honeyDark, c.trim);
  paint(b, c.honeyDark, () => turned(b, 16, [[DRUMS[3], y], [DRUMS[3] + 0.3, y + 0.3], [DRUMS[3] + 0.3, y + 1.1]]));
  // The four horns and the ball of glass they hold.
  const f = y + 1.6;
  paint(b, c.trim, () => turned(b, 16, [[2.6, f], [2.6, f + 0.7], [1.7, f + 1.3], [1.4, f + 2.2], [2, f + 2.9]]));
  paint(b, dead ? c.glass : c.lamp, () => ball(b, 0, 42.2, 0, 2.75, 2.75, 18));
  b.at(translation(0, 42.2, 0), () => {
    hoop(b, 2.82, 0.17, c.iron);
    for (const q of [0, 1, 2]) b.at(compose(rotationY((q * TAU) / 6), rotationX(Math.PI / 2)), () => hoop(b, 2.82, 0.12, c.iron));
  });
  for (let i = 0; i < 4; i++) {
    const short = dead && i === 2;
    const horn = [[2.9, 4.2, f, 1.3], [3.3, 4.5, f + 3.5, 1.15], [3.2, 4.25, f + 7, 0.95], ...(short ? [] : [[2.6, 3.4, f + 10.4, 0.62], [1.6, 2, f + 13, 0.3], [0.9, 1.05, f + 14.2, 0.06]])] as [number, number, number, number][];
    rib(b, ((i + 0.5) / 4) * TAU, horn, c.honey, true);
  }
}

/** A broken rim at the top of the stump or a drum: the wall's thickness, dark inside, stones standing uneven. */
function rim(b: MeshBuilder, part: number, jagged: boolean): void {
  const c = colours(true), y = BREAK[part]!, r = DRUMS[part]!;
  paint(b, c.honeyDark, () => turned(b, 8, [[r, y - 0.01], [r - 0.75, y]]));
  paint(b, { color: '#3b3331', ink: 'hollow' }, () => turned(b, 8, [[r - 0.75, y], [r - 0.8, y - 1.8], [0, y - 1.8]]));
  if (jagged) sides(b, 8, r - 0.38, y - 0.1, (i, w) => {
    for (const k of [-1, 0, 1]) {
      const h = [1.7, 0.5, 2.4, 0, 1.2, 0.8, 0, 2, 1.1][(i * 3 + k + 1) % 9]!;
      if (h) paint(b, c.honey, () => b.boxAt([(k * w) / 3, 0, 0], [w / 3 - 0.08, h, 0.72], { skip: ['bottom'] }));
    }
  });
}

function wreckers(b: MeshBuilder, dead: boolean): void {
  const c = colours(dead);
  // The rock it is built on: boulders heaped round its foot, going down into the water.
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + (i % 3) * 0.13, r = 4.5 + (i % 4) * 0.45, up = i % 3;
    b.at(compose(rotationY(a), translation(0, up * 1.05 - 1, r - up * 0.55), rotationZ(i * 0.7), rotationX(i * 0.5)), () => paint(b, c.rock, () => ball(b, 0, 0, 0, 1.75 - up * 0.22, 1.45, 5)));
  }
  paint(b, c.rock, () => turned(b, 9, [[7, -7], [5.8, -0.5], [4.7, 1.8], [3.6, 3.4]]));
  const at = (y: number): number => 3.4 - 0.85 * Math.max(0, (y - 2) / 27.4), bands = 6;
  for (let i = 0; i < bands; i++) {
    const p = 2 + (27.4 * i) / bands, q = 2 + (27.4 * (i + 1)) / bands;
    paint(b, i % 2 ? c.white : c.navy, () => turned(b, 24, [[at(p), p], [at(q), q]]));
    paint(b, c.iron, () => turned(b, 24, [[at(q), q - 0.18], [at(q) + 0.16, q - 0.14], [at(q) + 0.16, q + 0.14], [at(q), q + 0.18]]));
  }
  for (const [a, y] of ([[0, 8.4], [1.9, 13], [4.3, 13], [0.4, 18], [2.6, 22], [5.2, 22.5]] as const))
    b.at(compose(rotationY(a), translation(0, y, at(y) + 0.1)), () => window(b, c, dead, 0, 0, 0.85, 1.6));
  b.at(translation(0, 2.6, at(3) - 0.5), () => {
    const d: Arch = { w: 1.6, sill: 0, top: 3.4, deep: 0.3 };
    bay(b, 2.7, 4.2, d, c.woodDark, c.dark, c.dark);
    paint(b, c.woodDark, () => b.box([-1.35, 0, -0.9], [1.35, 4.2, -0.01], { skip: ['s', 'bottom'] }));
  });
  // Ribs of wrecked ships standing round it, planks still on two of the gaps.
  const RIBS = 11, prof: [number, number, number, number][] = [[4.9, 5.5, -3, 0.62], [5.9, 6.5, 2.5, 0.6], [6.1, 6.65, 7, 0.54], [5.4, 5.9, 11.5, 0.46], [4.1, 4.5, 15, 0.34]];
  const ribAt = (i: number): number => ((i + 0.5) / RIBS) * TAU;
  for (let i = 0; i < RIBS; i++) if (i !== 0 && i !== RIBS - 1) rib(b, ribAt(i), prof.slice(0, i % 4 === 2 ? 4 : 5), i % 3 ? c.woodDark : c.wood, true);
  paint(b, c.wood, () => {
    for (const i of [2, 3, 6, 8]) for (const [y, r] of [[1.2, 6.15], [3, 6.5], [4.8, 6.6], ...(i % 2 ? [] : [[6.6, 6.62]])] as const) {
      const p = (a: number, dy: number): [number, number, number] => [Math.sin(a) * r, y + dy, Math.cos(a) * r], a0 = ribAt(i) - 0.1, a1 = ribAt(i + 1) + (y > 4 ? -0.16 : 0.1);
      b.quad(p(a0, 0), p(a1, 0.15), p(a1, 1.55), p(a0, 1.4));
      b.quad(p(a1, 0.15), p(a0, 0), p(a0, 1.4), p(a1, 1.55));
    }
  });
  // A ship's bow run into its seaward side, high over the rocks: its planks, its rail, its bowsprit and a gold figurehead.
  b.at(compose(rotationY(Math.PI), translation(0, 0, 0)), () => {
    const M = 8, at2 = (k: number): { z: number; w: number; deck: number; keel: number } => {
      const u = k / M;
      return { z: 1.6 + 8.6 * u, w: 2.9 * Math.sqrt(Math.max(0, 1 - u ** 2.2)), deck: 16.4 + 2.2 * u * u, keel: 10.2 + 6.4 * u ** 2.6 };
    };
    for (let k = 0; k < M; k++) {
      const p = at2(k), q = at2(k + 1);
      for (const s of [1, -1]) for (let j = 0; j < 4; j++) {
        // (Bulged: full at the deck, drawn in to the keel.)
        const e = (o: typeof p, v: number): [number, number, number] => [s * o.w * Math.sin((v * Math.PI) / 2) ** 0.7, o.keel + (o.deck - o.keel) * v, o.z];
        const quad: [number, number, number][] = [e(p, j / 4), e(q, j / 4), e(q, (j + 1) / 4), e(p, (j + 1) / 4)];
        paint(b, j === 3 ? c.navy : j === 2 ? c.trim : c.wood, () => b.quad(...((s < 0 ? quad : [...quad].reverse()) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]])));
      }
      paint(b, c.wood, () => b.quad([-p.w, p.deck - 0.2, p.z], [p.w, p.deck - 0.2, p.z], [q.w, q.deck - 0.2, q.z], [-q.w, q.deck - 0.2, q.z]));
      for (const s of [1, -1]) paint(b, c.woodDark, () => b.at(translation(s * (p.w - 0.1), p.deck - 0.2, p.z), () => b.boxAt([0, 0, 0.4], [0.3, 1, 0.9], { skip: ['bottom'] })));
    }
    strap(b, 0, [[17, 23.4], [13.5, 21.4], [10, 19.4], [6, 17.2]], 0.55, 0.5, c.woodDark);
    paint(b, c.gold, () => {
      ball(b, 0, 18.1, 10.5, 0.62, 0.75, 8);
      ball(b, 0, 16.6, 10.1, 0.72, 1.2, 8);
    });
  });
  if (dead) for (const [a, y, l] of [[0.8, 27, 6], [2.2, 17, 4], [4.9, 28, 5]] as const) b.at(compose(rotationY(a), translation(0, y, at(y) + 0.06)), () => crack(b, 0, 0, l, a, c.crack));
  gallery(b, c, 2.5, 3.8, 30.8, c.navy, c.iron);
  glasshouse(b, c, dead, 2.05, 30.8, 6);
  // An iron cage round the glass, its roof a black hat, a broken mast with its yard, its rags and a crow's nest.
  for (let i = 0; i < 6; i++) rib(b, ((i + 0.5) / 6) * TAU, [[3.3, 3.55, 30.8, 0.26], [3.35, 3.6, 34, 0.26], [2.6, 2.85, 37.4, 0.26]], c.iron, true);
  paint(b, c.navy, () => turned(b, 12, [[2.2, 36.7], [3.1, 36.8], [3.1, 37.2], [1.5, 38.9], [0.5, 41.2], [0, 41.4]]));
  b.at(compose(translation(0, 40, 0), rotationZ(-0.06)), () => {
    paint(b, c.woodDark, () => b.lathe([[0.42, 0], [0.28, 11.6], [0, 13]], { segments: 8 }));
    paint(b, c.wood, () => b.lathe([[0.5, 3.1], [1.25, 3.4], [1.35, 4.6], [1.15, 4.6], [1.1, 3.7], [0.3, 3.6]], { segments: 10 }));
    b.at(compose(translation(0, 8.4, 0), rotationZ(0.2)), () => {
      paint(b, c.woodDark, () => b.boxAt([0, -0.18, 0], [9.2, 0.36, 0.36]));
      paint(b, c.cloth, () => {
        const hem = [-2.6, -4.6, -3.2, -5.4, -3.8, -1.6, -2.4, -1.2], n = hem.length, w = 7.6;
        for (let i = 0; i + 1 < n; i++) {
          const x0 = -w / 2 + (w * i) / (n - 1), x1 = -w / 2 + (w * (i + 1)) / (n - 1), z0 = Math.sin(i * 1.7) * 0.4, z1 = Math.sin((i + 1) * 1.7) * 0.4;
          b.quad([x0, hem[i]!, z0], [x1, hem[i + 1]!, z1], [x1, -0.1, 0.2], [x0, -0.1, 0.2]);
          b.quad([x1, hem[i + 1]!, z1], [x0, hem[i]!, z0], [x0, -0.1, 0.2], [x1, -0.1, 0.2]);
        }
      });
    });
  });
}

const small = (b: MeshBuilder, f: () => void): void => void b.at(scaling(S, S, S), f);

export function chainMesh(look: ChainLook, state: 'dead' | 'lit'): MeshData {
  return cached(`chain-${look}-${state}`, () => {
    const b = new MeshBuilder({ ink: `chain-${look}` }), dead = state === 'dead';
    small(b, () => {
      if (look === 'stripes') firstlight(b, dead);
      else if (look === 'rock') wreckers(b, dead);
      else for (let i = 0; i <= 4; i++) fallenPart(b, i, dead);
    });
    return b.build();
  });
}

// ── the Fallen Tower in its pieces ──

/** Pieces on its stump: as many as the rules' courses (src/life/lights/lighthouses/fallen-tower). */
export const PIECES = 4;
/** A piece's own size (world units): the height it stands at when it is up, how tall it is and its radius. */
export function pieceSize(i: number): { y: number; tall: number; r: number } {
  const y = BREAK[i]!;
  return i >= 3 ? { y: y * S, tall: (51 - y) * S, r: 4.2 * S } : { y: y * S, tall: (BREAK[i + 1]! - y) * S, r: (DRUMS[i + 1]! + 0.5) * S };
}
/** The stump's height (world units). */
export const STUMP = BREAK[0] * S;

/** (Fighting 38) How each breaks: its stages in the drawing's units, S world units each. */
export const CHAIN_CUTS = {
  stripes: { scale: S, stages: [
    { name: 'steps', y0: -7, y1: 3.4, rings: 2, round: 7, r: 5.6, wall: 1 },
    { name: 'hall', y0: 3.4, y1: 11, rings: 2, round: 7, r: 3.9, wall: 0.8 },
    { name: 'shaft', y0: 11, y1: 32.5, rings: 5, round: 6, r: 2.7, wall: 0.7 },
    { name: 'gallery', y0: 32.5, y1: 34, rings: 1, round: 7, r: 3, wall: 0 },
    { name: 'lantern', y0: 34, y1: 38.8, rings: 1, round: 7, r: 1.95, wall: 0 },
    { name: 'sun', y0: 38.8, y1: 49, rings: 1, round: 7, r: 2.2, wall: 0 },
  ] },
  stone: { scale: S, stages: [
    { name: 'steps', y0: -7, y1: 3.3, rings: 2, round: 7, r: 5.9, wall: 1 },
    { name: 'hall', y0: 3.3, y1: BREAK[0], rings: 2, round: 8, r: DRUMS[0], wall: 0.8 },
    { name: 'drum 1', y0: BREAK[0], y1: BREAK[1], rings: 2, round: 8, r: DRUMS[1], wall: 0.7 },
    { name: 'drum 2', y0: BREAK[1], y1: BREAK[2], rings: 2, round: 8, r: DRUMS[2], wall: 0.7 },
    { name: 'drum 3', y0: BREAK[2], y1: BREAK[3], rings: 2, round: 7, r: DRUMS[3], wall: 0.6 },
    { name: 'crown', y0: BREAK[3], y1: 51, rings: 2, round: 7, r: 3, wall: 0 },
  ] },
  rock: { scale: S, stages: [
    { name: 'rock', y0: -7, y1: 3.4, rings: 1, round: 8, r: 5.6, wall: 0 },
    { name: 'foot', y0: 3.4, y1: 11, rings: 2, round: 7, r: 3.2, wall: 0.8 },
    { name: 'shaft', y0: 11, y1: 29.4, rings: 4, round: 6, r: 2.9, wall: 0.7 },
    { name: 'lantern', y0: 29.4, y1: 38, rings: 2, round: 7, r: 2.4, wall: 0 },
    { name: 'mast', y0: 38, y1: 53, rings: 2, round: 2, r: 1, wall: 0 },
  ] },
} as const;
/** The stump still standing (`jagged`: nothing on it yet). */
export function stumpMesh(jagged: boolean): MeshData {
  return cached(`chain-stump-${jagged ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: 'chain-stump' });
    small(b, () => {
      fallenPart(b, 0, true);
      rim(b, 0, jagged);
    });
    return b.build();
  });
}
/** Piece `i` (0 to PIECES - 1), its own foot at y 0. */
export function pieceMesh(i: number): MeshData {
  return cached(`chain-piece-${i}`, () => {
    const b = new MeshBuilder({ ink: `chain-piece-${i}` });
    small(b, () => b.at(translation(0, -BREAK[i]!, 0), () => {
      fallenPart(b, i + 1, true);
      if (i < 3) rim(b, i + 1, false);
      paint(b, { color: '#3b3331', ink: 'under' }, () => turned(b, 8, [[0, BREAK[i]! + 0.05], [DRUMS[Math.min(3, i + 1)]!, BREAK[i]!]]));
    }));
    return b.build();
  });
}
