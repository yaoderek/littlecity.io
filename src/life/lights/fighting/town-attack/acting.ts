// (Slice 08) How an attack from the sea comes to where it lies off: its ships sail up the last of the way from the open sea,
// where its rules have them lying from the first. The drawing alone (./town-attack.show.ts); no gun reaches them there and
// the rules know nothing of it. The film of the first one (src/life/lights/films/raid) keeps them back till the view is
// coming, and has them come in before it: the very same ships and fog, so nothing is changed as it begins or ends.
// Owner: Fighting.
import { directionOf } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { SHIPS, type Attack, type Attacker } from './town-attack.rules';

/** Columns they still have to go as they are first seen, and their pace. */
export const COMING = { from: 9.5, pace: 1.9 } as const;
/** How far they still have to go, `t` seconds after they are seen: at an even pace, the way coming off them at the end. */
export function toGo(t: number): number {
  const { from, pace } = COMING, slows = 1.6, even = from / pace - slows / 2;
  if (t <= even) return from - pace * Math.max(0, t);
  const u = Math.max(0, 1 - (t - even) / slows);
  return (pace * slows * u * u) / 2;
}
/** Seconds till they lie still. */
export const COMING_SECONDS = COMING.from / COMING.pace + 0.8;

/**
 * (Fighting 47) The film holds them only while it says so, frame by frame: this many frames drawn after it last did, they are
 * their rules' own again (frames, not seconds: one long frame as far water is built is no word taken back). Held for good (a
 * missile launched as the film stood ready, another film begun before it), they lay drawn a ship's length and more from where
 * they were: a brig nobody could hit, that never moved.
 */
const HELD_FOR = 20;
const staged = new WeakMap<LifeStage, { t: number; left: number }>();
/** The film's: they are `t` seconds on their way (told every frame, or it holds them no longer); null: they come by themselves (from there on). */
export const stageAttack = (stage: LifeStage, t: number | null): void => void (t === null ? staged.delete(stage) : staged.set(stage, { t, left: HELD_FOR }));
export const stagedAttack = (stage: LifeStage): number | null => staged.get(stage)?.t ?? null;
/** A frame drawn of it: the word runs out with the last. */
function drawn(stage: LifeStage): void {
  const s = staged.get(stage);
  if (s && --s.left <= 0) staged.delete(stage);
}

/** Columns the cloud over the sea parts round each of them, as it does round her own ships: seen coming, not a shadow in the mist. */
const PARTS = 9;
const lamps = new WeakMap<LifeStage, { x: number; z: number; reach: number; heading?: number }[]>();
/** Where they part the cloud now (../../ships/start.ts tells the view). */
export const attackLamps = (stage: LifeStage): readonly { x: number; z: number; reach: number; heading?: number }[] => lamps.get(stage) ?? [];
/** Seconds the mist stays off one going down. */
const SINKS = 6;
export function tellLamps(stage: LifeStage, ships: readonly Attacker[]): void {
  const afloat = ships.filter((s) => s.mode !== 'sunk' || s.t < SINKS);
  if (afloat.length || lamps.get(stage)?.length) lamps.set(stage, afloat.map((s) => ({ x: s.x, z: s.z, reach: PARTS })));
}

/** The attack as it is seen: its waiting ships as far from their places as they still have to go, where the sea is open behind them. */
export class Coming {
  private id: number | null = null;
  private t = 0;
  private room: number[] = [];
  private readonly seen: Attacker[] = [];
  private shown: Attack | null = null;

  step(a: Readonly<Attack> | null, stage: LifeStage, dt: number, solid: ((x: number, z: number) => boolean) | null): Readonly<Attack> | null {
    drawn(stage);
    if (!a) {
      this.id = this.shown = null;
      return a;
    }
    if (this.id !== a.id) {
      this.id = a.id;
      this.t = 0;
      this.room = [];
    }
    const film = stagedAttack(stage) ?? undefined;
    this.t = film ?? this.t + dt;
    const left = toGo(this.t);
    if (left <= 0 && film === undefined) return a;
    this.shown = Object.assign(this.shown ?? ({} as Attack), a);
    a.ships.forEach((s, i) => {
      const [dx, dz] = directionOf(s.heading), room = (this.room[i] ??= roomBehind(s, solid)), k = (left / COMING.from) * room;
      const q = (this.seen[i] = Object.assign(this.seen[i] ?? ({} as Attacker), s));
      if ((s.mode !== 'waits' && s.mode !== 'comes') || s.wave > 0 || k <= 0) return;
      q.x = s.x - dx * k;
      q.z = s.z - dz * k;
      if (k > 0.02) {
        q.mode = 'comes';
        q.way = SHIPS[s.kind].pace * Math.min(1, left / 1.4);
      }
    });
    this.seen.length = a.ships.length;
    this.shown.ships = this.seen;
    return this.shown;
  }
}

/** Open water behind one, as far as they come. */
function roomBehind(s: Attacker, solid: ((x: number, z: number) => boolean) | null): number {
  const [dx, dz] = directionOf(s.heading), long = SHIPS[s.kind].long / 2 + 1;
  let k = 0;
  while (k < COMING.from && !solid?.(s.x - dx * (k + 1 + long), s.z - dz * (k + 1 + long))) k++;
  return Math.min(k, COMING.from);
}
