// Wreckers' Rock's prepared scenes. WRITTEN into the save the scene starts from, never fought or paid for.
//
// `?empire=new&ready=wreckers-rock` (open it with `&at=dusk`): chapter 4 (from the trader's scene), 1 to 3 lit,
// 2,000 gold, the first boat fitted with her gun and lying FAR columns off number 4 on the side of home's fire,
// her bow to it, the helm taken. Their ship holds off the rock on her side of it (07b), out of its reach of her; the false light
// swings on the rocks. Sail in: within its reach it comes out and the duel is on.
//
// `?empire=new&ready=wreckers-rock-won`: the same, their ship beaten (struck, lying in the lee to be taken), the
// false light out and the huts empty, and the boat lying off the tower (`lieOff`): "Relight Wreckers' Rock · 1,200
// gold". Relit, their hoard comes down to her deck.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { SLOOP } from '@/life/lights/fighting/foes/sloop/sloop.rules';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { lieOff } from '../firstlight/firstlight.scene';
import { HOLDS, HOME, leeOf, N, SHIP } from './wreckers-rock.rules';

/** Columns off the tower she lies in the first scene (out of their ship's reach), and her gold. */
export const FAR = 20;
export const GOLD = 2000;

type Look = SceneKit['look'];

/** The save set up (lying off, her gun fitted), their ship laid in the lee: struck if `beaten`. Returned: the look, the tower and the lee. */
export function setUp(kit: SceneKit, beaten: boolean): { look: Look; tower: { x: number; z: number }; lee: { x: number; z: number } } | null {
  const look = lieOff(kit, { n: N, gold: GOLD, lit: [1, 2, 3] });
  const { st } = kit;
  const me = st.e.lighthouses().find((l) => l.n === N);
  if (!me) return null;
  const height = st.g.terrain.height;
  const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
  const lee = leeOf(me, st.fire, water, me.off) ?? { x: me.off.x + 0.5, z: me.off.z + 0.5 };
  // WRITTEN: their ship in the lee (the rules would lay it there on the first tick), and beaten if asked.
  const snap = st.e.snapshot() as { content: Record<string, unknown> };
  const heading = (headingOf(me.x + 0.5 - lee.x, me.z + 0.5 - lee.z) + 90) % 360;
  snap.content.sloop = {
    ships: { [SHIP]: { x: lee.x, z: lee.z, heading, home: { x: lee.x, z: lee.z, r: HOME }, taken: beaten ? SLOOP.hits : 0, struck: beaten, won: false, holds: HOLDS, woke: beaten } },
    waiting: {},
  };
  if (beaten) snap.content['wreckers-rock'] = { beaten: true };
  // Her long gun fitted (WRITTEN, not bought).
  snap.content.gun = { ...(snap.content.gun as object | undefined), fitted: true };
  st.e = st.fresh(snap as unknown as Record<string, unknown>);
  st.field.look(Math.floor(lee.x), Math.floor(lee.z));
  st.look();
  return { look, tower: { x: me.x + 0.5, z: me.z + 0.5 }, lee };
}

/**
 * Open water FAR columns off the tower (a little further if their ship's station lies that way: 07b, it lies on her
 * side), the nearest such to the way home's fire lies, out of its reach, her bow to the tower. Null: none.
 */
export function farOff(solid: Parameters<typeof hullFits>[0], tower: { x: number; z: number }, fire: { x: number; z: number }, lee: { x: number; z: number }): { x: number; z: number; heading: number } | null {
  const toward = Math.atan2(fire.z + 0.5 - tower.z, fire.x + 0.5 - tower.x);
  for (let k = 0; k <= 18; k++)
    for (const s of k === 0 ? [1] : [1, -1]) {
      const a = toward + s * k * (Math.PI / 18);
      for (const r of [FAR, FAR + 2, FAR + 4, FAR + 6, FAR - 2]) {
        const x = tower.x + Math.cos(a) * r, z = tower.z + Math.sin(a) * r;
        if (Math.hypot(x - lee.x, z - lee.z) <= HOLDS + 4) continue;
        const heading = headingOf(tower.x - x, tower.z - z);
        if (hullFits(solid, x, z, heading)) return { x, z, heading };
      }
    }
  return null;
}

export default defineScene({
  id: 'wreckers-rock',
  name: "Wreckers' Rock",
  sees: "The first boat with her gun fitted, 20 columns off Wreckers' Rock (number 4) at dusk with 2,000 gold, 1 to 3 lit, the helm taken. The wreckers' false light swings red on the rocks over two broken hulls, their huts lit behind; their sloop holds in the rock's lee. Sail in: within its reach it comes out to fight. Beat it, and the lighthouse is yours for 1,200 gold.",
  from: 'trader',
  make(kit) {
    const set = setUp(kit, false);
    if (!set) return kit.look;
    const { st, state } = kit;
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
    const at = farOff(solid, set.tower, st.fire, set.lee);
    if (!at) return set.look;
    st.field.look(Math.floor(at.x), Math.floor(at.z));
    st.look();
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    return { x: at.x, z: at.z, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
