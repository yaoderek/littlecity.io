// (Fighting 18) A ship of hers held in a kraken's arm. Pure. Owner: Fighting.
//
// The kraken's rules (./kraken.rules.ts) say which of her following ships an arm holds and where it is dragged to now
// (`gripShip`); the fleet's rules (../fleet/fleet.rules.ts) ask it (`heldOf`) and, while held, the ship goes nowhere
// of its own: it is eased to that point and turned helplessly, still firing. Her ship at the helm is held through the
// deck's sideways set instead (the voyage's own hook), so it is never listed here. Nothing is saved.

import type { Ctx } from '@/empire/lights/shared/context';

/** Where a held ship is dragged to now (columns) and how fast it is turned (degrees a second, + to port). */
export interface Grip {
  x: number;
  z: number;
  spin: number;
}

const grips = new WeakMap<object, Map<string, Grip>>();

/** The kraken holds the ship of this key (her craft's key, `cog-3`) at `grip`, or lets it go (null). */
export function gripShip(ctx: Ctx, key: string, grip: Grip | null): void {
  let m = grips.get(ctx);
  if (!grip) {
    m?.delete(key);
    return;
  }
  if (!m) grips.set(ctx, (m = new Map()));
  m.set(key, grip);
}

/** Lets every ship go (the kraken over). */
export function letGoAll(ctx: Ctx): void {
  grips.get(ctx)?.clear();
}

/** The grip on her ship of this key now, or null: free. */
export function heldOf(ctx: Ctx, key: string): Grip | null {
  return grips.get(ctx)?.get(key) ?? null;
}
