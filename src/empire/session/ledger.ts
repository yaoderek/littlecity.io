// The ledger's functions the session uses (docs/empire/CONTRACTS.md 3.1), in one place. Owner: Session.
//
// The store is a STAND-IN (in memory, for the page's life) until the ledger's src/empire/store.ts is
// merged; then openEmpireStore is re-exported from there.

import type { EmpireStore } from '../api';
import { memoryStore } from './saver';

export { createEmpire, newEmpireState } from '../empire';
export { loadWorld } from '../codec';
export { grantRank } from '../rank';

let shared: EmpireStore | null = null;
/** The empires' own store. */
export async function openEmpireStore(): Promise<EmpireStore> {
  return (shared ??= memoryStore());
}
