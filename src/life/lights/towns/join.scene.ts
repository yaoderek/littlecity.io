// The join's prepared scene (Neighbours 05): `?empire=new&ready=join`. Chapter 4 (from the trader's scene), the
// first survivor town met, hailed and friendly, her apples given (her barrel on her pier), 1,000 gold, and the boat
// at the helm five columns off her pier, her bow toward it. Her pier wears "Ask <name> to join: 800 gold"; E pays:
// her banner comes down and your Flag's colours go up, her people cheer on her pier, her light is yours, and
// "<name> is yours" is said once. Then the build bar works inside her light.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE, type WorldTown } from '@/world/big/empire-world';
import { HAIL_OFF } from './hail.scene';

/** Her gold, and her standing (friendly: 50 and over). */
export const GOLD = 1000;
export const STANDING = 60;

type Snap = { gold: number; towns: Record<string, { met: boolean; standing: number }>; content: Record<string, unknown> };

/** The boat `off` columns out from a town's berth, her bow back toward it (the nearest way that fits); the camera's look. */
export function offBerth({ st, state, look }: SceneKit, town: WorldTown, off = HAIL_OFF): SceneKit['look'] {
  const atSea: number[] = [];
  for (const c of st.g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, atSea);
  const bx = town.berth.x + 0.5, bz = town.berth.z + 0.5;
  const out = Math.atan2(bz - town.z, bx - town.x);
  for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90]) {
    const a = out + (turn * Math.PI) / 180;
    const x = bx + Math.cos(a) * off, z = bz + Math.sin(a) * off;
    const heading = headingOf(bx - x, bz - z);
    if (!hullFits(solid, x, z, heading)) continue;
    state.voyage = { x, z, heading };
    return { x: (x + bx) / 2, z: (z + bz) / 2, zoom: 2.4, on: 'boat' };
  }
  return look;
}

/** WRITTEN: a town met, hailed, at `standing`, her wants `met` given. */
export function metTown(snap: Snap, id: string, standing: number, met: readonly string[]): void {
  snap.towns[id] = { ...snap.towns[id]!, met: true, standing };
  const bag = (snap.content['@neighbours'] ??= { towns: {}, hold: null, joins: 0 }) as { towns: Record<string, unknown> };
  bag.towns = { ...(bag.towns ?? {}), [id]: { hailed: true, met: [...met], loads: 0, quiet: null } };
}

export default defineScene({
  id: 'join',
  name: 'A town asked to join',
  sees: 'Chapter 4 at the helm, five columns off the first survivor town’s pier with 1,000 gold; she is friendly, her apples given, and her pier wears "Ask <name> to join: 800 gold". E: her banner down and your Flag’s colours up, her people cheering on her pier, "<name> is yours"; then build inside her light.',
  from: 'trader',
  make(kit) {
    const { st, look } = kit;
    const town = st.g.plan.towns?.[0];
    if (!town) return look;
    const snap = st.e.snapshot() as Snap;
    snap.gold = GOLD;
    metTown(snap, town.id, STANDING, ['apples']);
    st.e = st.fresh(snap as unknown as Record<string, unknown>);
    st.look();
    return offBerth(kit, town);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
