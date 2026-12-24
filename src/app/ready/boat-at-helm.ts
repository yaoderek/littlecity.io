// The scene at the helm of one of the Boatyard's boats (Sea 43): a Boatyard at home, the boat out in open water by day.
import { defineScene } from '@/app/ready/scene';
import { BOATS, type BoatKind } from '@/empire/lights/sea/boats';
import { byDay } from '@/life/lights/ships/scenes/yard-kit';
import { seaSpot } from '@/life/lights/sea/scenes';
import { helmAt, layBoatyard, writtenBoats } from './boatyard-kit';

export function boatScene(kind: BoatKind, name: string, sees: string) {
  return defineScene({
    id: `boat-${kind}`,
    name,
    sees,
    from: 'voyage',
    make(kit) {
      const { st, seed, look } = kit;
      if (!layBoatyard(st, st.fire.x, st.fire.z, BOATS[kind].level)) return look;
      const [id] = writtenBoats(st, [kind]);
      const at = seaSpot(st, seed, 6, 'out', 26);
      if (id === undefined || !at) return look;
      helmAt(kit, id, at);
      return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
    },
    up: (lc) => {
      byDay(lc);
      lc.sea?.takeHelm();
    },
  });
}
