// A happy and an unhappy town look different (design 7.4), as it is seen. Owner: Town. Subtle, but
// readable from the whole clearing.
//
//   happy (over 70)    people stroll (a slower pace) and stay longer where they stop (to talk; children
//                      at play), and bunting is strung across the main street: each string unrolls from
//                      one house to the one across the way
//   unhappy (under 35) people hurry and nobody lingers; the shutters of the houses swing shut over their
//                      windows (the ones near the middle of the town first)
//   between            as Free build; bunting rolls back up into the house it came from; shutters swing
//                      open and stay folded back against the wall
// Each way has a little give (on at 70, off under 66; on under 35, off over 39), so a town on the line
// does not flicker between the two.
//
// The people's part is the crowd's own (Crowd.mood, src/life/people/crowd.ts: a pace and a linger
// multiplier, 1 and 1 everywhere else). Caps: strings of bunting 6 (4 on a phone, 2 at the rough
// levels); shutters on 60 windows (30 on a phone, none at the rough levels, where the pace alone shows it).

import { CELL_H, keyX, keyY, keyZ, neighbor, DIR4, type CellKey, type Dir4 } from '@/core/grid';
import { compose, rotationY, translation, type Mat4Like } from '@/core/mat4';
import { defineSystem, type LifeStage } from '@/life/api';
import { garlandMesh, shutterMesh } from '@/parts/lights/art';
import type { ShapePlan } from '@/resolve/plan';
import { crowdOf } from '../doors/table';
import { carryOf } from '../feedback/carry';
import { easeInOut } from '../motion/ease';
import { empireOf, type TownEmpire } from './empire';
import { capFor, MeshPool } from './view';
import { shutNow } from './work/shut.system';

export type Mood = 'happy' | 'plain' | 'unhappy';

/** The crowd's pace and linger for each mood. */
export const MOOD_CROWD: Record<Mood, { pace: number; linger: number }> = {
  happy: { pace: 0.82, linger: 1.7 },
  plain: { pace: 1, linger: 1 },
  unhappy: { pace: 1.4, linger: 0.25 },
};

/** The mood for a happiness, given the mood now (the give at each edge). */
export function moodOf(happiness: number, now: Mood): Mood {
  if (happiness > 70 || (now === 'happy' && happiness >= 66)) return 'happy';
  if (happiness < 35 || (now === 'unhappy' && happiness <= 39)) return 'unhappy';
  return 'plain';
}

/** A string of bunting across a street: from a house's wall to the one across (world points at eave height). */
export interface Bunting {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  y: number;
}

/** Strings across the town's streets (pure): path cells with a house on both sides across them, most-walked middle first. */
export function buntingAcross(shape: ShapePlan, most: number): Bunting[] {
  const house = (c: CellKey): boolean => {
    const sid = shape.structureAt.get(c);
    return sid !== undefined && shape.structures.get(sid)?.kind === 'house';
  };
  let mx = 0, mz = 0, n = 0;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house') continue;
    mx += keyX(s.cells[0]!);
    mz += keyZ(s.cells[0]!);
    n++;
  }
  if (!n) return [];
  mx /= n;
  mz /= n;
  const out: { b: Bunting; d: number; c: CellKey }[] = [];
  for (const s of shape.structures.values()) {
    if (s.kind !== 'path' && s.kind !== 'plaza') continue;
    for (const c of s.cells) {
      for (const d of [0, 1] as Dir4[]) {
        // Up to two cells of street between the houses.
        for (const width of [1, 2]) {
          const a: CellKey = neighbor(c, ((d + 2) % 4) as Dir4);
          let b: CellKey = c;
          for (let i = 1; i < width; i++) b = neighbor(b, d);
          b = neighbor(b, d);
          if (a < 0 || b < 0 || !house(a) || !house(b)) continue;
          const [dx, dz] = DIR4[d]!;
          const y = (keyY(c) + 1) * CELL_H + 0.25;
          const ax = keyX(a) + 0.5 + dx * 0.5, az = keyZ(a) + 0.5 + dz * 0.5;
          const bx = keyX(b) + 0.5 - dx * 0.5, bz = keyZ(b) + 0.5 - dz * 0.5;
          out.push({ b: { ax, az, bx, bz, y }, d: Math.hypot((ax + bx) / 2 - mx, (az + bz) / 2 - mz), c });
          break;
        }
      }
    }
  }
  out.sort((p, q) => p.d - q.d || p.c - q.c);
  // Never two strings side by side: at least two cells apart.
  const kept: Bunting[] = [];
  for (const o of out) {
    if (kept.length >= most) break;
    if (kept.some((k) => Math.hypot((k.ax + k.bx) / 2 - (o.b.ax + o.b.bx) / 2, (k.az + k.bz) / 2 - (o.b.az + o.b.bz) / 2) < 2)) continue;
    kept.push(o.b);
  }
  return kept;
}

interface Shutter {
  socket: string;
  structure: number;
  /** 0 open (folded back on the wall), 1 shut; where it is now, and where it is going. */
  at: number;
  to: number;
  /** Seconds before it starts to move (they do not all swing at once). */
  delay: number;
  shown: boolean;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  shape: ShapePlan | null;
  mood: Mood;
  /** How far each string of bunting is unrolled (0 to 1), and the strings. */
  strings: Bunting[];
  unroll: number;
  shutters: Map<string, Shutter>;
  pool: MeshPool;
}

const M = new Array<number>(16).fill(0);

