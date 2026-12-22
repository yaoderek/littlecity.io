// What anyone in the Empire may ask of its sound (Look 05; how: ./README.md). Owner: Look.
//
//   soundAt(stage, 'serpent-call', { x, z })      a sound of the bank (./bank.ts), from a place on the map
//   momentOf(stage, 'light')                      a few notes of the piano, in the key that is playing
//   bossAt(stage, 'serpent', { … } | null)        a great foe is up (the boss's music), how it stands, or gone
//
// Nothing here makes a sound: ./sound.show.ts listens. With sound off, in Free build or in a test nobody does, and
// every call is nothing.

import type { LifeStage } from '@/life/api';
import type { SoundId } from './bank';
import type { MomentId } from './moments';

/** Where a sound is (world columns; `y` its height, the water if left out). */
export interface At {
  x: number;
  z: number;
  y?: number;
}
export interface Asked {
  /** Times as loud (1). */
  gain?: number;
  /** Times as fast, and so as high (1). */
  rate?: number;
  /** Seconds from now (0). */
  wait?: number;
}

/** How a great foe stands. */
export interface Boss {
  /** 0 whole to 1 beaten: past ./which.ts FIGHT.nearly the music's second layer is in. */
  nearly?: number;
}

export interface Ears {
  sound(id: SoundId, at: At | null, o: Asked): void;
  moment(id: MomentId): void;
}

const ears = new WeakMap<LifeStage, Ears>();
const bosses = new WeakMap<LifeStage, Map<string, Boss>>();
const beaten = new WeakMap<LifeStage, number>();

/** The Empire's sound listens on this stage (or no more). */
export function hearStage(stage: LifeStage, e: Ears | null): void {
  if (e) ears.set(stage, e);
  else ears.delete(stage);
}

/** A sound of the bank, at a place (`null`: at the listener's own ear, as a coin is). */
export function soundAt(stage: LifeStage, id: SoundId, at: At | null = null, o: Asked = {}): void {
  ears.get(stage)?.sound(id, at, o);
}

/** A few notes for something that happens once: a light lit, a wonder first seen … (./moments.ts). */
export function momentOf(stage: LifeStage, id: MomentId): void {
  ears.get(stage)?.moment(id);
}

/**
 * A great foe is up: the boss's music plays while it is claimed. Say it again as it is hurt; `null` when it is gone.
 * `won`: it was beaten (the music ends in its close), else it or she got away (it fades).
 */
export function bossAt(stage: LifeStage, name: string, how: Boss | null, won = false): void {
  let m = bosses.get(stage);
  if (!m) bosses.set(stage, (m = new Map()));
  if (how) m.set(name, how);
  else if (m.delete(name) && won) beaten.set(stage, (beaten.get(stage) ?? 0) + 1);
}

/** The great foes claimed now, the nearest beaten first counted (null: none), and those beaten so far. */
export function bossesOf(stage: LifeStage): { up: boolean; nearly: number; beaten: number } {
  const m = bosses.get(stage);
  let nearly = 0;
  if (m) for (const b of m.values()) nearly = Math.max(nearly, b.nearly ?? 0);
  return { up: !!m && m.size > 0, nearly, beaten: beaten.get(stage) ?? 0 };
}
