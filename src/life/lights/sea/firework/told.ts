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