/** The windows of the town's houses, nearest its middle first (their sockets). */
function windows(shape: ShapePlan, most: number): { socket: string; structure: number }[] {
  let mx = 0, mz = 0, n = 0;
  const list: { socket: string; structure: number; x: number; z: number }[] = [];
  for (const s of shape.sockets) {
    if (s.type !== 'window' || s.structure === undefined || shape.structures.get(s.structure)?.kind !== 'house') continue;
    const x = keyX(s.cell), z = keyZ(s.cell);
    mx += x;
    mz += z;
    n++;
    list.push({ socket: s.id, structure: s.structure, x, z });
  }
  if (!n) return [];
  mx /= n;
  mz /= n;
  list.sort((a, b) => Math.hypot(a.x - mx, a.z - mz) - Math.hypot(b.x - mx, b.z - mz) || (a.socket < b.socket ? -1 : 1));
  return list.slice(0, most);
}

function syncShutters(st: State): void {
  if (!st.shape) return;
  const want = windows(st.shape, capFor(60, 30, 0));
  const keep = new Set(want.map((w) => w.socket));
  for (const [k] of st.shutters) if (!keep.has(k)) st.shutters.delete(k);
  want.forEach((w, i) => {
    if (!st.shutters.has(w.socket)) st.shutters.set(w.socket, { socket: w.socket, structure: w.structure, at: 0, to: 0, delay: i * 0.08, shown: false });
  });
}

function step(st: State, dt: number): void {
  const e = st.empire!;
  const mood = moodOf(e.happiness, st.mood);
  if (mood !== st.mood) {
    st.mood = mood;
    let i = 0;
    for (const s of st.shutters.values()) {
      s.to = mood === 'unhappy' ? 1 : 0;
      s.delay = (i++ % 24) * 0.12;
    }
  }
  const crowd = crowdOf(st.stage);
  if (crowd) Object.assign(crowd.mood, MOOD_CROWD[mood]);
  // Bunting unrolls over two seconds when the town is happy, and rolls back up when it is not.
  st.unroll = Math.max(0, Math.min(1, st.unroll + (mood === 'happy' ? dt : -dt) / 2));
  st.pool.begin();
  if (st.unroll > 0) {
    const u = easeInOut(st.unroll);
    for (const b of st.strings) {
      const L = Math.hypot(b.bx - b.ax, b.bz - b.az);
      const len = Math.round(L * u * 4) / 4;
      if (len < 0.25) continue;
      const yaw = Math.atan2(b.bx - b.ax, b.bz - b.az);
      st.pool.draw(`garland:${len}`, () => garlandMesh(len, 0, 0), place3(b.ax, b.y, b.az, yaw));
    }
  }
  // A building shut for want of hands has its shutters drawn by the work (work/shut.system.ts), never twice.
  const shut = shutNow(st.stage);
  for (const s of st.shutters.values()) {
    if (shut.has(s.structure)) continue;
    if (s.at !== s.to) {
      if (s.delay > 0) s.delay -= dt;
      else s.at = s.to > s.at ? Math.min(s.to, s.at + dt / 0.7) : Math.max(s.to, s.at - dt / 0.7);
    }
    // Drawn once they have first swung shut; open they stay folded back on the wall.
    if (s.at > 0) s.shown = true;
    if (!s.shown) continue;
    const frame = st.stage.socket(s.socket);
    if (!frame) continue;
    const carry = carryOf(st.stage, s.structure);
    const base: Mat4Like = carry ? compose(carry, frame) : frame;
    // Hinged at the window's sides; open (0) folded flat back on the wall, shut (1) across the window.
    const a = (1 - easeInOut(s.at)) * Math.PI * 0.95;
    for (const side of [1, -1]) {
      const m = compose(base, translation(side * -0.155, 0.0, -0.036), rotationY(-side * a), side < 0 ? rotationY(Math.PI) : IDENT);
      st.pool.draw('shutter', shutterMesh, m);
    }
  }
  st.pool.end();
}
const IDENT: Mat4Like = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function place3(x: number, y: number, z: number, yaw: number): Mat4Like {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  M[0] = c; M[1] = 0; M[2] = -s; M[3] = 0;
  M[4] = 0; M[5] = 1; M[6] = 0; M[7] = 0;
  M[8] = s; M[9] = 0; M[10] = c; M[11] = 0;
  M[12] = x; M[13] = y; M[14] = z; M[15] = 1;
  return M;
}

const states = new WeakMap<LifeStage, State>();

/** The town's mood as it is drawn (tests, the pictures). */
export function moodOn(stage: LifeStage): { mood: Mood; strings: number; unroll: number; shut: number; shutters: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { mood: st.mood, strings: st.strings.length, unroll: st.unroll, shut: [...st.shutters.values()].filter((s) => s.at >= 1).length, shutters: st.shutters.size };
}

export default defineSystem<State>({
  id: 'lights.mood',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, shape: null, mood: 'plain', strings: [], unroll: 0, shutters: new Map(), pool: new MeshPool(ctx.stage) };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (st.empire) {
      // Strings already up stay where they are while unrolled; new ones are worked out when the bunting is down.
      if (st.unroll === 0) st.strings = buntingAcross(next.shape, capFor(6, 4, 2));
      syncShutters(st);
    }
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      st.empire = empire;
      st.mood = 'plain';
      st.unroll = 0;
      st.shutters.clear();
      st.pool.begin();
      st.pool.end();
      const crowd = crowdOf(ctx.stage);
      if (crowd) Object.assign(crowd.mood, MOOD_CROWD.plain);
      if (empire && st.shape) {
        st.strings = buntingAcross(st.shape, capFor(6, 4, 2));
        syncShutters(st);
      }
    }
    if (!empire) return;
    step(st, dt);
  },
  dispose(st) {
    const crowd = crowdOf(st.stage);
    if (crowd) Object.assign(crowd.mood, MOOD_CROWD.plain);
    st.pool.release();
    states.delete(st.stage);
  },
});
