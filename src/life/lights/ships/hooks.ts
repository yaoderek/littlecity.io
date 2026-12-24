// The seam the base game's shipyard reads for "The lights went out" (Stage 4, chapter 5). Owner: Ships.
//
// Free build never sets it: the shipyard asks, gets null, and builds and launches by itself exactly as before
// (src/life/town/chains/shipyard.ts). In Empire the shell sets it (./start.ts) and the yard builds only what the
// player paid for:
//
//   order    what is on this slip now: the ship's kind, its drawing and scale, and how far the rules have it
//            (0–1, clock time, also while away). The hull is shown at the stage that progress reaches; at 1, with
//            `launch`, the wedges are knocked out and she slides. No order: the slip lies empty.
//   afloat   she has slid in and come to rest off the end of the slip: Empire takes her (her drawing too, so
//            she never pops), and the yard is free for the next. Answer false and the yard keeps her as Free
//            build does.
//
// Keyed by the life stage. No imports from the town: the base file imports this one, and nothing else of Empire's.

import type { CellKey } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { YardKind } from '@/parts/actors/ships/build-stages';

/** What a slip is building for the player (the base yard's drawing: a cog's or a galleon's, at a scale). */
export interface YardOrder {
  /** The rules' ship id. */
  ship: number;
  /** The drawing the hull is built in, and its scale (a skiff: a small cog). */
  hull: YardKind;
  scale: number;
  /** The look of her paint (a seed). */
  look: number;
  /** 0–1: how far the build has come (the rules' clock). */
  progress: number;
  /** The rules have launched her: she goes down the ways now. */
  launch: boolean;
}

/** A ship come to rest off the end of the slip, handed over with her drawing. */
export interface Afloat {
  ship: number;
  /** The yard's anchor (the rules' `yard.at`). */
  yard: CellKey;
  /** Where she lies (columns) and her heading as place() turns it (radians, bow along +Z at 0). */
  x: number;
  z: number;
  yaw: number;
  /** Her drawing afloat (a ShipBody: its sails are its own instances); Empire releases it from now on. */
  body: unknown;
  /** Her hull's matrix as last posed. */
  m: Mat4;
}

export interface YardHooks {
  /** The order on the yard whose dock's smallest cell is `anchor` (the rules' `yard.at`), or null: nothing is built. */
  order(anchor: CellKey): YardOrder | null;
  /** The yard's people have the wedges out and she is sliding (once). */
  sliding?(anchor: CellKey, ship: number): void;
  /** She has come to rest afloat: true when Empire takes her. */
  afloat(a: Afloat): boolean;
}

const hooks = new WeakMap<object, YardHooks>();

/** Empire sets the yard's orders (null: the base game's own yard). Keyed by the life stage. */
export function setYardHooks(stage: object, h: YardHooks | null): void {
  if (h) hooks.set(stage, h);
  else hooks.delete(stage);
}

/** The orders on this stage's yards, or null (always null in Free build). */
export function yardHooksOf(stage: object | null | undefined): YardHooks | null {
  return stage ? (hooks.get(stage) ?? null) : null;
}
