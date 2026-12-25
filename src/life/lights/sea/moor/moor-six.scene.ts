// `?empire=new&ready=moor-six` (Sea 47; Derek, 2026-12-25: "being able to dock multiple ships at one point would be nice").
// By day at Haverstock: five ships of hers, mixed sizes, moored at the one pier, and she is at the helm of the sixth
// off it. E: she sails in to the room that is left; none of the five moves.

import { defineScene } from '@/app/ready/scene';
import { inTheDay } from '@/life/lights/fighting/day';
import { haverstock, sixAt } from './moor-kit';

export default defineScene({
  id: 'moor-six',
  name: 'Mooring: six ships at Haverstock',
  sees: 'By day: a cog, a galleon, a skiff, a frigate and another cog lying at Haverstock’s one pier, her sixth ship at the helm off it with "Moor" on the water. E: she sails in beside them; none of the five moves.',
  from: 'fleet',
  make(kit) {
    inTheDay(kit.state);
    const t = haverstock(kit.st);
    return t ? sixAt(kit, t.berth.x + 0.5, t.berth.z + 0.5) : kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
