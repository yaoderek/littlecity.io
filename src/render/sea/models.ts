// The things afloat on the open sea (design 8.3): crates, barrels, bottles, sacks, gulls over a shoal,
// rocks, fog banks, a whale and a sea serpent, and the wake behind a ship. Each is drawn as the town's
// pieces are (palette colours, patterns, ink groups; docs/swarm/ART.md) and a little larger than it
// would be on a quay, so it reads from the helm at a glance. Pure: MeshBuilder only, tested in Node.
//
// Every mesh is in its own frame: y = 0 the waterline, +Z forward. Parts that move on their own (a
// gull's wings, the whale's spout) are separate meshes the fleet moves (./fleet.ts).

import { compose, rotationX, rotationY, rotationZ, translation } from '@/core/mat4';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, parseColor, PATTERN, type MeshData } from '@/gen/mesh';
import { ball } from '@/parts/actors/kit';
import { PALETTE, RAMPS } from '@/style/palette';

/** The sea's own ink id: what is drawn on the water in it (a foam ring, fish under the surface) has no outline of its own. */
const SEA_INK = new MeshBuilder({ ink: 'terrain' }).inkOf('sea');

/**
 * A ring of churned water round something afloat: it says "on the water" at any distance. In the sea's
 * own ink, so the pen draws no pair of thin lines round it (they crawled as the view moved).
 */
function foamRing(b: MeshBuilder, r: number, w = 0.12, segments = 18): void {
  b.with({ color: PALETTE.foam, pattern: PATTERN.foam, inkId: SEA_INK }, () => {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
      const wob = (a: number): number => 1 + 0.12 * Math.sin(a * 3 + 1.1);
      const p = (a: number, rr: number): [number, number, number] => [Math.cos(a) * rr * wob(a), 0.05, Math.sin(a) * rr * wob(a)];
      b.quad(p(a0, r + w), p(a1, r + w), p(a1, r), p(a0, r));
    }
  });
}

/** A crate of pieces: a planked box with darker battens, riding a little tilted. */
export function crateMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-crate' });
  b.at(compose(rotationY(0.3), rotationZ(0.08)), () => {
    b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.planks, ink: 'box' }, () => b.box([-0.36, -0.22, -0.36], [0.36, 0.42, 0.36], { skip: ['bottom'] }));
    b.with({ color: RAMPS.wood[7]!, ink: 'battens' }, () => {
      for (const z of [-0.37, 0.33]) b.box([-0.38, -0.05, z], [0.38, 0.03, z + 0.04]);
      for (const x of [-0.37, 0.33]) b.box([x, -0.05, -0.36], [x + 0.04, 0.03, 0.36]);
      b.box([-0.38, 0.42, -0.06], [0.38, 0.45, 0.06]);
    });
  });
  foamRing(b, 0.62);
  return b.build();
}

/** A barrel of coin: a fat staved cask on its side with iron hoops. */
export function barrelMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-barrel' });
  b.at(compose(translation(0, 0.08, 0), rotationY(0.9), rotationX(Math.PI / 2)), () => {
    b.with({ color: RAMPS.wood[0]!, pattern: PATTERN.planks, ink: 'staves' }, () =>
      b.lathe([[0, -0.42], [0.26, -0.42], [0.32, -0.2], [0.34, 0], [0.32, 0.2], [0.26, 0.42], [0, 0.42]], { segments: 12 }));
    b.with({ color: PALETTE.metal, ink: 'hoops' }, () => {
      for (const y of [-0.3, 0.3]) b.lathe([[0.3, y - 0.035], [0.31, y], [0.3, y + 0.035]], { segments: 12 });
    });
  });
  foamRing(b, 0.6);
  return b.build();
}

/** A message in a bottle: green glass lying in the water, its cork up, the paper rolled inside. */
export function bottleMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-bottle' });
  b.at(compose(translation(0, 0.05, 0), rotationY(-0.5), rotationX(Math.PI / 2 - 0.35)), () => {
    b.with({ color: RAMPS.roof[3]!, pattern: PATTERN.glass, ink: 'glass' }, () =>
      b.lathe([[0, -0.32], [0.14, -0.32], [0.15, 0.05], [0.07, 0.2], [0.055, 0.34]], { segments: 10 }));
    b.with({ color: RAMPS.wood[3]!, ink: 'cork' }, () => b.lathe([[0.05, 0.33], [0.055, 0.42], [0, 0.43]], { segments: 8 }));
    b.with({ color: PALETTE.white, ink: 'letter' }, () => b.lathe([[0.075, -0.2], [0.075, 0.04]], { segments: 8 }));
    b.with({ color: PALETTE.red, ink: 'ribbon' }, () => b.lathe([[0.082, -0.09], [0.082, -0.06]], { segments: 8 }));
  });
  foamRing(b, 0.45, 0.1);
  return b.build();
}

