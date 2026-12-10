// The finds of chapter 3, "Into the mist" (design 4, 8), meshes only: src/life/lights/finds places them.
//
//   reef        rocks awash: a low ragged cluster of wet dark stone breaking the water, foam round it
//   wreck       a ship lost on the reef, broken in two: the after part of her hull heeled on the rocks,
//               planks sprung, her ribs standing bare where the fore part was, the keel running on into
//               the water; a mast stump with a cocked yard and a torn sail in rags; crates and a barrel
//               still on her deck. `clean`: picked clean (no sail, no cargo: bare ribs and the hull)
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
//
// Frames: everything stands at the origin on the ground (y = 0), except the wreck and the reef, whose
// y = 0 is the waterline; the wreck's hull runs along Z with its broken end toward −Z. Built once, cached.
// The old empire's stone is a cool weathered marble with green in it, so its ruins read as another
// people's, never as a burnt house of the player's.

import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawHull, spar, stick } from '@/parts/actors/boats/hull';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { ball, flatRing } from '@/parts/actors/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';
import { LIGHTS_LOOK as E } from './look';

/** The finds' own colours (read when a mesh is first built). */
export const FINDS_LOOK = {
  /** The reef's wet stone, and its lit tops. */
  reef: '#6f6a63',
  reefTop: '#8d877c',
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
  towerDark: '#48443f',
  iron: '#38363b',
  ember: '#7a4030',
  flame: '#ffc35a',
  /** The good timber: a dark old fir. */
  fir: '#3d6b48',
  firDark: '#2f5a3c',
} as const;
const F = FINDS_LOOK;

const rnd = (i: number, k: number): number => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A rough stone: a squashed ball, lumpy. */
function stone(b: MeshBuilder, x: number, y: number, z: number, r: number, h: number, seed: number): void {
  b.at(compose(translation(x, y, z), rotationY(seed * 2.1)), () => {
    ball(b, 0, 0, 0, r, h, r * (0.7 + 0.3 * rnd(seed, 1)), 7, 4);
    ball(b, r * 0.35, h * 0.2, r * 0.2, r * 0.6, h * 0.75, r * 0.55, 6, 3);
  });
}

// ──────────────────────────────────────────────────────────── the wreck ──

/** Rocks awash, about 2.6 by 1.8, the waterline at y = 0. */
export function reefMesh(): MeshData {
  return cached('finds-reef', () => {
    const b = new MeshBuilder({ ink: 'finds-reef' });
    b.setColor(F.reef).setPattern(PATTERN.rock).setInk('rocks');
    const rocks: [number, number, number, number][] = [
      [0, -0.2, 0.55, 0.16], [0.55, 0.35, 0.4, 0.22], [-0.6, 0.5, 0.36, 0.12], [-0.3, -0.9, 0.42, 0.2], [0.75, -0.6, 0.3, 0.14],
      [-0.95, -0.25, 0.26, 0.1], [0.2, 0.95, 0.3, 0.1], [1.05, 0.05, 0.22, 0.09],
    ];
    rocks.forEach(([x, z, r, h], i) => stone(b, x, -0.04, z, r, h, i + 1));
    b.setColor(F.reefTop).setInk('rock-tops');
    stone(b, 0.55, 0.12, 0.35, 0.18, 0.08, 9);
    stone(b, -0.3, 0.1, -0.9, 0.2, 0.07, 11);
    // Foam where the swell breaks round the rocks: flat pale rings on the water.
    b.setColor(F.foam).setPattern(PATTERN.foam).setInk('foam');
    for (const [x, z, r] of [[0, -0.2, 0.62], [0.55, 0.35, 0.48], [-0.3, -0.9, 0.5], [0.75, -0.6, 0.36]] as const) {
      b.at(translation(x, 0.012, z), () => flatRing(b, 0, r * 0.95, r * 1.18, 14));
    }
    return b.build();
  });
}

/** How much bigger than a fishing boat the wreck on the reef is drawn: about 3.4 long with her bare ribs. */
export const REEF_WRECK_SCALE = 2.6;

