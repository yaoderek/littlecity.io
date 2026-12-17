// The sea's settled life near her (Life 01), drawn: each kind found by its cells (./residents.ts), the nearest few
// drawn from a small pool of instances that follow the residents as she sails (a resident keeps its instance while
// it is near, so nothing jumps from place to place). What each does:
//
//   turtles      warm shoals: paddle slowly round their spot, up at the surface a while, then under (a shadow)
//   reef fish    warm reefs: a bright little school under the surface, weaving and darting
//   seals        cold low rocks by the water: lying, heads up, now and then a sway and a look round
//   puffins      cold cliffs: three standing together; a pair flying fast and low out over the water and back
//   floes        the coldest water: slabs of ice turning slowly, bobbing, pushed aside by her bow
//   gulls        every coast: three wheeling over the water by the shore
//   terns        mild and warm water: circling, hovering, then folding up and diving in with a splash
//   crabs        warm and mild beaches: sidling to and fro
//   goats        high ground: standing on the tops, turning now and then
//   sheep        green islands: the Free game's sheep, grazing
//
// Only near her (each kind within its reach, at most its cap); only in water already explored.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { MAT } from '@/core/world';
import type { MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { capFor, rough } from '@/life/lights/view';
import { arc, clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { flyingGullMesh } from '@/parts/lights/finds';
import { crabMesh, floeMesh, goatMesh, puffinFlyMesh, puffinsMesh, reefFishMesh, sealMesh, ternMesh, turtleMesh, underMesh } from './sealife.meshes';
import { Residents, type Resident, type ResidentKind } from './residents';
import type { Waters } from './waters';

export const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);

/** Land within `r` columns of a water column. */
function landNear(w: Waters, x: number, z: number, r: number): boolean {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!w.water(x + dx, z + dz)) return true;
  return false;
}

/** Water within `r` columns of a land column. */
function waterNear(w: Waters, x: number, z: number, r: number): boolean {
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (w.water(x + dx, z + dz)) return true;
  return false;
}

/** The way from a land column to the water beside it (radians, a yaw), or null. */
function seaward(w: Waters, x: number, z: number): number | null {
  let sx = 0, sz = 0;
  for (let dz = -2; dz <= 2; dz++)
    for (let dx = -2; dx <= 2; dx++)
      if ((dx || dz) && w.water(x + dx, z + dz)) {
        sx += dx;
        sz += dz;
      }
  return sx || sz ? Math.atan2(sx, sz) : null;
}

/** Each kind: where it lives, how many are drawn and how far off. */
export const KINDS = {
  turtle: { cell: 9, chance: 0.4, tries: 6, reach: 30, cap: [4, 2, 1], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) > 0.25 && w.depth(x, z) >= 0.6 && w.open(x, z, 2) },
  reef: { cell: 7, chance: 0.5, tries: 6, reach: 24, cap: [5, 3, 0], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) > 0.3 && w.depth(x, z) >= 0.8 && w.open(x, z, 1) },
  seal: { cell: 8, chance: 0.55, tries: 30, reach: 34, cap: [6, 3, 2], suits: (w: Waters, x: number, z: number) => w.warmth(x, z) < -0.3 && w.coast(x, z) && w.level(x, z) <= 3 },
  puffins: { cell: 10, chance: 0.55, tries: 40, reach: 36, cap: [4, 2, 1], suits: (w: Waters, x: number, z: number) => w.warmth(x, z) < -0.3 && w.level(x, z) >= 2 && w.level(x, z) <= 10 && waterNear(w, x, z, 2) },
  floe: { cell: 6, chance: 0.45, tries: 4, reach: 40, cap: [10, 5, 3], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) < -0.55 && w.open(x, z, 1) },
  gulls: { cell: 22, chance: 0.6, tries: 20, reach: 40, cap: [2, 1, 1], suits: (w: Waters, x: number, z: number) => w.water(x, z) && landNear(w, x, z, 3) },
  tern: { cell: 16, chance: 0.5, tries: 6, reach: 34, cap: [3, 2, 0], suits: (w: Waters, x: number, z: number) => w.water(x, z) && w.warmth(x, z) > -0.3 && w.depth(x, z) >= 0.3 && w.open(x, z, 2) },
  crab: { cell: 7, chance: 0.5, tries: 30, reach: 24, cap: [6, 3, 0], suits: (w: Waters, x: number, z: number) => w.warmth(x, z) > -0.3 && w.material(x, z) === MAT.sand && w.level(x, z) <= 2 && w.coast(x, z) },
  goat: { cell: 12, chance: 0.45, tries: 30, reach: 46, cap: [4, 2, 1], suits: (w: Waters, x: number, z: number) => w.level(x, z) >= 5 && !w.coast(x, z) && w.material(x, z) !== MAT.sand && w.level(x + 1, z) === w.level(x, z) && w.level(x, z + 1) === w.level(x, z) },
  sheep: { cell: 12, chance: 0.4, tries: 20, reach: 40, cap: [6, 3, 1], suits: (w: Waters, x: number, z: number) => w.warmth(x, z) > -0.3 && w.material(x, z) === MAT.grass && w.level(x, z) >= 1 && w.level(x, z) <= 5 && !w.coast(x, z) },
} as const;
export type KindName = keyof typeof KINDS;

