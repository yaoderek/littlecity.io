// Her planes' bombs that came down, told by the helm to whoever draws and sounds them (Fighting 48). Owner: Fighting.
import type { LifeStage } from '@/life/api';
import type { ShellFall } from '../sea/mortar/mortar.rules';

export interface Bombed {
  fall: ShellFall;
  /** Where it met what it struck, and the way it flew (columns). */
  y: number;
  dir: [number, number];
  struck: 'sea' | 'land' | 'block' | 'hull';
}
const told = new WeakMap<LifeStage, Bombed[]>();
export function bombedOn(stage: LifeStage, b: Bombed): void {
  const l = told.get(stage);
  if (l) l.push(b);
  else told.set(stage, [b]);
}
/** Those told since it was last asked. */
export function takeBombed(stage: LifeStage): Bombed[] {
  const l = told.get(stage);
  return l?.length ? l.splice(0) : [];
}
