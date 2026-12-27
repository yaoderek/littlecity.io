// The firework's bursts, told by the helm that flew it to whoever draws and sounds them (Fighting 41). Owner: Fighting.
import type { LifeStage } from '@/life/api';
import type { FireworkDid } from './firework.rules';

export interface Burst extends FireworkDid {
  x: number;
  y: number;
  z: number;
  /** The way it flew (columns). */
  dir: [number, number];
  struck: 'sea' | 'land' | 'block' | 'hull' | null;
  /** Which of hers it is, from 1: its colours go by it. */
  n: number;
  /** (Fighting 44) How large its shell opens, beside one flown by hand (left out: 1). */
  size?: number;
}
const told = new WeakMap<LifeStage, Burst[]>();
export function burstOn(stage: LifeStage, b: Burst): void {
  const l = told.get(stage);
  if (l) l.push(b);
  else told.set(stage, [b]);
}
/** Those told since it was last asked. */
export function takeBursts(stage: LifeStage): Burst[] {
  const l = told.get(stage);
  return l?.length ? l.splice(0) : [];
}

const wanted = new WeakMap<LifeStage, number[]>();
/** (Fighting 44) A rocket nobody flies has gone up: its shell is made ready while it climbs. */
export function shellSoon(stage: LifeStage, n: number): void {
  const l = wanted.get(stage);
  if (l) l.push(n);
  else wanted.set(stage, [n]);
}
export function takeWanted(stage: LifeStage): number[] {
  const l = wanted.get(stage);
  return l?.length ? l.splice(0) : [];
}
