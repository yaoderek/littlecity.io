// Where a nation's fort stands, as the fights need it (CONTRACTS Stage 5a). Owner: Battle.
//
// The Nations owner builds the Red Sails' fort, harbour and ships in the world's generator and draws them
// (src/world/big/**, src/life/lights/nations/**). Until it is on the trunk, the fights are built against a
// stand-in placed here: on the Red Sails' band, the nearest real landmass to home, its coast facing home with
// open water before it. What the fights need of a fort (agreed in docs/lights/requests/battle.md and nations.md):
//
//   beacon     the dark beacon in the fort's middle (the soldier climbs it; "Relight")
//   gate       the palisade's gate, facing the landing beach (the squads fight to it; the flagship's balls open it)
//   beach      the landing beach below the gate (the boats put the squads ashore here)
//   anchorage  open water off the beach where the fleet lies for the landing
//   harbour    the mouth their longships come out of
//   palisade   its stakes (a ring round the beacon, the gate left open in it), and the garrison's posts on it
//
// `useFort(stage, site)` gives the real one (the shell, from the Nations owner's plan) and `fortOf(stage)` reads
// it; the stand-in is `standInFort(plan, height)`.

import type { NationId } from '@/empire/lights-api';
import { headingOf } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import type { WorldPlan } from '@/world/big/empire-world';
import { distanceToLand } from '@/world/big/finds';

export interface FortSite {
  nation: NationId;
  beacon: { x: number; z: number };
  /** The gate, and the way out of it (a heading, degrees: toward the beach). */
  gate: { x: number; z: number; heading: number };
  beach: { x: number; z: number };
  anchorage: { x: number; z: number };
  harbour: { x: number; z: number };
  /** The palisade's stakes (columns, every ~0.6), the gap at the gate left out. */
  palisade: { x: number; z: number }[];
  /** Where its defenders stand on the palisade, facing out (heading, degrees). */
  posts: { x: number; z: number; heading: number }[];
  /** From the Nations owner's plan (false: the stand-in). */
  real: boolean;
}

const sites = new WeakMap<LifeStage, FortSite[]>();
export function useFort(stage: LifeStage, list: FortSite[] | null): void {
  if (list) sites.set(stage, list);
  else sites.delete(stage);
}
export function fortOf(stage: LifeStage, nation: NationId = 'red-sails'): FortSite | null {
  return sites.get(stage)?.find((f) => f.nation === nation) ?? null;
}

/** The palisade's ring (columns), the gate's gap in it. */
export const RING = 4.6;

/**
 * The stand-in: on the nearest landmass of the Red Sails' band (not an islet), a coast column facing home
 * with open water off it and land inland for the fort. Null if the world has none (it always has, seeds 1–40).
 */
