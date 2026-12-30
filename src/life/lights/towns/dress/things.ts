// The small things of a composed town and its islands (World 21), as meshes: what its recipe names (src/world/big/
// near-places.ts `NearThing`) and the game's blocks have no piece for. Each stands on y = 0, its front to +Z, drawn a
// little larger than life so it reads from a ship's helm. Owner: World.

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { surf } from '@/parts/lights/surf';
import { boatPaint } from '@/parts/actors/boats/paint';
import { drawHull, stick, thwart } from '@/parts/actors/boats/hull';
import { rowboatSpec } from '@/parts/actors/boats/rowboat.part';
import { lump } from '@/parts/ground/kit';
import { lantern } from '@/parts/props/kit';
import { RAMPS, PALETTE } from '@/style/palette';
import type { NearThing } from '@/world/big/near-places';

const POST = '#8a6a4c', DARK = '#6d5442', NET = '#5f8f8a', CORK = '#e8a35c', FISH = '#dfe6ea', ROPE = '#d9c39a', IRON = '#4b4a4d';

/** A net between posts `n` bays long: a rope sagging from post to post, the mesh hanging from it, corks along its foot. */
function nets(b: MeshBuilder, n: number, look: number): void {
  const bay = 1.05, high = 0.98, x0 = (-n * bay) / 2;
  b.setPattern(PATTERN.planks).setInk('posts').setColor(POST);
  for (let i = 0; i <= n; i++) b.at(place(x0 + i * bay, 0, 0), () => b.lathe([[0.05, 0], [0.04, high + 0.12]], { segments: 6, capTop: true }));
  const colour = look % 2 ? '#a8694f' : NET;
  for (let i = 0; i < n; i++) {
    const at = (u: number, v: number): Vec3 => {
      const top = high - 0.13 * Math.sin(u * Math.PI);
      return [x0 + (i + u) * bay, top - v * (top - 0.14 - 0.06 * Math.sin(u * 9 + i)), 0.07 * Math.sin(v * Math.PI) + 0.03 * Math.sin(u * 11 + i * 2) * v];
    };
    b.setPattern(PATTERN.none).setInk('net').setColor(colour);
    const U = 9, V = 6, w = 0.016;
    // Strips both ways, their gaps open: a net, never a sheet.
    for (let k = 0; k <= U; k++) for (let j = 0; j < V; j++) ribbon(b, at(k / U, j / V), at(k / U, (j + 1) / V), w, 0);
    for (let j = 0; j <= V; j++) for (let k = 0; k < U; k++) ribbon(b, at(k / U, j / V), at((k + 1) / U, j / V), 0, j === 0 ? 0.028 : w);
    b.setInk('corks').setColor(CORK);
    for (let k = 0; k <= 4; k++) {
      const p = at((k + 0.5) / 5, 1);
      b.boxAt([p[0], p[1] - 0.04, p[2]], [0.08, 0.075, 0.08]);
    }
  }
}
/** A flat strip from one point to another, seen from both sides: `w` its half width across (x), `h` its half height (y). */
function ribbon(b: MeshBuilder, p: Vec3, q: Vec3, w: number, h: number): void {
  const a: Vec3 = [p[0] - w, p[1] - h, p[2]], c: Vec3 = [p[0] + w, p[1] + h, p[2]], d: Vec3 = [q[0] + w, q[1] + h, q[2]], e: Vec3 = [q[0] - w, q[1] - h, q[2]];
  b.quad(a, c, d, e);
  b.quad(e, d, c, a);
}

