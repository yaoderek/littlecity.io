// What the interface is handed in Empire, beyond the contracts (docs/empire/CONTRACTS.md 3.2, 3.3).
// Owner: Interface.
//
// The session is `EmpireSession` from src/empire/session (its driver, `SessionDriver`, adds the file
// functions, time away and read-only). The two below are what the interface would call if the session
// had them; each is optional, and without it there is no menu row for it (docs/empire/requests/interface.md).

import type { RegionId } from '@/empire/api';

export interface EmpireSessionExtras {
  /** "Copy this island to Free build" (design 9.2): the focus region into My towns as an ordinary town. Resolves to a line to show. */
  copyToFreeBuild?(): Promise<string> | string;
  /** Names a settled island (its RegionState.name, design 8.3). */
  rename?(id: RegionId, name: string): void;
}

/**
 * Switching between Free build and Empire in the same page (design 9.2). Without it, the interface
 * switches by the address (`?empire=1`, `lc:mode`) and opens the page again.
 */
export interface ModeHost {
  /** An empire is saved in this browser: the choice reads "Back to your empire". */
  readonly saved: boolean;
  /** Opens the saved empire, or starts one. */
  empire(): void;
  /** Leaves Empire for Free build (the empire is saved first). */
  free(): void;
}
