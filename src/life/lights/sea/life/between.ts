// The water between the islands, filled (World 23; Derek, 2026-12-26: "small things in the ocean to find things you can
// discover ... cohesive"): each thing where it belongs, by a rule, few at once, nothing to press and nothing to fear.
// Drawn near her only, by ./settled.ts, which finds each kind's places by its cells and keeps the drawings.
//
//   corals      clear warm shallows: a garden of them seen through the water
//   kelp        cool and mild shallows: long blades streaming, swaying together
//   sandbar     an open shoal: a pale bar just under the water
//   driftwood   open water: an old silver tree afloat, pushed aside by her bow
//   buoy        a shoal's edge, where the deep begins: a red can marking it, leaning on the swell
//   fishers     fishing water: a small boat lying to a ring of corks, now and then hauling round it
//   flock       gulls wheeling over an open shoal, where the small fish are
//   seals       cold and cool shores, a low rock with the water on two sides: two of them hauled out, a head lifted now and then
//   nests       the tops of sheer rocks: sea birds sitting close together
//   heron       a marsh's still water: standing, and now and then a slow bow to look
//   reeds       the edges of the same water
//   fall        a hill that ends sheer at the sea: its brook goes over the edge
//
// Only drawings: the ground, the ways between islands and every fight's water are what they were.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Mat4, Mat4Like } from '@/core/mat4';
import { MAT } from '@/core/world';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeInOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { MAT_RIVER } from '@/terrain/terrain2';
import { buoyMesh, coralMesh, driftwoodMesh, fallMesh, heronMesh, kelpMesh, nestsMesh, netMesh, reedsMesh, sandbarMesh, sealMesh, streakMesh } from './between.meshes';
import type { Resident } from './residents';
import type { Drawing, Frame } from './settled';
import type { Waters } from './waters';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M: Mat4 = new Array<number>(16).fill(0);
const TAU = Math.PI * 2;
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

const sea = (w: Waters, x: number, z: number): boolean => w.water(x, z) && w.material(x, z) !== MAT_RIVER;
/** How many of a column's four sides are the sea. */
const seaSides = (w: Waters, x: number, z: number): number => SIDES.reduce((n, [a, b]) => n + (sea(w, x + a, z + b) ? 1 : 0), 0);
const still = (w: Waters, x: number, z: number): boolean => w.material(x, z) === MAT_RIVER && w.level(x, z) === 0;

/** Where a brook goes over: a column FALL levels up or more, the sea straight below on one side, ground as high behind. */
const FALL = 4;
function overEdge(w: Waters, x: number, z: number): readonly [number, number] | null {
  const h = w.level(x, z);
  if (h < FALL) return null;
  return SIDES.find(([a, b]) => sea(w, x + a, z + b) && sea(w, x + 2 * a, z + 2 * b) && w.level(x - a, z - b) === h) ?? null;
}

type Suits = (w: Waters, x: number, z: number) => boolean;
const kind = (cell: number, chance: number, tries: number, reach: number, cap: readonly [number, number, number], suits: Suits) => ({ cell, chance, tries, reach, cap, suits });

export const BETWEEN = {
  coral: kind(7, 0.4, 6, 30, [5, 3, 2], (w, x, z) => sea(w, x, z) && w.warmth(x, z) > 0.2 && w.depth(x, z) >= 0.72 && w.open(x, z, 2)),
  kelp: kind(7, 0.4, 6, 30, [5, 3, 2], (w, x, z) => sea(w, x, z) && w.warmth(x, z) < 0.25 && w.depth(x, z) >= 0.6 && w.depth(x, z) < 0.95 && w.open(x, z, 2)),
  sandbar: kind(16, 0.4, 8, 36, [2, 2, 1], (w, x, z) => sea(w, x, z) && w.warmth(x, z) > -0.4 && w.depth(x, z) >= 0.8 && w.open(x, z, 4)),
  driftwood: kind(30, 0.35, 6, 38, [1, 1, 1], (w, x, z) => sea(w, x, z) && w.open(x, z, 3)),
  buoy: kind(26, 0.4, 24, 46, [2, 1, 1], (w, x, z) => sea(w, x, z) && w.depth(x, z) >= 0.5 && w.depth(x, z) < 0.62 && w.open(x, z, 4)),
  fishers: kind(44, 0.45, 16, 60, [1, 1, 1], (w, x, z) => sea(w, x, z) && w.warmth(x, z) > -0.7 && w.depth(x, z) >= 0.35 && w.depth(x, z) < 0.8 && w.open(x, z, 6)),
  flock: kind(34, 0.35, 12, 44, [1, 1, 0], (w, x, z) => sea(w, x, z) && w.depth(x, z) >= 0.75 && w.open(x, z, 4)),
  seals: kind(16, 0.55, 40, 34, [2, 1, 1], (w, x, z) => w.warmth(x, z) < 0.1 && w.level(x, z) === 1 && (w.material(x, z) === MAT.rock || w.material(x, z) === MAT.sand) && seaSides(w, x, z) === 2),
  nests: kind(9, 0.8, 40, 38, [4, 2, 1], (w, x, z) => w.level(x, z) >= 4 && w.material(x, z) !== MAT.sand && SIDES.every(([a, b]) => w.level(x + a, z + b) <= w.level(x, z)) && SIDES.some(([a, b]) => sea(w, x + 2 * a, z + 2 * b))),
  heron: kind(14, 0.7, 40, 34, [1, 1, 1], (w, x, z) => still(w, x, z)),
  reeds: kind(3, 0.6, 5, 28, [14, 8, 4], (w, x, z) => still(w, x, z) && SIDES.some(([a, b]) => w.level(x + a, z + b) > 0)),
  fall: kind(26, 0.7, 60, 48, [2, 1, 1], (w, x, z) => overEdge(w, x, z) !== null),
} as const;
export type BetweenName = keyof typeof BETWEEN;