/** A rack of fish drying, `n` bays: two rails on trestles, the catch hung close along both. */
function rack(b: MeshBuilder, n: number): void {
  const L = n * 0.9, h = 0.92;
  b.setPattern(PATTERN.planks).setInk('trestles').setColor(DARK);
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + (i * L) / n;
    stick(b, [x, 0, -0.27], [x, h + 0.08, 0.03], 0.04);
    stick(b, [x, 0, 0.27], [x, h + 0.08, -0.03], 0.04);
  }
  b.setInk('rails').setColor(POST);
  for (const [y, z] of [[h, 0], [h * 0.6, 0.15], [h * 0.6, -0.15]] as const) stick(b, [-L / 2 - 0.1, y, z], [L / 2 + 0.1, y, z], 0.035);
  b.setPattern(PATTERN.none).setInk('fish');
  const each = Math.round(L / 0.13);
  for (let i = 0; i < each; i++) {
    const x = -L / 2 + 0.09 + (i * (L - 0.18)) / (each - 1);
    b.setColor(i % 4 === 1 ? '#c9b9a0' : FISH);
    for (const [y, z] of [[h, 0], [h * 0.6, 0.15]] as const) {
      const l = 0.23 + 0.04 * ((i * 7) % 3);
      // A body and its tail: two flat diamonds, thick enough to be seen from the end.
      b.boxAt([x, y - l, z], [0.055, l - 0.05, 0.04]);
      b.boxAt([x, y - 0.06, z], [0.085, 0.035, 0.02]);
    }
  }
}

/** The harbour's crane: a round stone foot, a boarded house that turns on it under a little roof, its long jib over the water (+Z), a net of goods on the hook. */
function crane(b: MeshBuilder): void {
  b.setPattern(PATTERN.stone).setInk('foot').setColor(PALETTE.stoneShade);
  b.lathe([[0.62, 0], [0.56, 0.42], [0, 0.42]], { segments: 12 });
  b.setPattern(PATTERN.planks).setInk('house').setColor(RAMPS.wood[0]!);
  b.box([-0.46, 0.42, -0.62], [0.46, 1.5, 0.34]);
  b.setInk('frame').setColor(DARK);
  for (const x of [-0.47, 0.47]) {
    for (const z of [-0.62, 0.34]) b.box([x - 0.05, 0.42, z - 0.05], [x + 0.05, 1.54, z + 0.05]);
    stick(b, [x, 0.46, -0.6], [x, 1.46, 0.3], 0.05);
  }
  // The great wheel at its side.
  b.setInk('wheel').setColor(POST);
  for (const x of [0.54, 0.7]) for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, c = ((i + 1) / 14) * Math.PI * 2, r = 0.52, y = 0.98, z = -0.14;
    stick(b, [x, y + Math.sin(a) * r, z + Math.cos(a) * r], [x, y + Math.sin(c) * r, z + Math.cos(c) * r], 0.045);
    if (i % 3 === 0 && x > 0.6) stick(b, [x, y, z], [x, y + Math.sin(a) * r, z + Math.cos(a) * r], 0.035);
  }
  // The roof.
  b.setPattern(PATTERN.shingles).setInk('roof').setColor(RAMPS.roof[0]!);
  const w = 0.58, y0 = 1.48, y1 = 2.02, z0 = -0.76, z1 = 0.48;
  b.quad([w, y0, z1], [w, y0, z0], [0, y1, z0], [0, y1, z1]);
  b.quad([-w, y0, z0], [-w, y0, z1], [0, y1, z1], [0, y1, z0]);
  b.setPattern(PATTERN.planks).setInk('gable').setColor(RAMPS.wood[2]!);
  b.tri([-w, y0, z1], [w, y0, z1], [0, y1, z1]);
  b.tri([w, y0, z0], [-w, y0, z0], [0, y1, z0]);
  // The jib, stayed, and what hangs from it.
  b.setInk('jib').setColor(DARK);
  const tip: Vec3 = [0, 2.72, 2.15];
  for (const x of [-0.14, 0.14]) stick(b, [x, 1.3, 0.3], [x * 0.3, tip[1], tip[2]], 0.075);
  stick(b, [0, 1.98, -0.3], [0, 2.75, 0.55], 0.06);
  b.setInk('rope').setColor(ROPE);
  stick(b, [0, 2.75, 0.55], tip, 0.022);
  stick(b, [0, tip[1], tip[2]], [0, 1.35, tip[2]], 0.02);
  b.setInk('load').setColor('#c49a5e');
  lump(b, 0, 1.12, tip[2], 0.25, 0.25, 0.25, { seg: 8, rings: 5 });
  b.setInk('net').setColor(ROPE);
  for (let i = 0; i < 4; i++) stick(b, [Math.cos(i * 1.57) * 0.2, 1.24, tip[2] + Math.sin(i * 1.57) * 0.2], [0, 1.45, tip[2]], 0.014);
}

