// The Red Fort stormed, by the rules: `?empire=new&ready=squads-fort` (order 09a; order 11: she leads; order 06d: at
// the real Red Fort, ../../lighthouses/red-fort/). At the helm of her first boat off the landing beach below the
// fort's gate, two cogs in her line: spears aboard each, ladders aboard one. Its garrison: 16 men behind a timber
// wall and its gate. E lands them on the beach and they storm it by themselves: two spears win four times in five
// (ground.sizing.test.ts), the ladders over the wall sooner. WRITTEN: their five longships sunk and the harbour open
// (the Red Fort's bag, as `red-fort-landing` writes it), so the storm is the scene's one fight.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import type { WorldNation } from '@/world/big/nations';
import { NATION, SHIPS, siteOf } from '../../lighthouses/red-fort/red-fort.rules';
import { litBefore } from '../../lighthouses/red-fort/red-fort.scene';
import fleet from '../fleet/fleet.rules';
import { atTheHelm, homePier, openOf } from '../fleet/scenes';
import { fitted } from '../../sea/scenes';
import { groundOf, writeSquads } from './scenes';

/** The fort's men in this scene; how far round the fort and the beach the mist is lifted (columns). */
export const SQUADS_FORT = { men: 16, seen: 12 } as const;

export default defineScene({
  id: 'squads-fort',
  name: 'Squads against the Red Fort',
  sees: "At the helm off the beach below the Red Fort's gate, their longships sunk, two cogs in her line: spears aboard each, ladders aboard one. Its 16 men stand behind a timber wall and the gate. E lands the squads on the beach and they storm the gate by themselves.",
  from: 'fleet',
  make(kit) {
    const { st, seed, look } = kit;
    const nation = (st.g.plan.nations ?? []).find((n) => n.id === NATION) as WorldNation | undefined;
    if (!nation) return look;
    const site = siteOf(nation);
    const cogs = (st.e.snapshot() as { ships: { id: number; kind: string }[] }).ships.filter((x) => x.kind === 'cog').slice(0, 2);
    if (cogs.length < 2) return look;
    // (Lighthouses 08b) By day, lights 1 to 5 lit, as the Red Fort's own scenes open.
    litBefore(kit);
    // WRITTEN: spears aboard each cog, ladders aboard the second; their five sunk, the harbour open (see the head).
    writeSquads(
      st,
      [
        { kind: 'spears', state: 'aboard', ship: cogs[0]!.id },
        { kind: 'spears', state: 'aboard', ship: cogs[1]!.id },
        { kind: 'ladders', state: 'aboard', ship: cogs[1]!.id },
      ],
      (s) => {
        const all = Array.from({ length: SHIPS }, (_, i) => i);
        (s.content as Record<string, unknown>)['red-fort'] = { site, sunk: all, laid: all, open: true, told: true, beaten: false };
      },
    );
    homePier(st, seed);
    // Her boat fitted out (oil, glass, grapnel), as at the Red Fort's harbour: her lamp carries her this far from home.
    fitted(st);
    // Explored: the fort, its beach and the water off it.
    const beach = { x: nation.landing.x + 0.5, z: nation.landing.z + 0.5 }, mouth = { x: nation.mouth.x + 0.5, z: nation.mouth.z + 0.5 };
    for (const p of [site.middle, site.gate, beach, mouth]) st.field.look(Math.round(p.x), Math.round(p.z), SQUADS_FORT.seen);
    st.look();
    // Her boat off the beach E lands on (the fleet's beach nearest the gate, as the land act finds it), on the open
    // water nearest it, her bow on it, so the beach is in reach of E; her two cogs on the open water nearest her
    // that lies further from the beach than she does (astern of her), three columns clear of her and each other.
    const landing = contentOf(st.e, fleet)?.beach(site.gate.x, site.gate.z);
    if (landing) [beach.x, beach.z] = [landing.x, landing.z];
    const open = openOf(st);
    const near = (x: number, z: number, r: number, ok: (q: { x: number; z: number }) => boolean) => {
      const out: { x: number; z: number; d: number }[] = [];
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const q = { x: Math.floor(x + dx) + 0.5, z: Math.floor(z + dz) + 0.5 };
          if (open(q.x, q.z) && ok(q)) out.push({ ...q, d: Math.hypot(q.x - x, q.z - z) });
        }
      }
      return out.sort((p, q) => p.d - q.d);
    };
    const me = near(beach.x, beach.z, SQUADS_FORT.seen, (q) => Math.hypot(q.x - beach.x, q.z - beach.z) >= 3)[0];
    if (!me) return look;
    const h = headingOf(beach.x - me.x, beach.z - me.z);
    atTheHelm(kit, me.x, me.z, h);
    const f = contentOf(st.e, fleet);
    if (!f) return look;
    const spots: { x: number; z: number }[] = [];
    const far = Math.hypot(me.x - beach.x, me.z - beach.z);
    for (const q of near(me.x, me.z, 10, (q) => Math.hypot(q.x - beach.x, q.z - beach.z) > far)) {
      if (spots.length < 2 && [me, ...spots].every((o) => Math.hypot(o.x - q.x, o.z - q.z) >= 3)) spots.push(q);
    }
    cogs.forEach((c, i) => spots[i] && f.lay(c.id, spots[i]!.x, spots[i]!.z, h));
    groundOf(st)?.lay('red-fort', site.middle, SQUADS_FORT.men, 'timber', site.gate);
    return { ...look, x: me.x, z: me.z, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
