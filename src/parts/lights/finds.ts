// The finds of chapter 3, "Into the mist" (design 4, 8), meshes only: src/life/lights/finds places them.
//
//   reef        rocks awash: a low ragged cluster of wet dark stone breaking the water, foam round it
//   wreck       a ship lost on the reef, broken in two: the after part of her hull heeled on the rocks,
//               planks sprung, her ribs standing bare where the fore part was, the keel running on into
//               the water; a mast stump with a cocked yard and a torn sail in rags; crates and a barrel
//               still on her deck. `clean`: picked clean (her cargo gone; the rest as it was)
//   crate       one crate of her cargo (carried off in the rowing boat)
//   ivy         a curtain of ivy hanging down a wall, about 0.5 wide and 0.7 tall, flat against +Z
//   moss        low cushions of moss on the ground
//   column      a fallen column of the old empire: fluted drums lying where they fell, its capital beside
//   stele       a carved stone standing upright: a weathered slab with a sun cut into it
//   arch        a lone marble arch on two piers, its top broken on one side, its stones out of true
//   steps       a temple's steps: three broad marble steps and the stumps of two columns on top
//   crow        a crow sitting, black, facing +Z
//   beacon      a dead beacon: a tall dark stone lamp tower on a stepped plinth, tapering, with a gallery
//               and an iron lamp cage on top over a fire bowl. About 4.6 tall.
//   lamp        the beacon's lamp burning (self-lit), at the bowl's height: shown once it is relit
//   fir         a tall dark fir of the good timber, about 2.7 tall: it stands over the tree it marks
//   reefCap     broken rocks heaped on a reef's rock column (the voyage's), and reefFoot: foam and weed round it
//   beam        the relit beacon's warm beam at night
//   shoal       a patch of darker water with a bar of breaking foam; fish shadows, a leaping fish, gulls in flight
//   bottle      a green corked bottle with a chart rolled inside, lying in the water
//
// Frames: everything stands at the origin on the ground (y = 0), except the wreck and the reef, whose
// y = 0 is the waterline; the wreck's hull runs along Z with its broken end toward −Z. Built once, cached.
// The old empire's stone is a cool weathered marble with green in it, so its ruins read as another
// people's, never as a burnt house of the player's.

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, hullShape, spar, stick } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { ball, flatRing } from '@/parts/actors/kit';
import { mound, tube } from '@/parts/ground/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { airborne, MIST } from '@/gen/airborne';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

/** The finds' own colours (read when a mesh is first built). */
export const FINDS_LOOK = {
  /** The reef's wet stone, and its lit tops. */
  reef: '#5b5a5e',
  reefTop: '#77746f',
  /** Weed on the wet rock at the waterline. */
  weed: '#55603a',
  foam: '#f4fbff',
  /** The wreck's bleached planks and her ribs. */
  bleached: '#a69078',
  rib: '#6e5640',
  /** The old empire's marble, weathered, and its shadowed and carved parts. */
  oldStone: '#dcdacb',
  oldShade: '#bfc0ad',
  carved: '#8e977f',
  ivy: '#4f8a46',
  ivyDark: '#3e7039',
  moss: '#7fa35e',
  crow: '#2c2a30',
  /** The beacon's dark stone and its iron. */
  tower: '#5d5852',
  /** The beacon's stone under the gallery, warmed by its fire once it burns again. */
  towerWarm: '#6b5a4c',
  towerDark: '#48443f',
  iron: '#38363b',
  ember: '#7a4030',
  flame: '#ffc35a',
  /** The relit beacon's beam. */
  beam: '#ffe2a0',
  /** A shoal's darker water, its deepest, the fish under it and one leaping. */
  shoal: '#8fc2e6',
  shoalDeep: '#7fb6dd',
  fishShadow: '#5f8fb5',
  fish: '#cfd8df',
  bottle: '#5e9a6a',
  /** The good timber: a dark old fir. */
  fir: '#3d6b48',
  firDark: '#2f5a3c',
} as const;
const F = FINDS_LOOK;

const rnd = (i: number, k: number): number => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A broken rock: the game's own weathered stone (a lopsided low mound, src/parts/ground/kit.ts), two leaning together. */
function stone(b: MeshBuilder, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  mound(b, x, y, z, r * (0.9 + 0.3 * rnd(seed, 1)), h * 1.2, r * (0.75 + 0.3 * rnd(seed, 2)), { seg: 6, rings: 2, twist: rnd(seed, 3) * 3 });
  mound(b, x + r * 0.55, y, z + r * 0.3, r * 0.55, h * 0.8, r * 0.5, { seg: 6, rings: 2, twist: rnd(seed, 4) * 3 });
}

/** Weed on wet rock at the waterline: short dark strands lying out on the water round a point. */
function weed(b: MeshBuilder, x: number, z: number, r: number, seed: number): void {
  b.setColor(F.weed).setPattern(PATTERN.none).setInk('weed');
  for (let i = 0; i < 5; i++) {
    const a = rnd(seed, i + 20) * Math.PI * 2;
    const x0 = x + Math.cos(a) * r, z0 = z + Math.sin(a) * r;
    const len = 0.12 + 0.12 * rnd(seed, i + 30);
    stick(b, [x0, 0.01, z0], [x0 + Math.cos(a) * len, 0.0, z0 + Math.sin(a) * len], 0.035, 0.008);
  }
}

// ──────────────────────────────────────────────────────────── the wreck ──

/** A stone's footprint on the water: its middle and the radius its two mounds keep within (`stone`: 1.2 × r). */
export const STONE_REACH = 1.2;

/** The reef's rocks (x, z, r, h) in its own frame: where they are drawn (`reefMesh`), for whatever must keep off them. */
export const REEF_ROCKS: readonly (readonly [number, number, number, number])[] = [
  [0, -0.2, 0.55, 0.16], [0.55, 0.35, 0.4, 0.22], [-0.6, 0.5, 0.36, 0.12], [-0.3, -0.9, 0.42, 0.2], [0.75, -0.6, 0.3, 0.14],
  [-0.95, -0.25, 0.26, 0.1], [0.2, 0.95, 0.3, 0.1], [1.05, 0.05, 0.22, 0.09],
];

/** Rocks awash, about 2.6 by 1.8, the waterline at y = 0. */
export function reefMesh(): MeshData {
  return cached('finds-reef', () => {
    const b = new MeshBuilder({ ink: 'finds-reef' });
    b.setColor(F.reef).setPattern(PATTERN.rock).setInk('rocks');
    const rocks = REEF_ROCKS;
    rocks.forEach(([x, z, r, h], i) => stone(b, x, -0.04, z, r, h * 1.3, i + 1));
    b.setColor(F.reefTop).setInk('rock-tops');
    stone(b, 0.55, 0.14, 0.35, 0.16, 0.1, 9);
    stone(b, -0.3, 0.12, -0.9, 0.18, 0.09, 11);
    rocks.slice(0, 5).forEach(([x, z, r], i) => weed(b, x, z, r * 0.9, i + 40));
    // Foam where the swell breaks round the rocks: flat pale rings on the water.
    b.setColor(F.foam).setPattern(PATTERN.foam).setInk('foam');
    for (const [x, z, r] of [[0, -0.2, 0.62], [0.55, 0.35, 0.48], [-0.3, -0.9, 0.5], [0.75, -0.6, 0.36]] as const) {
      b.at(translation(x, 0.012, z), () => flatRing(b, 0, r * 0.95, r * 1.18, 14));
    }
    return b.build();
  });
}

