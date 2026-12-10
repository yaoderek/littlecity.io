// Discovery (design 7.5), as it is seen: the main reward, bigger than the plain game's unlock moment.
// Owner: Town.
//
// On each `discovered` event:
//   0.0 s  the building pops up out of its foot in a burst of little stars (the plain game's unlock,
//          src/life/feedback/celebrate.ts, drawn twice as big) and a ring of big gold stars bursts out
//          over it, turning
//   0.3 s  its name is written beside it for three seconds (the interface draws the words where
//          `labelsOn(stage)` says: the entry and a world point; the town keeps the list)
//   1.0 s  its blocks fly to the tray's Blocks count as block cards, one card for each block up to 8
//   1.3 s  its gold flies to the gold count, big coins, and the ring of stars follows it up
// Several at once (a big run of building): one at a time, a second and a half apart.
//
// Caps: stars in the ring 7 (5 on a phone, 3 at the rough levels); cards 8 (6, 4); coins 6 (5, 3).

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { starMesh } from '@/parts/lights/art';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { celebrate } from '../feedback/celebrate';
import { easeOut } from '../motion/ease';
import { onTwos } from '../motion/twos';
import { empireOf, type TownEmpire, type TownEvents } from './empire';
import { riseTo } from './gold.system';
import { capFor, facingCamera, MeshPool, zoomScale } from './view';

/** Seconds the name is shown. */
export const NAME_FOR = 3;
/** Seconds between two discoveries played one after the other. */
const APART = 1.5;

/** A name written beside a building: the almanac entry (the interface shows its name through t()), where, and since when. */
export interface TownLabel {
  entry: string;
  x: number;
  y: number;
  z: number;
  /** Seconds it has been shown, and for how long in all. */
  age: number;
  life: number;
}

interface Playing {
  d: TownEvents['discovered'];
  x: number;
  y: number;
  z: number;
  size: number;
  age: number;
  /** What has been set off. */
  named: boolean;
  blocks: boolean;
  gold: boolean;
  stars: number;
}

interface State {
  stage: LifeStage;
  empire: TownEmpire | null;
  off: (() => void) | null;
  shape: ShapePlan | null;
  queue: TownEvents['discovered'][];
  now: Playing | null;
  gap: number;
  labels: TownLabel[];
  pool: MeshPool;
  played: number;
}

const M = new Array<number>(16).fill(0);

/** The structure at a cell, its top (world y) and how wide it is. */
function topOf(shape: ShapePlan | null, at: CellKey): { sid: StructureId | null; x: number; y: number; z: number; size: number } {
  const sid = shape ? (shape.structureAt.get(at) ?? shape.floorAt.get(at) ?? null) : null;
  const s = sid !== null ? shape!.structures.get(sid) : undefined;
  if (!s) return { sid: null, x: keyX(at) + 0.5, y: (keyY(at) + 1) * CELL_H, z: keyZ(at) + 0.5, size: 1 };
  let x = 0, z = 0, top = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const c of s.cells) {
    x += keyX(c) + 0.5;
    z += keyZ(c) + 0.5;
    top = Math.max(top, keyY(c) + 1);
    x0 = Math.min(x0, keyX(c));
    x1 = Math.max(x1, keyX(c));
    z0 = Math.min(z0, keyZ(c));
    z1 = Math.max(z1, keyZ(c));
  }
  const n = s.cells.length || 1;
  return { sid: s.kind === 'path' || s.kind === 'plaza' || s.kind === 'garden' || s.kind === 'field' ? null : sid, x: x / n, y: top * CELL_H, z: z / n, size: Math.max(x1 - x0, z1 - z0) + 1 };
}

function begin(st: State, d: TownEvents['discovered']): void {
  const t = topOf(st.shape, d.at);
  st.now = { d, x: t.x, y: t.y, z: t.z, size: t.size, age: 0, named: false, blocks: false, gold: false, stars: capFor(7, 5, 3) };
  celebrate(st.stage, { ...(t.sid !== null ? { structure: t.sid } : {}), at: [t.x, t.y, t.z], size: t.size, scale: zoomScale(2, 4) });
  st.played++;
}