/** A raider's sack of coin, tied at the neck, a coin or two showing. */
export function sackMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-sack' });
  b.with({ color: '#c9b089', pattern: PATTERN.cloth, ink: 'sack' }, () => ball(b, 0, 0.12, 0, 0.32, 0.3, 0.28, 10, 6));
  b.with({ color: '#b89c74', pattern: PATTERN.cloth, ink: 'neck' }, () => b.at(translation(0, 0.36, 0), () => b.lathe([[0.1, 0], [0.06, 0.1], [0.12, 0.2], [0, 0.22]], { segments: 8 })));
  b.with({ color: PALETTE.yellow, pattern: PATTERN.metal, ink: 'coins' }, () => {
    for (const [x, z] of [[0.18, 0.2], [-0.12, 0.24]] as const) b.at(compose(translation(x, 0.3, z), rotationX(0.6)), () => b.lathe([[0.07, 0], [0.07, 0.02], [0, 0.02]], { segments: 10 }));
  });
  foamRing(b, 0.5);
  return b.build();
}

/** A rock that slows a ship: a few weathered boulders with a skirt of foam. */
export function rockMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-rock' });
  b.with({ color: PALETTE.rock, pattern: PATTERN.rock, ink: 'rock' }, () => {
    ball(b, 0, 0.1, 0, 0.9, 0.75, 0.7, 9, 5);
    ball(b, 0.7, -0.05, 0.4, 0.55, 0.45, 0.5, 8, 4);
    ball(b, -0.55, -0.1, 0.5, 0.4, 0.3, 0.45, 7, 4);
  });
  foamRing(b, 1.35, 0.22, 24);
  return b.build();
}

/** The fish under a shoal: dark shapes just under the surface, and the rings they make. */
export function shoalMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-shoal' });
  b.with({ color: PALETTE.seaSide, inkId: SEA_INK }, () => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.6 + (i % 3) * 0.55;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      b.at(compose(translation(x, 0.03, z), rotationY(a + 1.2)), () => {
        b.quad([-0.09, 0, 0.22], [0.09, 0, 0.22], [0.06, 0, -0.2], [-0.06, 0, -0.2]);
        b.tri([0, 0, -0.18], [0.1, 0, -0.32], [-0.1, 0, -0.32]);
      });
    }
  });
  foamRing(b, 2.4, 0.07, 26);
  return b.build();
}

/** One gull, wings out: its frame at its body, +Z its beak. */
export function gullMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-gull' });
  b.with({ color: PALETTE.white, ink: 'gull' }, () => {
    ball(b, 0, 0, 0, 0.07, 0.07, 0.16, 7, 4);
    for (const s of [1, -1]) {
      b.tri([0, 0.01, 0.06], [s * 0.42, 0.09, -0.05], [0, 0.01, -0.06]);
      b.tri([0, -0.005, 0.06], [0, -0.005, -0.06], [s * 0.42, 0.075, -0.05]);
    }
  });
  b.with({ color: '#6b6560', ink: 'tips' }, () => {
    for (const s of [1, -1]) {
      b.tri([s * 0.3, 0.075, 0.0], [s * 0.42, 0.095, -0.05], [s * 0.3, 0.07, -0.06]);
      b.tri([s * 0.3, 0.06, 0.0], [s * 0.3, 0.055, -0.06], [s * 0.42, 0.08, -0.05]);
    }
  });
  b.with({ color: PALETTE.yellow, ink: 'beak' }, () => b.at(compose(translation(0, 0, 0.15), rotationX(Math.PI / 2)), () => b.lathe([[0.025, 0], [0, 0.07]], { segments: 5, capBottom: true })));
  return b.build();
}