/** How much bigger than a fishing boat the wreck on the reef is drawn: about 4.4 long with her bare ribs. */
export const REEF_WRECK_SCALE = 3.4;

/** A wreck on the reef, broken in two (her broken end toward −Z), the waterline at y = 0. */
export function reefWreckMesh(clean: boolean): MeshData {
  return cached(`finds-wreck-${clean ? 'clean' : 'whole'}`, () => {
    const b = new MeshBuilder({ ink: 'finds-wreck' });
    b.at(scaling(REEF_WRECK_SCALE), () => {
      // The after part: a hull whose "transom" is the clean break, wide as the beam.
      const spec = { ...fishingBoatSpec(), length: 0.72, transom: 0.96, transomRake: -0.05, sternRise: 0.0 };
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: F.bleached, strake: RAMPS.roof[1]!, rail: RAMPS.wood[5]!, inside: E.hullDark, sole: RAMPS.wood[3]! });
      const z0 = hull.z(0, hull.sheer(0));
      const deckY = spec.sole;
      const sheer0 = hull.sheer(0), half0 = hull.outer(0, sheer0 * 0.5);
      // Her ribs standing bare where the fore part was: pairs of bent frames, lower and leaning as they
      // go, the keel running on beneath them into the water.
      b.with({ color: F.rib, ink: 'ribs', pattern: PATTERN.planks }, () => {
        const n = 5;
        for (let i = 1; i <= n; i++) {
          const zz = z0 - i * 0.075;
          const k = 1 - i / (n + 1.6);
          const top = (sheer0 + 0.02) * k - 0.04 * i * 0.2;
          const w = half0 * (0.95 - i * 0.06);
          const lean = (rnd(i, 3) - 0.5) * 0.04;
          for (const side of [-1, 1]) {
            if (i === 4 && side === 1) continue; // one already gone
            const foot: Vec3 = [side * w * 0.35, -0.05, zz];
            const knee: Vec3 = [side * w, top * 0.45, zz + lean];
            const head: Vec3 = [side * w * (0.9 + 0.1 * rnd(i, side)), top + 0.02 * rnd(i, 5), zz + lean * 2];
            stick(b, foot, knee, 0.022);
            stick(b, knee, head, 0.02);
          }
        }
        stick(b, [0, -0.04, z0 + 0.02], [0, -0.09, z0 - (n + 0.6) * 0.075], 0.03);
      });
      // Sprung planks at the break, ragged: some longer than others.
      b.with({ color: F.bleached, ink: 'sprung', pattern: PATTERN.planks }, () => {
        for (let j = 0; j < 4; j++) {
          const y = 0.02 + j * (sheer0 / 4);
          for (const side of [-1, 1]) {
            const len = 0.05 + 0.12 * rnd(j, side + 7);
            const x = side * hull.outer(0, y) * 0.98;
            stick(b, [x, y, z0 + 0.03], [x * (1 - len * 0.6), y - 0.01, z0 - len], 0.012, 0.026);
          }
        }
      });
      const mz = hull.z(0.62, deckY);
      const top = deckY + 0.44;
      b.with({ color: RAMPS.wood[5]!, ink: 'mast', pattern: PATTERN.planks }, () => {
        spar(b, 0, mz, deckY, top, 0.022, 0.018);
        stick(b, [0, top - 0.005, mz], [0.012, top + 0.04, mz + 0.006], 0.012);
      });
      {
        // The yard still lashed to the stump, cocked, and the sail hanging from it in rags.
        const ya: Vec3 = [-0.24, top - 0.12, mz + 0.022], yb: Vec3 = [0.22, top - 0.03, mz + 0.022];
        b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, ya, yb, 0.015));
        b.with({ color: E.sail, ink: 'sail', pattern: PATTERN.cloth }, () => {
          const drops = [0.3, 0.12, 0.34, 0.26, 0.06, 0.3];
          const n = drops.length;
          const on = (u: number): Vec3 => [ya[0] + (yb[0] - ya[0]) * u, ya[1] + (yb[1] - ya[1]) * u - 0.008, ya[2] + 0.008];
          for (let i = 0; i < n; i++) {
            const a = on(i / n), c = on((i + 1) / n);
            const d0 = drops[i]!, d1 = d0 * 0.8;
            const lo0: Vec3 = [a[0] + 0.012, a[1] - d0, a[2] + 0.03 + d0 * 0.2];
            const lo1: Vec3 = [c[0] - 0.012, c[1] - d1, c[2] + 0.03 + d1 * 0.2];
            b.quad(a, lo0, lo1, c);
            b.quad(c, lo1, lo0, a);
          }
        });
      }
      // A barrel lashed by the mast (her crates are drawn apart, `WRECK_CARGO`, so they can be carried off).
      void clean;
      b.with({ color: E.crateBand, ink: 'barrel' }, () => b.at(translation(-0.05, deckY, hull.z(0.8, deckY)), () => b.lathe([[0.035, 0], [0.042, 0.03], [0.042, 0.06], [0.035, 0.085], [0, 0.085]], { segments: 8 })));
    });
    return b.build();
  });
}

/**
 * Where her crates stand on her deck, in the wreck's own frame (the frame `reefWreckMesh` is drawn in), and how
 * big each is drawn (`crateMesh` scaled).
 */
export function wreckCargo(): { at: Vec3; yaw: number; scale: number }[] {
  const spec = { ...fishingBoatSpec(), length: 0.72, transom: 0.96, transomRake: -0.05, sternRise: 0.0 };
  const hull = hullShape(spec);
  const k = REEF_WRECK_SCALE, deckY = spec.sole;
  return [
    { at: [0.05 * k, deckY * k, hull.z(0.35, deckY) * k], yaw: 0.3, scale: 1.3 },
    { at: [-0.07 * k, deckY * k, hull.z(0.22, deckY) * k], yaw: -0.2, scale: 1.15 },
    { at: [0.02 * k, (deckY + 0.08) * k, hull.z(0.35, deckY) * k], yaw: 0.9, scale: 0.9 },
  ];
}

/** One crate of the wreck's cargo, about 0.26 across, standing at the origin. */
export function crateMesh(): MeshData {
  return cached('finds-crate', () => {
    const b = new MeshBuilder({ ink: 'finds-crate' });
    b.setColor(E.crate).setPattern(PATTERN.planks).setInk('crate');
    b.boxAt([0, 0, 0], [0.26, 0.2, 0.26]);
    b.setColor(E.crateBand).setPattern(PATTERN.none).setInk('bands');
    for (const z of [-0.085, 0.085]) b.boxAt([0, -0.004, z], [0.272, 0.208, 0.03]);
    return b.build();
  });
}

// ─────────────────────────────────────────────────── the old empire's ruins ──

