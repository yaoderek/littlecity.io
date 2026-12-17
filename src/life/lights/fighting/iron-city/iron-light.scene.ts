// `?empire=new&ready=iron-light` (World 13): the Iron City's inner ring silenced, its light hers to light. By day at the
// helm of her frigate with her upgraded fleet astern, inside the lagoon by the Iron Light's foot (the wonder's light,
// `wonder-iron-city`), lying along the lagoon with the city on her beam; the gate towers' and the inner ring's guns are rubble and the boom
// blown apart (WRITTEN: `breakIron`), the walls' squadron sunk (WRITTEN: laid with no ships), and she has the gold to
// light it (WRITTEN). The tag "Light it · … gold" stands at its foot: E lights it, the treasury floats out round her
// and her ships take the city's iron plate.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import fleet from '../fleet/fleet.rules';
import { astern } from '../fleet/scenes';
import ironFleet, { FLEET } from '../foes/iron-fleet/iron-fleet.rules';
import { breakIron, HER_FLEET, ironScene } from './iron-city.scene';

/** The light she lies by, and the gold she has. */
export const IRON_LIGHT = { id: 'wonder-iron-city', gold: 9000 } as const;

export default defineScene({
  id: 'iron-light',
  name: 'The Iron Light',
  sees: 'By day at the helm of her frigate inside the Iron City’s lagoon, her fleet astern, the inner ring’s bastions in rubble over her and the Iron Spire above: the tag “Light it · … gold” at the light’s foot. E lights it; the treasury floats out round her and her ships take the city’s iron plate.',
  from: 'launch',
  make(kit) {
    const { st } = kit;
    breakIron(kit, ['gate', 'inner'], true);
    st.grant({ setGold: IRON_LIGHT.gold });
    const foot = st.e.lighthouses().find((l) => l.id === IRON_LIGHT.id);
    const city = (st.g.plan.wonders ?? []).find((v) => v.id === 'iron-city' && v.built);
    if (!foot || !city) return kit.look;
    st.e.found(foot.id);
    const off = Math.hypot(foot.x + 0.5 - city.x, foot.z + 0.5 - city.z);
    const bearing = (Math.atan2(foot.z + 0.5 - city.z, foot.x + 0.5 - city.x) * 180) / Math.PI;
    const r = ironScene(kit, 'iron-light', HER_FLEET, off, bearing);
    if (!r) return kit.look;
    const f = contentOf(st.e, ironFleet);
    const walls = FLEET.squadrons[0]!;
    f?.lay('walls', { route: walls.route.map(([x, z]) => ({ x, z })), berth: { x: walls.berth[0], z: walls.berth[1] }, ships: [] });
    // Her ships moved in by the light's foot, inside the lagoon (the shared scene finds the nearest open sea, outside).
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
    const craft = (kit.state.voyage as { craft?: number } | undefined)?.craft;
    const mine = contentOf(st.e, fleet);
    for (let rr = 0; rr <= 4; rr += 0.5) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const x = foot.x + 0.5 + rr * Math.cos(a), z = foot.z + 0.5 + rr * Math.sin(a);
        // (World 13b) Lying along the lagoon, the city on her beam: the helm's eye stands astern of her in the lagoon's
        // own water. Bow on to the spire it stood beyond the outer wall, and the wall hid her and what floats out to her.
        const heading = headingOf(-(city.z - z), city.x - x);
        if (!hullFits(solid, x, z, heading) || typeof craft !== 'number') continue;
        st.field.look(Math.floor(x), Math.floor(z), 16);
        st.e.addSeaLight({ id: 'iron-light', x: Math.floor(x), z: Math.floor(z), reach: 16 });
        st.look();
        kit.state.voyage = { craft, ships: { [String(craft)]: { x, z, heading } } };
        mine?.lay(craft, x, z, heading);
        const others = (mine?.ships() ?? []).filter((o): o is typeof o & { ship: number } => typeof o.ship === 'number' && o.ship !== craft);
        const spots = astern(st, x, z, heading, others.length, 6, 5);
        others.forEach((o, i) => spots[i] && mine?.lay(o.ship, spots[i]!.x, spots[i]!.z, heading));
        return { x, z, zoom: 2.6, on: 'boat' };
      }
    }
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
