// `?empire=new&ready=her-ironclad` (Sea 40): her ironclad at her quay. The Iron City hers (WRITTEN: its light lit), her
// shipyard whole with its iron works (./tiers.ts, by real edits), and in the water by it her ironclad with a galleon and
// a frigate of hers for its size; a bright late morning, gold and Blocks in hand.
//
// `ironYard` is this order's other yard scenes' (./iron-works.scene.ts, ./ironclad-building.scene.ts).

import { phaseAt, phaseOfPart } from '@/app/lights-ready';
import { defineScene, type SceneKit } from '@/app/ready/scene';
import type { ShipKind } from '@/empire/lights-api';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, siteLook, type TierSite } from './tiers';

export const IRON_LIGHT = 'wonder-iron-city';

type Save = { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: null }[]; nextShip: number; relit: { id: string; x: number; z: number }[] };

/** The Iron City hers: its light lit (WRITTEN). */
export function ironCityHers({ st }: SceneKit): void {
  const l = st.e.lighthouses().find((x) => x.id === IRON_LIGHT);
  if (!l) return;
  const s = st.e.snapshot() as unknown as Save;
  if (!s.relit.some((r) => r.id === IRON_LIGHT)) s.relit.push({ id: IRON_LIGHT, x: l.x, z: l.z });
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  st.look();
}

/** Seconds on to a bright late morning (WRITTEN: the hours between skipped, as an absence is). */
function toMorning({ st }: SceneKit): void {
  const morning = phaseOfPart('day') ?? 0, loop = 1 / ((phaseAt(1) - phaseAt(0) + 1) % 1);
  const skip = ((((morning - phaseAt(st.play)) % 1) + 1) % 1) * loop;
  st.play += skip;
  st.clock += skip * 1000;
  st.tick(1);
}

/**
 * Home with the Iron City hers and a shipyard of `tier` (5: whole but for its iron works, 6: with them), `fleet` launched
 * from it, `building` on its slip with `left` seconds to go. Her purse after: enough for an ironclad.
 */
export function ironYard(kit: SceneKit, tier: 5 | 6, fleet: readonly ShipKind[], building?: { kind: ShipKind; left: number }): TierSite {
  const { st, seed } = kit;
  tellSea(st);
  if (!st.e.boat.pier) herPier(st, seed);
  st.grant({ setGold: 40000, setBlocks: 400 });
  while (st.feedFire());
  ironCityHers(kit);
  const site = buildTier(st, tier);
  if (!site) throw new Error(`ironYard: no place by the fire for a shipyard of ${tier} tiers`);
  st.look();
  const yard = st.e.yards()[0]!;
  const put = (kind: ShipKind, startedAt: number): void => {
    const s = st.e.snapshot() as unknown as Save;
    s.ships.push({ id: s.nextShip++, kind, state: 'building', startedAt, yard: yard.key, route: null });
    st.e = st.fresh(s as unknown as Record<string, unknown>);
    st.look();
  };
  for (const kind of fleet) {
    put(kind, st.clock - (SHIPS[kind].minutes * 60 + 5) * 1000);
    st.tick(1);
  }
  toMorning(kit);
  // (On the page's clock, not the stage's: the save's clock is set to it as the page opens, and `startedAt` is not moved.)
  if (building) put(building.kind, Date.now() - (SHIPS[building.kind].minutes * 60 - building.left) * 1000);
  st.grant({ setGold: 84000, setBlocks: 1260 });
  st.look();
  return site;
}

export default defineScene({
  id: 'her-ironclad',
  name: 'Her ironclad at her quay',
  sees: 'By day at home: her shipyard with its iron works (two smoking stacks, a glowing forge, an iron crane), and in the water by it her own ironclad in blue and cream over iron, two funnels, two masts, beside a galleon and a frigate of hers. Click her for her card, or take her helm.',
  from: 'voyage',
  make(kit) {
    const at = siteLook(ironYard(kit, 6, ['ironclad', 'galleon', 'frigate']), 5);
    return { x: at.x, z: at.z, zoom: 1.7 };
  },
});