/** Ivy hanging down a wall: a curtain of leaves about 0.5 wide and 0.7 tall, flat against +Z, top at y 0.7. */
export function ivyMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`finds-ivy-${k}`, () => {
    const b = new MeshBuilder({ ink: 'finds-ivy' });
    b.setPattern(PATTERN.leaves);
    for (let i = 0; i < 14; i++) {
      const u = rnd(i, k + 1), v = rnd(i, k + 5);
      // Thick along the top, trailing down in strands.
      const x = (u - 0.5) * 0.5, y = 0.7 - v * v * 0.7;
      b.setColor(i % 3 === 0 ? F.ivyDark : F.ivy).setInk(i % 3 === 0 ? 'ivy-dark' : 'ivy');
      ball(b, x, y, 0.03, 0.07 + 0.04 * (1 - v), 0.06 + 0.03 * (1 - v), 0.035, 6, 3);
    }
    return b.build();
  });
}

/** Moss on the ground: three or four low cushions within about 0.5 of the origin. */
export function mossMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`finds-moss-${k}`, () => {
    const b = new MeshBuilder({ ink: 'finds-moss' });
    b.setColor(F.moss).setPattern(PATTERN.grass).setInk('moss');
    for (let i = 0; i < 3 + k % 2; i++) {
      const a = rnd(i, k + 9) * 6.28, r = 0.15 + 0.3 * rnd(i, k + 3);
      ball(b, Math.cos(a) * r, 0, Math.sin(a) * r, 0.16 + 0.08 * rnd(i, 2), 0.05, 0.13, 7, 3);
    }
    return b.build();
  });
}

/** A fluted drum of an old column, lying along X: radius 0.17, `len` long, at y = its radius. */
function drum(b: MeshBuilder, x: number, z: number, len: number, turn: number): void {
  b.at(compose(translation(x, 0.17, z), rotationY(turn), rotationZ(Math.PI / 2), translation(0, -len / 2, 0)), () => {
    b.lathe([[0.17, 0], [0.17, len], [0, len]], { segments: 12, smooth: false, capBottom: true });
  });
}

/** A fallen column: three drums lying in a broken line and its capital tipped on its side, about 2 long. */
export function fallenColumnMesh(): MeshData {
  return cached('finds-column', () => {
    const b = new MeshBuilder({ ink: 'finds-column' });
    b.setColor(F.oldStone).setPattern(PATTERN.marble).setInk('drums');
    drum(b, -0.62, 0, 0.5, 0);
    drum(b, -0.04, 0.05, 0.5, 0.12);
    drum(b, 0.5, 0.2, 0.42, 0.4);
    b.setColor(F.oldShade).setInk('capital');
    b.at(compose(translation(0.98, 0.16, 0.38), rotationY(0.5), rotationX(Math.PI / 2 - 0.25)), () => {
      b.boxAt([0, -0.05, 0], [0.42, 0.1, 0.42]);
      b.lathe([[0.17, -0.2], [0.24, -0.05], [0, -0.05]], { segments: 12 });
    });
    b.setColor(F.moss).setPattern(PATTERN.grass).setInk('moss');
    ball(b, -0.3, 0.32, 0, 0.14, 0.04, 0.1, 6, 3);
    ball(b, 0.45, 0.33, 0.2, 0.1, 0.035, 0.08, 6, 3);
    return b.build();
  });
}

