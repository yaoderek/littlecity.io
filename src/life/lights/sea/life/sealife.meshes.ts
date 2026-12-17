// The sea's life as drawn (Life 01): small, round, flat-coloured and inked, as the game's gulls and sheep are. Each
// mesh is made once (cached) and drawn as many times as there are of it near her. Sizes in columns; every one faces
// +Z, its middle at the origin, its waterline (or its feet) at y = 0.
//
//   dolphin        grey-blue back, pale belly, beak, a curved fin; about 1.1 long
//   under          a soft wash of a body under the water (MIST): a dolphin or a turtle seen below the surface
//   reef fish      five bright little fish in a loose school under the surface (MIST), three colours
//   turtle         a domed green shell, head and four flippers; about 0.6 long
//   whale          a long slate back and its small fin (the rest stays under), and its flukes
//   spout          a whale's blow: a soft white puff (MIST)
//   flying fish    a silver-blue dart with its wings spread (in the air)
//   seal           a plump grey seal lying on a rock, its head up
//   puffins        three puffins standing together on a cliff; a puffin flying, wings up and down
//   floe           a flat slab of ice, three shapes
//   tern           a slim white seabird, black cap, forked tail, wings up and down; folded for its dive
//   crab           a little orange crab, claws up
//   goat           a cream goat with dark horns, standing

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { mixColor, mound, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

/** The sea's life's own colours, from the game's palette: soft and warm, never saturated past its sea. */
export const LIFE_LOOK = {
  dolphin: '#86a6c2',
  dolphinBelly: '#e6eef0',
  under: '#5f8fb5',
  turtle: '#8a9a5c',
  turtleShell: '#7a8a4e',
  turtleSkin: '#b8c286',
  whale: '#61748c',
  whaleBelly: '#c9d3d8',
  flyingFish: '#8fb8e2',
  flyingWing: '#eef6fb',
  seal: '#9a948a',
  sealDark: '#7e786e',
  puffinBack: '#3e3a40',
  puffinBeak: '#f08a4b',
  floe: '#f7fbff',
  floeSide: '#cfe7f0',
  tern: '#fdfaf3',
  ternCap: '#3a3536',
  crab: '#e07a52',
  goat: '#efe4cf',
  goatHorn: '#6b5544',
  reef: ['#ffb44f', '#ffd96e', '#57cfc4'],
} as const;

const UP: Vec3 = [0, 1, 0];

/** A flat spindle (MIST) lying on the water: a body seen under the surface, `len` long along +Z, `wide` across. */
function spindle(b: MeshBuilder, cx: number, cz: number, len: number, wide: number, yaw = 0): void {
  const pts: [number, number][] = [
    [0, 0.5],
    [0.32, 0.3],
    [0.5, 0.05],
    [0.4, -0.2],
    [0.15, -0.38],
    [0.3, -0.5],
    [-0.3, -0.5],
    [-0.15, -0.38],
    [-0.4, -0.2],
    [-0.5, 0.05],
    [-0.32, 0.3],
  ];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = ([u, v]: [number, number]): Vec3 => {
    const px = u * wide, pz = v * len;
    return [cx + px * c + pz * s, 0, cz - px * s + pz * c];
  };
  const mid: Vec3 = [cx, 0, cz];
  for (let i = 0; i < pts.length; i++) b.tri(mid, at(pts[(i + 1) % pts.length]!), at(pts[i]!), { normals: [UP, UP, UP] });
}

export function dolphinMesh(): MeshData {
  return cached('sealife-dolphin', () => {
    const b = new MeshBuilder({ ink: 'sealife-dolphin' });
    b.setPattern(PATTERN.none);
    // Back and belly: one body, the belly a paler ball tucked under it.
    b.setColor(LIFE_LOOK.dolphin).setInk('body');
    ball(b, 0, 0, 0, 0.13, 0.12, 0.44, 12, 7);
    // The tail stock tapering to the flukes.
    tube(b, [[0, 0.01, -0.3], [0, 0.03, -0.46], [0, 0.04, -0.56]], [0.085, 0.05, 0.03], { seg: 7 });
    // The beak.
    tube(b, [[0, -0.02, 0.38], [0, -0.035, 0.52]], [0.045, 0.028], { seg: 6, capEnd: true });
    b.setColor(LIFE_LOOK.dolphinBelly).setInk('belly');
    ball(b, 0, -0.045, 0.05, 0.1, 0.075, 0.34, 10, 5);
    // The fin: curved back, its two faces.
    b.setColor(mixColor(LIFE_LOOK.dolphin, PALETTE.ink, 0.12)).setInk('fin');
    const f0: Vec3 = [0, 0.09, 0.06], f1: Vec3 = [0, 0.27, -0.1], f2: Vec3 = [0, 0.1, -0.14];
    b.tri(f0, f1, f2);
    b.tri(f0, f2, f1);
    // The flukes, flat across.
    for (const s of [-1, 1]) {
      const a: Vec3 = [0, 0.04, -0.54], c: Vec3 = [s * 0.2, 0.04, -0.66], d: Vec3 = [s * 0.05, 0.04, -0.6];
      b.tri(a, c, d, { normals: [UP, UP, UP] });
      b.tri(a, d, c, { normals: [UP, UP, UP] });
    }
    // Two flippers.
    for (const s of [-1, 1]) {
      const a: Vec3 = [s * 0.09, -0.06, 0.18], c: Vec3 = [s * 0.24, -0.12, 0.05], d: Vec3 = [s * 0.1, -0.07, 0.08];
      b.tri(a, c, d);
      b.tri(a, d, c);
    }
    // A dark eye each side.
    b.setColor(PALETTE.ink).setInk('eye');
    for (const s of [-1, 1]) ball(b, s * 0.085, 0.015, 0.33, 0.014, 0.014, 0.014, 5, 3);
    return b.build();
  });
}

/** A body under the water, `len` long: a soft blue-grey wash lying on the surface (MIST; param a its strength). */
export function underMesh(): MeshData {
  return cached('sealife-under', () => {
    const b = new MeshBuilder({ ink: 'sealife-under' });
    b.setColor(LIFE_LOOK.under).setPattern(MIST).setInk('under');
    spindle(b, 0, 0, 1, 0.34);
    return b.build();
  });
}

/** Five bright little fish in a loose school under the surface (MIST), about 1.2 across: colour 0, 1 or 2. */
export function reefFishMesh(colour: number): MeshData {
  const k = Math.abs(Math.floor(colour)) % LIFE_LOOK.reef.length;
  return cached(`sealife-reef-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-reef' });
    b.setColor(LIFE_LOOK.reef[k]!).setPattern(MIST).setInk('reef');
    const at: [number, number, number][] = [
      [0, 0.3, 0],
      [-0.28, 0.05, 0.1],
      [0.25, 0.1, -0.08],
      [-0.08, -0.25, 0.05],
      [0.2, -0.38, -0.05],
    ];
    for (const [x, z, yaw] of at) spindle(b, x, z, 0.2, 0.09, yaw);
    return b.build();
  });
}

export function turtleMesh(): MeshData {
  return cached('sealife-turtle', () => {
    const b = new MeshBuilder({ ink: 'sealife-turtle' });
    b.setPattern(PATTERN.none);
    // Flippers first (under the shell's rim), the front pair long.
    b.setColor(LIFE_LOOK.turtleSkin).setInk('flippers');
    for (const s of [-1, 1]) {
      const a: Vec3 = [s * 0.12, 0, 0.1], c: Vec3 = [s * 0.36, 0, 0.0], d: Vec3 = [s * 0.14, 0, 0.0];
      b.tri(a, d, c, { normals: [UP, UP, UP] });
      b.tri(a, c, d, { normals: [UP, UP, UP] });
      const e: Vec3 = [s * 0.1, 0, -0.14], g: Vec3 = [s * 0.2, 0, -0.26], h: Vec3 = [s * 0.06, 0, -0.2];
      b.tri(e, h, g, { normals: [UP, UP, UP] });
      b.tri(e, g, h, { normals: [UP, UP, UP] });
    }
    ball(b, 0, 0.02, 0.24, 0.065, 0.055, 0.085, 8, 4);
    b.setColor(LIFE_LOOK.turtleShell).setPattern(PATTERN.stone).setInk('shell');
    mound(b, 0, -0.01, 0, 0.2, 0.11, 0.25, { seg: 10, rings: 3 });
    b.setColor(PALETTE.ink).setPattern(PATTERN.none).setInk('eye');
    for (const s of [-1, 1]) ball(b, s * 0.045, 0.045, 0.28, 0.01, 0.01, 0.01, 4, 2);
    return b.build();
  });
}

/** A whale's back as it rolls up: the long slate top of it (the rest under), the blowhole forward, the small fin aft. About 4.4 long. */
export function whaleMesh(): MeshData {
  return cached('sealife-whale', () => {
    const b = new MeshBuilder({ ink: 'sealife-whale' });
    b.setPattern(PATTERN.none);
    b.setColor(LIFE_LOOK.whale).setInk('back');
    ball(b, 0, -0.25, 0.3, 0.75, 0.55, 1.9, 14, 8);
    tube(b, [[0, -0.25, -1.4], [0, -0.2, -2.0], [0, -0.17, -2.4]], [0.5, 0.3, 0.16], { seg: 10 });
    b.setColor(LIFE_LOOK.whaleBelly).setInk('belly');
    ball(b, 0, -0.5, 0.55, 0.62, 0.32, 1.5, 12, 6);
    b.setColor(mixColor(LIFE_LOOK.whale, PALETTE.ink, 0.15)).setInk('fin');
    const f0: Vec3 = [0, 0.18, -1.1], f1: Vec3 = [0, 0.42, -1.45], f2: Vec3 = [0, 0.14, -1.55];
    b.tri(f0, f1, f2);
    b.tri(f0, f2, f1);
    b.setColor(PALETTE.ink).setInk('eye');
    for (const s of [-1, 1]) ball(b, s * 0.6, -0.28, 1.3, 0.04, 0.04, 0.04, 5, 3);
    return b.build();
  });
}

/** A whale's flukes rising as it dives: wide, notched, slate above and pale below; their root at the origin, up +Y. */
export function flukesMesh(): MeshData {
  return cached('sealife-flukes', () => {
    const b = new MeshBuilder({ ink: 'sealife-flukes' });
    b.setPattern(PATTERN.none).setColor(LIFE_LOOK.whale).setInk('stock');
    tube(b, [[0, -0.5, 0], [0, 0.1, 0], [0, 0.55, 0]], [0.3, 0.2, 0.12], { seg: 8 });
    const pts: [number, number][] = [
      [0, 0.5],
      [0.35, 0.62],
      [0.8, 0.9],
      [1.05, 1.2],
      [0.7, 1.12],
      [0.25, 1.05],
      [0, 0.95],
    ];
    for (const face of [1, -1]) {
      b.setColor(face > 0 ? LIFE_LOOK.whale : LIFE_LOOK.whaleBelly).setInk(face > 0 ? 'flukes' : 'under');
      const n: Vec3 = [0, 0, face];
      for (const s of [-1, 1]) {
        const at = ([u, v]: [number, number]): Vec3 => [s * u, v, 0.01 * face];
        for (let i = 1; i + 1 < pts.length; i++) {
          const p = at(pts[0]!), q = at(pts[i]!), r = at(pts[i + 1]!);
          if (face * s > 0) b.tri(p, q, r, { normals: [n, n, n] });
          else b.tri(p, r, q, { normals: [n, n, n] });
        }
      }
    }
    return b.build();
  });
}

/** A whale's blow: a soft white puff about 0.8 across (MIST; param a its strength). Its foot at the origin. */
export function spoutMesh(): MeshData {
  return cached('sealife-spout', () => {
    const b = new MeshBuilder({ ink: 'sealife-spout' });
    b.setColor(PALETTE.foam).setPattern(MIST).setInk('spout');
    ball(b, 0, 0.6, 0, 0.32, 0.5, 0.32, 10, 6);
    ball(b, 0.12, 1.05, 0.05, 0.3, 0.26, 0.3, 9, 5);
    ball(b, -0.15, 1.0, -0.05, 0.26, 0.22, 0.26, 9, 5);
    return b.build();
  });
}

/** A flying fish gliding: a silver-blue dart about 0.32 long, its long wings spread (in the air). */
export function flyingFishMesh(): MeshData {
  return cached('sealife-flying-fish', () => {
    const b = new MeshBuilder({ ink: 'sealife-flying-fish' });
    b.setPattern(airborne(PATTERN.none)).setColor(LIFE_LOOK.flyingFish).setInk('body');
    ball(b, 0, 0, 0.02, 0.035, 0.035, 0.14, 8, 4);
    b.tri([0, 0, -0.1], [0, 0.06, -0.19], [0, -0.06, -0.2]);
    b.tri([0, 0, -0.1], [0, -0.06, -0.2], [0, 0.06, -0.19]);
    b.setColor(LIFE_LOOK.flyingWing).setInk('wings');
    for (const s of [-1, 1]) {
      const a: Vec3 = [s * 0.02, 0.01, 0.07], c: Vec3 = [s * 0.2, 0.025, -0.02], d: Vec3 = [s * 0.03, 0.01, -0.05];
      b.tri(a, c, d, { normals: [UP, UP, UP] });
      b.tri(a, d, c, { normals: [UP, UP, UP] });
    }
    return b.build();
  });
}

/** A grey seal lying on a rock, its head up, about 0.75 long; its belly at y = 0. */
export function sealMesh(): MeshData {
  return cached('sealife-seal', () => {
    const b = new MeshBuilder({ ink: 'sealife-seal' });
    b.setPattern(PATTERN.none).setColor(LIFE_LOOK.seal).setInk('body');
    ball(b, 0, 0.1, -0.02, 0.15, 0.11, 0.3, 10, 6);
    tube(b, [[0, 0.08, -0.25], [0, 0.07, -0.38]], [0.08, 0.04], { seg: 6 });
    ball(b, 0, 0.2, 0.26, 0.085, 0.08, 0.09, 8, 5);
    b.setColor(LIFE_LOOK.sealDark).setInk('flippers');
    for (const s of [-1, 1]) {
      b.tri([0, 0.07, -0.38], [s * 0.12, 0.05, -0.47], [s * 0.02, 0.06, -0.44]);
      b.tri([0, 0.07, -0.38], [s * 0.02, 0.06, -0.44], [s * 0.12, 0.05, -0.47]);
      b.tri([s * 0.12, 0.03, 0.1], [s * 0.22, 0.0, 0.02], [s * 0.13, 0.02, 0.0]);
      b.tri([s * 0.12, 0.03, 0.1], [s * 0.13, 0.02, 0.0], [s * 0.22, 0.0, 0.02]);
    }
    b.setColor(PALETTE.ink).setInk('face');
    for (const s of [-1, 1]) ball(b, s * 0.04, 0.23, 0.335, 0.012, 0.012, 0.012, 4, 2);
    ball(b, 0, 0.2, 0.35, 0.016, 0.012, 0.01, 4, 2);
    return b.build();
  });
}

/** One puffin standing, about 0.22 tall, at (x, z). */
function puffin(b: MeshBuilder, x: number, z: number, yaw: number): void {
  b.at(compose(translation(x, 0, z), rotationY(yaw)), () => {
    b.setColor(LIFE_LOOK.puffinBack).setInk('back');
    ball(b, 0, 0.1, -0.01, 0.055, 0.075, 0.055, 8, 5);
    ball(b, 0, 0.19, 0.01, 0.04, 0.038, 0.04, 8, 4);
    b.setColor(PALETTE.white).setInk('front');
    ball(b, 0, 0.09, 0.025, 0.042, 0.06, 0.035, 8, 4);
    ball(b, 0, 0.19, 0.03, 0.028, 0.025, 0.024, 6, 3);
    b.setColor(LIFE_LOOK.puffinBeak).setInk('beak');
    b.at(compose(translation(0, 0.18, 0.05), rotationX(Math.PI / 2)), () => b.lathe([[0.02, 0], [0.006, 0.04]], { segments: 5 }));
    for (const s of [-1, 1]) b.boxAt([s * 0.02, 0, 0.01], [0.018, 0.035, 0.03], { skip: ['bottom'] });
  });
}

/** Three puffins standing together on a cliff top, about 0.5 across. */
export function puffinsMesh(): MeshData {
  return cached('sealife-puffins', () => {
    const b = new MeshBuilder({ ink: 'sealife-puffins' });
    b.setPattern(PATTERN.none);
    puffin(b, 0, 0, 0.3);
    puffin(b, 0.17, -0.1, -0.5);
    puffin(b, -0.15, -0.12, 1.2);
    return b.build();
  });
}

/** A puffin flying fast and low, wings up (0) or down (1), about 0.3 across (in the air). */
export function puffinFlyMesh(beat: number): MeshData {
  const k = beat ? 1 : 0;
  return cached(`sealife-puffin-fly-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-puffin-fly' });
    b.setPattern(airborne(PATTERN.none)).setColor(LIFE_LOOK.puffinBack).setInk('body');
    ball(b, 0, 0, 0, 0.045, 0.045, 0.09, 8, 4);
    b.setColor(PALETTE.white).setInk('front');
    ball(b, 0, -0.015, 0.03, 0.035, 0.03, 0.06, 7, 3);
    b.setColor(LIFE_LOOK.puffinBack).setInk('wings');
    const lift = k ? -0.05 : 0.06;
    for (const s of [-1, 1]) {
      const a: Vec3 = [0, 0.01, 0.03], c: Vec3 = [s * 0.15, lift, 0.0], d: Vec3 = [0, 0.01, -0.03];
      b.tri(a, c, d);
      b.tri(a, d, c);
    }
    b.setColor(LIFE_LOOK.puffinBeak).setInk('beak');
    b.at(compose(translation(0, 0.005, 0.085), rotationX(Math.PI / 2)), () => b.lathe([[0.018, 0], [0.005, 0.035]], { segments: 5 }));
    return b.build();
  });
}

