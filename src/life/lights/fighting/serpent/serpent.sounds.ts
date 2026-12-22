// What the serpent is heard to do (Fighting 24), asked of the Empire's sound (../../sound/hooks.ts, its README). Every sign is
// heard as well as seen: its warning sounds as the sign begins, from where the blow will come. Told things (its rising, its
// calls, a squeeze, its end) are asked for where they are drawn, ./serpent.show.ts `sayTold`.

import type { LifeStage } from '@/life/api';
import { bossAt, soundAt } from '../../sound/hooks';
import type { SerpentNow, SerpentPhase } from './serpent.rules';

/** The phases that begin a sign, and those that strike. */
const WARNS: ReadonlySet<SerpentPhase> = new Set<SerpentPhase>(['aim', 'ring', 'mark', 'tail']);
const STRIKES: ReadonlySet<SerpentPhase> = new Set<SerpentPhase>(['lunge', 'shut', 'burst', 'sweep']);

/** Its phase has just changed (from `was`): what is heard. */
export function phaseSounds(stage: LifeStage, k: Readonly<SerpentNow>, was: string): void {
  // (The dive's warning from its shadow, the tail's from its root, else from its head.)
  const from = k.phase === 'mark' && k.shade ? k.shade : (k.sweeping ?? k), at = { x: from.x, z: from.z };
  if (WARNS.has(k.phase)) soundAt(stage, 'serpent-warn', at);
  if (STRIKES.has(k.phase)) soundAt(stage, 'serpent-strike', at);
  if (k.phase === 'dive' || k.phase === 'leaving') soundAt(stage, 'serpent-dive', at);
  if (was === 'rise' && k.phase === 'circle') soundAt(stage, 'serpent-call', at);
}

/**
 * The boss's music: while it is up, told again as it is hurt; its close when it is beaten, a fade when it or she got away.
 * `last`: what this gave the time before (−1: none up).
 */
export function music(stage: LifeStage, k: Readonly<SerpentNow> | null, last: number): number {
  const now = k && !k.ending ? k.taken : -1;
  if (now === last) return now;
  if (k && now >= 0) bossAt(stage, 'serpent', { nearly: k.taken / k.of });
  else bossAt(stage, 'serpent', null, k?.ending === 'won');
  return now;
}
