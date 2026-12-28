// What anyone in the Empire may ask of its sound (Look 05; how: ./README.md). Owner: Look.
//
//   soundAt(stage, 'serpent-call', { x, z })      a sound of the bank (./bank.ts), from a place on the map
//   loopAt(stage, 'rocket', 0.8, …)               what goes on: how loud it is now (0: it stops)
//   soonAt(stage, 'missile')                      this group's sounds will be wanted soon: its file is fetched
//   momentOf(stage, 'light')                      a few notes of the piano, in the key that is playing
//   hushAt(stage, 'harpooners', true)          something dreadful is coming: the calm music falls silent
//   bossAt(stage, 'serpent', { … } | null)        a great foe is up (the boss's music), how it stands, or gone
//   songAt(stage, { … } | null)                a song sung somewhere on the map, its voices apart (./song.ts)
//
// Nothing here makes a sound: ./sound.show.ts listens. With sound off, in Free build or in a test nobody does, and
// every call is nothing.

import type { LifeStage } from '@/life/api';
import type { Group, LoopId, SoundId } from './bank';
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
  /** At just this pitch (else each is a shade higher or lower than the last): for what is played as a tune. */
  exact?: boolean;
}

/** How a great foe stands. */
export interface Boss {
  /** 0 whole to 1 beaten: past ./which.ts FIGHT.nearly the music's second layer is in. */
  nearly?: number;
}

/** (Sea 55) A song with a place: three voices, each from its own mouth. */
export interface Song {
  /** Whose it is this time: its end is played once for each. */
  key: object;
  /** How near she is, 0 out of hearing to 1. */
  near: number;
  /** Low, middle, high: where each sits, whether she sings now, and how loud. */
  voices: readonly { x: number; z: number; on: boolean; loud?: number }[];
  /** One of them has fallen: the last one's own song will be wanted. */
  few: boolean;
  /** Only this one is left, and sings alone (null: they sing together). */
  last: number | null;
  hush: boolean;
  won: boolean;
}

export interface Ears {
  sound(id: SoundId, at: At | null, o: Asked): void;
  moment(id: MomentId): void;
  loop(id: LoopId, level: number, ease: number, how?: { rate?: number; top?: number }): void;
  soon(g: Group): void;
}

const ears = new WeakMap<LifeStage, Ears>();
const bosses = new WeakMap<LifeStage, Map<string, Boss>>();
const hushes = new WeakMap<LifeStage, Set<string>>();
const beaten = new WeakMap<LifeStage, number>();
const songs = new WeakMap<LifeStage, Song>();

/** The Empire's sound listens on this stage (or no more). */
export function hearStage(stage: LifeStage, e: Ears | null): void {
  if (e) ears.set(stage, e);
  else ears.delete(stage);
}

/** A sound of the bank, at a place (`null`: at the listener's own ear, as a coin is). */
export function soundAt(stage: LifeStage, id: SoundId, at: At | null = null, o: Asked = {}): void {
  ears.get(stage)?.sound(id, at, o);
}

/** Something that goes on: how loud it is (0–1, 0: it stops), gliding there in `ease` seconds; its pace, and the top of it (Hz). */
export function loopAt(stage: LifeStage, id: LoopId, level: number, ease = 0.3, how?: { rate?: number; top?: number }): void {
  ears.get(stage)?.loop(id, level, ease, how);
}

/** These will be wanted soon: a sound whose file is not here when it is asked for is not heard. */
export function soonAt(stage: LifeStage, group: Group): void {
  ears.get(stage)?.soon(group);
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

/** (Fighting 27b) Something dreadful draws near: the calm music goes down and stays down, till it is said to be over. */
export function hushAt(stage: LifeStage, name: string, on: boolean): void {
  let s = hushes.get(stage);
  if (!s) hushes.set(stage, (s = new Set()));
  if (on) s.add(name);
  else s.delete(name);
}
export const hushedOf = (stage: LifeStage): boolean => (hushes.get(stage)?.size ?? 0) > 0;

/** A song is sung there (said again as it changes; null: no more). */
export function songAt(stage: LifeStage, song: Song | null): void {
  if (song) songs.set(stage, song);
  else songs.delete(stage);
}
export const songOf = (stage: LifeStage): Song | null => songs.get(stage) ?? null;

/** The great foes claimed now, the nearest beaten first counted (null: none), and those beaten so far. */
export function bossesOf(stage: LifeStage): { up: boolean; nearly: number; beaten: number } {
  const m = bosses.get(stage);
  let nearly = 0;
  if (m) for (const b of m.values()) nearly = Math.max(nearly, b.nearly ?? 0);
  return { up: !!m && m.size > 0, nearly, beaten: beaten.get(stage) ?? 0 };
}
