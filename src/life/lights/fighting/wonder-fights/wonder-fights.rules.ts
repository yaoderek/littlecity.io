// The wonders' own fights as the rest of the Empire asks about them (Fighting 25; ./fights.ts). Pure. Nothing is saved here.

import { atHelmOf, carryLead } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { slotOf } from '@/world/big/chart';
import { claimBattle } from '../mate/danger';
import { fightOf, fightsOf, type Crest } from './fights';

export interface WonderFights {
  /** Columns a second a fight's water carries her ship at the helm now. */
  readonly push: Readonly<{ x: number; z: number }>;
  /** Great waves running now. */
  readonly crests: readonly Crest[];
  /** What to shoot of the wonder fighting her now. */
  readonly targets: readonly { id: string; x: number; y: number; z: number }[];
  /** This wonder has a fight of its own. */
  has(slot: string): boolean;
  won(slot: string): boolean;
  /** The wonder fighting her now, or null. */
  readonly awake: string | null;
}

const STILL = { x: 0, z: 0 } as const;
const NONE: readonly Crest[] = [];

export default defineRules<Record<string, never>, WonderFights>({
  name: 'wonder-fights',
  read: () => ({}),
  install({ ctx }) {
    claimBattle(ctx, 'wonders', () => {
      const f = fightsOf(ctx).find((q) => q.awake());
      const slot = f ? slotOf(f.slot) : null;
      return f ? { at: f.stay?.() ?? (slot ? { x: slot.x, z: slot.z, r: slot.across / 2 } : null), ...(slot ? { water: { x: slot.x, z: slot.z, r: 44 } } : {}) } : null;
    });
    const api: WonderFights = {
        get push() {
          for (const f of fightsOf(ctx)) {
            const p = f.push?.();
            if (p && (p.x !== 0 || p.z !== 0)) return p;
          }
          return STILL;
        },
        get crests() {
          for (const f of fightsOf(ctx)) {
            const c = f.crests?.();
            if (c?.length) return c;
          }
          return NONE;
        },
        get targets() {
          return fightsOf(ctx).find((f) => f.awake())?.targets?.() ?? [];
        },
        has: (slot) => fightOf(ctx, slot) !== null,
        won: (slot) => fightOf(ctx, slot)?.won() ?? false,
        get awake() {
          return fightsOf(ctx).find((f) => f.awake())?.slot ?? null;
        },
    };
    return {
      // (Fighting 32) Nobody at a helm: it carries the ship that leads her fleet on.
      tick() {
        if (!atHelmOf(ctx) && fightsOf(ctx).some((f) => f.awake())) carryLead(ctx, 'wonders', api.push);
        return false;
      },
      api,
    };
  },
});
