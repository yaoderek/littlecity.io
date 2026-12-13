// Discovery, as it is seen (design 7.5; Home 05: quiet and hand-drawn, no burst of stars). Owner: Town.
//
// On each `discovered` event:
//   0.0 s  a pencil line runs once round the new building's foot on the ground, side after side, in under a
//          second, stays while its name is read and fades with it
//   0.3 s  its name writes itself on the ground beside it for four seconds (the interface draws the words
//          where `labelsOn(stage)` says: the entry, the foot's middle and its half-widths; the town keeps
//          the list)
//   1.0 s  its Blocks fly to the tray's Blocks count as block cards, one card for each Block up to 8
//   1.3 s  its gold, when it pays any, flies to the gold count as coins (before gold there are none)
// Several at once (a big run of building): one at a time, a second and a half apart.
//
// Caps: cards 8 (6 on a phone, 4 at the rough levels); coins 6 (5, 3); pencil lines live at once 3.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage } from '@/life/api';
import { cached } from '@/parts/lights/art';
import type { ShapePlan } from '@/resolve/plan';
import { place } from '../motion/pose';
import { empireOf, type TownEmpire, type TownEvents } from './empire';
import { riseTo } from './gold.system';
import { capFor, MeshPool } from './view';

/** Seconds the name is shown. */
export const NAME_FOR = 4;
/** Seconds between two discoveries played one after the other. */
const APART = 1.5;
/** The pencil line: seconds to run once round, and how far outside the foot it is drawn, columns. */
export const LINE_RUN = 0.9;
const LINE_OUT = 0.16;
/** It stays this long in all (with the name), the last of it fading. */
const LINE_FOR = 0.3 + NAME_FOR, LINE_FADE = 0.7;
const LINES = 3;

/** A name written on the ground beside a building: the almanac entry (the interface shows its name), where, and since when. */
export interface TownLabel {
  entry: string;
  /** The middle of the building's foot on the ground, and the pencil line's half-widths about it. */
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  /** Seconds it has been shown, and for how long in all. */
  age: number;
  life: number;
}

interface Foot {
  x: number;
  /** The top (world y) and the ground under it. */
  y: number;
  ground: number;
  z: number;
  rx: number;
  rz: number;
}

interface Playing {
  d: TownEvents['discovered'];
  foot: Foot;
  age: number;
  /** What has been set off. */
  named: boolean;
  blocks: boolean;
}

interface Line {
  foot: Foot;
  age: number;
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
  lines: Line[];
  pool: MeshPool;
  played: number;
}

const M = new Array<number>(16).fill(0);

/** One pencil stroke a column long, lying along +X from the origin on the ground (drawn as mist: its strength is its opacity). */
function strokeMesh(): MeshData {
  return cached('lights-discovery-stroke', () => {
    const b = new MeshBuilder({ ink: 'lights-pencil' });
    b.setColor('#5b5550').setPattern(MIST).setInk('pencil');
    b.boxAt([0.5, 0.03, 0], [1, 0.006, 0.05]);
    return b.build();
  });
}

/** The foot of the structure at a cell: its middle, top, ground and the pencil line's half-widths. */
function footOf(shape: ShapePlan | null, at: CellKey): Foot {
  const sid = shape ? (shape.structureAt.get(at) ?? shape.floorAt.get(at) ?? null) : null;
  const s = sid !== null ? shape!.structures.get(sid) : undefined;
  const cells = s?.cells.length ? s.cells : [at];
  let top = -Infinity, low = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const c of cells) {
    top = Math.max(top, keyY(c) + 1);
    low = Math.min(low, keyY(c));
    x0 = Math.min(x0, keyX(c));
    x1 = Math.max(x1, keyX(c));
    z0 = Math.min(z0, keyZ(c));
    z1 = Math.max(z1, keyZ(c));
  }
  return { x: (x0 + x1 + 1) / 2, y: top * CELL_H, ground: low * CELL_H, z: (z0 + z1 + 1) / 2, rx: (x1 - x0 + 1) / 2 + LINE_OUT, rz: (z1 - z0 + 1) / 2 + LINE_OUT };
}

function begin(st: State, d: TownEvents['discovered']): void {
  const foot = footOf(st.shape, d.at);
  st.now = { d, foot, age: 0, named: false, blocks: false };
  st.lines.push({ foot, age: 0 });
  if (st.lines.length > LINES) st.lines.shift();
  st.played++;
}