/** A flat slab of ice afloat, about 1.4 across, three shapes (0, 1, 2): white on top, pale blue at its sides. */
export function floeMesh(shape: number): MeshData {
  const k = Math.abs(Math.floor(shape)) % 3;
  return cached(`sealife-floe-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-floe' });
    // A rounded slab, its edge broken into a few straight runs (ice cracks along lines), never a star.
    const n = 10;
    const outline: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.2 * Math.sin(i * 2.7 + k);
      const r = 0.6 + 0.08 * Math.sin(i * 1.9 + k * 2.3) + 0.05 * Math.cos(i * 3.1 + k);
      outline.push([Math.cos(a) * r * (k === 1 ? 1.35 : k === 2 ? 0.85 : 1), -Math.sin(a) * r]);
    }
    b.setColor(LIFE_LOOK.floeSide).setPattern(PATTERN.none).setInk('side');
    b.extrude(outline, -0.08, 0.08, { cap: 'none' });
    b.setColor(LIFE_LOOK.floe).setPattern(PATTERN.marble).setInk('top');
    b.polygon(outline.map(([x, z]) => [x, 0.08, z] as Vec3));
    return b.build();
  });
}

/** A tern: slim and white, a black cap, a forked tail; wings up (0), down (1) or folded for a dive (2). About 0.35 across. */
export function ternMesh(pose: number): MeshData {
  const k = Math.max(0, Math.min(2, Math.floor(pose)));
  return cached(`sealife-tern-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealife-tern' });
    b.setPattern(airborne(PATTERN.none)).setColor(LIFE_LOOK.tern).setInk('body');
    ball(b, 0, 0, 0, 0.03, 0.03, 0.1, 7, 4);
    for (const s of [-1, 1]) {
      b.tri([0, 0, -0.07], [s * 0.05, 0, -0.19], [0, 0, -0.1], { normals: [UP, UP, UP] });
      b.tri([0, 0, -0.07], [0, 0, -0.1], [s * 0.05, 0, -0.19], { normals: [UP, UP, UP] });
    }
    b.setColor(LIFE_LOOK.ternCap).setInk('cap');
    ball(b, 0, 0.014, 0.07, 0.024, 0.02, 0.03, 6, 3);
    b.setColor('#d9dde3').setInk('wings');
    const lift = k === 1 ? -0.05 : 0.08;
    const reach = k === 2 ? 0.07 : 0.2;
    for (const s of [-1, 1]) {
      const r0: Vec3 = [0, 0.01, 0.03], r1: Vec3 = [0, 0.01, -0.03];
      const elbow: Vec3 = [s * reach * 0.5, 0.02 + lift * 0.5, 0.0], tip: Vec3 = [s * reach, k === 2 ? 0.02 : lift, k === 2 ? -0.1 : -0.05];
      b.quad(r0, elbow, tip, r1);
      b.quad(r1, tip, elbow, r0);
    }
    b.setColor(PALETTE.red).setInk('beak');
    b.at(compose(translation(0, 0, 0.1), rotationX(Math.PI / 2)), () => b.lathe([[0.01, 0], [0, 0.045]], { segments: 5 }));
    return b.build();
  });
}

