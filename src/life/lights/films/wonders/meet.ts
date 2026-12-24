// The first meeting with a wonder, on its way to its film (Slice 06). The helm sees her come into its waters
// (../../sea/start.ts `firstVisit`) and says so here; its film (./wonder.ts) begins as soon as nothing is in the way.
// Owner: Slice.

import type { LifeStage } from '@/life/api';

export interface Met {
  id: string;
  /** Its middle, and how far off she is still in its waters (columns). */
  x: number;
  z: number;
  reach: number;
  /** When it was met (performance.now()): it is built whole before its film, and that waits for it, not for ever. */
  since: number;
  /** She has met it: kept in the save. Called as its film's set is laid. */
  mark(): void;
}

const met = new WeakMap<LifeStage, Met>();
export const meetWonder = (stage: LifeStage, m: Met | null): void => void (m ? met.set(stage, m) : met.delete(stage));
export const wonderMet = (stage: LifeStage): Met | null => met.get(stage) ?? null;

const filmed = new Set<string>();
/** Which wonders have a film (./wonder.ts says). One without has the helm's own look round. */
export const hasFilm = (id: string): boolean => filmed.has(id);
export const saysFilm = (id: string): void => void filmed.add(id);
