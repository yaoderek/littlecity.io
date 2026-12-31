// The powers' drawer for the shell (Fighting, order 08a): every power found in this folder, bought and spent by
// name (`contentOf(empire, powers)`). The rules are ./powers.ts; the Empire's own powers()/buyPower/usePower are the same.
// No bag of its own: they are kept in `s.powers` and `s.powersBought`.
import { defineRules } from '@/empire/lights/shared/content';
import { buyPowerOf, heldOf, powersOf, priceOf, usePowerOf } from './powers';

export interface PowersApi {
  /** Every power: its price and how many are held, the cheapest first. */
  list(): { power: string; price: number; held: number }[];
  price(name: string): number;
  held(name: string): number;
  /** Buys one; false: no such power, or not the gold. */
  buyPower(name: string): boolean;
  /** Spends one; false: none held. */
  usePower(name: string): boolean;
}

export default defineRules<object, PowersApi>({
  name: 'powers',
  read: () => ({}),
  install({ ctx }) {
    return {
      api: {
        list: () => powersOf(ctx),
        price: (name) => priceOf(ctx, name),
        held: (name) => heldOf(ctx, name),
        buyPower: (name) => buyPowerOf(ctx, name),
        usePower: (name) => usePowerOf(ctx, name),
      },
    };
  },
});