/** How much of the line is drawn (0 to 1, side after side) and how strong it is, at an age (pure). */
export function lineAt(age: number): { drawn: number; strength: number } {
  const k = Math.max(0, Math.min(1, age / LINE_RUN));
  const out = Math.max(0, Math.min(1, (LINE_FOR - age) / LINE_FADE));
  // A hand slows into each corner: eased over the whole run.
  return { drawn: k * k * (3 - 2 * k), strength: 0.9 * out };
}

function drawLine(st: State, l: Line): void {
  const { drawn, strength } = lineAt(l.age);
  if (strength <= 0 || drawn <= 0) return;
  const f = l.foot, over = 0.07;
  // Round the foot from the near left corner: each side overruns its corners a little, as a hand does.
  const sides: [number, number, number, number][] = [
    [f.x - f.rx, f.z + f.rz, 2 * f.rx, 0],
    [f.x + f.rx, f.z + f.rz, 2 * f.rz, Math.PI / 2],
    [f.x + f.rx, f.z - f.rz, 2 * f.rx, Math.PI],
    [f.x - f.rx, f.z - f.rz, 2 * f.rz, -Math.PI / 2],
  ];
  const all = sides.reduce((n, s) => n + s[2], 0);
  let left = drawn * all;
  for (const [x, z, len, yaw] of sides) {
    if (left <= 0) break;
    const part = Math.min(len, left);
    left -= part;
    const done = part >= len;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const h = st.pool.draw('stroke', strokeMesh, place(x - c * over, f.ground, z + s * over, yaw, part + over * (done ? 2 : 1), 1, 1, M));
    h.setParams(strength);
  }
}

function step(st: State, dt: number): void {
  for (const l of st.labels) l.age += dt;
  st.labels = st.labels.filter((l) => l.age < l.life);
  for (const l of st.lines) l.age += dt;
  st.lines = st.lines.filter((l) => l.age < LINE_FOR);
  st.gap -= dt;
  if (!st.now && st.queue.length && st.gap <= 0) begin(st, st.queue.shift()!);
  const p = st.now;
  if (p) {
    p.age += dt;
    const f = p.foot;
    if (!p.named && p.age >= 0.3) {
      p.named = true;
      st.labels.push({ entry: p.d.entry, x: f.x, y: f.ground, z: f.z, rx: f.rx, rz: f.rz, age: 0, life: NAME_FOR });
    }
    if (!p.blocks && p.age >= 1) {
      p.blocks = true;
      const n = Math.min(Math.max(0, Math.round(p.d.blocks)), capFor(8, 6, 4));
      if (n) riseTo(st.stage, f.x, f.y + 0.3, f.z, n, { card: 'blocks', big: 1, up: 1.2, spread: 0.45 });
    }
    if (p.age >= 1.3) {
      const coins = Math.min(capFor(6, 5, 3), 2 + Math.floor(Math.max(0, p.d.gold) / 50));
      if (p.d.gold > 0) riseTo(st.stage, f.x, f.y + 0.6, f.z, coins, { big: 1, up: 1.4, spread: 0.45 });
      st.now = null;
      st.gap = APART;
    }
  }
  st.pool.begin();
  for (const l of st.lines) drawLine(st, l);
  st.pool.end();
}

const states = new WeakMap<LifeStage, State>();

/** Names being written beside new buildings now (the interface draws the words; newest last). */
export function labelsOn(stage: LifeStage): readonly TownLabel[] {
  return states.get(stage)?.labels ?? [];
}

/** The discoveries as the town plays them (tests). */
export function discoveryOn(stage: LifeStage): { playing: boolean; queue: number; played: number; strokes: number } | null {
  const st = states.get(stage);
  return st ? { playing: st.now !== null, queue: st.queue.length, played: st.played, strokes: st.pool.live } : null;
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
    const st: State = { stage: ctx.stage, empire: null, off: null, shape: null, queue: [], now: null, gap: 0, labels: [], lines: [], pool: new MeshPool(ctx.stage), played: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) attach(st, empire);
    if (!empire) return;
    step(st, dt);
  },
  dispose(st) {
    attach(st, null);
    st.pool.release();
    states.delete(st.stage);
  },
});
