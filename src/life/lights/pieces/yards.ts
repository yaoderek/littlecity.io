// The working yards as the town sees them (Stage 4; pieces owner), pure: where each sawpit's and quarry's
// work is drawn (from the sockets R-K01 and R-K02 declare), and the stock stacked in each, which grows by a
// plank or a stone each time the rules say a block was cut there and goes down as the player spends blocks.
// Drawn by ./yards.system.ts.

import { CELL_H, DIR4, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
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
  kind: 'sawpit' | 'quarry';
  structure: StructureId;
  /** The saw shed's square (a sawpit) or the rail's (a quarry), +Z along the yard (to the face, for a quarry). */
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

export function frameOf(cell: CellKey, dir: number): YardFrame {
  const [dx, dz] = DIR4[dir]!;
  return { x: keyX(cell) + 0.5, y: keyY(cell) * CELL_H, z: keyZ(cell) + 0.5, yaw: Math.atan2(dx, dz) };
}

/** A point in a yard's frame, on the map. */
export function onMap(f: YardFrame, lx: number, ly: number, lz: number): { x: number; y: number; z: number } {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return { x: f.x + c * lx + s * lz, y: f.y + ly, z: f.z - s * lx + c * lz };
}

/** Every working yard of the town, from the role rules' sockets. */
export function yardsOf(shape: ShapePlan): YardPlace[] {
  const out = new Map<StructureId, YardPlace>();
  const faces = new Map<StructureId, YardFrame>();
  for (const s of shape.sockets) {
    if (s.structure === undefined || s.dir === undefined) continue;
    const role = shape.roles.get(s.structure)?.role;
    if (role !== 'sawpit' && role !== 'quarry') continue;
    if (s.type === 'quarry-face') faces.set(s.structure, frameOf(s.cell, s.dir));
    else if (s.type === 'work-yard') {
      const st = shape.structures.get(s.structure);
      if (!st || st.cells.length === 0) continue;
      let anchor = Infinity;
      for (const c of st.cells) if (c < anchor) anchor = c;
      out.set(s.structure, { key: `${role}@${anchor}`, kind: role, structure: s.structure, at: frameOf(s.cell, s.dir) });
    }
  }
  for (const [id, f] of faces) {
    const y = out.get(id);
    if (y) y.face = f;
  }
  return [...out.values()];
}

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

  /** How far through its cut a yard is (0–1): the time since its last cut over a minute, wrapping. */
  progress(key: string, now: number): number {
    const t = now - (this.lastCut.get(key) ?? 0);
    return ((t % CUT_SECONDS) + CUT_SECONDS) % CUT_SECONDS / CUT_SECONDS;
  }

  /** Forgets yards that are gone. */
  keep(keys: ReadonlySet<string>): void {
    for (const k of [...this.stacks.keys()]) if (!keys.has(k)) this.stacks.delete(k);
    for (const k of [...this.lastCut.keys()]) if (!keys.has(k)) this.lastCut.delete(k);
  }
}