/** A bank of fog: soft washes drawn over the page (the mist pattern), low on the water. */
export function fogMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-fog' });
  b.setColor(PALETTE.paper).setPattern(MIST).setInk('fog');
  const puffs: [number, number, number, number][] = [[0, 0.9, 0, 3.2], [3.4, 0.7, 1.2, 2.6], [-3.2, 0.8, -0.6, 2.8], [1.2, 1.4, -2.4, 2.2], [-1.6, 0.6, 2.6, 2.4], [5.6, 0.5, -1.4, 1.8], [-5.4, 0.55, 1.8, 1.9]];
  for (const [x, y, z, r] of puffs) ball(b, x, y, z, r, r * 0.42, r * 0.8, 10, 5);
  return b.build();
}

/** The whale's back and fluke: a long dark hump and a tail raised behind it. */
export function whaleMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-whale' });
  b.with({ color: '#5d6f86', ink: 'whale' }, () => {
    ball(b, 0, -0.1, 0.4, 0.95, 0.55, 2.3, 12, 6);
    ball(b, 0, -0.2, -2.0, 0.45, 0.32, 0.9, 9, 4);
  });
  b.with({ color: '#5d6f86', ink: 'fluke' }, () => {
    b.at(compose(translation(0, 0.35, -2.9), rotationX(-0.5)), () => {
      for (const s of [1, -1]) {
        const tip = [s * 1.15, 0.55, -0.35] as const;
        b.tri([0, 0.0, 0.2], tip, [0, 0.12, -0.15]);
        // The underside, a hair below (two faces in one place would fight).
        b.tri([0, -0.012, 0.2], [0, 0.108, -0.15], [tip[0], tip[1] - 0.012, tip[2]]);
      }
      b.lathe([[0.18, -0.6], [0.1, 0.2], [0, 0.25]], { segments: 7 });
    });
  });
  b.with({ color: '#e9e4da', ink: 'barnacles' }, () => {
    for (const [x, z] of [[0.35, 1.1], [-0.25, 0.6], [0.1, 1.6]] as const) ball(b, x, 0.4, z, 0.08, 0.04, 0.08, 6, 3);
  });
  foamRing(b, 2.5, 0.2, 26);
  return b.build();
}

/** The whale's spout: a plume of spray over its blowhole (the mist pattern, moved by the fleet). */
export function spoutMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-spout' });
  b.setColor(PALETTE.foam).setPattern(MIST).setInk('spout');
  ball(b, 0, 1.2, 0, 0.35, 0.9, 0.35, 8, 4);
  ball(b, 0.3, 2.0, 0, 0.5, 0.4, 0.5, 8, 4);
  ball(b, -0.3, 2.0, 0.1, 0.45, 0.35, 0.45, 8, 4);
  return b.build();
}

/** One coil of the sea serpent breaking the water: an arch of green scales with a fin along it. */
export function coilMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-coil' });
  b.with({ color: '#5f9e78', pattern: PATTERN.leaves, ink: 'coil' }, () => {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
      const seg = (a: number): [number, number] => [-Math.cos(a) * 0.9, Math.sin(a) * 0.9 - 0.15];
      const [z0, y0] = seg(a0), [z1, y1] = seg(a1);
      const r = 0.28;
      for (let k = 0; k < 8; k++) {
        const t0 = (k / 8) * Math.PI * 2, t1 = ((k + 1) / 8) * Math.PI * 2;
        // Round the arc: across (x) and along its outward normal in the arch's plane.
        const ring = (z: number, y: number, a: number, t: number): [number, number, number] => [Math.cos(t) * r, y + Math.sin(t) * r * Math.sin(a), z - Math.sin(t) * r * Math.cos(a)];
        b.quad(ring(z0, y0, a0, t0), ring(z0, y0, a0, t1), ring(z1, y1, a1, t1), ring(z1, y1, a1, t0));
      }
    }
  });
  b.with({ color: '#d9b45c', ink: 'fin' }, () => {
    for (let i = 2; i < 9; i++) {
      const a = (i / 10) * Math.PI;
      const z = -Math.cos(a) * 0.9, y = Math.sin(a) * 0.9 + 0.1;
      b.tri([0.02, y, z - 0.12], [0.02, y + 0.22, z - 0.18], [0.02, y, z + 0.08]);
      b.tri([-0.02, y, z - 0.12], [-0.02, y, z + 0.08], [-0.02, y + 0.22, z - 0.18]);
    }
  });
  foamRing(b, 0.55, 0.12);
  return b.build();
}

