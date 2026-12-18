// Prepared scenes of Stage 5a's nations (docs/lights/HOW-TO-WORK.md, "Prepared scenes"). Owner: Nations.
//
//   redsails  chapter 6 from the ships' chapter 5 town: the player's cog has sailed out to the Red Sails' coast (her
//             way explored, as a ship's track is), they have noticed her; the settlers' boat lies off their beach;
//             by day. The camera on the fort and its harbour: the palisade, lookouts on the walk, the dark beacon,
//             longships at the piers, crews at work, watchfires on the outposts
//   noticed   the same, but they have not noticed her yet (her way out passed their coast before chapter 6 began);
//             ten seconds in (src/life/lights/nations/start.ts FIRST_LOOK) they do: their horn across the water,
//             their watchfires flaring (over the cloud too), the harbour's sails shaken out and taken in
//   assault   as redsails, played on (the game touched as a player touches it) to four seconds before their first
//             assault: their longships cast off one after another, row out of the harbour and set their sails for
//             the town; thirty seconds in the view goes up to the map, their sail on it under way
//
// Reached from src/app/lights-ready.ts (one marked line in SCENES and one in readyScene). Made the honest way where a
// call can make it: the Stage's real edits (the ships' chapter 5 town), the rules' `notice`, `touched` and `tick`.
// WRITTEN (named where written): chapter 6 (chapter 5's goal of eighty people is an hour's play); the ground the cog
// explored on her way out (the light field's `look` along her way, as the Ships owner's sweep does); where the boat
// lies (`state.voyage`, the Voyage owner's own save of her place).

import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { skyAt } from '@/empire/lights/sky';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf, sweep } from '@/empire/voyage/voyage';
import { SHIP_SIGHT } from '@/life/lights/ships/start';
import type { WorldNation } from '@/world/big/nations';
import { traderWay } from '@/world/big/towns';
import { keyX, keyY, keyZ } from '@/core/grid';
import type { Ready, Scene, Stage } from '../lights-ready';
import { chapter5 } from './ships';

export type NationSceneId = 'redsails' | 'noticed' | 'assault';

export const NATION_SCENES: readonly (Scene & { id: NationSceneId })[] = [
  { id: 'redsails', name: 'The Red Sails’ coast', sees: 'Chapter 6, by day: the boat lying off the Red Sails’ fort: its palisade and lookouts, the dark great beacon, longships at the piers with their crews at work, watchfires on the islets.' },
  { id: 'noticed', name: 'Noticed', sees: 'The same coast, not yet noticed; ten seconds in, their horn across the water, their watchfires flare and the sails in the harbour are shaken out.' },
  { id: 'assault', name: 'Red sails leaving', sees: 'Their first assault: within five seconds the longships cast off one after another and sail out for your town; thirty seconds in, the map with their sail under way.' },
];

/** What the page does once up, `at` seconds in: the camera eased to a place and zoom. */
export interface After {
  at: number;
  camera: { x: number; z: number; zoom: number };
}

/** Chapter 6 from the ships' chapter 5 town. WRITTEN: the chapter (the rules' snapshot, made again). */
function chapter6(st: Stage): void {
  chapter5(st);
  const s = st.e.snapshot() as Record<string, unknown>;
  s.chapter = 6;
  st.e = st.fresh(s);
  st.look();
}

/** The cog's way out from the home cove to their harbour's mouth (columns), or null. */
function wayOut(st: Stage, n: WorldNation): number[] | null {
  const size = st.g.plan.size;
  const atSea = new Set<number>();
  for (const c of st.b.world.blocks.keys()) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * size);
  const start = st.g.plan.seaway[0]!;
  const way = traderWay(st.g.terrain.height, size, atSea, start.x + start.z * size, n.mouth.x + n.mouth.z * size);
  return way;
}

/** WRITTEN: the ground her track explored (SHIP_SIGHT either side), along `cols`, as far as `until` says. */
function exploreAlong(st: Stage, cols: readonly number[], until: (x: number, z: number) => boolean = () => true): { x: number; z: number } | null {
  const size = st.g.plan.size;
  let last: { x: number; z: number } | null = null;
  for (const c of cols) {
    const p = { x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 };
    if (!until(p.x, p.z)) break;
    sweep(st.field, last, p, SHIP_SIGHT);
    last = p;
  }
  return last;
}

