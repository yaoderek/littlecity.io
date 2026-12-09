// What the interface is handed in Empire (docs/empire/CONTRACTS.md 3.2 and 3.3). Owner: Interface.
//
// `EmpireSession` is the session owner's (src/empire/session); until their branch has it, this is a local
// copy of the interface in CONTRACTS 3.2, plus the optional menu functions the interface calls on it
// (Save empire to a file, Open an empire file, Copy this island to Free build). Every one of those is
// optional: a session without it simply has no menu row for it.

import type { Empire, RegionId, SeaPos } from '@/empire/api';
import type { Terrain, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';

export interface EmpireSession {
  readonly empire: Empire;
  /** Moves the focus to another region now. False while empire.mayLeave() is false. */
  focus(id: RegionId): boolean;
  toRender(p: SeaPos): [x: number, z: number];
  toSea(x: number, z: number): SeaPos;
  region(id: RegionId): { world: World; terrain: Terrain; plans: { shape: ShapePlan; dressing: DressingPlan } | null };
  onFrame(fn: (dt: number, real: number) => void): () => void;
  holdCamera(by: string | null): void;
  save(): void;

  // ── the menu's (EMPIRE-REQUEST(interface): docs/empire/requests/interface.md) ──
  /** Save empire to a file: the record as JSON, downloaded. */
  download?(): void;
  /** Open an empire file: replaces the empire being played (after the session has kept the old one). Resolves to a line to show on failure, or null. */
  openFile?(file: File): Promise<string | null>;
  /** Copy this island to Free build: the focus region into My towns as an ordinary town. Resolves to a line to show. */
  copyToFreeBuild?(): Promise<string> | string;
  /** Names a settled island (the region's RegionState.name). */
  rename?(id: RegionId, name: string): void;
}

/**
 * Switching between Free build and Empire (design 9.2), given by main.ts (the session owner). Without it,
 * the interface switches by the address (`?empire=1` and `lc:mode`) and a reload.
 */
export interface ModeHost {
  readonly current: 'free' | 'empire';
  /** An empire is saved in this browser: the choice reads "Back to your empire". */
  readonly saved: boolean;
  /** Opens the saved empire, or starts one. */
  empire(): void;
  /** Leaves Empire for Free build (the empire is saved first). */
  free(): void;
}
