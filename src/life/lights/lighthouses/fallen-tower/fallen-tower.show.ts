// The Fallen Tower as it is seen (Lighthouses 10): a broken stump on its headland, and lying in the grass and the
// shallows round it the rest of it, in four great pieces: three drums of its wall and its lantern room, over on its side.
//
// Raised (./raise.act.ts, one E from her ship), each piece in its turn heaves out of the grass, swings up and over and comes down on
// the walls with a thud and a ring of dust, and the whole tower shivers. The fourth is the lantern: it stands whole,
// weathered and dark, and may be lit; lit, ./../towers.show.ts draws it as any other.
// Caps: 4 pieces, 6 puffs a landing (3 on a phone, 0 at the rough levels).

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { empireOf } from '@/life/lights/empire';
import { groundY } from '@/life/lights/paths';
import { capFor } from '@/life/lights/view';
import { arc, easeIn, easeInOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { pieceMesh, PIECES, pieceSize, stumpMesh } from '@/parts/lights/great/chain';
import type { ShapePlan } from '@/resolve/plan';
import { brokenOn } from '../fall/falls';
import { drawLighthouse, type LighthouseSeen } from '../slot';
import fallenTower, { N } from './fallen-tower.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** A piece going up: seconds it heaves in the grass, swings up, and comes down the last of the way; how high over its place it swings; the shiver after. */
export const RAISE = { heave: 0.35, swing: 1.15, drop: 0.22, over: 1.1, shiver: 0.5 } as const;
const UP = RAISE.heave + RAISE.swing + RAISE.drop;
/** Where the pieces lie: this far from the stump, this far apart. */
const LIE = { from: 2.9, to: 6.2, apart: 2.3 } as const;

export interface Lying {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Where the pieces lie round the stump at `foot`: fallen away from the side she comes from last (`front`: they lie to
 * both hands of it, in her sight), on land first, else in the shallows, clear of each other. Pure, the same each time.
 */
export function lieRound(ground: (x: number, z: number) => number, foot: { x: number; y: number; z: number }, front: number): Lying[] {
  const spots: { x: number; y: number; z: number; a: number; score: number }[] = [];
  const bx = Math.floor(foot.x), bz = Math.floor(foot.z);
  for (let dz = -7; dz <= 7; dz++)
    for (let dx = -7; dx <= 7; dx++) {
      const x = bx + dx + 0.5, z = bz + dz + 0.5, d = Math.hypot(x - foot.x, z - foot.z);
      if (d < LIE.from || d > LIE.to) continue;
      const g = ground(x, z), a = Math.atan2(x - foot.x, z - foot.z);
      if (g > foot.y + 0.1) continue;
      const turn = Math.abs(Math.atan2(Math.sin(a - front), Math.cos(a - front)));
      // Not in the landing's way, and best a little to either hand of it.
      if (turn < 0.45) continue;
      spots.push({ x, y: g, z, a, score: Math.abs(turn - 1.1) * 1.4 + Math.abs(d - 3.6) * 0.7 + (g < 0.3 ? 2.2 : 0) + (foot.y - g) * 0.25 + rand(3, 'lie', dx, dz) * 0.3 });
    }
  spots.sort((a, b) => a.score - b.score);
  const out: Lying[] = [];
  for (const s of spots) {
    if (out.length >= PIECES) break;
    if (out.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < LIE.apart)) continue;
    // Rolled where it fell: lying across the way from the tower.
    out.push({ x: s.x, y: s.y, z: s.z, yaw: s.a + 1.1 + rand(3, 'yaw', out.length) * 0.9 });
  }
  // (No room at all: heaped at its foot.)
  while (out.length < PIECES) out.push({ x: foot.x + Math.sin(front + 1 + out.length) * 1.6, y: foot.y, z: foot.z + Math.cos(front + 1 + out.length) * 1.6, yaw: out.length });
  return out;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: LighthouseSeen | null;
  stale: boolean;
  stump: InstanceHandle | null;
  jagged: boolean;
  pieces: InstanceHandle[];
  lying: Lying[];
  /** Pieces standing as drawn, the one going up (seconds since), and the shiver's seconds since the last came down. */
  up: number;
  going: number;
  shiver: number;
  broken: boolean;
  off: () => void;
}

function clear(st: State): void {
  st.stump?.release();
  st.stump = null;
  for (const h of st.pieces) h.release();
  st.pieces = [];
}

const raised = (st: State): number => {
  const e = empireOf(st.stage) as unknown as Empire | null;
  return (e && contentOf(e, fallenTower)?.up()) ?? 0;
};

function draw(st: State): void {
  clear(st);
  const { seen, shape } = st;
  if (!seen || !shape || seen.state === 'lit') return;
  st.lying = lieRound((x, z) => Math.max(SEA_Y - 0.25, groundY(shape, x, z)), seen.foot, seen.front);
  st.up = raised(st);
  st.going = -1;
  st.shiver = Infinity;
  st.pieces = Array.from({ length: PIECES }, (_, i) => st.stage.spawnMesh(pieceMesh(i), HIDDEN));
  st.lying.forEach((_, i) => pose(st, i, 0));
}

/** Piece `i` as it lies, stands, or is `t` seconds on its way up. */
function pose(st: State, i: number, t: number): void {
  const { foot, front } = st.seen!, h = st.pieces[i]!, l = st.lying[i]!, size = pieceSize(i);
  if (i < st.up) {
    h.setMatrix(place(foot.x, foot.y + size.y, foot.z, front, 1, 1, 1, M));
    return;
  }
  // Lying: over on its side, sunk a little in the grass (its own axis along the ground, its middle on its spot).
  const tip = i >= 3 ? 1.95 : Math.PI / 2, sunk = size.r * 0.82;
  const lx = l.x - Math.sin(l.yaw) * (size.tall / 2), lz = l.z - Math.cos(l.yaw) * (size.tall / 2), ly = l.y + sunk;
  if (i > st.up || st.going < 0) {
    // (Pitch down: its top toward its yaw.)
    h.setMatrix(fly(lx, ly, lz, l.yaw, -tip, 0, 1, M));
    return;
  }
  const heave = Math.min(1, t / RAISE.heave), k = Math.max(0, Math.min(1, (t - RAISE.heave) / RAISE.swing)), down = Math.max(0, (t - RAISE.heave - RAISE.swing) / RAISE.drop);
  const e = easeInOut(k), top = foot.y + size.y + RAISE.over;
  const x = lx + (foot.x - lx) * e, z = lz + (foot.z - lz) * e;
  const y = ly + (top - ly) * easeInOut(Math.min(1, k * 1.25)) + arc(k) * 0.5 + 0.12 * Math.sin(heave * Math.PI * 3) * (1 - k) - RAISE.over * easeIn(Math.min(1, down));
  const turn = Math.atan2(Math.sin(front - l.yaw), Math.cos(front - l.yaw));
  h.setMatrix(fly(x, y, z, l.yaw + turn * e, -tip * (1 - e) + 0.05 * Math.sin(heave * Math.PI * 4) * (1 - k), 0.12 * Math.sin(k * Math.PI), 1, M));
}

function step(st: State, dt: number): void {
  if (!st.pieces.length || !st.seen) return;
  const { foot, front } = st.seen;
  if (st.going < 0 && raised(st) > st.up) st.going = 0;
  if (st.going >= 0) {
    st.going += dt;
    pose(st, st.up, st.going);
    if (st.going >= UP) {
      const size = pieceSize(st.up);
      st.up++;
      st.going = -1;
      st.shiver = 0;
      const n = capFor(6, 3, 0);
      for (let j = 0; j < n; j++) {
        const a = (j / Math.max(1, n)) * Math.PI * 2 + 0.4, r = size.r;
        fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.7, (q, out) => place(foot.x + Math.sin(a) * (r + q * 0.7), foot.y + size.y + 0.05 + q * 0.15, foot.z + Math.cos(a) * (r + q * 0.7), a, 0.22 + q * 0.5, 0.16 + q * 0.25, 0.22 + q * 0.5, out));
      }
    }
  }
  // The stump: jagged till the first drum stands on it.
  if (!st.stump || st.jagged !== (st.up === 0)) {
    st.jagged = st.up === 0;
    st.stump?.release();
    st.stump = st.stage.spawnMesh(stumpMesh(st.jagged), place(foot.x, foot.y, foot.z, front, 1, 1, 1, M));
  }
  // The thud: what stands shivers, dying away.
  if (st.shiver < RAISE.shiver) {
    st.shiver += dt;
    const k = Math.max(0, 1 - st.shiver / RAISE.shiver), s = Math.sin(st.shiver * 42) * 0.012 * k * k;
    for (let i = 0; i < st.up; i++) st.pieces[i]!.setMatrix(fly(foot.x + s * (i + 1), foot.y + pieceSize(i).y - 0.04 * arc(Math.min(1, st.shiver / 0.16)), foot.z, front, 0, k > 0 ? s * 0.8 : 0, 1, M));
  }
}