interface Kind {
  name: KindName;
  res: Residents;
  reach: number;
  cap: number;
  /** Drawn now: by resident id, its instances. */
  drawn: Map<string, { r: Resident; h: InstanceHandle[]; s: Own }>;
  free: InstanceHandle[][];
  near: Resident[];
}

/** What one drawn resident keeps of its own as it moves (a tern's dive, a seal's look round). */
interface Own {
  t: number;
  next: number;
  k: number;
}

export interface Settled {
  kinds: Kind[];
  /** Seconds to the next look for who is near. */
  look: number;
}

/** The meshes each kind draws with, per resident (instances made only as they are needed). */
function meshesOf(name: KindName, r: Resident): MeshData[] {
  switch (name) {
    case 'turtle':
      return [turtleMesh(), underMesh()];
    case 'reef':
      return [reefFishMesh(Math.floor(r.r * 3))];
    case 'seal':
      return [sealMesh()];
    case 'puffins':
      return [puffinsMesh(), puffinFlyMesh(0), puffinFlyMesh(1), puffinFlyMesh(0), puffinFlyMesh(1)];
    case 'floe':
      return [floeMesh(Math.floor(r.r * 3))];
    case 'gulls':
      return [0, 1, 2].flatMap(() => [flyingGullMesh(0), flyingGullMesh(1)]);
    case 'tern':
      return [ternMesh(0), ternMesh(1), ternMesh(2)];
    case 'crab':
      return [crabMesh()];
    case 'goat':
      return [goatMesh()];
    case 'sheep':
      return [];
  }
}

export function makeSettled(seed: number): Settled {
  const kinds: Kind[] = (Object.keys(KINDS) as KindName[]).map((name) => {
    const k = KINDS[name];
    const kind: ResidentKind = { name, cell: k.cell, chance: k.chance, tries: k.tries, suits: k.suits };
    return { name, res: new Residents(kind, seed), reach: k.reach, cap: capFor(k.cap[0], k.cap[1], k.cap[2]), drawn: new Map(), free: [], near: [] };
  });
  return { kinds, look: 0 };
}

/** Handles for one resident of a kind: from its free list, else made. */
function take(stage: LifeStage, k: Kind, r: Resident): InstanceHandle[] {
  // Floes come in three shapes and reef schools in three colours: a freed set is reused only for the same one.
  if (k.name !== 'floe' && k.name !== 'reef') {
    const got = k.free.pop();
    if (got) return got;
  }
  if (k.name === 'sheep') {
    try {
      return [stage.spawn({ actor: 'sheep', params: { look: Math.floor(r.r * 4) } }, HIDDEN)];
    } catch {
      return [];
    }
  }
  return meshesOf(k.name, r).map((m) => stage.spawnMesh(m, HIDDEN));
}

function give(k: Kind, h: InstanceHandle[]): void {
  for (const x of h) x.setMatrix(HIDDEN);
  if (k.name === 'floe' || k.name === 'reef') for (const x of h) x.release();
  else k.free.push(h);
}

