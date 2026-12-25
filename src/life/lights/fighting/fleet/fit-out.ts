// For prepared scenes: a fleet of different ships, each fitted from the Shop as told (gear free of its price: gold is
// granted for just what is bought). Owner: Fighting.
import type { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR, type GearId } from '@/empire/lights/sea/gear';
import { ITEMS, type ItemDef, type ItemId } from '@/empire/lights/sea/items';
import gifts from '../wonder-gifts/wonder-gifts.rules';
import shop from '@/life/lights/sea/shop/shop.rules';

type SceneKit = Parameters<typeof helmScene>[0];

export interface Fitted {
  kind: string;
  gear: readonly GearId[];
  dye?: number;
  lanterns?: boolean;
  /** (Fighting 33) A beaten giant's item on her. */
  item?: ItemId;
}

/** `ships` in the order they were WRITTEN (helmScene's `kinds`). */
export function fitOut(kit: SceneKit, ships: readonly Fitted[]): void {
  const { st } = kit;
  const ids = (st.e.snapshot() as { ships?: { id: number; kind: string }[] }).ships ?? [];
  const all = [...new Set(ships.flatMap((s) => s.gear))];
  st.grant({ gold: 3000 + all.reduce((n, id) => n + GEAR[id].unlock, 0) + ships.flatMap((s) => s.gear).reduce((n, id) => n + GEAR[id].price, 0) });
  const sh = contentOf(st.e, shop);
  if (!sh) return;
  for (const id of all) if (!sh.open(id)) sh.unlock(id);
  ships.forEach((s, i) => {
    const id = ids[i]?.id;
    if (id === undefined || ids[i]!.kind !== s.kind) return;
    if (s.item) {
      const g = contentOf(st.e, gifts);
      const of: ItemDef = ITEMS[s.item];
      if (of.wonder) g?.give(of.wonder);
      g?.fit(s.item, id, true);
    }
    for (const g of s.gear) sh.buy(g, id);
    if (s.dye || s.lanterns) sh.wear(id, { dye: s.dye ?? 0, lanterns: s.lanterns ?? false });
  });
}
