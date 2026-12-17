// `?empire=new&ready=ship-card` (Sea 29): a ship's own card. Chapter 6, her first boat and three cogs at the yard's
// quay (the listed `fleet` scene); the first cog, the Gull, has her hull and guns upgraded once, a fishing net and a
// bright lamp fitted (her two slots full: the net over her rail, the lantern at her stern) and long guns waiting in
// the store; 2,000 gold and 120 Blocks. Her card opens on her Ship tab, as a right click on her opens it.

import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { inTheDay } from '@/life/lights/fighting/day';
import { GEAR } from '@/empire/lights/sea/gear';
import { UPGRADE_PRICE } from '@/empire/lights/sea/upgrades';
import shop from './shop.rules';
import { openShipCard } from './open-card';

/** The first cog of hers (the Gull), or null. */
export const firstCog = (ships: readonly { id: number; kind: string; state: string }[]): number | null =>
  [...ships].sort((a, b) => a.id - b.id).find((s) => s.state === 'idle' && s.kind === 'cog')?.id ?? null;

/** The Gull's id, as the scene made her (the card is opened on her as the page comes up). */
let gull: number | null = null;

export default defineScene({
  id: 'ship-card',
  name: 'A ship’s own card',
  sees: 'Chapter 6, her first boat and three cogs at the quay. The Gull’s card is open on Ship: Hull and Guns at level 1 with her numbers as bars, her Lamp, her two slots full (a fishing net over her rail and a bright lamp at her stern, both seen on her) and long guns in the store with Fit.',
  from: 'fleet',
  make({ st, look, state }) {
    inTheDay(state);
    const cog = (gull = firstCog(st.e.ships()));
    if (cog !== null) {
      for (const w of ['hull', 'guns'] as const) {
        st.grant({ gold: UPGRADE_PRICE[0]!.gold, blocks: UPGRADE_PRICE[0]!.blocks });
        st.e.upgrade?.(cog, w);
      }
      for (const id of ['net', 'lamp', 'long'] as const) {
        // (A grant makes the stage's empire again: the Shop is asked of the new one.)
        st.grant({ gold: GEAR[id].unlock + GEAR[id].price });
        const sh = contentOf(st.e, shop);
        sh?.unlock(id);
        sh?.buy(id, cog);
      }
    }
    st.grant({ setGold: 2000, setBlocks: 120 });
    st.look();
    return look;
  },
  up: (lc: SceneHandle) => openShipCard(lc, (d) => d.openShip(gull ?? 1)),
});