/** Who is near her now: each kind's nearest, their instances kept, the rest let go. */
function refresh(stage: LifeStage, set: Settled, w: Waters, x: number, z: number, seen: ((x: number, z: number) => boolean) | undefined): void {
  for (const k of set.kinds) {
    if (k.cap <= 0) continue;
    k.res.near(w, x, z, k.reach, k.cap + 4, k.near);
    if (seen) k.near = k.near.filter((r) => seen(Math.floor(r.x), Math.floor(r.z)));
    if (k.near.length > k.cap) k.near.length = k.cap;
    const keep = new Set(k.near.map((r) => r.id));
    for (const [id, d] of k.drawn) {
      if (keep.has(id)) continue;
      give(k, d.h);
      k.drawn.delete(id);
    }
    for (const r of k.near) if (!k.drawn.has(r.id)) k.drawn.set(r.id, { r, h: take(stage, k, r), s: { t: 0, next: 2 + r.r * 6, k: 0 } });
  }
}

/** Lets every instance go. */
export function dropSettled(set: Settled): void {
  for (const k of set.kinds) {
    for (const d of k.drawn.values()) for (const h of d.h) h.release();
    for (const f of k.free) for (const h of f) h.release();
    k.drawn.clear();
    k.free.length = 0;
  }
}

/** Hides every one (she is not afloat, or no chart). */
export function hideSettled(set: Settled): void {
  for (const k of set.kinds) for (const d of k.drawn.values()) for (const h of d.h) h.setMatrix(HIDDEN);
}

/** How many of each kind are drawn now (tests, pictures). */
export function settledCounts(set: Settled): Record<KindName, number> {
  const out = {} as Record<KindName, number>;
  for (const k of set.kinds) out[k.name] = k.drawn.size;
  return out;
}

export interface Boat {
  x: number;
  z: number;
  yaw: number;
}

/** Draws every settled one near her this frame. */
export function drawSettled(stage: LifeStage, set: Settled, w: Waters, boat: Boat, t: number, dt: number, seen?: (x: number, z: number) => boolean): void {
  set.look -= dt;
  if (set.look <= 0) {
    set.look = 0.5;
    refresh(stage, set, w, boat.x, boat.z, seen);
  }
  const still = rough();
  for (const k of set.kinds) {
    for (const d of k.drawn.values()) {
      if (!d.h.length) continue;
      draw(stage, k.name, d.r, d.h, d.s, w, boat, t, dt, still);
    }
  }
}

