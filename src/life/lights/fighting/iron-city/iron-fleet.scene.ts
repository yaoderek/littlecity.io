// `?empire=new&ready=iron-fleet` (World 13): an Iron Fleet squadron coming at her. By day, at the helm of her frigate
// with her upgraded fleet astern (./iron-city.scene.ts `ironScene`), in the open water west-north-west of the Iron City,
// the city behind them; the walls' squadron's first pair (an ironclad and a turret ship, funnels smoking; the second lies at its berth) laid FLEET.sight + 8
// columns off her bow and coming on. Their guns outrange hers: they open first.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { openOf } from '../fleet/scenes';
import ironFleet, { FLEET, type IronKind } from '../foes/iron-fleet/iron-fleet.rules';
import { HER_FLEET, ironScene } from './iron-city.scene';

/** How far off the city she lies, at what bearing; how far off her bow the squadron is laid. */
export const FLEET_SCENE = { off: 112, bearing: 205, ahead: FLEET.sight + 8 } as const;

export default defineScene({
  id: 'iron-fleet',
  name: 'An Iron Fleet squadron',
  sees: 'By day at the helm of her frigate, her upgraded fleet astern, west of the Iron City: an ironclad (an iron hull, an armoured battery, two smoking funnels) and a turret ship steaming at her in formation, the city’s towers behind them. Their guns outrange hers: close in under fire, or run.',
  from: 'launch',
  make(kit) {
    const r = ironScene(kit, 'iron-fleet', HER_FLEET, FLEET_SCENE.off, FLEET_SCENE.bearing, { fleet: true });
    if (!r) return kit.look;
    const { st } = kit;
    const f = contentOf(st.e, ironFleet);
    if (!f) return r.look;
    const open = openOf(st);
    const [fx, fz] = directionOf(r.her.heading);
    const c = { x: r.her.x + fx * FLEET_SCENE.ahead, z: r.her.z + fz * FLEET_SCENE.ahead };
    const back = (r.her.heading + 180) % 360;
    const [bx, bz] = directionOf(back);
    const walls = FLEET.squadrons[0]!;
    const ships: { kind: IronKind; across: number; along: number; waits?: boolean }[] = [
      { kind: 'ironclad', across: 0, along: 0 },
      { kind: 'turret', across: -7, along: -7 },
      // (Fighting 46) The second pair lies at the berth till the first is beaten.
      { kind: 'ironclad', across: 4, along: 0, waits: true },
      { kind: 'turret', across: -4, along: 0, waits: true },
    ];
    const laid = ships.map((sh) => {
      if (sh.waits) return { kind: sh.kind, x: walls.berth[0] + 0.5, z: walls.berth[1] + sh.across * 2 + 0.5, heading: 0, mode: 'mend' as const };
      let x = c.x + bx * sh.along - bz * sh.across, z = c.z + bz * sh.along + bx * sh.across;
      for (const k of [0, 2, -2, 4, -4, 6, -6]) {
        if (open(x + bx * k, z + bz * k)) {
          [x, z] = [Math.floor(x + bx * k) + 0.5, Math.floor(z + bz * k) + 0.5];
          break;
        }
      }
      return { kind: sh.kind, x, z, heading: back };
    });
    f.lay('walls', { route: walls.route.map(([x, z]) => ({ x, z })), berth: { x: walls.berth[0], z: walls.berth[1] }, ships: laid });
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