/** The carved stone, drawn standing: the slab, the sun on its face, moss at its foot. */
export function carvedStoneMesh(): MeshData {
  return cached('finds-carved', () => {
    const b = new MeshBuilder({ ink: 'finds-carved' });
    b.setColor(F.oldShade).setPattern(PATTERN.stone).setInk('slab');
    // Standing slab: the outline is extruded through Z after a turn that stands XZ up into XY.
    b.at(compose(rotationZ(0.05), rotationX(-Math.PI / 2)), () => {
      b.extrude([[-0.3, 0], [0.3, 0], [0.28, 0.82], [0.12, 0.95], [-0.16, 0.93], [-0.29, 0.8]].map(([x, y]) => [x, -y] as const), -0.08, 0.08);
    });
    // The sun: a disc and rays, cut a hair proud of the face.
    b.setColor(F.carved).setPattern(PATTERN.none).setInk('sun');
    b.at(compose(rotationZ(0.05), translation(0, 0.55, 0.085), rotationX(Math.PI / 2)), () => {
      b.lathe([[0.11, 0], [0.11, 0.012], [0, 0.012]], { segments: 14 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.at(compose(rotationY(a), translation(0.17, 0, 0)), () => b.boxAt([0, 0, 0], [0.09, 0.012, 0.03]));
      }
    });
    b.setColor(F.moss).setPattern(PATTERN.grass).setInk('moss');
    ball(b, 0.2, 0.02, 0.12, 0.16, 0.06, 0.12, 6, 3);
    ball(b, -0.15, 0.85, 0.04, 0.12, 0.05, 0.1, 6, 3);
    return b.build();
  });
}

/** A lone arch of the old empire, about 1.7 wide and 1.75 tall, its opening along Z; the top broken on the +X side. */
export function oldArchMesh(): MeshData {
  return cached('finds-arch', () => {
    const b = new MeshBuilder({ ink: 'finds-arch' });
    b.setColor(F.oldStone).setPattern(PATTERN.marble).setInk('piers');
    for (const x of [-0.65, 0.65]) {
      b.boxAt([x, 0, 0], [0.42, 0.12, 0.5]);
      b.boxAt([x, 0.12, 0], [0.34, 1.0, 0.4]);
      b.boxAt([x, 1.12, 0], [0.4, 0.1, 0.46]);
    }
    // The arch's stones (voussoirs), on a half circle from pier to pier; the last two on the +X side fallen.
    b.setColor(F.oldStone).setInk('voussoirs');
    const n = 9;
    for (let i = 0; i < n; i++) {
      if (i >= n - 2) continue;
      const a0 = Math.PI - (i / n) * Math.PI, a1 = Math.PI - ((i + 1) / n) * Math.PI;
      const am = (a0 + a1) / 2;
      const off = (rnd(i, 4) - 0.5) * 0.03;
      b.at(compose(translation(Math.cos(am) * 0.65, 1.22 + Math.sin(am) * 0.5 + off, 0), rotationZ(am - Math.PI / 2 + off)), () => b.boxAt([0, -0.02, 0], [0.24, 0.3, 0.4]));
    }
    // A fallen voussoir at the foot of the broken side.
    b.setColor(F.oldShade).setInk('fallen');
    b.at(compose(translation(0.95, 0.12, 0.3), rotationY(0.7), rotationZ(0.3)), () => b.boxAt([0, 0, 0], [0.24, 0.28, 0.38]));
    // Ivy over the unbroken shoulder.
    b.setColor(F.ivy).setPattern(PATTERN.leaves).setInk('ivy');
    for (let i = 0; i < 6; i++) ball(b, -0.7 + rnd(i, 8) * 0.3, 1.0 + rnd(i, 9) * 0.6, 0.22, 0.09, 0.08, 0.05, 6, 3);
    b.setColor(F.ivyDark).setInk('ivy-dark');
    for (let i = 0; i < 4; i++) ball(b, -0.68 + rnd(i, 12) * 0.12, 0.3 + rnd(i, 13) * 0.7, 0.22, 0.06, 0.09, 0.04, 6, 3);
    return b.build();
  });
}

/** A temple's steps: three broad steps, 2.2 wide and 1.5 deep at the bottom, rising to +Z, with two column stumps on top. */
export function templeStepsMesh(): MeshData {
  return cached('finds-steps', () => {
    const b = new MeshBuilder({ ink: 'finds-steps' });
    b.setColor(F.oldStone).setPattern(PATTERN.marble).setInk('steps');
    for (let i = 0; i < 3; i++) b.boxAt([0, i * 0.14, 0.15 * i], [2.2 - i * 0.12, 0.14, 1.5 - i * 0.3]);
    b.setColor(F.oldShade).setInk('cracks');
    b.at(compose(translation(-0.75, 0.28, 0.55), rotationY(0.4)), () => b.boxAt([0, 0, 0], [0.3, 0.06, 0.2]));
    b.setColor(F.oldStone).setInk('stumps');
    for (const [x, h] of [[-0.6, 0.62], [0.55, 0.3]] as const) {
      b.at(translation(x, 0.42, 0.45), () => {
        b.boxAt([0, 0, 0], [0.42, 0.08, 0.42]);
        b.lathe([[0.16, 0.08], [0.15, 0.08 + h], [0.1, 0.08 + h + 0.05], [0, 0.08 + h + 0.03]], { segments: 12, smooth: false });
      });
    }
    b.setColor(F.moss).setPattern(PATTERN.grass).setInk('moss');
    ball(b, 0.9, 0.14, -0.5, 0.2, 0.05, 0.14, 6, 3);
    ball(b, -0.95, 0.28, 0.2, 0.14, 0.04, 0.12, 6, 3);
    return b.build();
  });
}

/** A crow sitting, about 0.2 long, facing +Z, feet at the origin. */
export function crowMesh(): MeshData {
  return cached('finds-crow', () => {
    const b = new MeshBuilder({ ink: 'finds-crow' });
    b.setColor(F.crow).setPattern(PATTERN.none).setInk('crow');
    ball(b, 0, 0.07, -0.01, 0.045, 0.05, 0.075, 8, 5);
    ball(b, 0, 0.12, 0.06, 0.032, 0.032, 0.035, 7, 4);
    // The tail, and the beak.
    b.at(compose(translation(0, 0.07, -0.08), rotationX(-0.5)), () => b.boxAt([0, 0, 0], [0.05, 0.012, 0.09]));
    b.setColor('#4a4650').setInk('beak');
    b.at(compose(translation(0, 0.118, 0.09), rotationX(Math.PI / 2 + 0.25)), () => b.lathe([[0.012, 0], [0, 0.05]], { segments: 5 }));
    return b.build();
  });
}

// ─────────────────────────────────────────────────────────── the beacon ──

/** The beacon's height to its fire bowl, and to the top of its cage. */
export const BEACON = { bowl: 3.95, top: 4.6, r: 0.62 } as const;

/** Drawn this much narrower than its height says (its plinth then sits inside its own column of ground). */
export const BEACON_WIDTH = 0.72;

/**
 * A dead beacon: a tall dark stone tower on a stepped plinth, tapering, a gallery and an iron cage over a fire
 * bowl. `lit`: burning again: the stone under the gallery warmed by the fire, the bowl's embers gone (the fire
 * is drawn apart), a red pennant flying from the cage's finial.
 */
export function beaconMesh(lit = false): MeshData {
  return cached(`finds-beacon-${lit ? 'lit' : 'dead'}`, () => {
    const b = new MeshBuilder({ ink: 'finds-beacon' });
    // The plinth: two steps of the same dark stone, no wider than the tower's own column of ground.
    b.setColor(F.towerDark).setPattern(PATTERN.stone).setInk('plinth');
    b.lathe([[0.72, 0], [0.72, 0.16], [0.66, 0.16], [0.66, 0.32], [0, 0.32]], { segments: 8, smooth: false });
    // The tower: eight-sided, tapering, in courses; lit, its top warmed by the fire over it.
    b.setColor(F.tower).setInk('tower');
    if (lit) {
      b.lathe([[BEACON.r, 0.32], [0.5, 2.6], [0, 2.6]], { segments: 8, smooth: false });
      b.setColor(F.towerWarm).setInk('tower-warm');
      b.lathe([[0.5, 2.6], [0.44, 3.55], [0, 3.55]], { segments: 8, smooth: false });
    } else b.lathe([[BEACON.r, 0.32], [0.44, 3.55], [0, 3.55]], { segments: 8, smooth: false });
    // A band of darker stone a third of the way up, and the door at the foot (+Z).
    b.setColor(F.towerDark).setInk('band');
    b.lathe([[0.58, 1.3], [0.585, 1.42], [0.57, 1.44], [0.56, 1.3]], { segments: 8, smooth: false });
    b.setColor('#2b2826').setInk('door').setPattern(PATTERN.planks);
    b.boxAt([0, 0.32, 0.6], [0.3, 0.5, 0.06]);
    b.setColor('#2b2826').setPattern(PATTERN.none).setInk('slits');
    for (const y of [1.9, 2.7]) b.at(rotationY(y), () => b.boxAt([0, y, 0.52 - (y - 1.9) * 0.05], [0.07, 0.24, 0.05]));
    // The gallery: a corbelled ring wider than the tower, with a low parapet.
    b.setColor(lit ? F.towerWarm : F.towerDark).setPattern(PATTERN.stone).setInk('gallery');
    b.lathe([[0.44, 3.5], [0.7, 3.62], [0.7, 3.72], [0, 3.72]], { segments: 8, smooth: false });
    b.lathe([[0.7, 3.72], [0.7, 3.84], [0.62, 3.84], [0.62, 3.72]], { segments: 8, smooth: false });
    // The iron cage: four posts from the gallery, a ring, a domed cap with a finial; the bowl inside.
    b.setColor(F.iron).setPattern(PATTERN.metal).setInk('cage');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      stick(b, [Math.cos(a) * 0.4, 3.72, Math.sin(a) * 0.4], [Math.cos(a) * 0.34, 4.38, Math.sin(a) * 0.34], 0.04);
    }
    b.lathe([[0.4, 4.36], [0.42, 4.42], [0.24, 4.56], [0.05, 4.62], [0.03, 4.75], [0, 4.76]], { segments: 8 });
    b.lathe([[0.06, 3.72], [0.08, 3.85], [0.26, 3.92], [0.27, BEACON.bowl], [0, BEACON.bowl]], { segments: 10 });
    if (!lit) {
      // Cold embers in the bowl.
      b.setColor(F.ember).setPattern(PATTERN.none).setInk('embers');
      ball(b, 0, BEACON.bowl, 0, 0.2, 0.05, 0.2, 7, 3);
    } else {
      // A red pennant from the finial: someone keeps it again.
      b.setColor(F.iron).setPattern(PATTERN.metal).setInk('staff');
      stick(b, [0, 4.74, 0], [0, 5.25, 0], 0.025);
      b.setColor(PALETTE.red).setPattern(PATTERN.cloth).setInk('pennant');
      const p: Vec3[] = [[0, 5.24, 0], [0, 5.06, 0], [0.42, 5.13, 0.05]];
      b.tri(p[0]!, p[1]!, p[2]!);
      b.tri(p[0]!, p[2]!, p[1]!);
    }
    return b.build();
  });
}

