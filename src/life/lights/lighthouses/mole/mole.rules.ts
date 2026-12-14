// The Mole Light, number 5 of the chain (docs/studio/areas/lighthouses.md, "The ten"): a light on a survivor town's
// harbour mole (src/world/big/lighthouses.ts puts it there: the farther of the second and third towns). The town
// holds it, and it is won by peace: carry her what she wants first (a load of bread: `towns/wants/loaves/`; bread
// is what she makes herself in some worlds, and then apples), then its gold. Relit, the town joins the empire, for
// no gold (the neighbours' rules' `joinTown`): her banner comes down, your Flag's colours go up, her light is yours.
//
// Its hold on her (the neighbours' rules' `holdTown`): she asks its want first, until it is met, and is never asked
// to join for gold. Its guard (`ready`): her want met. Its taking begins (contested) once her want is met.
// The chain does the rest (src/empire/lights/lighthouses/claim.ts): its place, its state, its gold (CHAIN.gold),
// the gift called once. Nothing is carried out to the tower itself (CHAIN.carried has nothing for 5).
//
// Its bag (`state.content.mole`) holds nothing: the chain and the neighbours' bag keep everything that is saved.

import type { LighthousePlace, Town } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { neighboursBag } from '@/empire/lights/neighbours/bag';
import { holdTown, joinTown } from '@/empire/lights/neighbours/rules';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number in the chain. */
export const N = 5;
/** Her want, and the one she asks instead if bread is her own make. */
export const WANT = 'loaves';
export const ELSE = 'apples';

/** The town whose mole it stands on: of the towns after the first, the one nearest it (null: no place, or none). */
export function moleTownOf(place: Pick<LighthousePlace, 'x' | 'z'> | null, towns: readonly Town[]): Town | null {
  if (!place) return null;
  let best: Town | null = null, bd = Infinity;
  for (const t of towns.slice(1)) {
    const d = Math.hypot(t.x - place.x, t.z - place.z);
    if (d < bd) {
      best = t;
      bd = d;
    }
  }
  return best;
}

/** The want it holds her to (bread, unless she bakes it herself). */
export const wantOfMole = (t: Pick<Town, 'makes'>): string => (t.makes === 'loaves' ? ELSE : WANT);

export interface Mole extends LighthouseHandle {
  /** The town it holds (null: none placed), the want it holds her to, and whether that is met. */
  town(): { id: string; name: string; want: string; met: boolean } | null;
}

export default defineRules<object, Mole>({
  name: 'mole',
  read: () => ({}),
  install({ ctx }) {
    const town = (): ReturnType<Mole['town']> => {
      const t = moleTownOf(me.place, ctx.townList);
      if (!t) return null;
      const want = wantOfMole(t);
      return { id: t.id, name: t.name, want, met: neighboursBag(ctx.s).towns[t.id]?.met.includes(want) ?? false };
    };
    const me = ctx.claimLighthouse({
      n: N,
      name: 'mole',
      gold: CHAIN.gold[N - 1]!,
      carried: CHAIN.carried[N] ?? [],
      ready: () => town()?.met ?? true,
      gift: () => {
        const t = town();
        if (t) joinTown(ctx, t.id);
      },
    });
    holdTown(ctx, () => {
      const t = town();
      return t && !ctx.townOf(t.id).joined && me.state() !== 'lit' ? { town: t.id, want: t.want } : null;
    });
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        given: (what) => me.given(what),
        begin: () => me.begin(),
        town,
      },
      // Her want met: its taking has begun (contested from then on).
      tick: () => {
        if (me.state() !== 'dead' || !town()?.met) return false;
        me.begin();
        return true;
      },
    };
  },
});
