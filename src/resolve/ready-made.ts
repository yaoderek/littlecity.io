// (Platform 44) Districts worked out before the page was opened: a new Empire's own island is the same for all, and its shape and
// dressing were a fifth of the start on a slow laptop. The beta's build works them out (tools/bake-world.main.ts) by the very
// functions the page and its worker run (./district-work.ts), and the resolver takes one where it would work out a district of the
// same bounds, the same land and the same pieces (`sumOf`); any other is worked out as before.

import { hashCombine, hashString } from '@/core/rand';
import type { World } from '@/core/world';
import { ResultInPieces, type DistrictHead, type DistrictPiece } from './district-pieces';
import type { DistrictResult } from './district-work';
import type { ResolveOptions } from './engine/api';
import type { OwnLand } from './own-land';

/** A district's plan as it is written down: cut as it is for the way from the worker (./district-pieces.ts). */
export interface ReadyDistrict {
  key: string;
  sum: number;
  head: DistrictHead;
  pieces: readonly DistrictPiece[];
}

/** A district's pieces and land as a number: all its rules may read. */
export function sumOf(w: World, land: OwnLand): number {
  const names = new Map<string, number>(), name = (k: string): number => names.get(k) ?? (names.set(k, hashString(k)), names.get(k)!);
  let h = hashCombine(0x44, w.seed, w.terrainGen ?? 1, land.seed, w.blocks.size, w.floors.size, w.edges.size);
  w.blocks.forEach((b, c) => (h = hashCombine(h, c, name(b.kind), b.color, b.rot, b.seq, b.style ?? 0, b.ruin ?? 0, b.front ?? 0)));
  w.floors.forEach((k, c) => (h = hashCombine(h, c, name(k))));
  w.edges.forEach((k, e) => (h = hashCombine(h, e, name(k))));
  const { own, heights, grounds } = land;
  for (let i = 0; i < own.length; i++) h = hashCombine(h, own[i]!, heights[i]! | (grounds[i]! << 8));
  return h;
}

let ready = new Map<string, ReadyDistrict>();
/** Hands in what was worked out beforehand (null: none, and what is left is let go). */
export function setReadyMade(list: readonly ReadyDistrict[] | null): void {
  ready = new Map((list ?? []).map((d) => [d.key, d]));
}

/** This district as it was worked out beforehand, once; null: not this one. */
export function readyMade(key: string, w: World, land: OwnLand, opts: ResolveOptions): DistrictResult | null {
  const d = ready.get(key);
  if (!d || opts.rules || opts.skipTownWide || opts.clock || (opts.maxTier ?? 3) < 3 || d.sum !== sumOf(w, land)) return null;
  ready.delete(key);
  const r = new ResultInPieces(d.head);
  for (const p of d.pieces) r.add(p);
  return r.result();
}
