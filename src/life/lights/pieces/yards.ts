// The block works as the town sees them (Stage 4; Home 19: laid whole), pure: where each one's work is drawn, and the stock
// stacked in each, which grows by a
// plank or a stone each time the rules say a block was cut there and goes down as the player spends blocks.
// Drawn by ./yards.system.ts.

import type { CellKey, Dir4 } from '@/core/grid';
import { isBlockWorks, wholeFirst } from '@/core/whole';
import { wholeFrame } from '@/parts/lights/whole-works';
import { keptBy, shapeParts } from '@/resolve/parts';
import type { ShapePlan, StructureId } from '@/resolve/plan';

/** A yard's frame on the map: its origin on the floor and the yaw that turns +Z along it. */
export interface YardFrame {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface YardPlace {
  /** The producer's key, as the rules make it: `kind@anchor` (the anchor the house's smallest cell). */
  key: string;
  kind: 'sawpit' | 'quarry' | 'brickworks' | 'factory';
  structure: StructureId;
  /** Its first square, +Z the way it runs (@/parts/lights/whole-works.ts). */
  at: YardFrame;
  /** A quarry: the square under the rock, +Z toward it. */
  face?: YardFrame;
}

/** The most stacked in a yard: six layers of planks, six squared stones. */
export const STACK_MOST = 6;
/** What a yard has stacked when it is first seen. */
export const STACK_FIRST = 2;
/** Seconds of play a block takes to cut (the rules' number: a block a minute while staffed). */
export const CUT_SECONDS = 60;

/** A point in a yard's frame, on the map. */
export function onMap(f: YardFrame, lx: number, ly: number, lz: number): { x: number; y: number; z: number } {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return { x: f.x + c * lx + s * lz, y: f.y + ly, z: f.z - s * lx + c * lz };
}

/** Every works of the town, by its role. (Platform 33: a district's, read once and kept with it.) */
export const yardsOf = (shape: ShapePlan): YardPlace[] => shapeParts(shape).flatMap(yardsIn);
const yardsIn = keptBy((shape: ShapePlan): readonly YardPlace[] => {
  const out: YardPlace[] = [];
  for (const s of shape.structures.values()) {
    const kind = s.kind;
    if (!isBlockWorks(kind) || shape.roles.get(s.id)?.role !== kind) continue;
    const anchor = Math.min(...s.cells) as CellKey, b = shape.world.blocks.get(anchor);
    if (!b) continue;
    const at = wholeFrame(wholeFirst(kind, anchor, b.color, b.rot as Dir4), b.rot as Dir4);
    // (A Quarry's second square is the one under the rock.)
    out.push({ key: `${kind}@${anchor}`, kind, structure: s.id, at, ...(kind === 'quarry' ? { face: { ...onMap(at, 0, 0, 1), yaw: at.yaw } } : {}) });
  }
  return out;
});

/**
 * The stock in each yard. `cut(key)` when the rules say a block was cut there (a plank or a stone onto its
 * stack, up to six, and the cut starts over); `spent(n)` when the player's blocks went down by n (taken from
 * the fullest stacks first); `seen(key)` for a yard as it is first seen (it starts with a little stacked).
 */
export class Stock {
  readonly stacks = new Map<string, number>();
  /** Seconds of play at each yard's last cut. */
  readonly lastCut = new Map<string, number>();

  seen(key: string, now: number): void {
    if (this.stacks.has(key)) return;
    this.stacks.set(key, STACK_FIRST);
    this.lastCut.set(key, now);
  }

  cut(key: string, now: number): void {
    this.stacks.set(key, Math.min(STACK_MOST, (this.stacks.get(key) ?? STACK_FIRST) + 1));
    this.lastCut.set(key, now);
  }

  spent(n: number): void {
    for (let i = 0; i < n; i++) {
      let best: string | null = null;
      let most = 0;
      for (const [k, v] of this.stacks) if (v > most || (v === most && best !== null && k < best)) [best, most] = [k, v];
      if (best === null || most <= 0) return;
      this.stacks.set(best, most - 1);
    }
  }

  /** How far through its cut a yard is (0–1): the time since its last cut over the `seconds` one takes, wrapping. */
  progress(key: string, now: number, seconds = CUT_SECONDS): number {
    const t = now - (this.lastCut.get(key) ?? 0);
    return ((t % seconds) + seconds) % seconds / seconds;
  }

  /** Forgets yards that are gone. */
  keep(keys: ReadonlySet<string>): void {
    for (const k of [...this.stacks.keys()]) if (!keys.has(k)) this.stacks.delete(k);
    for (const k of [...this.lastCut.keys()]) if (!keys.has(k)) this.lastCut.delete(k);
  }
}
