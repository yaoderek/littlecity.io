// The landing's fire in its four sizes (discovery-a proposal 1, "Build up the fire"), meshes only:
// src/life/lights/landfall.system.ts places them at the fire's column and lights the flames over them.
//
//   0  campfire     the wreck's fire: a ring of field stones round three crossed logs (./landfall.ts hearthMesh)
//   1  bonfire      a wider ring of bigger stones and a tall wigwam of driftwood and broken planks
//   2  brazier      a cairn of stacked stones about knee high, an iron bowl of coals on its top
//   3  beacon       a stout post about two people tall, braced at its foot with stones and two struts,
//                   an iron basket of bars at its top
//
// Frames: each stands at the origin on the ground, drawn as the hearth is to be placed (scaled 1.4). `FIRE_STAGES` says where the flames sit on each (y),
// how big they are drawn and how far the warm wash round them spreads. Built once and cached.

import { compose, rotationY, rotationZ, scaling, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';
import { hearthMesh } from './landfall';
import { LIGHTS_LOOK as E } from './look';

/** The highest level the fire is built up to. */
export const FIRE_TOP = 3;

/** Per level: the flames' base over the ground once placed (world units), their size, and the warm wash's size (times). */
export const FIRE_STAGES: readonly { flameY: number; flame: number; glow: number }[] = [
  { flameY: 0.06, flame: 1, glow: 1 },
  { flameY: 0.08, flame: 1.5, glow: 1.3 },
  { flameY: 0.53, flame: 1.15, glow: 1.45 },
  { flameY: 1.2, flame: 1.2, glow: 1.7 },
];

/** Where the flames sit and how big, for a level (clamped). */
export const fireStage = (level: number): { flameY: number; flame: number; glow: number } => FIRE_STAGES[Math.max(0, Math.min(FIRE_TOP, Math.round(level)))]!;

const IRON = '#3e3934';
const COALS = '#6b3420';

/** A field stone about `r` across lying at (x, z), turned `a`. */
function stone(b: MeshBuilder, x: number, y: number, z: number, r: number, a: number, squat = 0.75): void {
  b.at(compose(translation(x, y, z), rotationY(a), scaling(1.2, squat, 1)), () => b.lathe([[r, 0], [r * 1.05, r * 0.6], [r * 0.6, r * 1.1], [0, r * 1.2]], { segments: 6 }));
}

function bonfire(): MeshData {
  const b = new MeshBuilder({ ink: 'lights-bonfire' });
  b.at(scaling(0.75), () => {
    b.setColor(PALETTE.dirt).setInk('ash').setPattern(PATTERN.none);
    b.lathe([[0.36, 0], [0.3, 0.014], [0, 0.02]], { segments: 12 });
    b.setColor(E.stone).setInk('stones').setPattern(PATTERN.rock);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      stone(b, Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, 0.075 + (i % 3) * 0.012, a);
    }
    // The wigwam: driftwood and broken planks leaning in to a point.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const foot = 0.27 + (i % 2) * 0.03;
      b.setColor(i % 3 === 1 ? RAMPS.wood[3]! : PALETTE.trunk).setInk(i % 3 === 1 ? 'planks' : 'logs').setPattern(PATTERN.planks);
      stick(b, [Math.cos(a) * foot, 0.01, Math.sin(a) * foot], [Math.cos(a + 0.4) * 0.03, 0.62 + (i % 3) * 0.04, Math.sin(a + 0.4) * 0.03], 0.045, 0.04);
    }
  });
  return b.build();
}

function brazier(): MeshData {
  const b = new MeshBuilder({ ink: 'lights-brazier' });
  b.at(scaling(0.6), () => {
    b.setColor(E.stone).setInk('cairn').setPattern(PATTERN.rock);
    // Three courses of stones, each a little narrower, up to about 0.52.
    const courses = [
      { r: 0.32, n: 9, y: 0, s: 0.11 },
      { r: 0.24, n: 7, y: 0.16, s: 0.1 },
      { r: 0.15, n: 5, y: 0.31, s: 0.09 },
    ];
    courses.forEach((c, k) => {
      for (let i = 0; i < c.n; i++) {
        const a = (i / c.n) * Math.PI * 2 + k * 0.5;
        stone(b, Math.cos(a) * c.r, c.y, Math.sin(a) * c.r, c.s, a, 1);
      }
    });
    b.lathe([[0.22, 0], [0.2, 0.42], [0.12, 0.5], [0, 0.52]], { segments: 8 });
    // The iron bowl on top, and its coals.
    b.setColor(IRON).setInk('bowl').setPattern(PATTERN.none);
    b.lathe([[0.06, 0.5], [0.2, 0.55], [0.27, 0.64], [0.25, 0.65], [0.18, 0.58], [0, 0.56]], { segments: 12 });
    b.setColor(COALS).setInk('coals');
    b.lathe([[0.22, 0.6], [0.12, 0.63], [0, 0.64]], { segments: 10 });
  });
  return b.build();
}

function beacon(): MeshData {
  const b = new MeshBuilder({ ink: 'lights-beacon-post' });
  b.at(scaling(0.6), () => {
    // Stones heaped round its foot.
    b.setColor(E.stone).setInk('foot').setPattern(PATTERN.rock);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      stone(b, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, 0.09, a);
    }
    // The post, and two struts braced against it.
    b.setColor(RAMPS.wood[5]!).setInk('post').setPattern(PATTERN.planks);
    b.boxAt([0, 0, 0], [0.12, 1.36, 0.12]);
    for (const a of [0.4, 0.4 + Math.PI]) stick(b, [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [Math.cos(a) * 0.04, 0.6, Math.sin(a) * 0.04], 0.05);
    // The basket: an iron ring at its foot and top, bars between, swelling out.
    b.setColor(IRON).setInk('basket').setPattern(PATTERN.none);
    b.lathe([[0.05, 1.32], [0.14, 1.36], [0.13, 1.39], [0, 1.38]], { segments: 10 });
    const bars = 8;
    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2;
      stick(b, [Math.cos(a) * 0.12, 1.36, Math.sin(a) * 0.12], [Math.cos(a) * 0.24, 1.66, Math.sin(a) * 0.24], 0.018);
    }
    b.at(translation(0, 1.66, 0), () => b.lathe([[0.235, -0.012], [0.255, 0], [0.235, 0.012]], { segments: 14 }));
    b.setColor(COALS).setInk('coals');
    b.lathe([[0.13, 1.38], [0.12, 1.44], [0, 1.45]], { segments: 8 });
    // A rope of the hoist slung down the post (a line to the ground, as on a real fire beacon).
    b.setColor(E.cord).setInk('hoist').setPattern(PATTERN.cloth);
    b.at(rotationZ(0), () => stick(b, [0.07, 1.3, 0.02], [0.16, 0.05, 0.12], 0.012));
  });
  return b.build();
}

/** The fire's place at a level: 0 the wreck's hearth, then bonfire, brazier on its cairn, beacon basket on its post. */
export function fireMesh(level: number): MeshData {
  const k = Math.max(0, Math.min(FIRE_TOP, Math.round(level)));
  if (k === 0) return hearthMesh();
  return cached(`lights-fire-${k}`, () => (k === 1 ? bonfire() : k === 2 ? brazier() : beacon()));
}