/** One mesh, posed each frame. */
function one(h: InstanceHandle, draw: (r: Resident, f: Frame) => void): Drawing {
  return { draw, hide: () => h.setMatrix(HIDDEN), release: () => h.release() };
}

/** Something under the surface: it does not move but for a slow sway. */
function under(stage: LifeStage, mesh: ReturnType<typeof coralMesh>, strength: number, sway: number, size: number): Drawing {
  const h = stage.spawnMesh(mesh, HIDDEN);
  return one(h, (r, f) => {
    const s = size * (0.85 + 0.4 * r.r);
    h.setMatrix(place(r.x, SEA_Y + 0.015, r.z, r.r * 40 + (f.still ? 0 : sway * Math.sin(f.t * 0.6 + r.r * 30)), s, 1, s, M));
    h.setParams(strength);
  });
}

/** Out of the way of her hull: a floating thing `near` columns off or less is pushed aside. */
function aside(x: number, z: number, f: Frame, near: number): [number, number] {
  const dx = x - f.boat.x, dz = z - f.boat.z, d = Math.hypot(dx, dz);
  if (d >= near || d < 0.01) return [x, z];
  const push = (near - d) * 0.9;
  return [x + (dx / d) * push, z + (dz / d) * push];
}

function driftwood(stage: LifeStage): Drawing {
  const h = stage.spawnMesh(driftwoodMesh(), HIDDEN);
  return one(h, (r, f) => {
    const p = r.r * 50, t = f.t, [x, z] = aside(r.x + Math.sin(t * 0.04 + p), r.z + Math.cos(t * 0.05 + p), f, 2.6);
    h.setMatrix(fly(x, SEA_Y - 0.02 + 0.025 * Math.sin(t * 1.2 + p), z, p + t * 0.015, 0.05 * Math.sin(t * 0.9 + p), 0.1 * Math.sin(t * 0.7 + p), 1.15, M));
  });
}

function buoy(stage: LifeStage): Drawing {
  const h = stage.spawnMesh(buoyMesh(), HIDDEN);
  return one(h, (r, f) => {
    const p = r.r * 50, t = f.t, [x, z] = aside(r.x, r.z, f, 2.2);
    h.setMatrix(fly(x, SEA_Y + 0.035 * Math.sin(t * 1.4 + p), z, p, 0.13 * Math.sin(t * 1.1 + p), 0.13 * Math.sin(t * 0.83 + p * 2), 1.1, M));
  });
}

/** A fishing boat lying off its net: she faces the corks, creeps round them and stops, creeps and stops. */
function fishers(stage: LifeStage, look: number): Drawing {
  const net = stage.spawnMesh(netMesh(), HIDDEN);
  let boat: InstanceHandle | null = null;
  try {
    boat = stage.spawn({ actor: 'fishing-boat', params: { look } }, HIDDEN);
  } catch {
    boat = null;
  }
  return {
    draw(r, f) {
      const p = r.r * 50, t = f.t, hop = t / 14 + p, k = Math.floor(hop), a = (k + easeInOut(Math.min(1, (hop - k) * 2.2))) * 0.7;
      const [nx, nz] = aside(r.x, r.z, f, 4), bx = nx + Math.cos(a) * 1.75, bz = nz + Math.sin(a) * 1.75, [x, z] = aside(bx, bz, f, 3.4);
      net.setMatrix(place(nx, SEA_Y + 0.015 * Math.sin(t * 1.3 + p), nz, p, 1, 1, 1, M));
      boat?.setMatrix(fly(x, SEA_Y + 0.03 * Math.sin(t * 1.1 + p), z, -a, 0.03 * Math.sin(t * 0.8 + p), 0.05 * Math.sin(t * 0.95 + p), 1.15, M));
    },
    hide() {
      net.setMatrix(HIDDEN);
      boat?.setMatrix(HIDDEN);
    },
    release() {
      net.release();
      boat?.release();
    },
  };
}