/**
 * (Lighthouses 06) The lit beacon's red pennant on its own, its staff's foot at y 0: flown from the top of a
 * lighthouse that draws its own tower (the same staff and cloth as on `beaconMesh(true)`; placed narrowed by
 * BEACON_WIDTH as the beacon is).
 */
export function pennantMesh(): MeshData {
  return cached('finds-pennant', () => {
    const b = new MeshBuilder({ ink: 'finds-beacon' });
    b.setColor(F.iron).setPattern(PATTERN.metal).setInk('staff');
    stick(b, [0, 0, 0], [0, 0.51, 0], 0.025);
    b.setColor(PALETTE.red).setPattern(PATTERN.cloth).setInk('pennant');
    const p: Vec3[] = [[0, 0.5, 0], [0, 0.32, 0], [0.42, 0.39, 0.05]];
    b.tri(p[0]!, p[1]!, p[2]!);
    b.tri(p[0]!, p[2]!, p[1]!);
    return b.build();
  });
}

/** The beacon's fire burning in the bowl: a self-lit flame about 0.5 tall from y 0 (placed at BEACON.bowl). */
export function lampMesh(): MeshData {
  return cached('finds-lamp', () => {
    const b = new MeshBuilder({ ink: 'finds-lamp' });
    b.setPattern(PATTERN.glow);
    b.setColor('#ff9a3c').setInk('flame-out');
    b.lathe([[0.22, 0], [0.24, 0.12], [0.16, 0.3], [0.06, 0.46], [0, 0.52]], { segments: 10 });
    b.setColor(F.flame).setInk('flame-in');
    b.lathe([[0.13, 0.02], [0.14, 0.12], [0.08, 0.28], [0, 0.38]], { segments: 8 });
    return b.build();
  });
}

// ──────────────────────────────────────────────────────── the good timber ──

/** A tall dark fir, about 2.7 tall: tiers of dark boughs on a straight trunk; its skirt hides the tree it stands over. */
export function firMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`finds-fir-${k}`, () => {
    const b = new MeshBuilder({ ink: 'finds-fir' });
    b.setColor(PALETTE.trunk).setPattern(PATTERN.bark).setInk('trunk');
    b.lathe([[0.1, 0], [0.07, 1.2], [0, 1.3]], { segments: 7 });
    const tall = 2.55 + k * 0.12;
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const y0 = 0.35 + i * ((tall - 0.9) / tiers);
      const r = 0.62 - i * 0.12;
      b.setColor(i % 2 === 0 ? F.firDark : F.fir).setPattern(PATTERN.leaves).setInk(i % 2 === 0 ? 'boughs-dark' : 'boughs');
      b.lathe([[0.05, y0], [r, y0 + 0.08], [r * 0.82, y0 + 0.2], [0, y0 + 0.95 - i * 0.05]], { segments: 9 });
    }
    return b.build();
  });
}

// ──────────────────────────────────────────────────── reefs and their rocks ──

/** Broken rocks heaped on a reef's rock column, its top at y = 0: dark, wet, sharp-edged, about a column across. */
export function reefCapMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`finds-reef-cap-${k}`, () => {
    const b = new MeshBuilder({ ink: 'finds-reef-cap' });
    b.setColor(F.reef).setPattern(PATTERN.rock).setInk('rocks');
    reefCapRocks(k).forEach(([x, z, r], i) => stone(b, x, -0.03, z, r, 0.14 + 0.12 * rnd(k, i + 11), k * 7 + i));
    b.setColor(F.reefTop).setInk('rock-tops');
    stone(b, 0.05, 0.05, -0.05, 0.14, 0.16, k + 30);
    return b.build();
  });
}

/** The rocks heaped on a reef's column (x, z, r) in its own frame, for its look (`reefCapMesh`). */
export function reefCapRocks(look: number): [number, number, number][] {
  const k = Math.abs(Math.round(look)) % 3;
  return [0, 1, 2, 3].map((i) => {
    const a = rnd(k, i) * Math.PI * 2, r = 0.12 + 0.22 * rnd(k, i + 5);
    return [Math.cos(a) * r, Math.sin(a) * r, 0.16 + 0.1 * rnd(k, i + 9)];
  });
}

/** The rocks round a reef column's foot (x, z, r) in its own frame, for its look (`reefFootMesh`). */
export function reefFootRocks(look: number): [number, number, number][] {
  const k = Math.abs(Math.round(look)) % 3;
  return [0, 1, 2].map((i) => {
    const a = rnd(k, i + 40) * Math.PI * 2;
    return [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.18];
  });
}

/** Round a reef's rock column at the waterline (y = 0): a ring of foam and weed lying out on the water. */
export function reefFootMesh(look: number): MeshData {
  const k = Math.abs(Math.round(look)) % 3;
  return cached(`finds-reef-foot-${k}`, () => {
    const b = new MeshBuilder({ ink: 'finds-reef-foot' });
    b.setColor(F.reef).setPattern(PATTERN.rock).setInk('rocks');
    reefFootRocks(k).forEach(([x, z, r], i) => stone(b, x, -0.05, z, r, 0.1, k * 5 + i + 50));
    weed(b, 0, 0, 0.55, k + 60);
    b.setColor(F.foam).setPattern(PATTERN.foam).setInk('foam');
    flatRing(b, 0.012, 0.6, 0.82, 16);
    return b.build();
  });
}

// ───────────────────────────────────────────────── the beacon, burning again ──

/**
 * The relit beacon's beam: a warm shaft along +Z from the lamp, `BEAM_REACH` long, a little flattened and
 * dipping toward the sea, fading along its length (PATTERN.beam), and a short one out of its back.
 */
export const BEAM_REACH = 12;
export function beaconBeamMesh(): MeshData {
  return cached('finds-beam', () => {
    const b = new MeshBuilder({ ink: 'finds-beam' });
    b.setColor(F.beam).setPattern(PATTERN.beam).setInk('beam');
    const shaft = (length: number, r0: number, r1: number, from: number): void => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, c = ((i + 1) / 10) * Math.PI * 2;
        const ax = Math.cos(a), ay = Math.sin(a) * 0.6, cx = Math.cos(c), cy = Math.sin(c) * 0.6;
        b.quad([ax * r0, ay * r0, 0], [cx * r0, cy * r0, 0], [cx * r1, cy * r1, length], [ax * r1, ay * r1, length], { edge: [from, from, 1, 1] });
      }
    };
    b.at(rotationX(0.07), () => shaft(BEAM_REACH, 0.12, BEAM_REACH * 0.13, 0));
    b.at(rotationY(Math.PI), () => shaft(BEAM_REACH * 0.25, 0.12, BEAM_REACH * 0.25 * 0.13, 0.5));
    return b.build();
  });
}