function step(st: State, dt: number, seconds: number): void {
  for (const l of st.labels) l.age += dt;
  st.labels = st.labels.filter((l) => l.age < l.life);
  st.gap -= dt;
  if (!st.now && st.queue.length && st.gap <= 0) begin(st, st.queue.shift()!);
  st.pool.begin();
  const p = st.now;
  if (p) {
    p.age += dt;
    const k = zoomScale(1.2, 3.2);
    if (!p.named && p.age >= 0.3) {
      p.named = true;
      // Above the ring of stars (it turns at 0.9 to 1.4 over the top), never among them (art-1 fix 14).
      st.labels.push({ entry: p.d.entry, x: p.x, y: p.y + 1.4 + 0.9 * zoomScale(1, 1.8), z: p.z, age: 0, life: NAME_FOR });
    }
    if (!p.blocks && p.age >= 1) {
      p.blocks = true;
      const n = Math.min(Math.max(0, Math.round(p.d.blocks)), capFor(8, 6, 4));
      if (n) riseTo(st.stage, p.x, p.y + 0.3, p.z, n, { card: 'blocks', big: 1.2, up: 1.2, spread: 0.5 });
    }
    // The ring of stars: bursts out over the building, turns, and at 1.3 s goes up after the gold.
    const ring = Math.min(1, easeOut(p.age / 0.7));
    const r = (0.6 + 0.5 * p.size * 0.5) * ring * k * 0.7;
    const spin = onTwos(seconds) * 0.8;
    const stars: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < p.stars; i++) {
      const a = (i / p.stars) * Math.PI * 2 + spin;
      stars.push({ x: p.x + Math.cos(a) * r, y: p.y + 0.9 + ring * 0.5 + Math.sin(a * 2 + spin) * 0.08, z: p.z + Math.sin(a) * r });
    }
    if (!p.gold && p.age >= 1.3) {
      p.gold = true;
      const coins = Math.min(capFor(6, 5, 3), 2 + Math.floor(Math.max(0, p.d.gold) / 50));
      if (p.d.gold > 0) riseTo(st.stage, p.x, p.y + 0.6, p.z, coins, { big: 1.5, up: 1.4, spread: 0.6 });
      for (const s of stars) riseTo(st.stage, s.x, s.y, s.z, 1, { star: true, big: 0.8, up: 0.3, delay: 0.2 });
      st.now = null;
      st.gap = APART;
    } else {
      for (const s of stars) st.pool.draw('star', starMesh, facingCamera(s.x, s.y, s.z, k * 0.8 * (0.6 + 0.4 * ring), M));
    }
  }
  st.pool.end();
}

const states = new WeakMap<LifeStage, State>();

/** Names being written beside new buildings now (the interface draws the words; newest last). */
export function labelsOn(stage: LifeStage): readonly TownLabel[] {
  return states.get(stage)?.labels ?? [];
}

/** The discoveries as the town plays them (tests). */
export function discoveryOn(stage: LifeStage): { playing: boolean; queue: number; played: number; stars: number } | null {
  const st = states.get(stage);
  return st ? { playing: st.now !== null, queue: st.queue.length, played: st.played, stars: st.pool.live } : null;
}

function attach(st: State, e: TownEmpire | null): void {
  st.off?.();
  st.off = null;
  st.empire = e;
  st.queue = [];
  if (e) st.off = e.on('discovered', (d) => st.queue.push(d));
}

export default defineSystem<State>({
  id: 'lights.discovery',
  order: 41,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, off: null, shape: null, queue: [], now: null, gap: 0, labels: [], pool: new MeshPool(ctx.stage), played: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire) return;
    step(st, dt, signals.time.seconds);
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