/** A little orange crab, about 0.26 across, claws up. */
export function crabMesh(): MeshData {
  return cached('sealife-crab', () => {
    const b = new MeshBuilder({ ink: 'sealife-crab' });
    b.setPattern(PATTERN.none).setColor(LIFE_LOOK.crab).setInk('body');
    ball(b, 0, 0.05, 0, 0.09, 0.04, 0.07, 9, 4);
    for (const s of [-1, 1]) {
      ball(b, s * 0.1, 0.08, 0.08, 0.035, 0.03, 0.03, 6, 3);
      tube(b, [[s * 0.05, 0.05, 0.04], [s * 0.1, 0.07, 0.07]], 0.012, { seg: 4 });
      for (let i = 0; i < 3; i++) tube(b, [[s * 0.07, 0.04, -0.03 + i * 0.03], [s * 0.14, 0.0, -0.05 + i * 0.035]], 0.008, { seg: 3 });
    }
    b.setColor(PALETTE.ink).setInk('eyes');
    for (const s of [-1, 1]) ball(b, s * 0.025, 0.1, 0.05, 0.01, 0.012, 0.01, 4, 2);
    return b.build();
  });
}

/** A cream goat standing, dark horns curving back, about 0.5 long; feet at y = 0. */
export function goatMesh(): MeshData {
  return cached('sealife-goat', () => {
    const b = new MeshBuilder({ ink: 'sealife-goat' });
    b.setPattern(PATTERN.none).setColor(LIFE_LOOK.goat).setInk('body');
    ball(b, 0, 0.24, 0, 0.1, 0.09, 0.2, 10, 5);
    tube(b, [[0, 0.27, 0.15], [0, 0.36, 0.24]], [0.05, 0.04], { seg: 6 });
    ball(b, 0, 0.38, 0.27, 0.05, 0.05, 0.07, 8, 4);
    for (const [x, z] of [[-0.06, 0.13], [0.06, 0.13], [-0.06, -0.13], [0.06, -0.13]] as const) tube(b, [[x, 0.2, z], [x, 0, z]], 0.022, { seg: 5 });
    b.setColor(LIFE_LOOK.goatHorn).setInk('horns');
    for (const s of [-1, 1]) tube(b, [[s * 0.025, 0.42, 0.26], [s * 0.04, 0.48, 0.22], [s * 0.05, 0.47, 0.17]], [0.014, 0.01, 0.005], { seg: 4 });
    b.at(compose(translation(0, 0.33, 0.33), rotationZ(0)), () => ball(b, 0, 0, 0, 0.018, 0.03, 0.012, 4, 2));
    return b.build();
  });
}