/** Where the boat lies: open water her hull fits, nearest `aim` within `most` columns of it. */
function lieAt(st: Stage, aim: { x: number; z: number }, most = 10): { x: number; z: number; heading: number } | null {
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  let best: { x: number; z: number; heading: number; d: number } | null = null;
  for (let r = 0; r <= most; r += 0.5)
    for (let k = 0; k < (r === 0 ? 1 : 24); k++) {
      const a = (k / 24) * Math.PI * 2;
      const x = aim.x + Math.cos(a) * r, z = aim.z + Math.sin(a) * r;
      for (let h = 0; h < 360; h += 30) {
        if (!hullFits(solid, x, z, h)) continue;
        if (!best || r < best.d) best = { x, z, heading: h, d: r };
      }
      if (best) return { x: best.x, z: best.z, heading: best.heading };
    }
  return null;
}

/** Plays on (touched as a player touches it) until the sky is well into a day. */
function toDay(st: Stage): void {
  for (let i = 0; i < 4 * 600; i++) {
    const k = skyAt(st.play);
    if (k.part === 'day' && k.progress > 0.15 && k.progress < 0.5) break;
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
  }
}

/** Makes a nations' scene on the Stage; answers the camera and what the page does once up. */
export function nationScene(id: NationSceneId, st: Stage, state: Record<string, unknown>): { look: Ready['look']; after: After[] } {
  chapter6(st);
  const n = st.g.plan.nations?.[0];
  const fire = { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  if (!n) return { look: { ...fire, zoom: 2 }, after: [] };
  const way = wayOut(st, n) ?? [];
  const cx = n.x + 0.5, cz = n.z + 0.5;
  // Off their beach, a little out: the fort and the harbour both in view from her.
  const off = { x: n.landing.x + 0.5 + (n.landing.x - n.beach.x) * 6, z: n.landing.z + 0.5 + (n.landing.z - n.beach.z) * 6 };
  const harbour = n.piers[0] ? { x: n.piers[0].x + 0.5 + n.piers[0].dx * 2, z: n.piers[0].z + 0.5 + n.piers[0].dz * 2 } : { x: cx, z: cz };

  // Her way out explored, and their coast round the fort, the harbour and the outposts.
  exploreAlong(st, way);
  // (World 15: and each berth, which her way out no longer always passes now the near sea lies in the chart's middle.)
  for (const p of [{ x: cx, z: cz, r: 16 }, { ...harbour, r: 12 }, ...n.outposts.map((o) => ({ x: o.x + 0.5, z: o.z + 0.5, r: 7 })), ...n.berths.map((b) => ({ x: b.x, z: b.z, r: 4 }))]) st.field.look(p.x, p.z, p.r);
  st.look();
  const boat = lieAt(st, off, 10);
  if (boat) state.voyage = boat;
  if (id === 'redsails' || id === 'noticed') {
    // redsails: they saw her come (the rules' notice: no moment when the page opens) a little before. noticed: not yet
    // (her way out passed their coast in chapter 5): ten seconds after the page opens they notice her (FIRST_LOOK).
    if (id === 'redsails') st.e.notice(n.id);
    toDay(st);
    const look = { x: (cx * 2 + harbour.x) / 3, z: (cz * 2 + harbour.z) / 3, zoom: 1.9 };
    return { look, after: [] };
  }
  // assault: noticed so that their first assault sets out four seconds after the page opens, by day.
  for (let i = 0; i < 4 * 480; i++) {
    const k = skyAt(st.play + 1496);
    if (k.part === 'day' && k.progress > 0.2 && k.progress < 0.45) break;
    st.tick(0.25);
  }
  st.e.notice(n.id);
  for (let i = 0; i < 4 * 1600; i++) {
    const d = st.e.assaultDue;
    if (d !== null && d <= 4) break;
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
  }
  st.e.touched(st.play);
  st.look();
  const map = { x: (cx + fire.x) / 2, z: (cz + fire.z) / 2, zoom: 0.33 };
  return { look: { ...harbour, zoom: 2.1 }, after: [{ at: 30, camera: map }] };
}