/** A rowing boat, `size` times the game's: her oars in her. Upright on the water, or drawn up and leaning on her bilge. */
function boat(b: MeshBuilder, look: number, up: boolean, size: number): void {
  b.push().translate(0, up ? 0.055 * size : 0, 0).rotateZ(up ? 0.3 : 0).scale(size);
  const paint = boatPaint(look), hull = drawHull(b, rowboatSpec(), paint);
  b.with({ color: paint.seat, ink: 'thwarts' }, () => {
    for (const t of [0.2, 0.45, 0.68]) thwart(b, hull, t, 0.075, hull.sheer(t) - 0.024);
  });
  b.with({ color: paint.spar, ink: 'oars' }, () => {
    for (const s of [-1, 1]) stick(b, [s * 0.05, hull.sheer(0.4), hull.z(0.12, 0.06)], [s * 0.03, hull.sheer(0.8) + 0.02, hull.z(0.9, 0.08)], 0.014);
  });
  b.pop();
}

/** The smokehouse: tall tarred boards on a stone foot under a steep roof, its ridge open for the smoke, the door ajar on the fire. */
function smokehouse(b: MeshBuilder): void {
  const w = 0.42, d = 0.42, e = 1.12, r = 1.72;
  b.setPattern(PATTERN.stone).setInk('foot').setColor(PALETTE.stoneShade);
  b.boxAt([0, 0, 0], [2 * w + 0.12, 0.16, 2 * d + 0.12], { skip: ['bottom'] });
  b.setPattern(PATTERN.planks).setInk('walls').setColor('#7b6250');
  b.box([-w, 0.16, -d], [w, e, d]);
  b.tri([-w, e, d], [w, e, d], [0, r, d]);
  b.tri([w, e, -d], [-w, e, -d], [0, r, -d]);
  b.setPattern(PATTERN.glow).setInk('fire').setColor('#ffb14d');
  b.box([-0.1, 0.18, d], [0.12, 0.72, d + 0.012]);
  b.setPattern(PATTERN.planks).setInk('door').setColor('#a07c5c');
  b.push().translate(-0.12, 0, d).rotateY(-0.9).translate(-0.13, 0, 0);
  b.box([-0.13, 0.18, 0], [0.13, 0.76, 0.03]);
  b.pop();
  b.setPattern(PATTERN.shingles).setInk('roof').setColor('#a8574a');
  const o = 0.11, y = e - 0.1;
  b.quad([w + o, y, d + o], [w + o, y, -d - o], [0.05, r, -d - o], [0.05, r, d + o]);
  b.quad([-w - o, y, -d - o], [-w - o, y, d + o], [-0.05, r, d + o], [-0.05, r, -d - o]);
  b.setInk('louvre').setColor(DARK).setPattern(PATTERN.planks);
  b.box([-0.13, r - 0.08, -0.3], [0.13, r + 0.12, 0.3]);
  b.setInk('cap').setColor('#a8574a').setPattern(PATTERN.shingles);
  b.box([-0.2, r + 0.12, -0.36], [0.2, r + 0.18, 0.36]);
}

