// The ledger's functions the session uses (docs/empire/CONTRACTS.md 3.1), in one place. Owner: Session.
//
// STAND-INS until empire/ledger is merged: then this file re-exports src/empire/empire.ts
// (newEmpireState, createEmpire), store.ts (openEmpireStore) and codec.ts (loadWorld), and
// stand-in.ts goes.

import type { World } from '@/core/world';
import type { EmpireStore, SavedWorld } from '../api';
import { memoryStore } from './saver';

export { createStandInEmpire as createEmpire, standInState as newEmpireState } from './stand-in';

let shared: EmpireStore | null = null;
/** The empires' own store (the stand-in keeps them in memory for the page's life). */
export async function openEmpireStore(): Promise<EmpireStore> {
  return (shared ??= memoryStore());
}

/** A region's saved world as a World; null while the codec is not here (the region opens as the chart makes it). */
export const loadWorld: ((saved: SavedWorld) => World) | null = null;
