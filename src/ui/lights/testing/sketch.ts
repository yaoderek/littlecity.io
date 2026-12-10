// The contract's sketch of the Empire (docs/lights/CONTRACTS.md, Stage 1), word for word, until the Rules
// owner publishes `src/empire/lights-api.ts`. Owner: Interface (a local cast; deleted when the real one lands).

import type { CellKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { LightMask } from '@/empire/light';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';

export type Want = 'food' | 'green' | 'fun' | 'pride' | 'safety';
export type SpecialPiece = 'stall' | 'fountain' | 'windmill' | 'lighthouse' | 'cannon' | 'flag' | 'monument';

export interface Producer {
  key: string;
  kind: string;
  at: CellKey;
  rate: number;
  staffed: boolean;
}
export interface Ripe {
  key: string;
  at: CellKey;
  kind: string;
  golden: boolean;
}
export interface Gathering {
  id: number;
  key: string;
  kind: string;
  gold: number;
  stops: readonly CellKey[];
}

export interface EmpireEvents {
  earned: { at: CellKey; gold: number };
  blocks: { at: CellKey | null; n: number; why: 'discovery' | 'felling' | 'salvage' | 'bought' | 'wreck' };
  discovered: { entry: string; at: CellKey; gold: number; blocks: number };
  settlers: { n: number };
  chapter: { n: number };
  ripe: { key: string };
  away: { hours: number; gold: number; by: readonly { at: CellKey; gold: number }[] };
  changed: null;
}

export interface Empire {
  readonly gold: number;
  readonly rate: number;
  readonly blocks: number;
  readonly people: number;
  readonly homes: number;
  readonly happiness: number;
  readonly wants: Readonly<Record<Want, number | null>>;
  readonly lowestWant: Want | null;
  readonly chapter: number;
  readonly goal: { line: string; done: number; of: number };
  producers(): readonly Producer[];
  ripe(): readonly Ripe[];
  suggestions(): readonly { entry: string }[];
  specials(): readonly { piece: SpecialPiece; price: number }[];
  blockPrice(n: number): number;
  on<E extends keyof EmpireEvents>(e: E, fn: (p: EmpireEvents[E]) => void): () => void;

  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' };
  buyBlocks(n: number): boolean;
  buySpecial(piece: SpecialPiece): boolean;
  gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null;
  carried(id: number, stop: number): void;
  jobPaid(job: string, quality: number, at: CellKey): { gold: number; blocks: number };

  see(world: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask): void;
  tick(now: number, play: number): void;
  snapshot(): unknown;
}
