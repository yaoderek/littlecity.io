// The Shop's new things tried at the helm (Sea 43): what the scenes `shop-new`, `shop-aid` and `shop-hull` share. WRITTEN: her
// galleon, the gold, a Grey Court patrol ahead (its first ship beaten down) and a ship of theirs sunk off her bow.

import { defineScene } from './scene';
import { contentOf } from '@/empire/lights/shared/content';
import { COUNTED, GEAR, GEAR_IDS, LOOKS, type GearId, type NewGear } from '@/empire/lights/sea/gear';
import { directionOf } from '@/empire/voyage/sailing';
import { helmScene, layPatrol } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { seaSpot } from '@/life/lights/sea/scenes';
import shop from '@/life/lights/sea/shop/shop.rules';
import belt from '@/life/lights/sea/shop/belt/belt.rules';

const NEW: readonly NewGear[] = ['oars', 'kitesail', 'anchor', 'keel', 'bell', 'ram', 'mines', 'grapnel', 'smoke', 'decoy', 'maiden', 'rocket'];

type Laid = Parameters<typeof layPatrol>[2];

export function shopScene(o: { id: string; name: string; sees: string; on: readonly GearId[]; look: { dye: number; lanterns: boolean }; ahead?: number; foes?: Laid | ((heading: number) => Laid) }) {
  return defineScene({
    id: o.id,
    name: o.name,
    sees: o.sees,
    from: 'launch',
    make(kit) {
      const at = seaSpot(kit.st, kit.seed, 20, 'out', 26);
      if (!at) return kit.look;
      const [fx, fz] = directionOf(at.heading);
      const r = helmScene(kit, o.id, ['galleon', 'cog'], at, { x: at.x + fx * 20, z: at.z + fz * 20 }, { hull: 2, guns: 2, sails: 2 });
      if (!r) return kit.look;
      const { st } = kit;
      const her = ((st.e.snapshot() as { ships?: { id: number }[] }).ships ?? [])[0]?.id;
      if (her === undefined) return kit.look;
      const some = GEAR_IDS.filter((id) => !COUNTED.includes(id) && id !== 'mortar');
      st.grant({ gold: 2500 + some.reduce((n, id) => n + GEAR[id].unlock + GEAR[id].price, 0) });
      const sh = contentOf(st.e, shop);
      if (!sh) return kit.look;
      for (const id of some) if (!sh.open(id)) sh.unlock(id);
      for (const id of o.on) sh.buy(id, her);
      for (const id of NEW) if (!o.on.includes(id) && !LOOKS.includes(id)) sh.buy(id);
      sh.wear(her, { dye: o.look.dye, lanterns: o.look.lanterns });
      const foes = o.foes ?? [
        { kind: 'frigate', across: 3.5, along: 4, taken: 58 },
        { kind: 'frigate', across: -4, along: -4 },
      ];
      layPatrol(kit, r.her, typeof foes === 'function' ? foes(r.her.heading) : foes, o.ahead ?? 18);
      contentOf(st.e, belt)?.sunk(r.her.x + fx * 4 - fz * 1.5, r.her.z + fz * 4 + fx * 1.5, 120);
      st.look();
      return r.look;
    },
    up: (lc) => void lc.sea?.takeHelm(),
  });
}