// ─────────────────────────────────────────────── a shoal, and a bottle ──

/**
 * A shoal: a wash of darker water about 3 columns across lying on the sea (y = 0), deeper in its middle, and
 * broken dashes of foam where the swell breaks over its bar. MIST: soft, translucent, never inked (the
 * instance's param a is its strength).
 */
export function shoalMesh(): MeshData {
  return cached('finds-shoal', () => {
    const b = new MeshBuilder({ ink: 'finds-shoal' });
    const up: Vec3 = [0, 1, 0];
    const n = 24;
    const rim = (i: number, k: number): number => k * (0.85 + 0.12 * Math.sin(i * 2.3) + 0.06 * Math.cos(i * 5.1));
    const disc = (k: number, y: number, ox: number, oz: number): void => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, c = ((i + 1) / n) * Math.PI * 2;
        // Counter-clockwise seen from above.
        b.tri([ox, y, oz], [ox + Math.cos(a) * rim(i, k), y, oz - Math.sin(a) * rim(i, k)], [ox + Math.cos(c) * rim(i + 1, k), y, oz - Math.sin(c) * rim(i + 1, k)], { normals: [up, up, up] });
      }
    };
    b.setColor(F.shoalDeep).setPattern(MIST).setInk('shoal');
    disc(1.5, 0.03, 0, 0);
    disc(0.8, 0.035, 0.2, 0.1);
    // Foam on the bar: short broken dashes along one side.
    b.setColor(F.foam).setInk('bar');
    for (let i = 0; i < 6; i++) {
      const a0 = 0.35 + i * 0.32, a1 = a0 + 0.18 + 0.06 * rnd(i, 70);
      const r = 1.15 + 0.1 * rnd(i, 71);
      b.at(translation(0, 0.04, 0), () => flatRing(b, 0, r, r + 0.09, 3, a0, a1));
    }
    return b.build();
  });
}

/** A fish's shadow under the water: a dark spindle about 0.3 long along +Z, lying flat. */
export function fishShadowMesh(): MeshData {
  return cached('finds-fish-shadow', () => {
    const b = new MeshBuilder({ ink: 'finds-fish-shadow' });
    const up: Vec3 = [0, 1, 0];
    b.setColor(F.fishShadow).setPattern(MIST).setInk('shadow');
    const pts: Vec3[] = [[0, 0, 0.16], [0.05, 0, 0.04], [0.04, 0, -0.08], [0.07, 0, -0.15], [-0.07, 0, -0.15], [-0.04, 0, -0.08], [-0.05, 0, 0.04]];
    for (let i = 1; i + 1 < pts.length; i++) b.tri(pts[0]!, pts[i + 1]!, pts[i]!, { normals: [up, up, up] });
    return b.build();
  });
}

/** A silver fish leaping, about 0.3 long along +Z, its middle at the origin. */
export function fishMesh(): MeshData {
  return cached('finds-fish', () => {
    const b = new MeshBuilder({ ink: 'finds-fish' });
    b.setColor(F.fish).setPattern(PATTERN.none).setInk('fish');
    ball(b, 0, 0, 0.02, 0.04, 0.05, 0.13, 8, 4);
    b.tri([0, 0, -0.1], [0, 0.07, -0.2], [0, -0.07, -0.2]);
    b.tri([0, 0, -0.1], [0, -0.07, -0.2], [0, 0.07, -0.2]);
    return b.build();
  });
}

/** A gull in flight, wings up (0) or down (1): white body, grey wings in a shallow V, facing +Z, about 0.5 across. */
export function flyingGullMesh(beat: number): MeshData {
  const k = beat ? 1 : 0;
  return cached(`finds-gull-fly-${k}`, () => {
    const b = new MeshBuilder({ ink: 'finds-gull-fly' });
    b.setColor(PALETTE.white).setPattern(airborne(PATTERN.none)).setInk('body');
    ball(b, 0, 0, 0, 0.035, 0.035, 0.1, 7, 4);
    b.setColor('#c9ccd3').setInk('wings');
    const lift = k ? -0.04 : 0.09;
    for (const s of [-1, 1]) {
      const root0: Vec3 = [0, 0.01, 0.04], root1: Vec3 = [0, 0.01, -0.04];
      const elbow: Vec3 = [s * 0.13, 0.02 + lift * 0.6, 0.01], tip: Vec3 = [s * 0.26, lift, -0.04];
      b.quad(root0, elbow, tip, root1);
      b.quad(root1, tip, elbow, root0);
    }
    b.setColor(PALETTE.yellow).setInk('beak');
    b.at(compose(translation(0, 0, 0.1), rotationX(Math.PI / 2)), () => b.lathe([[0.012, 0], [0, 0.04]], { segments: 5 }));
    return b.build();
  });
}

/** A green corked bottle about half a column long lying in the water, its middle at the waterline (y = 0), along +Z. */
export function bottleMesh(): MeshData {
  return cached('finds-bottle', () => {
    const b = new MeshBuilder({ ink: 'finds-bottle' });
    b.at(compose(rotationX(Math.PI / 2 - 0.25), translation(0, -0.22, 0)), () => {
      b.setColor(F.bottle).setPattern(PATTERN.glass).setInk('glass');
      b.lathe([[0.075, 0], [0.085, 0.04], [0.085, 0.26], [0.04, 0.34], [0.032, 0.42], [0.032, 0.44]], { segments: 10, capBottom: true });
      b.setColor('#c8a06a').setPattern(PATTERN.none).setInk('cork');
      b.lathe([[0.03, 0.43], [0.028, 0.5], [0, 0.5]], { segments: 8 });
      // The chart rolled up inside, seen through the glass.
      b.setColor(PALETTE.paper).setInk('chart');
      b.lathe([[0.04, 0.06], [0.04, 0.22], [0, 0.22]], { segments: 8 });
    });
    return b.build();
  });
}

// ───────────────────────────────────────────── the boat's kit (Sea, order 04) ──

const KIT_LOOK = { rope: '#d9c59c', iron: '#3b3632', brass: '#c9a04a', oil: '#e0a23a', cork: '#c8a06a', tin: '#8d8f8c' } as const;

/** A coil of line about 0.26 across lying at the origin, its iron grapnel laid on it. */
function coilInto(b: MeshBuilder): void {
  b.with({ color: KIT_LOOK.rope, ink: 'kit-rope', pattern: PATTERN.none }, () => {
    for (let k = 0; k < 3; k++) {
      const r = 0.12 - k * 0.012, pts: Vec3[] = [];
      for (let i = 0; i <= 14; i++) pts.push([Math.cos((i / 14) * Math.PI * 2 + k) * r, 0.02 + k * 0.03, Math.sin((i / 14) * Math.PI * 2 + k) * r]);
      tube(b, pts, 0.017, { seg: 5 });
    }
  });
  b.with({ color: KIT_LOOK.iron, ink: 'kit-hook', pattern: PATTERN.none }, () => {
    // The shank lying across the coil, three flukes curling back from its head.
    stick(b, [-0.1, 0.1, 0.02], [0.1, 0.13, -0.02], 0.016);
    for (const a of [0, 2.1, 4.2]) {
      const uy = Math.cos(a) * 0.07, uz = Math.sin(a) * 0.07;
      tube(b, [[0.1, 0.13, -0.02], [0.13, 0.13 + uy * 0.6, -0.02 + uz * 0.6], [0.09, 0.13 + uy, -0.02 + uz], [0.04, 0.13 + uy * 0.95, -0.02 + uz * 0.95]], [0.013, 0.012, 0.01, 0.006], { seg: 5 });
    }
  });
}