/** What stands about on a quay: barrels, a crate, a heap of withy pots, a coil of rope. */
function goods(b: MeshBuilder, look: number): void {
  const barrel = (x: number, z: number, s = 1): void => {
    b.setPattern(PATTERN.planks).setInk(`barrel${x}`).setColor(RAMPS.wood[look % 2 ? 3 : 5]!);
    b.at(place(x, 0, z), () => b.lathe([[0.13 * s, 0], [0.17 * s, 0.17 * s], [0.13 * s, 0.36 * s], [0, 0.35 * s]], { segments: 9 }));
    b.setInk('hoop').setColor(IRON).setPattern(PATTERN.none);
    b.at(place(x, 0, z), () => b.lathe([[0.162 * s, 0.09 * s], [0.166 * s, 0.12 * s]], { segments: 9 }));
  };
  const pot = (x: number, y: number, z: number): void => {
    b.setPattern(PATTERN.stripes).setInk(`pot${x}${y}`).setColor('#b98f5b');
    b.at(place(x, y, z), () => b.lathe([[0.17, 0], [0.17, 0.12], [0.1, 0.22], [0, 0.23]], { segments: 8 }));
  };
  const crate = (x: number, y: number, z: number, s: number): void => {
    b.setPattern(PATTERN.planks).setInk(`crate${x}${y}`).setColor(RAMPS.wood[2]!);
    b.boxAt([x, y, z], [s, s * 0.8, s], { skip: ['bottom'] });
  };
  if (look % 3 === 0) {
    barrel(-0.28, 0);
    barrel(0.08, -0.12);
    barrel(-0.05, 0.24, 0.85);
    crate(0.42, 0, 0.05, 0.32);
  } else if (look % 3 === 1) {
    for (const [x, z] of [[-0.3, 0], [0.06, 0.04], [0.4, -0.02]] as const) pot(x, 0, z);
    for (const x of [-0.12, 0.24]) pot(x, 0.22, 0.02);
  } else {
    crate(-0.25, 0, 0, 0.36);
    crate(0.16, 0, 0.05, 0.36);
    crate(-0.06, 0.29, 0.02, 0.32);
    barrel(0.5, 0.02);
  }
}

/** A round stack of hay on its staddle, thatched to a point. */
function hay(b: MeshBuilder): void {
  b.setPattern(PATTERN.thatch).setInk('hay').setColor('#e3c06f');
  b.lathe([[0.42, 0], [0.5, 0.35], [0.46, 0.55], [0.2, 0.95], [0, 1.08]], { segments: 11 });
}

/** A split log pile, its ends to the front. */
function logs(b: MeshBuilder): void {
  b.setPattern(PATTERN.bark);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
    b.setInk(`log${row}${i}`).setColor(RAMPS.wood[(row + i) % 2 ? 3 : 7]!);
    b.push().translate((i - (4 - row) / 2) * 0.2, 0.1 + row * 0.17, -0.35).rotateX(Math.PI / 2);
    b.lathe([[0.098, 0], [0.098, 0.7], [0, 0.7]], { segments: 7, capBottom: true });
    b.pop();
  }
}

/** A quay's lamp: a stout iron post, its lantern bigger than a street's, a bollard's rope ring. */
function lamp(b: MeshBuilder): void {
  b.setPattern(PATTERN.metal).setInk('post').setColor(IRON);
  b.lathe([[0.1, 0], [0.09, 0.08], [0.04, 0.16], [0.032, 1.02]], { segments: 7 });
  b.at(place(0, 1.02, 0), () => lantern(b, 0.24, 'quay-lantern'));
}

/** A sea stack: grey rock in three leaning steps, grass on its head, white at its foot. */
function stack(b: MeshBuilder, look: number): void {
  const k = 0.9 + 0.18 * (look % 3);
  surf(b, 0, 0, 0, 0.86 * k, look * 1.3);
  b.setPattern(PATTERN.rock).setInk('rock').setColor('#b9a893');
  b.push().scale(k).rotateY(look * 1.3);
  b.lathe([[0.82, -0.3], [0.74, 0.35], [0.56, 0.5], [0.6, 1.25], [0.42, 1.4], [0.46, 2.2], [0, 2.22]], { segments: 7, smooth: false });
  b.setPattern(PATTERN.grass).setInk('grass').setColor(PALETTE.grass);
  b.lathe([[0.49, 2.16], [0.46, 2.32], [0, 2.38]], { segments: 7, smooth: false });
  b.pop();
}

