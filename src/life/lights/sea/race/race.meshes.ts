// What the races are drawn with (Sea 44). Owner: Sea. Their feet at the water.
//
//   buoy       a gate's: a fat can striped red and cream (left), or green and cream (right), a staff with a pennant, about 2.4 tall;
//              the start's gold and chequered; the next gate's gilded, its cloth bigger
//   arch       a bridge of the Stacks' own rock from cliff to cliff, its crown under the helm's eye
//   boulder    what falls; `shadow` what is told of it on the water
//   the dock   a jetty on piles with its hut, the race board, a start mast; bunting between any two points
//   way        an arrowhead on the water, along the way to the next two gates
//   streak     the lee of a boat ahead; `scrap` a bit of paper over the winner

import { translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';

const RED = '#d9523f', CREAM = '#f7ecd2', TAR = '#45434a', GOLD = '#f0b83c', STAFF = '#8a5a34';

/** Two-sided, a cloth from its hoist (x 0) out to x 1, waved. */
function cloth(b: MeshBuilder, y: number, w: number, h: number, tail: number, paint: (i: number, j: number) => string, n = 6, m = 4): void {
  const at = (i: number, j: number): Vec3 => {
    const u = i / n, v = j / m - 0.5;
    return [0.05 + u * w, y + v * h * (1 - (1 - tail) * u), Math.sin(u * 5.2) * 0.09 * u];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.with({ color: paint(i, j), pattern: PATTERN.none, ink: `cloth-${paint(i, j)}` }, () => {
    b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    b.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
  });
}

const GREEN = '#4f9f7c', INK = '#3c3a44';
export type BuoyLook = 'left' | 'right' | 'start';
export const buoyMesh = (look: BuoyLook, next = false): MeshData =>
  cached(`race-buoy:${look}:${next}`, () => {
    const b = new MeshBuilder({ ink: `race-buoy-${look}-${next}` }), start = look === 'start', main = start ? GOLD : next ? '#ffc93c' : look === 'left' ? RED : GREEN;
    b.with({ color: TAR, pattern: PATTERN.none, ink: 'float' }, () => b.lathe([[0, -0.3], [0.62, -0.25], [0.74, 0], [0.7, 0.17], [0.55, 0.24]], { segments: 16 }));
    const r = (k: number): number => 0.55 - 0.36 * k * k;
    [main, CREAM, main, CREAM].forEach((color, i) => b.with({ color, pattern: PATTERN.none, ink: `band${i}` }, () => b.lathe([[r(i / 4), 0.24 + i * 0.26], [r((i + 0.5) / 4), 0.37 + i * 0.26], [r((i + 1) / 4), 0.5 + i * 0.26], ...(i === 3 ? ([[0, 1.29]] as [number, number][]) : [])], { segments: 16 })));
    const tall = next || start ? 3 : 2.5;
    b.with({ color: STAFF, pattern: PATTERN.planks, ink: 'staff' }, () => stick(b, [0, 1.2, 0], [0, tall, 0], 0.075));
    if (start) cloth(b, tall - 0.4, 1.25, 0.78, 1, (i, j) => ((i + j) % 2 ? INK : CREAM));
    else cloth(b, tall - 0.34, next ? 1.35 : 0.95, next ? 0.78 : 0.55, 0.12, () => main, 6, 2);
    return b.build();
  });

const ROCK = '#c8b59c', TOP = '#d9d0c0', MOSS = '#a9bb7d', WOOD = '#b98a58', PILE = '#7d5a3c', ROOF = '#c9604a', WALL = '#f3e6cc';
const noise = (i: number, j: number): number => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The Stacks' buff stone as the land's shader makes it there (render/shaders/surface.ts stoneTint; what is spawned is drawn without it), its shades, its top, its foot. */
const BUFF = ['#d1b48d', '#c3a680', '#d9bf9b', '#bea17b', '#cdb089'] as const, BUFF_TOP = '#e2ceaf', BUFF_FOOT = '#b99c77';
/** The arch's stones are cut to steps this high. */
const STEP = 0.4;

/**
 * An arch along +x, `wide` from foot to foot, its crown `high` over the sea: upright square columns of stone, as the cliffs it
 * joins (World 19). Its opening is stepped, and nowhere lower than a round eye `high - thick` tall: masts and the helm's eye go under.
 */
export const archMesh = (wide: number, high: number, thick: number, seed: number): MeshData =>
  cached(`race-arch:${wide.toFixed(2)}:${high}:${thick}:${seed}`, () => {
    const b = new MeshBuilder({ ink: `race-arch-${seed}` }), open = high - thick, half = wide / 2 - 0.15, end = wide / 2 + 2.4;
    const cuts = [-end, -half];
    for (let i = 0; cuts.at(-1)! < half - 1; i++) cuts.push(cuts.at(-1)! + 0.5 + noise(i, seed + 1) * 0.45);
    cuts.push(half, end);
    const cols = cuts.slice(1).map((_, i) => {
      const x0 = cuts[i]!, x1 = cuts[i + 1]!, foot = i === 0 || i + 2 === cuts.length, g = (i + seed) >> 1;
      // (The round eye over this column: highest at its side nearest the middle.)
      const c = Math.min(1, x0 <= 0 && x1 >= 0 ? 0 : Math.min(Math.abs(x0), Math.abs(x1)) / half), eye = Math.sqrt(1 - c * c), e = c ** 3;
      const y0 = foot ? -0.5 : Math.min(open + 0.2, Math.ceil((eye ** 0.8 * open - 0.4 * (1 - eye)) / STEP) * STEP);
      const y1 = Math.max(y0 + thick * 0.75, Math.round((high * (0.88 + 0.12 * eye) + (noise(g, seed + 5) - 0.5) * 0.9) / STEP) * STEP);
      // (Two or so columns stand out together, as a buttress, one a step further. Each has its own ink: two of one ink show dots along their joint.)
      const step = i % 2 ? 0.14 : 0, z1 = 1 + e * 0.9 + noise(g, seed + 9) * 0.5 + step, z0 = -1 - e * 0.9 - noise(g, seed + 13) * 0.5 - step;
      return { x0, x1, y0, y1, z0, z1, foot };
    });
    cols.forEach(({ x0, x1, y0, y1, z0, z1, foot }, i) => {
      // (An end face the next column covers is left out.)
      const hid = (n: number, lo: number, hi: number): boolean => {
        const o = cols[n];
        return !!o && o.y0 <= lo && o.y1 >= hi && o.z0 <= z0 && o.z1 >= z1;
      };
      const green = !foot && noise(i >> 2, seed + 2) > 0.45;
      for (let y = y0, k = 0; y < y1 - 0.01; k++) {
        let to = y + 0.9 + noise(i * 5 + k, seed + 3) * 1.1;
        if (y1 - to < 0.8) to = y1;
        b.with({ color: BUFF[Math.floor(noise(i * 3 + k, seed + 7) * 5)]!, pattern: PATTERN.none, ink: `stone${i}-${noise(i * 5 + k, seed + 21) > (foot ? 0 : 0.6) ? k : ''}` }, () => b.box([x0, y, z0], [x1, to, z1], { skip: ['top', ...(k ? (['bottom'] as const) : []), ...(hid(i + 1, y, to) ? (['e'] as const) : []), ...(hid(i - 1, y, to) ? (['w'] as const) : [])] }));
        y = to;
      }
      if (foot) b.with({ color: BUFF_FOOT, pattern: PATTERN.none, ink: `foot${i}` }, () => b.box([x0 - 0.02, y0, z0 - 0.02], [x1 + 0.02, 0.35, z1 + 0.02], { skip: ['top', 'bottom'] }));
      if (green) b.with({ color: MOSS, pattern: PATTERN.none, ink: 'turf' }, () => b.box([x0 - 0.03, y1 - 0.12 - noise(i, seed + 19) ** 2 * 0.45, z0 - 0.03], [x1 + 0.03, y1 + 0.02, z1 + 0.03], { skip: ['bottom'] }));
      else b.with({ color: BUFF_TOP, pattern: PATTERN.none, ink: `top${i}` }, () => b.box([x0, y1 - 1, z0], [x1, y1, z1], { only: ['top'] }));
    });
    return b.build();
  });

/** A broken lump of the cliff, about 1 half wide, its middle at the origin. */
export const boulderMesh = (look: number): MeshData =>
  cached(`race-boulder:${look}`, () => {
    const b = new MeshBuilder({ ink: `race-boulder-${look}` }), rows = 5, segs = 9;
    const at = (i: number, j: number): Vec3 => {
      const a = (j / segs) * Math.PI * 2, v = (i / rows) * Math.PI, r = i === 0 || i === rows ? 0.86 : 0.8 + noise(i * 7 + (j % segs), look) * 0.42;
      return [Math.sin(v) * Math.cos(a) * r, -Math.cos(v) * r * 0.86, Math.sin(v) * Math.sin(a) * r];
    };
    for (let i = 0; i < rows; i++) for (let j = 0; j < segs; j++) b.with({ color: i >= rows - 1 ? TOP : noise(i + j * 3, look + 3) > 0.7 ? '#b7a389' : ROCK, pattern: PATTERN.rock, ink: i >= rows - 1 ? 'top' : 'boulder' }, () => {
      if (i === 0) b.tri(at(0, 0), at(1, j), at(1, j + 1));
      else if (i === rows - 1) b.tri(at(i, j), at(rows, 0), at(i, j + 1));
      else b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    });
    return b.build();
  });
/** What is told of a rock on the water: its shadow, and a ring round where it will lie (1 half wide). */
export const shadowMesh = (): MeshData =>
  cached('race-shadow', () => {
    const b = new MeshBuilder({ ink: 'race-shadow' });
    b.with({ color: '#3f6f9b', pattern: PATTERN.none, ink: 'shade' }, () => b.lathe([[0.86, 0], [0, 0.004]], { segments: 22 }));
    b.with({ color: '#e8674f', pattern: PATTERN.none, ink: 'ring' }, () => b.lathe([[1.06, 0.004], [0.92, 0.012]], { segments: 26 }));
    return b.build();
  });
/** An arrowhead of gold lying on the water, pointing along +z, about 2.4 wide: the way to the next gates. */
export const wayMesh = (): MeshData =>
  cached('race-way', () => {
    const b = new MeshBuilder({ ink: 'race-way' });
    b.with({ color: '#ffd65c', pattern: PATTERN.none, ink: 'way' }, () => {
      for (const s of [-1, 1] as const) {
        const q: Vec3[] = [[0, 0, 1], [0, 0, 0.18], [s * 1.2, 0, -0.95], [s * 1.2, 0, -0.13]];
        b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
        b.quad(q[3]!, q[2]!, q[1]!, q[0]!);
      }
    });
    return b.build();
  });
export const streakMesh = (): MeshData =>
  cached('race-streak', () => {
    const b = new MeshBuilder({ ink: 'terrain' });
    b.with({ color: '#ffffff', pattern: PATTERN.none, ink: 'sea' }, () => b.quad([-0.045, 0, 0.8], [0.045, 0, 0.8], [0.02, 0, -0.8], [-0.02, 0, -0.8]));
    return b.build();
  });
const PAPER = [RED, GOLD, GREEN, '#7fb2dc', '#a67bb8'];
export const scrapMesh = (k: number): MeshData =>
  cached(`race-scrap:${k % 5}`, () => {
    const b = new MeshBuilder({ ink: `race-scrap-${k % 5}` });
    b.with({ color: PAPER[k % 5]!, pattern: PATTERN.none, ink: 'scrap' }, () => {
      b.quad([-0.12, -0.08, 0], [0.12, -0.08, 0], [0.12, 0.08, 0], [-0.12, 0.08, 0]);
      b.quad([-0.12, 0.08, 0], [0.12, 0.08, 0], [0.12, -0.08, 0], [-0.12, -0.08, 0]);
    });
    return b.build();
  });
/** A gold medal's pennant at a masthead, flying along +x. */
export const trophyMesh = (): MeshData =>
  cached('race-trophy', () => {
    const b = new MeshBuilder({ ink: 'race-trophy' });
    cloth(b, 0, 1.15, 0.34, 0.1, (i) => (i < 2 ? CREAM : GOLD), 6, 2);
    return b.build();
  });

/** Bunting from a to b, hanging `sag` lower in the middle. */
export function bunting(b: MeshBuilder, a: Vec3, c: Vec3, sag: number, flags: number): void {
  const at = (u: number): Vec3 => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - 4 * sag * u * (1 - u), a[2] + (c[2] - a[2]) * u];
  for (let i = 0; i < flags; i++) {
    const p = at(i / flags), q = at((i + 1) / flags), m = at((i + 0.5) / flags), low: Vec3 = [m[0], m[1] - 0.42, m[2]];
    b.with({ color: STAFF, pattern: PATTERN.none, ink: 'cord' }, () => stick(b, p, q, 0.03));
    b.with({ color: [RED, CREAM, GOLD, GREEN, '#7fb2dc'][i % 5]!, pattern: PATTERN.none, ink: `flag${i % 5}`, sway: 0.5 }, () => {
      const u = 0.12, l: Vec3 = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u], r: Vec3 = [q[0] - (q[0] - p[0]) * u, q[1] - (q[1] - p[1]) * u, q[2] - (q[2] - p[2]) * u];
      b.tri(l, low, r);
      b.tri(r, low, l);
    });
  }
}
export const buntingMesh = (key: string, spans: readonly (readonly [Vec3, Vec3])[]): MeshData =>
  cached(`race-bunting:${key}`, () => {
    const b = new MeshBuilder({ ink: `race-bunting-${key}` });
    for (const [a, c] of spans) bunting(b, a, c, 0.35, Math.max(4, Math.round(Math.hypot(a[0] - c[0], a[2] - c[2]) / 0.75)));
    return b.build();
  });