/** A brass spyglass about 0.26 long, drawn out: its eye end at the origin, pointing +Z. */
function glassInto(b: MeshBuilder): void {
  b.at(rotationX(Math.PI / 2), () => {
    b.with({ color: KIT_LOOK.brass, ink: 'kit-glass', pattern: PATTERN.none }, () =>
      b.lathe([[0.016, 0], [0.016, 0.08], [0.022, 0.08], [0.022, 0.17], [0.03, 0.17], [0.03, 0.26], [0, 0.26]], { segments: 8, capBottom: true }),
    );
  });
}

/** The spyglass in the lookout's hand: its eye end at the origin, pointing +Z. */
export function spyglassMesh(): MeshData {
  return cached('kit-spyglass', () => {
    const b = new MeshBuilder({ ink: 'kit-spyglass' });
    glassInto(b);
    return b.build();
  });
}

/** The coiled line and its grapnel as they lie on her stern. */
export function grapnelCoilMesh(): MeshData {
  return cached('kit-grapnel', () => {
    const b = new MeshBuilder({ ink: 'kit-grapnel' });
    coilInto(b);
    return b.build();
  });
}

/** One of the kit's crates on the pier, about 0.4 across, with what is in it shown on its lid: a can of lamp oil, a spyglass, a grapnel on its coil. */
export function kitCrateMesh(piece: 'oil' | 'glass' | 'grapnel'): MeshData {
  return cached(`kit-crate-${piece}`, () => {
    const b = new MeshBuilder({ ink: `kit-crate-${piece}` });
    b.setColor(E.crate).setPattern(PATTERN.planks).setInk('crate');
    b.boxAt([0, 0, 0], [0.4, 0.3, 0.4]);
    b.setColor(E.crateBand).setPattern(PATTERN.none).setInk('bands');
    for (const z of [-0.13, 0.13]) b.boxAt([0, -0.004, z], [0.415, 0.31, 0.04]);
    b.at(translation(0, 0.3, 0), () => {
      if (piece === 'oil') {
        // A tin can of oil with a spout and a wire handle, an amber glass jar beside it.
        b.with({ color: KIT_LOOK.tin, ink: 'kit-can', pattern: PATTERN.none }, () => {
          b.at(translation(-0.06, 0, 0.02), () => b.lathe([[0.07, 0], [0.07, 0.13], [0.03, 0.17], [0.03, 0.19], [0, 0.19]], { segments: 8, capBottom: true }));
          stick(b, [-0.02, 0.1, 0.02], [0.06, 0.19, 0.02], 0.012);
        });
        b.with({ color: KIT_LOOK.oil, ink: 'kit-oil', pattern: PATTERN.glass }, () => b.at(translation(0.1, 0, -0.07), () => b.lathe([[0.045, 0], [0.05, 0.02], [0.05, 0.09], [0.022, 0.12], [0.022, 0.14]], { segments: 8, capBottom: true })));
        b.with({ color: KIT_LOOK.cork, ink: 'kit-cork', pattern: PATTERN.none }, () => b.at(translation(0.1, 0, -0.07), () => b.lathe([[0.02, 0.135], [0.02, 0.165], [0, 0.165]], { segments: 6 })));
      } else if (piece === 'glass') {
        // The glass lying across the lid on a folded cloth.
        b.with({ color: PALETTE.paper, ink: 'kit-cloth', pattern: PATTERN.none }, () => b.boxAt([0, 0, 0], [0.3, 0.015, 0.2]));
        b.at(compose(translation(-0.12, 0.05, -0.05), rotationY(1.2)), () => glassInto(b));
      } else coilInto(b);
    });
    return b.build();
  });
}

/** The pole of a pennant planted at a landing (Sea, order 04): a peeled spar 1.5 tall with a small ball at its head, its foot at the origin. */
export function pennantPoleMesh(): MeshData {
  return cached('landing-pennant-pole', () => {
    const b = new MeshBuilder({ ink: 'pennant-pole' });
    b.with({ color: RAMPS.wood[5]!, ink: 'pole' }, () => tube(b, [[0, -0.3, 0], [0, 0.7, 0], [0, 1.5, 0]], [0.035, 0.03, 0.022], { seg: 6 }));
    b.with({ color: '#e2b23c', ink: 'pole-ball' }, () => b.boxAt([0, 1.49, 0], [0.07, 0.07, 0.07]));
    return b.build();
  });
}

/**
 * A lighthouse's landing (Sea, order 04): three worn stone steps going down into the water from a beach-high
 * column's edge, and a ring bolt on a stone block beside them to lie to. Its origin is the column's middle at
 * the ground's top; the steps go down toward +Z.
 */
export function landingMesh(): MeshData {
  return cached('landing-steps', () => {
    const b = new MeshBuilder({ ink: 'landing' });
    b.setColor(FINDS_LOOK.oldStone).setPattern(PATTERN.none).setInk('landing-steps');
    // (Each slab stands on the sea's floor, so nothing hangs: tops 0.12, 0.26 and 0.4 under the ground's.)
    [0.12, 0.26, 0.4].forEach((down, i) => b.boxAt([0, -0.8, 0.5 + 0.13 + i * 0.26], [0.78 - i * 0.04, 0.8 - down, 0.26]));
    b.setColor(FINDS_LOOK.oldShade).setInk('landing-block');
    b.boxAt([0.3, 0, 0.3], [0.2, 0.15, 0.2]);
    b.with({ color: '#3d3a40', ink: 'ring-bolt', pattern: PATTERN.none }, () => {
      const pts: [number, number, number][] = [];
      for (let i = 0; i <= 12; i++) pts.push([0.3 + Math.cos((i / 12) * Math.PI * 2) * 0.09, 0.15 + 0.08 + Math.sin((i / 12) * Math.PI * 2) * 0.09, 0.3]);
      tube(b, pts, 0.022, { seg: 5 });
    });
    return b.build();
  });
}

// ───────────────────────────────────── the price carried (Lighthouses 05) ──

/** The carried things' own colours: a cask's warm oak and its amber head, cut stone light and in shade, a lantern's brass. */
export const PRICE_LOOK = { stave: '#b9824a', hoop: '#5a4334', head: '#e9b04a', block: '#e6d3ae', blockShade: '#cdb78f', brass: '#c9a13e', post: '#7a5a3e' } as const;

/**
 * A cask of lamp oil standing on its end, 0.44 tall and 0.34 across its belly: oak staves, two dark hoops, an
 * amber head (the oil's own colour), so it is told from a crate at a glance. On the pier, on her deck, and (drawn
 * bigger) at a lighthouse's foot.
 */
