// `?empire=new&ready=fittings` (Fighting 23 §5): her ships fitted for how they sail and last, side by side at sea by
// day, seen from the builder's view: a bare frigate (hers at the helm), a frigate with copper sheathing, iron plating
// and topsails, and a galleon with a big rudder, pumps, swivel guns and a spyglass. Right-click one for her card: its
// bars say what the fittings do ("+15%").

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR, type GearId } from '@/empire/lights/sea/gear';
import { directionOf } from '@/empire/voyage/sailing';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { seaSpot } from '../scenes';
import shop from './shop.rules';

/** What each ship carries (her fleet's order: the first at her helm, bare). */
export const FITTED: readonly (readonly GearId[])[] = [[], ['copper', 'plating', 'topsails'], ['rudder', 'pumps', 'swivel', 'spyglass']];

export default defineScene({
  id: 'fittings',
  name: 'Her ships fitted',
  sees: 'By day at sea, three ships of hers side by side: a bare frigate; a frigate with copper sheathing at her waterline, iron plates riveted along her sides and a topsail over her own; a galleon with a big rudder on her stern, pumps and a spyglass on her deck and a swivel gun on her rail. Right-click one for her card: her bars say what each fitting does.',
  from: 'launch',
  make(kit) {
    const at = seaSpot(kit.st, kit.seed, 20, 'out', 14);
    if (!at) return kit.look;
    const [fx, fz] = directionOf(at.heading);
    const r = helmScene(kit, 'fittings', ['frigate', 'frigate', 'galleon'], at, { x: at.x + fx * 20, z: at.z + fz * 20 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    const { st } = kit;
    const ids = ((st.e.snapshot() as { ships?: { id: number }[] }).ships ?? []).map((s) => s.id);
    let gold = 0;
    for (const list of FITTED) for (const id of list) gold += GEAR[id].unlock + GEAR[id].price;
    st.grant({ gold });
    const sh = contentOf(st.e, shop);
    FITTED.forEach((list, i) => {
      const ship = ids[i];
      if (ship === undefined) return;
      for (const id of list) {
        if (!sh?.open(id)) sh?.unlock(id);
        sh?.buy(id, ship);
      }
    });
    st.look();
    return { ...r.look, zoom: 1.6, on: undefined };
  },
});
