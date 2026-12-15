// The Colossus's guns, by the rules: `?empire=new&ready=colossus-guns` (Slice 02, item 2). By day, at the helm of
// her galleon off the mouth of the Colossus's ring harbour, her bow on it, every other ship of hers astern; the gun towers
// of blocks either side of the mouth (./wonder-guns.rules.ts) within their reach of her, laying on her and firing.
// The mist is cleared round the wonder and its water lit, as every wonder's scene (../../wonders/world-tree.scene.ts).
// WRITTEN: the galleon and at least OFF.cogs cogs (as the Red Fort's scenes write them), no burnt hulk by her.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { inTheDay } from '../day';
import fleet from '../fleet/fleet.rules';
import { abreast, astern, atTheHelm, homePier } from '../fleet/scenes';
import { CLEARED } from '../../wonders/world-tree.scene';
import { WGUN } from './wonder-guns.rules';

type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };

/** Where she is sought from (columns north of the wonder's middle: its harbour mouth is on the north), her cogs, and how near the west tower she lies. */
export const OFF = { north: 15.5, cogs: 2, hers: 10.5 } as const;

function setUp(kit: SceneKit): SceneKit['look'] | null {
  const { st, seed, state, look } = kit;
  const w = (st.g.plan.wonders ?? []).find((v) => v.id === 'colossus' && v.built);
  if (!w) return null;
  inTheDay(state);
  // WRITTEN: her galleon, and cogs to OFF.cogs; no burnt hulk adrift by her for an hour of play.
  const s = st.e.snapshot() as Record<string, unknown> & { ships: Ship[]; nextShip?: number; content: Record<string, unknown>; played?: number };
  let id = Math.max(0, ...s.ships.map((x) => x.id));
  const yard = s.ships[0]?.yard ?? '';
  s.ships.push({ id: ++id, kind: 'galleon', state: 'idle', startedAt: 0, yard, route: null });
  for (let i = s.ships.filter((x) => x.kind === 'cog').length; i < OFF.cogs; i++) s.ships.push({ id: ++id, kind: 'cog', state: 'idle', startedAt: 0, yard, route: null });
  s.nextShip = id + 1;
  s.content.hulk = { ...(s.content.hulk as object | undefined), at: null, taken: 0, timber: null, next: (s.played ?? 0) + 3600 };
  st.e = st.fresh(s);
  st.look();
  homePier(st, seed);
  // The mist cleared round the wonder, its water lit.
  st.field.look(w.x, w.z, CLEARED);
  st.e.addSeaLight({ id: 'wonder:colossus', x: w.x, z: w.z, reach: CLEARED });
  st.look();
  const f = contentOf(st.e, fleet);
  if (!f) return null;
  const galleon = f.ships().find((x): x is typeof x & { ship: number } => x.kind === 'galleon' && typeof x.ship === 'number');
  if (!galleon) return null;
  // Every other ship of hers is out with her (her first boat too): each is laid astern of her, none left at home.
  const others = f.ships().filter((x) => x.key !== galleon.key);
  // Her bow on the mouth, within her long gun's reach (12) of the tower west of it, so her first shot can break it,
  // and within WGUN.reach of the tower east of it, so both fire on her: sought from off the mouth in towards it.
  const west = { x: w.x - 11, z: w.z - 5 }, east = { x: w.x + 11, z: w.z - 5 };
  const heading = headingOf(0, 1);
  for (let k = 0; k <= 12; k++)
    for (let j = 0; j <= 6; j++) {
      const [me] = abreast(st, w.x + 0.5 - j, w.z - OFF.north + k * 0.5, heading, 1, 0);
      if (!me || Math.hypot(me.x - west.x, me.z - west.z) > OFF.hers || Math.hypot(me.x - east.x, me.z - east.z) > WGUN.reach - 1) continue;
      const spots = astern(st, me.x, me.z, heading, others.length, 9, 7);
      atTheHelm(kit, me.x, me.z, heading);
      state.voyage = { craft: galleon.ship, ships: { [String(galleon.ship)]: { x: me.x, z: me.z, heading } } };
      const f2 = contentOf(st.e, fleet) ?? f;
      f2.lay(galleon.ship, me.x, me.z, heading);
      others.forEach((c, i) => spots[i] && f2.lay(c.ship, spots[i]!.x, spots[i]!.z, heading));
      return { ...look, x: me.x, z: me.z + 6, zoom: 2.6, on: 'boat' };
    }
  return null;
}

export default defineScene({
  id: 'colossus-guns',
  name: "The Colossus's guns",
  sees: "By day, at the helm of her galleon off the mouth of the Colossus's ring harbour, her bow on it, her other ships astern. Gun towers of stone stand either side of the mouth, a cannon on each; their rings close on her and they fire, each ball a blast by her ship. Fire on a tower: the blast breaks it, and a tower in rubble has lost its gun.",
  from: 'fleet',
  make: (kit) => setUp(kit) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
