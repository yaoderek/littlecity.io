// What stands on the ordinary islands (Sea 51), each one drawing: its foot at the origin, its face to the water (+Z), about
// three columns across. Owner: Sea. The sea's and the finds' own pieces wherever there is one; drawn here are the cabin, the
// tent, the whale's bones and the nets on their poles.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { place } from '@/life/motion/pose';
import { stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { mound, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { carvedStoneMesh, oldArchMesh, reefWreckMesh } from '@/parts/lights/finds';
import { flagBannerMesh } from '@/parts/lights/flag';
import { debrisMesh, hearthMesh } from '@/parts/lights/landfall';
import { RAMPS } from '@/style/palette';
import { sealMesh } from '../life/between.meshes';
import { dinghyMesh } from '../meshes';
import { barrelMesh } from '../rescue/meshes';
import type { StopWhat } from './ashore.rules';

const WOOD = RAMPS.wood[1]!, DARK = RAMPS.wood[7]!, PALE = '#f3e3c4', THATCH = '#d9b25e', THATCH2 = '#c1964a', STONE = '#b9b4a8', STONE2 = '#a39e93', CANVAS = '#f1e2bf', RED = '#d2604a', BONE = '#f4ecd8', BONE2 = '#e3d7bb', LIT = '#ffd27a';

const own = (key: string, draw: (b: MeshBuilder) => void): MeshData =>
  cached(`ashore-${key}`, () => {
    const b = new MeshBuilder({ ink: `ashore-${key}` });
    draw(b);
    return b.build();
  });

/** Where the smoke of a cabin leaves it, in its own frame. */
const CHIMNEY: Vec3 = [-0.42, 1.62, -0.18];

/** A cabin of planks under thatch, 1.5 wide and 1.15 deep: its door and a lit window to the front, a chimney of field stones. */
function cabin(b: MeshBuilder, walls: string, ink: string): void {
  const L = 0.72, W = 0.52, H = 0.72, up = 0.62;
  b.with({ color: STONE, pattern: PATTERN.rock, ink: `${ink}-foot` }, () => b.box([-L - 0.05, -0.1, -W - 0.05], [L + 0.05, 0.08, W + 0.05]));
  b.with({ color: walls, pattern: PATTERN.planks, ink: `${ink}-walls` }, () => {
    b.box([-L, 0.08, -W], [L, H, W]);
    for (const s of [1, -1]) {
      const p: Vec3[] = [[s * L, H, W], [s * L, H, -W], [s * L, H + up * 0.86, 0]];
      if (s > 0) b.tri(p[0]!, p[1]!, p[2]!);
      else b.tri(p[1]!, p[0]!, p[2]!);
    }
  });
  // The thatch: a thick slab each side, over the walls all round, and its ridge.
  const a = Math.atan2(up, W + 0.02), long = Math.hypot(up, W) + 0.2;
  for (const s of [1, -1])
    b.with({ color: s > 0 ? THATCH : THATCH2, pattern: PATTERN.none, ink: `${ink}-roof${s}` }, () =>
      b.at(compose(translation(0, H + up, 0), rotationX(s * a)), () => b.box([-L - 0.16, -0.07, s > 0 ? -0.02 : -long], [L + 0.16, 0.07, s > 0 ? long : 0.02])));
  b.with({ color: THATCH2, pattern: PATTERN.none, ink: `${ink}-ridge` }, () => tube(b, [[-L - 0.2, H + up + 0.05, 0], [L + 0.2, H + up + 0.05, 0]], 0.1, { seg: 8, capStart: true, capEnd: true }));
  b.with({ color: STONE2, pattern: PATTERN.rock, ink: `${ink}-chimney` }, () => b.box([CHIMNEY[0] - 0.13, H, CHIMNEY[2] - 0.13], [CHIMNEY[0] + 0.13, CHIMNEY[1], CHIMNEY[2] + 0.13]));
  b.with({ color: DARK, pattern: PATTERN.planks, ink: `${ink}-door` }, () => b.box([-0.42, 0.08, W], [-0.08, 0.6, W + 0.04]));
  b.with({ color: PALE, pattern: PATTERN.none, ink: `${ink}-frame` }, () => {
    b.box([0.14, 0.26, W], [0.5, 0.6, W + 0.035]);
    b.box([-0.47, 0.6, W], [-0.03, 0.66, W + 0.05]);
  });
  b.with({ color: LIT, pattern: PATTERN.glow, ink: `${ink}-window` }, () => b.box([0.18, 0.3, W + 0.03], [0.46, 0.56, W + 0.045]));
  b.with({ color: PALE, pattern: PATTERN.none, ink: `${ink}-bars` }, () => {
    b.box([0.305, 0.3, W + 0.04], [0.335, 0.56, W + 0.055]);
    b.box([0.18, 0.415, W + 0.04], [0.46, 0.445, W + 0.055]);
  });
}

/** A net hung to dry between two poles, corks along its head, `wide` across. */
function nets(b: MeshBuilder, wide: number): void {
  const h = 0.86, n = 8, dip = (u: number): number => 0.16 * Math.sin(Math.PI * u);
  b.with({ color: DARK, pattern: PATTERN.planks, ink: 'poles' }, () => {
    for (const s of [1, -1]) stick(b, [(s * wide) / 2, 0, 0], [(s * wide) / 2, h + 0.12, 0], 0.07);
  });
  b.with({ color: '#8a7a5e', pattern: PATTERN.none, ink: 'net' }, () => {
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = (u - 0.5) * wide;
      if (i && i < n) stick(b, [x, h - dip(u), 0], [x + 0.03, 0.2, 0.05], 0.018);
    }
    for (let k = 0; k < 4; k++) tube(b, Array.from({ length: n + 1 }, (_, i): Vec3 => [(i / n - 0.5) * wide, h - dip(i / n) - k * 0.17, 0.012 * k]), 0.011, { seg: 4 });
  });
  b.with({ color: '#e0842f', pattern: PATTERN.none, ink: 'corks' }, () => {
    for (let i = 1; i < n; i++) ball(b, (i / n - 0.5) * wide, h - dip(i / n), 0, 0.045, 0.045, 0.045, 7, 5);
  });
}

function tent(b: MeshBuilder): void {
  const H = 1.05, W = 0.62, D = 0.72;
  const side = (s: number, z0: number, z1: number, off: number): void => {
    const a: Vec3 = [0, H + off, z0], c: Vec3 = [0, H + off, z1], d: Vec3 = [s * (W + off), 0, z1], e: Vec3 = [s * (W + off), 0, z0];
    b.quad(a, e, d, c);
    b.quad(c, d, e, a);
  };
  for (const s of [1, -1]) {
    b.with({ color: CANVAS, pattern: PATTERN.cloth, ink: `canvas${s}` }, () => side(s, -D, D, 0));
    b.with({ color: RED, pattern: PATTERN.cloth, ink: `stripe${s}` }, () => {
      for (const z of [-0.42, 0.18]) side(s, z, z + 0.24, 0.008);
    });
  }
  b.with({ color: '#5b4636', pattern: PATTERN.none, ink: 'dark' }, () => b.tri([-W * 0.96, 0, D - 0.1], [W * 0.96, 0, D - 0.1], [0, H * 0.97, D - 0.1]));
  b.with({ color: CANVAS, pattern: PATTERN.cloth, ink: 'flaps' }, () => {
    for (const s of [1, -1]) {
      const p: Vec3[] = [[0, H, D], [s * W, 0, D], [s * W * 0.42, 0, D + 0.12]];
      b.tri(p[0]!, p[1]!, p[2]!);
      b.tri(p[2]!, p[1]!, p[0]!);
    }
  });
  b.with({ color: DARK, pattern: PATTERN.planks, ink: 'poles' }, () => {
    for (const z of [D, -D]) for (const s of [1, -1]) stick(b, [s * W, 0, z], [-s * 0.1, H + 0.16, z], 0.05);
  });
}

/** A whale's bones half in the sand, her skull to the water: seen from far off as white hoops. */
function bones(b: MeshBuilder): void {
  b.with({ color: BONE2, pattern: PATTERN.none, ink: 'spine' }, () => {
    for (let i = 0; i < 9; i++) ball(b, 0.05 * Math.sin(i), 0.1 - i * 0.008, 0.55 - i * 0.27, 0.13 - i * 0.008, 0.12 - i * 0.008, 0.11, 8, 6);
  });
  b.with({ color: BONE, pattern: PATTERN.none, ink: 'ribs' }, () => {
    for (let i = 0; i < 6; i++) {
      const z = 0.34 - i * 0.3, k = [0.86, 1, 1, 0.9, 0.72, 0.5][i]!, w = 0.74 * k, h = 1.25 * k;
      for (const s of [1, -1]) {
        // (One broken off short.)
        const upTo = i === 3 && s < 0 ? 4 : 8;
        tube(b, Array.from({ length: upTo + 1 }, (_, j): Vec3 => {
          const a = (j / 8) * 2.45;
          return [s * w * Math.sin(a) * (1 - 0.12 * (j / 8)), 0.06 + h * 0.5 * (1 - Math.cos(a)), z - 0.1 * (j / 8)];
        }), Array.from({ length: upTo + 1 }, (_, j) => 0.062 * k * (1 - 0.6 * (j / 8)) + 0.008), { seg: 7, capEnd: true });
      }
    }
  });
  b.with({ color: BONE, pattern: PATTERN.none, ink: 'skull' }, () => {
    ball(b, 0, 0.26, 0.92, 0.36, 0.27, 0.33, 14, 9);
    tube(b, [[0, 0.24, 1.05], [0, 0.17, 1.45], [0, 0.08, 1.8]], [0.25, 0.16, 0.05], { seg: 10, capEnd: true });
    for (const s of [1, -1]) tube(b, [[s * 0.3, 0.1, 0.9], [s * 0.36, 0.06, 1.3], [s * 0.12, 0.05, 1.72]], [0.06, 0.055, 0.03], { seg: 6, capEnd: true });
  });
  b.with({ color: '#8d8168', pattern: PATTERN.none, ink: 'eyes' }, () => {
    for (const s of [1, -1]) ball(b, s * 0.27, 0.32, 1.08, 0.09, 0.075, 0.09, 8, 6);
  });
}

function stones(b: MeshBuilder): void {
  b.with({ color: STONE2, pattern: PATTERN.stone, ink: 'slab' }, () => b.at(rotationZ(0.05), () => b.box([-0.52, -0.1, -0.66], [0.52, 1.62, -0.365])));
  b.add(carvedStoneMesh(), place(0, 0, -0.5, 0, 1.75));
  b.with({ color: STONE, pattern: PATTERN.stone, ink: 'ring' }, () => {
    for (const [x, z, h, lean] of [[-1.05, -0.35, 0.95, 0.06], [1.05, -0.3, 1.1, -0.08], [-1.15, 0.6, 0.7, 0.2], [1.1, 0.65, 0.55, -0.05]] as const)
      b.at(compose(translation(x, -0.05, z), rotationZ(lean), rotationY(Math.atan2(-x, -z))), () => b.box([-0.21, 0, -0.12], [0.21, h, 0.12]));
    b.at(compose(translation(0.3, 0.1, 0.85), rotationY(0.5)), () => b.box([-0.5, -0.12, -0.16], [0.5, 0.12, 0.16]));
  });
}

function cairn(b: MeshBuilder): void {
  b.with({ color: STONE, pattern: PATTERN.rock, ink: 'cairn' }, () => {
    for (let i = 0; i < 9; i++) mound(b, Math.cos(i * 0.7) * 0.36, -0.03, Math.sin(i * 0.7) * 0.36, 0.2 + 0.05 * (i % 3), 0.2 + 0.06 * (i % 2), 0.2, { seg: 7, rings: 3, twist: i });
  });
  b.with({ color: STONE2, pattern: PATTERN.rock, ink: 'cairn-top' }, () => {
    for (let i = 0; i < 5; i++) mound(b, Math.cos(i * 1.26) * 0.17, 0.16, Math.sin(i * 1.26) * 0.17, 0.17, 0.2, 0.17, { seg: 7, rings: 3, twist: i });
  });
  b.with({ color: DARK, pattern: PATTERN.planks, ink: 'pole' }, () => stick(b, [0, 0, 0], [0.05, 2.5, 0], 0.075));
}

/** What stands there, but its people, its smoke and a chest's lid. */
export function stopMesh(what: StopWhat, afloat: boolean, look: number): MeshData {
  if (what === 'wreck') {
    if (afloat)
      return own('wreck-afloat', (b) => {
        // What is left of a ship on the water: her deck's planks, a spar with its rag, two barrels.
        for (const [x, z, a, k] of [[0, 0, 0.2, 3], [-0.8, 0.4, 1.4, 2.4], [0.75, -0.5, 2.3, 2.6], [0.3, 0.85, 0.9, 2.2]] as const) b.add(debrisMesh('planks'), place(x, 0, z, a, k));
        b.with({ color: DARK, pattern: PATTERN.planks, ink: 'spar' }, () => stick(b, [-1.3, 0.05, -0.8], [0.9, 0.5, 0.6], 0.12));
        b.with({ color: CANVAS, pattern: PATTERN.cloth, ink: 'rag' }, () => {
          const p: Vec3[] = [[-0.75, 0.15, -0.45], [-0.15, 0.04, 0.55], [0.55, 0.06, 0.95], [0.6, 0.43, 0.42]];
          b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
          b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
        });
        b.add(barrelMesh(), place(-1.15, -0.1, 0.75, 0.8, 2.4));
        b.add(barrelMesh(), place(1.35, -0.12, 0.35, 2, 2.2));
      });
    return own('wreck', (b) => {
      b.at(compose(translation(0, 0.16, 0), rotationY(1.25), rotationZ(0.24), rotationX(-0.07)), () => b.add(reefWreckMesh(true), place(0, 0, 0, 0, 0.8)));
      b.add(debrisMesh('planks'), place(1.1, 0.02, 1, 0.8, 1.7));
      b.add(debrisMesh('barrel'), place(-1.1, 0, 1.05, 1.9, 1.6));
    });
  }
  if (what === 'chest')
    return own(`chest${afloat ? '-afloat' : ''}`, (b) => {
      if (afloat) for (const [x, z, a, k] of [[-0.35, 0, 0, 3], [0.35, 0.05, 0.1, 3], [0, -0.1, 1.5, 3.2]] as const) b.add(debrisMesh('planks'), place(x, 0, z, a, k));
      else {
        b.with({ color: '#e9d7a4', pattern: PATTERN.sand, ink: 'sand' }, () => mound(b, 0, -0.05, -0.1, 0.95, 0.16, 0.7, { seg: 12, rings: 3 }));
        b.add(debrisMesh('oar'), place(1.1, 0.02, 0.35, 0.5, 1.7));
      }
    });
  if (what === 'hermit')
    return own('hermit', (b) => {
      b.at(translation(-0.25, 0, -0.55), () => cabin(b, WOOD, 'cabin'));
      b.add(barrelMesh(), place(0.72, 0.2, 0.05, 0, 1.9));
      // His bench by the door, and driftwood stacked.
      b.with({ color: DARK, pattern: PATTERN.planks, ink: 'bench' }, () => {
        b.box([0.55, 0.2, 0.55], [1.2, 0.26, 0.8]);
        for (const x of [0.62, 1.1]) b.box([x, 0, 0.58], [x + 0.06, 0.2, 0.77]);
      });
      b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: 'logs' }, () => {
        for (const [y, z] of [[0.09, 0.1], [0.09, -0.1], [0.24, 0]] as const) tube(b, [[-1.35, y, z - 0.5], [-0.98, y, z - 0.5]], 0.09, { seg: 7, capStart: true, capEnd: true });
      });
    });
  if (what === 'village')
    return own(`village${look % 2}`, (b) => {
      const s = look % 2 ? 1 : -1;
      b.at(compose(translation(-0.78 * s, 0, -0.62), rotationY(0.22 * s)), () => cabin(b, '#e9b9a0', 'one'));
      b.at(compose(translation(0.9 * s, 0, -0.3), rotationY(-0.35 * s)), () => b.add(own('cabin-small', (c) => cabin(c, '#a9c6cf', 'two')), place(0, 0, 0, 0, 0.84)));
      b.at(compose(translation(-0.75 * s, 0, 0.85), rotationY(0.12 * s)), () => nets(b, 1.25));
      b.add(barrelMesh(), place(0.35 * s, 0.18, 0.7, 0.4, 1.7));
    });
  if (what === 'camp')
    return own('camp', (b) => {
      b.at(compose(translation(-0.62, 0, -0.45), rotationY(0.35)), () => tent(b));
      b.add(hearthMesh(), place(0.72, 0.01, 0.4, 0, 1.9));
      b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: 'log' }, () => tube(b, [[0.4, 0.12, -0.42], [1.25, 0.12, -0.3]], 0.13, { seg: 9, capStart: true, capEnd: true }));
    });
  if (what === 'flag')
    return own(`flag${look % 3}`, (b) => {
      cairn(b);
      b.add(flagBannerMesh(1 + (look % 3), 0.4), place(0.05, 1.82, 0, 0.35, 1));
    });
  if (what === 'seals')
    return own('seals', (b) => {
      for (const [x, z, a, k] of [[-0.6, 0.15, 0.35, 1.75], [0.62, -0.1, -0.5, 1.6], [0.1, 0.95, 1.9, 1.1]] as const) b.add(sealMesh(), place(x, 0, z, a, k));
    });
  if (what === 'bones') return own('bones', (b) => b.at(compose(translation(0, 0, 0.1), rotationY(0.75)), () => bones(b)));
  if (what === 'stones') return own('stones', stones);
  if (what === 'arch') return own('arch', (b) => b.add(oldArchMesh(), place(0, 0, -0.2, 0.2, 1.4)));
  return own('skiff', (b) => {
    b.at(compose(translation(-0.2, 0.06, 0), rotationY(0.55), rotationZ(0.2)), () => b.add(dinghyMesh(), place(0, 0, 0, 0, 2.3)));
    b.add(debrisMesh('oar'), place(1, 0.02, 0.5, 0.9, 1.9));
    b.add(debrisMesh('rope'), place(0.85, 0, -0.6, 0, 1.9));
    b.add(barrelMesh(), place(-1.15, 0.2, -0.75, 0.6, 1.9));
  });
}

