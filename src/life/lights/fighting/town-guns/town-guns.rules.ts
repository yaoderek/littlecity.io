// Her town's guns grow (Fighting 40). Pure. Derek, 2026-12-25: "have cannons be upgradable so ... when you hover over a cannon
// or click on a cannon you can upgrade it as well".
//
// What a step up costs, and paying it. The gun itself is a block of the next kind (src/core/guns.ts): the save, a move and a
// taking up keep it by themselves. So here one of the old kind she owns becomes one of the new: taken up, the very gun she
// paid for comes back to the bar, and nothing she paid is lost. The block is changed by whoever asked (src/ui/lights/works/
// gun-offer.ts), in every town an undo can go back to as well.
//
// Prices (docs/studio/economy/README.md): the Long gun soon after the first Cannon, the Great gun and the Great mortar with a
// galleon's gold. The Mortar is on the bar from the second raid on, or once a frigate is hers (src/empire/lights/home/rules.ts `mortarDue`).

import type { CellKey } from '@/core/grid';
import { isGun, NEXT_GUN, type GunPiece } from '@/core/guns';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { GUNS } from '../town-attack/town-attack.rules';

/** Gold for a step up, by what it becomes. */
export const UPGRADE = { longgun: 200, greatgun: 2500, greatmortar: 4000 } as const satisfies Partial<Record<GunPiece, number>>;

/** What pointing at one of her guns offers. */
export interface GunOffer {
  cell: CellKey;
  kind: GunPiece;
  /** The next step and its price; null: it is as big as it gets. */
  to: keyof typeof UPGRADE | null;
  price: number;
  /** She has the gold. */
  can: boolean;
}
export interface TownGuns {
  /** A gun of hers, whole, stands here. */
  at(cell: CellKey): GunOffer | null;
  /** Pays for its next step: one of the old kind she owns is now one of the new. False: nothing here, or short of gold. */
  pay(cell: CellKey): GunPiece | null;
}

/** Columns a gun reaches, and what lies too near under it. */
export const reachOf = (kind: GunPiece): { far: number; near: number } => ({ far: GUNS[kind].reach, near: GUNS[kind].shell?.least ?? 0 });

export default defineRules<Record<string, never>, TownGuns>({
  name: 'town-guns',
  read: () => ({}),
  install({ ctx }) {
    const at = (cell: CellKey): GunOffer | null => {
      const b = ctx.world?.blocks.get(cell);
      if (!b || !isGun(b.kind) || b.ruin || !hers(ctx, cell)) return null;
      const to = (NEXT_GUN[b.kind] ?? null) as GunOffer['to'], price = to ? UPGRADE[to] : 0;
      return { cell, kind: b.kind, to, price, can: to !== null && ctx.s.gold >= price };
    };
    return {
      api: {
        at,
        pay(cell) {
          const o = at(cell);
          if (!o?.to || !o.can) return null;
          const s = ctx.s;
          s.gold -= o.price;
          s.owned[o.kind] = (s.owned[o.kind] ?? 0) - 1;
          s.owned[o.to] = (s.owned[o.to] ?? 0) + 1;
          ctx.emit('changed', null);
          return o.to;
        },
      },
    };
  },
});
const hers = (ctx: Ctx, cell: CellKey): boolean => ctx.owner?.mine([cell]) ?? false;