/** The jetty, from x 0 at the rock to `long`, its deck at y `deck`: piles, planks, the hut at its root, the board of the races, barrels, the start mast at its head. */
export const dockMesh = (long: number, half: number, deck: number): MeshData =>
  cached(`race-dock:${long}:${half}`, () => {
    const b = new MeshBuilder({ ink: 'race-dock' });
    b.with({ color: PILE, pattern: PATTERN.bark, ink: 'pile' }, () => {
      for (let x = 0.5; x <= long; x += 1.85) for (const z of [-half + 0.08, half - 0.08]) b.at(translation(x, 0, z), () => b.lathe([[0.13, -0.9], [0.13, deck + 0.34], [0, deck + 0.42]], { segments: 7 }));
    });
    for (let i = 0, x = -0.6; x < long; x += 0.42, i++) b.with({ color: noise(i, 4) > 0.6 ? '#c89a66' : noise(i, 8) > 0.6 ? '#a97b4c' : WOOD, pattern: PATTERN.planksAcross, ink: `plank${i % 2}` }, () => b.box([x, deck - 0.1, -half - (noise(i, 1) - 0.5) * 0.14], [Math.min(long, x + 0.39), deck, half + (noise(i, 2) - 0.5) * 0.14]));
    // The hut: plaster, a red shingled roof, a round window, a striped awning over its counter.
    const hx = 1.3, hy = deck, w = 1.05, d = half - 0.12;
    b.with({ color: WALL, pattern: PATTERN.plaster, ink: 'hut' }, () => b.box([hx - w, hy, -d], [hx + w, hy + 1.45, d - 0.35], { skip: ['bottom'] }));
    b.with({ color: ROOF, pattern: PATTERN.shingles, ink: 'roof' }, () => {
      const y = hy + 1.4, top = y + 0.95, o = 0.22, z0 = -d - o, z1 = d - 0.35 + o, zm = (z0 + z1) / 2;
      b.quad([hx - w - o, y, z1], [hx + w + o, y, z1], [hx + w + o, top, zm], [hx - w - o, top, zm]);
      b.quad([hx + w + o, y, z0], [hx - w - o, y, z0], [hx - w - o, top, zm], [hx + w + o, top, zm]);
      b.tri([hx + w + o, y, z1], [hx + w + o, y, z0], [hx + w + o, top, zm]);
      b.tri([hx - w - o, y, z0], [hx - w - o, y, z1], [hx - w - o, top, zm]);
    });
    b.with({ color: PILE, pattern: PATTERN.planks, ink: 'door' }, () => b.box([hx + w - 0.02, hy, -0.55], [hx + w + 0.05, hy + 1.05, 0.05]));
    // The board of the races: two posts, a little roof, papers pinned up, a gilt cup over it.
    const X = 4.4, Z = -half + 0.25;
    b.with({ color: STAFF, pattern: PATTERN.planks, ink: 'board-post' }, () => {
      stick(b, [X - 0.95, deck, Z], [X - 0.95, deck + 2.15, Z], 0.12);
      stick(b, [X + 0.95, deck, Z], [X + 0.95, deck + 2.15, Z], 0.12);
    });
    b.with({ color: '#8d6540', pattern: PATTERN.planks, ink: 'board' }, () => b.box([X - 0.95, deck + 0.7, Z - 0.05], [X + 0.95, deck + 1.95, Z + 0.05]));
    b.with({ color: ROOF, pattern: PATTERN.shingles, ink: 'board-roof' }, () => {
      b.quad([X - 1.2, deck + 2.02, Z + 0.4], [X + 1.2, deck + 2.02, Z + 0.4], [X + 1.2, deck + 2.42, Z], [X - 1.2, deck + 2.42, Z]);
      b.quad([X + 1.2, deck + 2.02, Z - 0.4], [X - 1.2, deck + 2.02, Z - 0.4], [X - 1.2, deck + 2.42, Z], [X + 1.2, deck + 2.42, Z]);
    });
    [[-0.62, 1.5, CREAM], [0, 1.52, '#f6dfa4'], [0.62, 1.48, CREAM], [-0.6, 0.98, '#cfe2ee'], [0.02, 0.96, CREAM], [0.6, 1, '#f1c5b4']].forEach(([x, y, c], i) => b.with({ color: c as string, pattern: PATTERN.none, ink: `paper${i}` }, () => {
      for (const s of [1, -1]) b.box([X + (x as number) - 0.23, deck + (y as number) - 0.2, Z + (s > 0 ? 0.05 : -0.07)], [X + (x as number) + 0.23, deck + (y as number) + 0.22, Z + (s > 0 ? 0.07 : -0.05)]);
    }));
    b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'cup' }, () => b.at(translation(X, deck + 2.4, Z), () => b.lathe([[0.16, 0], [0.05, 0.1], [0.05, 0.2], [0.2, 0.34], [0.24, 0.56], [0.2, 0.56]], { segments: 12 })));
    for (const [x, z] of [[2.95, half - 0.45], [3.45, half - 0.4], [3.2, half - 0.75]] as const) b.with({ color: '#a8713f', pattern: PATTERN.planks, ink: `barrel${x}` }, () => b.at(translation(x, deck, z), () => b.lathe([[0.2, 0], [0.26, 0.25], [0.2, 0.5], [0, 0.5]], { segments: 10 })));
    // The start mast at its head: a yard with the chequered cloth.
    const M = long - 0.45;
    b.with({ color: STAFF, pattern: PATTERN.planks, ink: 'mast' }, () => stick(b, [M, deck, 0], [M, deck + 4.6, 0], 0.13));
    b.with({ color: GOLD, pattern: PATTERN.metal, ink: 'truck' }, () => b.at(translation(M, deck + 4.6, 0), () => b.lathe([[0.02, 0], [0.15, 0.1], [0, 0.26]], { segments: 10 })));
    b.at(translation(M, 0, 0), () => cloth(b, deck + 3.9, 1.8, 1.15, 1, (i, j) => ((i + j) % 2 ? INK : CREAM), 8, 5));
    return b.build();
  });