function draw(stage: LifeStage, name: KindName, r: Resident, h: InstanceHandle[], s: Own, w: Waters, boat: Boat, t: number, dt: number, still: boolean): void {
  const ph = r.r * 50;
  const ground = (x: number, z: number): number => w.level(x, z) * CELL_H;
  switch (name) {
    case 'turtle': {
      // A slow circle round its spot, 14 seconds a breath: nine up, five under.
      const a = ph + t * 0.12 * (r.r > 0.5 ? 1 : -1);
      const x = r.x + Math.cos(a) * 1.3, z = r.z + Math.sin(a) * 1.3;
      const yaw = Math.atan2(-Math.sin(a), Math.cos(a)) + (r.r > 0.5 ? 0 : Math.PI);
      const u = ((t + ph) / 14) % 1;
      const up = u < 0.64;
      const rise = up ? Math.min(1, u / 0.06, (0.64 - u) / 0.06) : 0;
      const paddle = still ? 0 : Math.sin(t * 2.4 + ph) * 0.06;
      h[0]!.setMatrix(rise > 0.02 ? fly(x, SEA_Y - 0.16 + 0.13 * easeInOut(rise) + Math.sin(t * 1.3 + ph) * 0.01, z, yaw + paddle, 0.04, paddle * 0.6, 1.05, M) : HIDDEN);
      h[1]!.setMatrix(place(x, SEA_Y + 0.025, z, yaw, 0.55, 1, 0.55, M));
      h[1]!.setParams(0.32 * (1 - rise));
      return;
    }
    case 'reef': {
      // A figure of eight round its spot, a dart now and then.
      s.t += dt * (s.k > 0 ? 3 : 1);
      if (s.k > 0) s.k = Math.max(0, s.k - dt);
      s.next -= dt;
      if (s.next <= 0) {
        s.next = 3 + ((ph * 7.1) % 1) * 4;
        s.k = 0.5;
      }
      const a = ph + s.t * 0.45;
      const x = r.x + Math.sin(a) * 1.1, z = r.z + Math.sin(a * 2) * 0.55;
      const dx = Math.cos(a) * 1.1, dz = Math.cos(a * 2) * 1.1;
      h[0]!.setMatrix(place(x, SEA_Y + 0.03, z, Math.atan2(dx, dz), 1.5, 1, 1.5, M));
      // A glint now and then as the school turns.
      h[0]!.setParams(0.85 + 0.15 * Math.max(0, Math.sin(t * 1.3 + ph)));
      return;
    }
    case 'seal': {
      const cx = Math.floor(r.x), cz = Math.floor(r.z);
      const face = seaward(w, cx, cz) ?? r.r * 6.28;
      // A slow sway, and every so often a look round (its head swings and back).
      s.next -= dt;
      if (s.next <= 0 && s.k <= 0) {
        s.k = 1;
        s.next = 6 + r.r * 10;
      }
      if (s.k > 0) s.k = Math.max(0, s.k - dt / 2.2);
      const look = still ? 0 : Math.sin((1 - s.k) * Math.PI) * 0.7 * (r.r > 0.5 ? 1 : -1);
      const sway = still ? 0 : Math.sin(t * 0.7 + ph) * 0.05;
      h[0]!.setMatrix(fly(r.x, ground(cx, cz) + 0.01, r.z, face + look * 0.5, sway * 0.5, sway, 1.45, M));
      return;
    }
    case 'puffins': {
      const cx = Math.floor(r.x), cz = Math.floor(r.z);
      const face = seaward(w, cx, cz) ?? 0;
      const y = ground(cx, cz);
      h[0]!.setMatrix(place(r.x, y, r.z, face, 1.7, 1.7, 1.7, M));
      // A pair flying fast and low: out over the water and round back past the cliff.
      const beat = Math.floor(t * 9) % 2;
      for (let i = 0; i < 2; i++) {
        const a = ph + t * (0.55 + i * 0.12) + i * 2.6;
        const ox = Math.cos(a) * 3.2, oz = Math.sin(a) * 2.2;
        const fx = r.x + Math.sin(face) * 3 + ox * Math.cos(face) + oz * Math.sin(face);
        const fz = r.z + Math.cos(face) * 3 - ox * Math.sin(face) + oz * Math.cos(face);
        const yaw = Math.atan2(-Math.sin(a) * 3.2 * Math.cos(face) + Math.cos(a) * 2.2 * Math.sin(face), Math.sin(a) * 3.2 * Math.sin(face) + Math.cos(a) * 2.2 * Math.cos(face));
        const fy = SEA_Y + 0.5 + (y - SEA_Y) * (0.35 + 0.35 * Math.sin(a));
        const m = fly(fx, fy, fz, yaw, 0, 0.3, 1.6, M);
        h[1 + i * 2 + beat]!.setMatrix(m);
        h[1 + i * 2 + 1 - beat]!.setMatrix(HIDDEN);
      }
      return;
    }
    case 'floe': {
      // Turning slowly where it floats; pushed aside where her hull comes.
      let x = r.x + Math.sin(t * 0.05 + ph) * 0.6, z = r.z + Math.cos(t * 0.04 + ph) * 0.6;
      const dx = x - boat.x, dz = z - boat.z, d = Math.hypot(dx, dz);
      const near = 3.2;
      if (d < near && d > 0.01) {
        const push = (near - d) * 0.9;
        x += (dx / d) * push;
        z += (dz / d) * push;
      }
      const size = 0.65 + r.r * 0.8;
      h[0]!.setMatrix(fly(x, SEA_Y - 0.02 + Math.sin(t * 1.1 + ph) * 0.025, z, ph + t * 0.03, Math.sin(t * 0.9 + ph) * 0.03, Math.cos(t * 0.8 + ph) * 0.03, size, M));
      return;
    }
    case 'gulls': {
      const beat = Math.floor(t * 4) % 2;
      for (let i = 0; i < 3; i++) {
        const sp = (0.42 - i * 0.07) * (r.r > 0.5 ? 1 : -1);
        const a = ph + i * 2.1 + t * sp;
        const rad = 1.8 + i * 0.7;
        const x = r.x + Math.cos(a) * rad, z = r.z + Math.sin(a) * rad;
        const yaw = Math.atan2(-Math.sin(a), Math.cos(a)) + (sp > 0 ? 0 : Math.PI);
        const m = fly(x, SEA_Y + 2.4 + i * 0.5 + 0.2 * Math.sin(a * 2), z, yaw, 0, 0.25 * Math.sign(sp), 1.9, M);
        h[i * 2 + ((beat + i) % 2)]!.setMatrix(m);
        h[i * 2 + 1 - ((beat + i) % 2)]!.setMatrix(HIDDEN);
      }
      return;
    }
    case 'tern': {
      // Circling, then a hover, a dive, a splash, and back up (s.k: 0 circling, else seconds into the dive).
      const H = SEA_Y + 2.1;
      const circle = (tt: number): [number, number, number] => {
        const a = ph + tt * 0.5;
        return [r.x + Math.cos(a) * 2.2, r.z + Math.sin(a) * 2.2, Math.atan2(-Math.sin(a), Math.cos(a))];
      };
      s.next -= dt;
      if (s.k <= 0 && s.next <= 0 && !still) {
        s.k = 0.0001;
        s.t = t;
      }
      const [cx, cz, cyaw] = circle(s.k > 0 ? s.t : t);
      const x = cx, z = cz, yaw = cyaw;
      let y = H, pose = Math.floor(t * 5) % 2, pitch = 0;
      if (s.k > 0) {
        s.k += dt;
        const k = s.k;
        if (k < 0.7) {
          // Hover, beating fast.
          pose = Math.floor(t * 12) % 2;
          y = H + 0.1 * Math.sin(k * 9);
        } else if (k < 1.05) {
          // Folded, straight down.
          pose = 2;
          pitch = -1.3;
          y = H - (H - SEA_Y) * easeOut((k - 0.7) / 0.35) * 1.0;
        } else if (k < 1.45) {
          y = -10;
          if (k - dt < 1.05) wakeRing(stage, x, z, 0.12, 2.2, 0.8);
        } else if (k < 2.6) {
          // Up again, a fish in its beak (unseen at this size), beating hard.
          pose = Math.floor(t * 10) % 2;
          pitch = 0.5 * (1 - (k - 1.45) / 1.15);
          y = SEA_Y + (H - SEA_Y) * easeInOut((k - 1.45) / 1.15);
        } else {
          s.k = 0;
          s.next = 5 + ((ph * 3.7) % 1) * 7;
        }
      }
      for (let i = 0; i < 3; i++) h[i]!.setMatrix(i === pose && y > -5 ? fly(x, y, z, yaw, pitch, pose === 2 ? 0 : 0.2, 2.1, M) : HIDDEN);
      return;
    }
    case 'crab': {
      const cx = Math.floor(r.x), cz = Math.floor(r.z);
      const face = (seaward(w, cx, cz) ?? 0) + Math.PI;
      // Sidling: a scuttle one way, a pause, a scuttle back.
      const u = Math.sin(t * 0.6 + ph);
      const go = still ? 0 : Math.max(-1, Math.min(1, u * 1.6)) * 0.28;
      const across = face + Math.PI / 2;
      const x = r.x + Math.sin(across) * go, z = r.z + Math.cos(across) * go;
      const hop = still ? 0 : Math.abs(Math.sin(t * 14 + ph)) * 0.01 * (Math.abs(u) < 0.6 ? 1 : 0);
      h[0]!.setMatrix(place(x, ground(cx, cz) + hop, z, face, 1, 1, 1, M));
      return;
    }
    case 'goat': {
      const cx = Math.floor(r.x), cz = Math.floor(r.z);
      // Stands; every so often turns to look another way, easing round.
      s.next -= dt;
      if (s.next <= 0) {
        s.next = 6 + r.r * 9;
        s.k = (s.k + 1 + Math.floor(r.r * 3)) % 4;
        s.t = 0;
      }
      s.t = Math.min(1, s.t + dt / 1.2);
      const yaw = ph + (s.k + easeInOut(s.t) - 1) * 1.1;
      const hop = arc(clamp01(s.t * 2)) * 0.05;
      h[0]!.setMatrix(place(r.x, ground(cx, cz) + (s.t < 0.5 ? hop : 0), r.z, yaw, 1, 1, 1, M));
      return;
    }
    case 'sheep': {
      const cx = Math.floor(r.x), cz = Math.floor(r.z);
      const yaw = ph + Math.sin(t * 0.05 + ph) * 0.8;
      const nod = still ? 0 : Math.max(0, Math.sin(t * 1.7 + ph)) * 0.04;
      h[0]!.setMatrix(fly(r.x, ground(cx, cz), r.z, yaw, -nod, 0, 1, M));
      return;
    }
  }
}