export function caskMesh(): MeshData {
  return cached('price-cask', () => {
    const b = new MeshBuilder({ ink: 'price-cask' });
    b.setColor(PRICE_LOOK.stave).setPattern(PATTERN.planks).setInk('cask');
    b.lathe([[0.125, 0], [0.16, 0.11], [0.17, 0.22], [0.16, 0.33], [0.125, 0.44], [0, 0.44]], { segments: 10, capBottom: true });
    b.setColor(PRICE_LOOK.hoop).setPattern(PATTERN.none).setInk('cask-hoop');
    for (const [y, r] of [[0.07, 0.15], [0.32, 0.165]] as const) b.lathe([[r, y], [r + 0.014, y + 0.008], [r + 0.014, y + 0.045], [r, y + 0.053]], { segments: 10 });
    b.setColor(PRICE_LOOK.head).setInk('cask-head');
    b.lathe([[0.1, 0.44], [0.1, 0.452], [0, 0.452]], { segments: 10 });
    return b.build();
  });
}

/**
 * A boatload of cut blocks, ten of them: a course five long and two deep, 1.5 by 0.3 by 0.6, its joints open so
 * the blocks count. `shade`: the darker stone (courses laid one on another alternate, and so count by eye too).
 * Its origin is the middle of its foot; it runs along X.
 */
export function blockCourseMesh(shade = false): MeshData {
  return cached(`price-course-${shade ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: `price-course-${shade ? 1 : 0}` });
    b.setColor(shade ? PRICE_LOOK.blockShade : PRICE_LOOK.block).setPattern(PATTERN.none);
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 5; i++) {
        b.setInk(`block-${k}-${i}`);
        b.boxAt([(i - 2) * 0.3, 0, (k - 0.5) * 0.3], [0.27, 0.28 + rnd(i, k) * 0.02, 0.27]);
      }
    return b.build();
  });
}

/**
 * A lantern on a post stuck in the ground, 1.1 tall: someone is at work here. The post, a little bracket, and
 * the lantern's brass frame; its light is `lanternGlowMesh` (drawn apart, so it can waver).
 */
export function footLanternMesh(): MeshData {
  return cached('price-lantern', () => {
    const b = new MeshBuilder({ ink: 'price-lantern' });
    b.with({ color: PRICE_LOOK.post, ink: 'lantern-post', pattern: PATTERN.none }, () => {
      tube(b, [[0, -0.2, 0], [0.01, 0.5, 0], [0, 1.02, 0]], [0.04, 0.035, 0.03], { seg: 6 });
      tube(b, [[0, 1, 0], [0.12, 1.06, 0], [0.2, 1.02, 0]], 0.02, { seg: 5 });
    });
    b.with({ color: PRICE_LOOK.brass, ink: 'lantern-frame', pattern: PATTERN.none }, () => {
      b.boxAt([0.2, 0.98, 0], [0.13, 0.03, 0.13]);
      b.boxAt([0.2, 0.7, 0], [0.13, 0.03, 0.13]);
    });
    return b.build();
  });
}

/**
 * A foot lantern's light: a small self-lit warm heart, 0.24 tall from its origin (placed in the lantern's frame):
 * amber below and above, a pale band where the flame is, so it reads as lit by day against the amber cloud.
 */
export function lanternGlowMesh(): MeshData {
  return cached('price-lantern-glow', () => {
    const b = new MeshBuilder({ ink: 'price-lantern-glow' });
    b.setPattern(PATTERN.glow).setColor('#ff9f38').setInk('lantern-glow-low');
    b.lathe([[0, 0], [0.085, 0.04], [0.1, 0.085]], { segments: 8 });
    b.setColor('#fff0b8').setInk('lantern-glow-heart');
    b.lathe([[0.1, 0.085], [0.102, 0.12], [0.09, 0.165]], { segments: 8 });
    b.setColor('#ff9f38').setInk('lantern-glow-top');
    b.lathe([[0.09, 0.165], [0.06, 0.21], [0, 0.24]], { segments: 8 });
    return b.build();
  });
}

/**
 * A boatload of blocks as it stands on the pier and on her deck: three big pale cut blocks, two down and one laid
 * across them a quarter turn, 0.5 by 0.34 by 0.32 (Lighthouses 06: big pale blocks, never a heap of grey slabs).
 */
export function blockPileMesh(): MeshData {
  return cached('price-pile', () => {
    const b = new MeshBuilder({ ink: 'price-pile' });
    b.setPattern(PATTERN.stone);
    b.with({ color: PRICE_LOOK.block, ink: 'pile-a-0' }, () => b.boxAt([-0.125, 0, 0], [0.235, 0.17, 0.3]));
    b.with({ color: PRICE_LOOK.blockShade, ink: 'pile-a-1' }, () => b.boxAt([0.125, 0, 0.01], [0.235, 0.17, 0.3]));
    b.with({ color: PRICE_LOOK.block, ink: 'pile-b-0' }, () => b.boxAt([0.01, 0.17, 0], [0.4, 0.16, 0.2]));
    return b.build();
  });
}

/**
 * The working stage's deck at a lighthouse's foot while its price is paid: planks one column square (scaled to
 * its run and depth), their top at the origin, a kerb along the seaward edge (+Z).
 */
export function stageDeckMesh(): MeshData {
  return cached('price-stage', () => {
    const b = new MeshBuilder({ ink: 'price-stage' });
    b.setColor('#d6ab72').setPattern(PATTERN.planks).setInk('stage-deck');
    b.boxAt([0, -0.12, 0], [1, 0.12, 1]);
    b.setColor(PRICE_LOOK.post).setPattern(PATTERN.none).setInk('stage-beam');
    b.boxAt([0, -0.26, 0.46], [1.02, 0.14, 0.08]);
    b.boxAt([0, -0.26, -0.46], [1.02, 0.14, 0.08]);
    return b.build();
  });
}

/** One of the stage's legs: a post one column long hanging from the origin (scaled down to the rock or the water). */
export function stagePostMesh(): MeshData {
  return cached('price-stage-post', () => {
    const b = new MeshBuilder({ ink: 'price-stage-post' });
    b.setColor(PRICE_LOOK.post).setPattern(PATTERN.none).setInk('stage-post');
    b.boxAt([0, -1, 0], [0.11, 1, 0.11]);
    return b.build();
  });
}

/**
 * A puff of the watch fire's smoke at a contested lighthouse's foot: one soft round wash a column across, warm
 * (the fire's own light in it), never inked (MIST). Drawn narrow and tall, several lie over one another as one thin wisp; the instance's
 * param a is its thickness, and param c = -2 tells it over the mist (src/render/shaders/surface.ts).
 */
export function stageSmokeMesh(): MeshData {
  return cached('price-smoke', () => {
    const b = new MeshBuilder({ ink: 'price-smoke' });
    b.setColor('#ffd6a0').setPattern(MIST).setInk('smoke');
    ball(b, 0, 0, 0, 0.5, 0.5, 0.5, 28, 16);
    return b.build();
  });
}
