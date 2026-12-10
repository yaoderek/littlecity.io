// The player's light as the landing's systems may ask it (Round A: the settlers' skiffs land inside the
// light). Owner: Shore. The shell gives the light field's `clear` once the empire is lit.

import type { LifeStage } from '@/life/api';

const fields = new WeakMap<LifeStage, (x: number, z: number) => boolean>();

/** The shell says which columns a light reaches (null: taken away). */
export function setClearLand(stage: LifeStage, clear: ((x: number, z: number) => boolean) | null): void {
  if (clear) fields.set(stage, clear);
  else fields.delete(stage);
}

/** Which columns a light reaches, or null where nobody said (tests, Free build). */
export function clearLandOf(stage: LifeStage): ((x: number, z: number) => boolean) | null {
  return fields.get(stage) ?? null;
}