/** The camp's flame, its foot at the origin: a tongue within a tongue. */
export const flameMesh = (): MeshData =>
  own('flame', (b) => {
    b.setPattern(airborne(PATTERN.glow)).setInk('flame');
    b.setColor('#ff9a3c').lathe([[0, 0], [0.2, 0.1], [0.22, 0.24], [0.12, 0.5], [0, 0.78]], { segments: 9 });
    b.at(translation(0.03, 0.02, 0.1), () => b.setColor('#ffe08a').lathe([[0, 0], [0.13, 0.08], [0.13, 0.2], [0, 0.48]], { segments: 8 }));
  });

/** What an emptied chest shows inside. */
export const emptyMesh = (): MeshData => own('empty', (b) => b.with({ color: '#4a3528', pattern: PATTERN.none, ink: 'inside' }, () => b.box([-0.5, 0, -0.5], [0.5, 0.05, 0.5])));

/** Where smoke rises, and who is about: in the drawing's own frame (x, z, the way each faces, its pose). */
export const SMOKE: Partial<Readonly<Record<StopWhat, readonly Vec3[]>>> = { hermit: [[-0.25 + CHIMNEY[0], CHIMNEY[1], -0.55 + CHIMNEY[2]]], village: [[-1.15, CHIMNEY[1], -0.75]], camp: [[0.72, 0.75, 0.4]] };