export default defineSystem<State>({
  id: 'lights.lighthouses.fallen-tower',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, seen: null, stale: false, stump: null, jagged: false, pieces: [], lying: [], up: 0, going: -1, shiver: Infinity, broken: false, off: () => {} };
    st.off = drawLighthouse({
      n: N,
      dark: true,
      show(seen, stage) {
        if (stage !== st.stage) return;
        // (Its first stone raised makes it `contested`: nothing to lay out again.)
        const same = !!seen && !!st.seen && (seen.state === 'lit') === (st.seen.state === 'lit') && seen.front === st.seen.front;
        st.seen = seen;
        if (!same) st.stale = true;
      },
    });
    return st;
  },
  sync(st, next) {
    if (!st.shape) st.stale = true;
    st.shape = next.shape;
  },
  update(st, dt) {
    if (st.stale && !st.broken) {
      st.stale = false;
      draw(st);
    }
    // (Fighting 38: a missile brought it down: ../fall draws it till it stands again.)
    const broken = !!st.seen && brokenOn(st.stage, st.seen.id);
    if (broken !== st.broken) {
      st.broken = broken;
      if (broken) clear(st);
      else st.stale = true;
    }
    if (!broken) step(st, dt);
  },
  dispose(st) {
    st.off();
    clear(st);
  },
});
