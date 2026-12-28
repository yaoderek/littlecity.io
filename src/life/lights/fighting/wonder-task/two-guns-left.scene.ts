// `?empire=new&ready=two-guns-left` (Wonders 02): the Star Fortress with all its guns down but the two nearest her: the row
// counts them, each wears its arrow, and the last one down lights it.
import { defineScene } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { slotBox, slotOf } from '@/world/big/chart';
import { packRuin } from '@/world/damage';
import { gunsOf, offGuns } from '../wonder-guns/off-guns';

const LEFT = 2;

export default defineScene({
  id: 'two-guns-left',
  name: 'The Star Fortress, two guns left',
  sees: 'At the helm of her galleon off the Star Fortress by day, two of its guns still standing, each under a gold arrow; the Missions’ first row counts them, with what the fortress gives. Shoot both: “conquered”, then its light comes on by itself.',
  from: 'fleet',
  make(kit) {
    const look = offGuns(kit, 'star-fortress'), v = kit.state.voyage as { ships?: Record<string, { x: number; z: number }> } | undefined, her = Object.values(v?.ships ?? {})[0];
    if (!look || !her) return look ?? kit.look;
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    const rubble = packRuin({ stage: 3, cause: 'blast' });
    const guns = gunsOf('star-fortress', slotBox(slotOf('star-fortress')!)).sort((a, b) => Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z));
    for (const g of guns.slice(LEFT)) for (const y of [g.y, g.y - 1]) kit.st.b.edit({ type: 'setRuin', cell: key(Math.floor(g.x), y, Math.floor(g.z)), ruin: rubble });
    kit.st.look();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