const DRAW: Record<NearThing['kind'], (b: MeshBuilder, t: NearThing) => void> = {
  nets: (b, t) => nets(b, t.n ?? 2, t.look ?? 0),
  rack: (b, t) => rack(b, t.n ?? 2),
  crane: (b) => crane(b),
  boat: (b, t) => boat(b, t.look ?? 0, true, 1.9),
  afloat: (b, t) => boat(b, t.look ?? 0, false, 1.9),
  smokehouse: (b) => smokehouse(b),
  goods: (b, t) => goods(b, t.look ?? 0),
  hay: (b) => hay(b),
  logs: (b) => logs(b),
  lamp: (b) => lamp(b),
  stack: (b, t) => stack(b, t.look ?? 0),
};

/** Things already where they stand (their own `x`, `y`, `z` and `yaw`), as one mesh. */
export function thingsMesh(things: readonly (NearThing & { y: number })[]): MeshData {
  const b = new MeshBuilder({ ink: 'town-things' });
  things.forEach((t) => b.at(place(t.x, t.y, t.z, t.yaw ?? 0), () => {
    DRAW[t.kind](b, t);
    b.setSway(0);
  }));
  return b.build();
}

/**
 * Lamplight lying on the water: from each lamp a broken road of light toward −Z on its own map, wider and fainter as it goes;
 * and under a row of lit windows the same, softer. One flat sheet at y = 0 in the overlay's lamplight (`edge`: 0 full light, 1 none).
 */
export function gleamMesh(gleams: readonly { x: number; z: number; long: number; wide: number; south?: true }[]): MeshData {
  const b = new MeshBuilder({ ink: 'town-gleam' });
  b.setPattern(PATTERN.beam).setInk('gleam').setColor('#ffffff');
  const lens = (x: number, z: number, rx: number, rz: number, dim: number): void => {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = ((i + 1) / n) * Math.PI * 2;
      b.tri([x, 0, z], [x + Math.sin(a) * rx, 0, z + Math.cos(a) * rz], [x + Math.sin(c) * rx, 0, z + Math.cos(c) * rz], { edge: [dim, 1, 1] });
    }
  };
  gleams.forEach((g, i) => {
    const way = g.south ? 1 : -1;
    lens(g.x, g.z + way * g.long * 0.5, g.wide * 2.3, g.long * 0.75, 0.3);
    const N = Math.max(3, Math.round(g.long / 0.52));
    for (let k = 0; k < N; k++) {
      const u = (k + 0.4) / N, off = Math.sin(k * 2.4 + i * 1.7) * 0.16 * (0.4 + u);
      lens(g.x + off, g.z + way * u * g.long, g.wide * (1.15 + 0.8 * u) * (0.8 + 0.2 * Math.sin(k * 5.1 + i)), 0.3, 0.38 * u);
    }
  });
  return b.build();
}

/** A sheep, twice a real one beside the people so a flock reads from the water: a cloud of wool, a dark face down in the grass. */
export function sheepMesh(): MeshData {
  return cached('town-sheep', () => {
    const b = new MeshBuilder({ ink: 'town-sheep' });
    b.setInk('legs').setColor('#4a4346');
    for (const [x, z] of [[-0.09, -0.13], [0.09, -0.13], [-0.09, 0.13], [0.09, 0.13]] as const) b.boxAt([x, 0, z], [0.05, 0.16, 0.05]);
    b.setInk('wool').setColor('#fdfaf2');
    lump(b, 0, 0.27, 0, 0.19, 0.17, 0.26, { seg: 9, rings: 6 });
    lump(b, 0, 0.33, -0.1, 0.16, 0.14, 0.15, { seg: 8, rings: 5 });
    b.setInk('head').setColor('#4a4346');
    lump(b, 0, 0.2, 0.31, 0.075, 0.085, 0.1, { seg: 7, rings: 4 });
    return b.build();
  });
}