/** The serpent's head, reared out of the water: a long snout, a yellow eye, a crest. */
export function serpentHeadMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'sea-serpent' });
  b.with({ color: '#5f9e78', pattern: PATTERN.leaves, ink: 'neck' }, () => b.lathe([[0.3, -0.2], [0.26, 0.6], [0.22, 1.2], [0.2, 1.3]], { segments: 9 }));
  b.with({ color: '#6aab83', ink: 'head' }, () => {
    ball(b, 0, 1.4, 0.15, 0.3, 0.26, 0.45, 9, 5);
    ball(b, 0, 1.33, 0.55, 0.17, 0.13, 0.25, 8, 4);
  });
  b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'eyes' }, () => {
    for (const s of [1, -1]) ball(b, s * 0.21, 1.5, 0.3, 0.06, 0.06, 0.06, 6, 3);
  });
  b.with({ color: '#d9b45c', ink: 'crest' }, () => {
    for (let i = 0; i < 4; i++) {
      const y = 1.62 - i * 0.18, z = 0.05 - i * 0.12;
      b.tri([0.02, y, z], [0.02, y + 0.28, z - 0.2], [0.02, y - 0.05, z - 0.18]);
      b.tri([-0.02, y, z], [-0.02, y - 0.05, z - 0.18], [-0.02, y + 0.28, z - 0.2]);
    }
  });
  foamRing(b, 0.5, 0.12);
  return b.build();
}

/** A wake: two arms of foam spreading back from the bow and a churned trail astern, `length` long. */
export function wakeMesh(beam: number): MeshData {
  const b = new MeshBuilder({ ink: 'terrain' });
  b.setPattern(PATTERN.foam).setInk('sea');
  // Clear of the water by enough that the two never trade pixels, at any distance.
  const y = 0.035;
  // Unit length along −Z (the slot stretches it by speed); white at the bow, melting into the sea's own
  // colour behind, broken into the dashes a pen makes of churned water.
  const foam = parseColor(PALETTE.foam), sea = parseColor(PALETTE.sea);
  const at = (t: number): [number, number, number] => [0, 1, 2].map((i) => Math.round(foam[i]! + (sea[i]! - foam[i]!) * Math.min(1, t * 1.15))) as [number, number, number];
  const n = 10;
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) {
      if (i % 3 === 2) continue;
      const t0 = i / n, t1 = (i + 0.8) / n;
      const w0 = 0.07 * (1 - t0 * 0.6), w1 = 0.07 * (1 - t1 * 0.6);
      const x0 = s * (beam * 0.9 + t0 * 1.3), x1 = s * (beam * 0.9 + t1 * 1.3);
      const c = [at(t0), at(t0), at(t1), at(t1)];
      if (s > 0) b.quad([x0 - w0, y, -t0], [x0 + w0, y, -t0], [x1 + w1, y, -t1], [x1 - w1, y, -t1], { colors: c });
      else b.quad([x0 - w0, y, -t0], [x1 - w1, y, -t1], [x1 + w1, y, -t1], [x0 + w0, y, -t0], { colors: [c[0]!, c[2]!, c[3]!, c[1]!] });
    }
  }
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const w0 = beam * 0.55 * (1 - t0 * 0.6), w1 = beam * 0.55 * (1 - t1 * 0.6);
    b.quad([-w0, y, -t0], [w0, y, -t0], [w1, y, -t1], [-w1, y, -t1], { colors: [at(t0 + 0.15), at(t0 + 0.15), at(t1 + 0.15), at(t1 + 0.15)] });
  }
  return b.build();
}

/** The chart's mark of a ship: a little hull and sail in ink and paper, seen from above at any zoom. */
export function chartMarkMesh(yours: boolean): MeshData {
  const b = new MeshBuilder({ ink: `chart-mark-${yours}` });
  b.with({ color: yours ? PALETTE.red : PALETTE.ink, ink: 'hull' }, () => b.box([-0.25, 0, -0.7], [0.25, 0.25, 0.6], { skip: ['bottom'] }));
  b.with({ color: yours ? PALETTE.red : PALETTE.ink, ink: 'hull' }, () => b.tri([-0.25, 0.25, 0.6], [0.25, 0.25, 0.6], [0, 0.25, 1.05]));
  b.with({ color: PALETTE.white, ink: 'sail' }, () => b.box([-0.5, 0.3, -0.06], [0.5, 1.1, 0.06]));
  return b.build();
}

