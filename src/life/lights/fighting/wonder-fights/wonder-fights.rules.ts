// The wonders' own fights as the rest of the Empire asks about them (Fighting 25; ./fights.ts). Pure. Nothing is saved here.

import { atHelmOf, carryLead } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { slotOf } from '@/world/big/chart';
import { claimBattle } from '../mate/danger';
import { fightOf, fightsOf, type Crest, type Mark } from './fights';

export interface WonderFights {
  /** Columns a second a fight's water carries her ship at the helm now. */
  readonly push: Readonly<{ x: number; z: number }>;
  /** Her ship at the helm is in a wonder's hand, or flung out of it: where, and how high over the water (world units); null: she sails. */
  readonly held: Readonly<{ x: number; y: number; z: number }> | null;
  /** Degrees the helm's eye stands lower for the wonder fighting her. */
  readonly tall: number;
  /** She is up in the air (how high over the water, and the share of its way from her the eye may stand), or under a giant (`top`: the eye keeps below it); null: neither. */
  aloft(ex: number, ez: number, x: number, z: number): { y: number; near: number; top?: number } | null;
  /** Great waves running now. */
  readonly crests: readonly Crest[];
  /** What to shoot of the wonder fighting her now. */
  readonly targets: readonly Mark[];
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
        get held() {
          for (const f of fightsOf(ctx)) {
            const h = f.holds?.();
            if (h) return h;
          }
          return null;
        },
        get tall() {
          let most = 0;
          for (const f of fightsOf(ctx)) most = Math.max(most, f.tall?.() ?? 0);
          return most;
        },
        aloft(ex, ez, x, z) {
          for (const f of fightsOf(ctx)) {
            const h = f.holds?.();
            if (h) return { y: h.y, near: f.room?.(ex, ez, x, z) ?? 1 };
            const top = f.under?.(ex, ez, x, z) ?? null;
            if (top !== null) return { y: 0, near: 1, top };
          }
          return null;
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
