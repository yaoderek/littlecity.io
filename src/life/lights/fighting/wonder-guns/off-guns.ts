// A guarded wonder's guns scene, laid the same way for each (World 05): by day, at the helm of her galleon off the
// wonder, her bow on one of its guns and within its reach (WGUN.reach), every other ship of hers astern. The mist is
// cleared round the wonder and its water lit, as every wonder's scene (../../wonders/world-tree.scene.ts). The
// Colossus's own (./colossus-guns.scene.ts) lies off its harbour mouth; the rest are laid here, off the gun nearest
// the open sea on the side toward home.
// WRITTEN: the galleon and at least two cogs (as the Colossus's guns scene writes them), no burnt hulk by her.

// eslint-disable-next-line no-restricted-imports -- a type only, as ../fleet/scenes.ts takes the Stage
import type { SceneKit } from '@/app/ready/scene';
import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { wonderOf } from '@/world/big/wonders';
import { inTheDay } from '../day';
import fleet from '../fleet/fleet.rules';
import { abreast, astern, atTheHelm, homePier } from '../fleet/scenes';
import { CLEARED } from '../../wonders/world-tree.scene';
import { WGUN } from './wonder-guns.rules';

type Ship = { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null };

/** Her cogs, how far off the gun she lies (columns: inside its reach, and her own long gun's, 12), and how far astern of her the rest lie (behind the helm's camera, so the gun is seen). */
export const OFF_GUNS = { cogs: 2, near: [10, 11.5, 9, 13, 14.5], astern: 16 } as const;

/** The wonder's guns on the chart: each cannon's column (middle) and level. */
export function gunsOf(id: string, box: readonly [number, number, number, number]): { x: number; y: number; z: number }[] {
  const w = wonderOf(id);
  if (!w) return [];
  return w.blocks.filter(([, b]) => b.kind === 'cannon').map(([c]) => ({ x: box[0] + keyX(c as CellKey) + 0.5, y: keyY(c as CellKey), z: box[1] + keyZ(c as CellKey) + 0.5 }));
}

/** Lays her fleet off the wonder's guns; the camera's look, or null if the wonder is not built or no spot is found. */
export function offGuns(kit: SceneKit, id: string): SceneKit['look'] | null {
  const { st, seed, state, look } = kit;
  const w = (st.g.plan.wonders ?? []).find((v) => v.id === id && v.built);
  if (!w) return null;
  const guns = gunsOf(id, w.box);
  if (!guns.length) return null;
  inTheDay(state);
  // WRITTEN: her galleon, and cogs to OFF_GUNS.cogs; no burnt hulk adrift by her for an hour of play.
  const s = st.e.snapshot() as Record<string, unknown> & { ships: Ship[]; nextShip?: number; content: Record<string, unknown>; played?: number };
  let n = Math.max(0, ...s.ships.map((x) => x.id));
  const yard = s.ships[0]?.yard ?? '';
  s.ships.push({ id: ++n, kind: 'galleon', state: 'idle', startedAt: 0, yard, route: null });
  for (let i = s.ships.filter((x) => x.kind === 'cog').length; i < OFF_GUNS.cogs; i++) s.ships.push({ id: ++n, kind: 'cog', state: 'idle', startedAt: 0, yard, route: null });
  s.nextShip = n + 1;
  s.content.hulk = { ...(s.content.hulk as object | undefined), at: null, taken: 0, timber: null, next: (s.played ?? 0) + 3600 };
  st.e = st.fresh(s);
  st.look();
  homePier(st, seed);
  st.field.look(w.x, w.z, CLEARED);
  st.e.addSeaLight({ id: `wonder:${id}`, x: w.x, z: w.z, reach: CLEARED });
  st.look();
  const f = contentOf(st.e, fleet);
  if (!f) return null;
  const galleon = f.ships().find((x): x is typeof x & { ship: number } => x.kind === 'galleon' && typeof x.ship === 'number');
  if (!galleon) return null;
  const others = f.ships().filter((x) => x.key !== galleon.key);
  // The guns nearest home first: she comes at the wonder from home's side.
  const fire = st.g.plan.landing.fire;
  const order = [...guns].sort((a, b) => Math.hypot(a.x - fire.x, a.z - fire.z) - Math.hypot(b.x - fire.x, b.z - fire.z));
  for (const g of order) {
    // Out from the wonder's middle through the gun, then round it either way.
    const out = Math.atan2(g.z - w.z, g.x - w.x);
    for (let k = 0; k <= 8; k++)
      for (const side of k === 0 ? [1] : [1, -1])
        for (const r of OFF_GUNS.near) {
          const a = out + side * k * (Math.PI / 12);
          const x = g.x + r * Math.cos(a), z = g.z + r * Math.sin(a);
          const heading = headingOf(g.x - x, g.z - z);
          const [me] = abreast(st, x, z, heading, 1, 0);
          if (!me || Math.hypot(me.x - g.x, me.z - g.z) > WGUN.reach - 2) continue;
          const spots = astern(st, me.x, me.z, heading, others.length, OFF_GUNS.astern, 7);
          atTheHelm(kit, me.x, me.z, heading);
          state.voyage = { craft: galleon.ship, ships: { [String(galleon.ship)]: { x: me.x, z: me.z, heading } } };
          const f2 = contentOf(st.e, fleet) ?? f;
          f2.lay(galleon.ship, me.x, me.z, heading);
          others.forEach((c, i) => spots[i] && f2.lay(c.ship, spots[i]!.x, spots[i]!.z, heading));
          const [dx, dz] = directionOf(heading);
          return { ...look, x: me.x + dx * 6, z: me.z + dz * 6, zoom: 2.6, on: 'boat' };
        }
  }
  return null;
}
