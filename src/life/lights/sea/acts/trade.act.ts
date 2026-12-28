// The trader's stall from the helm (Sea 54): alongside a trader lying at a port of hers, home's too, the word is "Trader";
// E opens her card (src/ui/lights/stall.ts), and E again shuts it.

import { TRADER_HULL } from '@/life/lights/towns/rounds/ports';
import { townsAtSea } from '@/life/lights/towns/hail';
import lines from '@/life/lights/towns/stall/stall.lines';
import { defineAct } from './act';

/** Columns from her within which it is offered; at home less, where her own mooring lies close by. */
const REACH = { port: 9, home: 6 } as const;

export default defineAct({
  name: 'trade',
  targets: () => (townsAtSea()?.traders?.() ?? []).map((q) => ({ id: `trader:${q.port}`, x: q.x, z: q.z, reach: q.port === 'home' ? REACH.home : REACH.port, long: TRADER_HULL, heading: q.heading, r: 1.2 })),
  word: () => lines.line('stall.trader'),
  can: () => true,
  do(_w, target) {
    const at = townsAtSea();
    if (!at?.stall) return false;
    at.stall(target.id.slice('trader:'.length));
    return true;
  },
});
