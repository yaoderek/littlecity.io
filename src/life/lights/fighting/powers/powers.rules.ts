// The powers' drawer for the shell (Fighting, order 08a): every power found in this folder, bought and spent by
// name, a fog or a wave put where it is marked (`contentOf(empire, powers)`). The rules are ./powers.ts, put on the
// context by installFighting; today's three keep working through the Empire's own powers()/buyPower/usePower too.
// No bag of its own: Fighting keeps the powers (`s.content['@powers']`, and the raid's three where they always were).
import { defineRules } from '@/empire/lights/shared/content';
import { broken, buyPowerOf, heldOf, lateOf, liveFogs, powerNamed, powersOf, priceOf, usePowerOf, type At, type PowerAt, type PowerUse } from './powers';
import type { PowerKind } from './define';

export interface PowersApi {
  /** Every power: its price and how many are held, the cheapest first. */
  list(): { power: string; price: number; held: number }[];
  /** A power's rules (its mark, what it does), or null. */
  def(name: string): PowerKind | null;
  price(name: string): number;
  held(name: string): number;
  /** Buys one; false: no such power, or not the gold. */
  buyPower(name: string): boolean;
  /** Spends one where it is put (a fog's middle; a wave's line from `at` to `at.to`); null: none held, or not where it may be. */
  usePower(name: string, at?: PowerAt): PowerUse | null;
  /** The fogs on the water now (to draw). */
  fogs(): readonly { x: number; z: number; r: number; until: number }[];
  /** Seconds later a longship beaches (a wave caught it, or it lies in a fog now). */
  late(id: string, at?: At): number;
  /** Claims stone at a place (a prepared scene; content claims through `ctx.claimStone`). */
  claimStone(id: string, where: At): void;
  broken(id: string): boolean;
}

export default defineRules<object, PowersApi>({
  name: 'powers',
  read: () => ({}),
  install({ ctx }) {
    return {
      api: {
        list: () => powersOf(ctx),
        def: powerNamed,
        price: (name) => priceOf(ctx, name),
        held: (name) => heldOf(ctx, name),
        buyPower: (name) => buyPowerOf(ctx, name),
        usePower: (name, at) => usePowerOf(ctx, name, at),
        fogs: () => liveFogs(ctx).map((f) => ({ x: f.x, z: f.z, r: f.r, until: f.until })),
        late: (id, at) => lateOf(ctx, id, at),
        claimStone: (id, where) => ctx.claimStone(id, where),
        broken: (id) => broken(ctx, id),
      },
    };
  },
});