/** A wreck on the reef, broken in two (her broken end toward −Z), the waterline at y = 0. */
export function reefWreckMesh(clean: boolean): MeshData {
  return cached(`finds-wreck-${clean ? 'clean' : 'whole'}`, () => {
    const b = new MeshBuilder({ ink: 'finds-wreck' });
    b.at(scaling(REEF_WRECK_SCALE), () => {
      // The after part: a hull whose "transom" is the clean break, wide as the beam.
      const spec = { ...fishingBoatSpec(), length: 0.72, transom: 0.96, transomRake: -0.05, sternRise: 0.0 };
      const hull = drawHull(b, spec, { bottom: PALETTE.redDark, topsides: F.bleached, strake: RAMPS.roof[1]!, rail: RAMPS.wood[5]!, inside: E.hullDark, sole: RAMPS.wood[3]! });
      const z0 = hull.z(0, spec.sheer ?? 0);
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
            if (clean ? false : i === 4 && side === 1) continue; // one already gone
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
      if (!clean) {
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
        // Her cargo still aboard: crates and a barrel on the deck.
        b.with({ color: E.crate, ink: 'cargo', pattern: PATTERN.planks }, () => {
          b.at(compose(translation(0.05, deckY, hull.z(0.35, deckY)), rotationY(0.3)), () => b.boxAt([0, 0, 0], [0.1, 0.08, 0.1]));
          b.at(compose(translation(-0.07, deckY, hull.z(0.25, deckY)), rotationY(-0.2)), () => b.boxAt([0, 0, 0], [0.09, 0.07, 0.09]));
          b.at(compose(translation(0.02, deckY + 0.08, hull.z(0.33, deckY)), rotationY(0.9)), () => b.boxAt([0, 0, 0], [0.07, 0.06, 0.07]));
        });
        b.with({ color: E.crateBand, ink: 'barrel' }, () => b.at(translation(-0.05, deckY, hull.z(0.8, deckY)), () => b.lathe([[0.035, 0], [0.042, 0.03], [0.042, 0.06], [0.035, 0.085], [0, 0.085]], { segments: 8 })));
      } else {
        // Picked clean: only the broken yard lying across the deck.
        b.with({ color: RAMPS.wood[5]!, ink: 'yard' }, () => stick(b, [-0.12, deckY + 0.02, mz - 0.1], [0.2, deckY + 0.04, mz - 0.26], 0.015));
      }
    });
    return b.build();
  });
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

/** A carved stone standing upright: a weathered slab 0.6 wide and 0.95 tall with a sun cut into its face (+Z). */
export function steleMesh(): MeshData {
  return cached('finds-stele', () => {
    const b = new MeshBuilder({ ink: 'finds-stele' });
    b.setColor(F.oldShade).setPattern(PATTERN.stone).setInk('slab');
    b.at(rotationZ(0.06), () => {
      b.extrude([[-0.3, 0], [0.3, 0], [0.28, 0.82], [0.12, 0.95], [-0.16, 0.93], [-0.29, 0.8]].map(([x, y]) => [x, y] as const), -0.08, 0.08);
    });
    // extrude runs in XZ; lay the outline up into XY: rebuild as a standing slab instead.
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

/** A dead beacon: a tall dark stone tower on a stepped plinth, tapering, a gallery and an iron cage over a fire bowl. */
export function beaconMesh(): MeshData {
  return cached('finds-beacon', () => {
    const b = new MeshBuilder({ ink: 'finds-beacon' });
    // The plinth: two broad steps of the same dark stone.
    b.setColor(F.towerDark).setPattern(PATTERN.stone).setInk('plinth');
    b.lathe([[1.0, 0], [1.0, 0.16], [0.82, 0.16], [0.82, 0.32], [0, 0.32]], { segments: 8, smooth: false });
    // The tower: eight-sided, tapering, in courses.
    b.setColor(F.tower).setInk('tower');
    b.lathe([[BEACON.r, 0.32], [0.44, 3.55], [0, 3.55]], { segments: 8, smooth: false });
    // A band of darker stone a third of the way up, and the door at the foot (+Z).
    b.setColor(F.towerDark).setInk('band');
    b.lathe([[0.58, 1.3], [0.585, 1.42], [0.57, 1.44], [0.56, 1.3]], { segments: 8, smooth: false });
    b.setColor('#2b2826').setInk('door').setPattern(PATTERN.planks);
    b.boxAt([0, 0.32, 0.6], [0.3, 0.5, 0.06]);
    b.setColor('#2b2826').setPattern(PATTERN.none).setInk('slits');
    for (const y of [1.9, 2.7]) b.at(rotationY(y), () => b.boxAt([0, y, 0.52 - (y - 1.9) * 0.05], [0.07, 0.24, 0.05]));
    // The gallery: a corbelled ring wider than the tower, with a low parapet.
    b.setColor(F.towerDark).setPattern(PATTERN.stone).setInk('gallery');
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
    // Cold embers in the bowl.
    b.setColor(F.ember).setPattern(PATTERN.none).setInk('embers');
    ball(b, 0, BEACON.bowl, 0, 0.2, 0.05, 0.2, 7, 3);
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