export function standInFort(plan: WorldPlan, height: Uint8Array, nation: NationId = 'red-sails'): FortSite | null {
  const size = plan.size;
  const H = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : (height[Math.floor(x) + Math.floor(z) * size] ?? 0));
  const dl = distanceToLand(height, size, 40);
  const D = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : (dl[Math.floor(x) + Math.floor(z) * size] ?? 0));
  const home = plan.lands[plan.landing.land]!;
  const lands = plan.lands.filter((l) => l.band === nation && !l.islet).sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z));
  for (const land of lands) {
    let best: { score: number; site: FortSite } | null = null;
    const [x0, z0, x1, z1] = land.box;
    for (let z = Math.max(2, z0); z < Math.min(size - 2, z1); z++)
      for (let x = Math.max(2, x0); x < Math.min(size - 2, x1); x++) {
        if (H(x, z) <= 0) continue;
        // A coast column: water beside it. Its outward way: toward the water round it.
        let nx = 0, nz = 0;
        for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (H(x + dx, z + dz) <= 0) [nx, nz] = [nx + dx, nz + dz];
        if (H(x + 1, z) > 0 && H(x - 1, z) > 0 && H(x, z + 1) > 0 && H(x, z - 1) > 0) continue;
        const l = Math.hypot(nx, nz);
        if (l < 4) continue;
        nx /= l;
        nz /= l;
        // Open water off it: the anchorage 7 out, clear by 4; the way out to 16 all water.
        let ok = true;
        for (let k = 2; k <= 16 && ok; k++) if (H(x + 0.5 + nx * k, z + 0.5 + nz * k) > 0) ok = false;
        if (!ok || D(x + 0.5 + nx * 7, z + 0.5 + nz * 7) < 4) continue;
        // Land inland for the gate and the fort: 12 columns of it, the ground rising no more than three levels.
        const h0 = H(x, z);
        for (let k = 1; k <= 13 && ok; k++) {
          const h = H(x + 0.5 - nx * k, z + 0.5 - nz * k);
          if (h <= 0 || h - h0 > 3) ok = false;
        }
        if (!ok) continue;
        // The ring round the beacon on land all round.
        const bx = x + 0.5 - nx * 9.5, bz = z + 0.5 - nz * 9.5;
        let land8 = 0;
        for (let a = 0; a < 16; a++) if (H(bx + Math.cos((a / 16) * Math.PI * 2) * RING, bz + Math.sin((a / 16) * Math.PI * 2) * RING) > 0) land8++;
        if (land8 < 15) continue;
        const toHome = Math.hypot(home.x - x, home.z - z);
        const facing = (nx * (home.x - x) + nz * (home.z - z)) / (toHome || 1);
        const score = facing * 30 - toHome * 0.1 + Math.min(10, D(x + 0.5 + nx * 7, z + 0.5 + nz * 7));
        if (best && best.score >= score) continue;
        best = { score, site: siteAt(x + 0.5, z + 0.5, nx, nz, H, D, nation) };
      }
    if (best) return best.site;
  }
  return null;
}

/** The fort laid out from a beach column and the way out to sea (nx, nz). */
function siteAt(x: number, z: number, nx: number, nz: number, H: (x: number, z: number) => number, D: (x: number, z: number) => number, nation: NationId): FortSite {
  const beacon = { x: x - nx * 9.5, z: z - nz * 9.5 };
  const gate = { x: beacon.x + nx * RING, z: beacon.z + nz * RING, heading: headingOf(nx, nz) };
  const palisade: FortSite['palisade'] = [];
  const posts: FortSite['posts'] = [];
  const out = Math.atan2(nz, nx);
  const n = Math.round((Math.PI * 2 * RING) / 0.6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // The gate's gap: a little over a column either side of the way out.
    const off = Math.atan2(Math.sin(a - out), Math.cos(a - out));
    if (Math.abs(off) * RING < 0.75) continue;
    const px = beacon.x + Math.cos(a) * RING, pz = beacon.z + Math.sin(a) * RING;
    if (H(px, pz) <= 0) continue;
    palisade.push({ x: px, z: pz });
  }
  // The posts: along the front of the palisade, either side of the gate, a little inside it.
  for (const off of [-0.25, 0.25, -0.5, 0.5, -0.8, 0.8, -1.1, 1.1]) {
    const a = out + off;
    posts.push({ x: beacon.x + Math.cos(a) * (RING - 0.5), z: beacon.z + Math.sin(a) * (RING - 0.5), heading: headingOf(Math.cos(a), Math.sin(a)) });
  }
  // Their harbour: the open water off the coast to one side of the beach (the side with more sea room).
  const tx = -nz, tz = nx;
  let harbour = { x: x + nx * 14, z: z + nz * 14 };
  let room = -1;
  for (const side of [1, -1]) {
    const hx = x + nx * 12 + tx * side * 10, hz = z + nz * 12 + tz * side * 10;
    const r = H(hx, hz) > 0 ? -1 : D(hx, hz);
    if (r > room) [room, harbour] = [r, { x: hx, z: hz }];
  }
  return { nation, beacon, gate, beach: { x, z }, anchorage: { x: x + nx * LAND_OFF, z: z + nz * LAND_OFF }, harbour, palisade, posts, real: false };
}

/** The fleet lies this far off the beach for the landing. */
const LAND_OFF = 8;
