// `?empire=new&ready=trader-stall` (Sea 54): the trader's scene with a rare stall, and finds of hers to sell.
import { defineScene } from '@/app/ready/scene';
import { layPier } from '../trader-docks.scene';

export default defineScene({
  id: 'trader-stall',
  name: 'A trader with a rare stall, and finds to sell',
  sees: 'The trader is made fast at your pier within ten seconds. Click “Trader” over her: a dragon’s head and black powder on gold cloth (“Only here”), the plans of the Chart house, a treasure map, each with its price. Under them your finds, a click each: the ship’s cat, a pirate flag; the parrot and the mortar ask once more; the small things are one row. 16,000 gold in hand.',
  from: 'trader',
  make({ st, look }) {
    const end = layPier(st, 2, 6);
    // WRITTEN: what wrecks, a treasure map and her Shop gave her, and what is on this call's stall.
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown>; trader: { calls: number } };
    s.content = {
      ...s.content,
      shop: { open: ['net', 'copper', 'mortar'], store: { net: 1, copper: 2, mortar: 1 }, rare: ['cat', 'pirateflag'] },
      'wonder-gifts': { given: [], on: { parrot: null } },
      treasure: { found: ['parrot'], dug: ['parrot'], up: null, spots: {}, lead: null },
      stall: { at: { home: { call: s.trader.calls + 1, goods: [{ kind: 'own', id: 'dragonhead' }, { kind: 'own', id: 'powder' }, { kind: 'plan', id: 'charthouse' }, { kind: 'map' }] } }, sold: [] },
    };
    st.e = st.fresh(s);
    st.grant({ setGold: 16000 });
    st.look();
    return end ? { ...end, zoom: 2.2 } : look;
  },
});