function seals(stage: LifeStage): Drawing {
  const pair = [stage.spawnMesh(sealMesh(), HIDDEN), stage.spawnMesh(sealMesh(), HIDDEN)];
  return {
    draw(r, f) {
      const p = r.r * 50, q = onTwos(f.t, r.r);
      pair.forEach((h, i) => {
        // The smaller one lies close by the other, its own way; each looks up in its own time.
        const yaw = p + i * 0.9, side = i ? 0.42 : -0.1, up = f.still ? 0 : -0.14 * Math.max(0, Math.sin(q * 0.55 + p + i * 2.4)) ** 6;
        h.setMatrix(fly(r.x + Math.cos(p) * side, CELL_H, r.z - Math.sin(p) * side, yaw, up, 0, i ? 0.72 : 0.95, M));
      });
    },
    hide() {
      for (const h of pair) h.setMatrix(HIDDEN);
    },
    release() {
      for (const h of pair) h.release();
    },
  };
}

function nests(stage: LifeStage): Drawing {
  const h = stage.spawnMesh(nestsMesh(), HIDDEN);
  return one(h, (r, f) => void h.setMatrix(place(r.x, f.w.level(r.x, r.z) * CELL_H, r.z, r.r * TAU, 1.1, 1.1, 1.1, M)));
}

function heron(stage: LifeStage): Drawing {
  const h = stage.spawnMesh(heronMesh(), HIDDEN);
  return one(h, (r, f) => {
    // Still for a long time; then a slow bow over the water, held, and up again.
    const u = ((f.t + r.r * 40) / 11) % 1, bow = f.still ? 0 : easeInOut(Math.max(0, Math.min(1, Math.min((u - 0.7) / 0.08, (0.94 - u) / 0.05))));
    h.setMatrix(fly(r.x, SEA_Y, r.z, r.r * TAU, 0.42 * bow, 0, 1.15, M));
  });
}

function reeds(stage: LifeStage, shape: number): Drawing {
  const h = stage.spawnMesh(reedsMesh(shape), HIDDEN);
  return one(h, (r, f) => {
    // At the water's edge, toward the bank.
    const [a, b] = SIDES.find(([x, z]) => f.w.level(r.x + x, r.z + z) > 0) ?? [0, 0];
    h.setMatrix(fly(r.x + a * 0.24, SEA_Y, r.z + b * 0.24, r.r * TAU, f.still ? 0 : 0.05 * Math.sin(onTwos(f.t, r.r) * 1.3 + r.x), 0, 1, M));
  });
}

const STREAKS = 5, SPEED = 3.4;
function fall(stage: LifeStage): Drawing {
  let water: InstanceHandle | null = null, high = -1;
  const streaks = Array.from({ length: STREAKS }, () => stage.spawnMesh(streakMesh(), HIDDEN));
  return {
    draw(r, f) {
      const way = overEdge(f.w, r.x, r.z);
      if (!way) return;
      const level = f.w.level(r.x, r.z), top = level * CELL_H, h = top - SEA_Y, yaw = Math.atan2(way[0], way[1]);
      if (level !== high) {
        water?.release();
        water = stage.spawnMesh(fallMesh(h), HIDDEN);
        high = level;
      }
      const ex = r.x + way[0] * 0.5, ez = r.z + way[1] * 0.5;
      water!.setMatrix(place(ex, top, ez, yaw, 1, 1, 1, M));
      streaks.forEach((s, i) => {
        const run = h - 0.9, d = 0.2 + ((f.still ? 0 : f.t * SPEED) + (i * run) / STREAKS + i * 0.9) % run, off = (((i * 2) % STREAKS) / (STREAKS - 1) - 0.5) * 0.6;
        s.setMatrix(place(ex + way[0] * 0.245 + way[1] * off, top - d, ez + way[1] * 0.245 - way[0] * off, yaw, 1, 1, 1, M));
      });
    },
    hide() {
      water?.setMatrix(HIDDEN);
      for (const s of streaks) s.setMatrix(HIDDEN);
    },
    release() {
      water?.release();
      water = null;
      for (const s of streaks) s.release();
    },
  };
}

/** How a kind's drawings differ (a bed's shape, a boat's paint): a freed one goes only to its like. */
export const betweenVariant = (name: BetweenName, r: Resident): number => (['coral', 'kelp', 'reeds', 'fishers'].includes(name) ? Math.floor(r.r * 3) : 0);

/** `flock` is the harbour gulls' own drawing (./settled.ts). */
export function makeBetween(stage: LifeStage, name: Exclude<BetweenName, 'flock'>, variant: number): Drawing {
  switch (name) {
    case 'coral':
      return under(stage, coralMesh(variant), 0.55, 0, 1.15);
    case 'kelp':
      return under(stage, kelpMesh(variant), 0.5, 0.12, 1.1);
    case 'sandbar':
      return under(stage, sandbarMesh(), 0.34, 0, 1.2);
    case 'driftwood':
      return driftwood(stage);
    case 'buoy':
      return buoy(stage);
    case 'fishers':
      return fishers(stage, variant);
    case 'seals':
      return seals(stage);
    case 'nests':
      return nests(stage);
    case 'heron':
      return heron(stage);
    case 'reeds':
      return reeds(stage, variant);
    case 'fall':
      return fall(stage);
  }
}
