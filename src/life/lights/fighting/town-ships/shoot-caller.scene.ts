// `?empire=new&ready=shoot-caller` (2026-12-29, Derek: "this green ship was unshootable"): the listed `fleet` scene's town with a
// merchant's ship lying at its dock, and her first boat at the helm in gun's reach of it.
import { defineScene } from '@/app/ready/scene';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { fitted } from '@/life/lights/sea/scenes';
import { openOf } from '../fleet/scenes';

/** Where the merchant lies in that town (the harbour's own berth there), and how far off she lies. */
const AT = { x: 439, z: 320 }, OFF = [9, 8, 10, 7, 11] as const;

export default defineScene({
  id: 'shoot-caller',
  name: 'A merchant under her guns',
  sees: 'By day at the helm of her first boat off a dock, a visiting merchant’s ship alongside it. Two balls and a mast goes over the side; four and it sinks, planks floating and its crew swimming ashore.',
  from: 'fleet',
  make({ st, state, look }) {
    fitted(st);
    const open = openOf(st);
    for (const d of OFF) for (let a = 0; a < 360; a += 15) {
      const [dx, dz] = directionOf(a), x = AT.x + dx * d, z = AT.z + dz * d;
      if (![0, 0.3, 0.6].every((k) => open(x - dx * d * k, z - dz * d * k)) || !open(x + dx * 2, z + dz * 2)) continue;
      state.voyage = { x, z, heading: headingOf(-dx, -dz) };
      return { x: (x + AT.x) / 2, z: (z + AT.z) / 2, zoom: 2.4, on: 'boat' };
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
