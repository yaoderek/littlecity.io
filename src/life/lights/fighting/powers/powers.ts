// The powers (Fighting, order 08a): every `powers/<name>/<name>.rules.ts` found by file name, priced, bought and
// spent by name (nothing here names one). Each one bought makes the next of it 15% dearer (POWER.growth).
//
// Saved where they always were (`s.powers`, `s.powersBought`). (Home 45) The fog and the wave, which no button ever sold,
// are gone; a save that somehow holds one keeps its `s.content['@powers']` unread.
import type { Power } from '@/empire/lights-api';
import type { Ctx } from '@/empire/lights/shared/context';
import { POWER } from '@/empire/lights/tuning';
import { collectPowers, type PowerKind } from './define';

export const POWERS: readonly PowerKind[] = collectPowers(import.meta.glob('/src/life/lights/fighting/powers/*/*.rules.ts', { eager: true }));

const powerNamed = (name: string): PowerKind | null => POWERS.find((p) => p.name === name) ?? null;

/** How many of a power are held. */
export const heldOf = (ctx: Ctx, name: string): number => (powerNamed(name) ? (ctx.s.powers[name as Power] ?? 0) : 0);

/** The next one's price: its own, 15% dearer for each bought before. NaN: no such power. */
export function priceOf(ctx: Ctx, name: string): number {
  const p = powerNamed(name);
  return p ? Math.round(p.price * POWER.growth ** (ctx.s.powersBought[p.name] ?? 0)) : NaN;
}

/** Every power: its price and how many are held, the cheapest first. */
export function powersOf(ctx: Ctx): { power: string; price: number; held: number }[] {
  return POWERS.map((p) => ({ power: p.name, price: priceOf(ctx, p.name), held: heldOf(ctx, p.name) }));
}

/** Buys one: false when there is no such power or not the gold. */
export function buyPowerOf(ctx: Ctx, name: string): boolean {
  const p = powerNamed(name);
  if (!p) return false;
  const price = priceOf(ctx, name);
  if (ctx.s.gold < price) return false;
  ctx.s.gold -= price;
  ctx.s.powers[p.name] = (ctx.s.powers[p.name] ?? 0) + 1;
  ctx.s.powersBought[p.name] = (ctx.s.powersBought[p.name] ?? 0) + 1;
  ctx.emit('changed', null);
  return true;
}

/** (Fighting 37) Hers for nothing (a gift, a raid beaten, a treasure): the next one's price is as it was. */
export function givePowerOf(ctx: Ctx, name: string, n = 1): boolean {
  const p = powerNamed(name);
  if (!p || !(n > 0)) return false;
  ctx.s.powers[p.name] = (ctx.s.powers[p.name] ?? 0) + n;
  ctx.emit('changed', null);
  return true;
}

/** Spends one held: false when none is, or there is no such power. */
export function usePowerOf(ctx: Ctx, name: string): boolean {
  const p = powerNamed(name);
  if (!p || heldOf(ctx, name) <= 0) return false;
  ctx.s.powers[p.name]! -= 1;
  ctx.emit('changed', null);
  return true;
}
