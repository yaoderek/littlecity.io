// What stands in an Empire region before the player touches it (design 8.1, 6.1 "natural"). Owner:
// Voyage. Each bounty's look must read from the sea at a glance, so each fills a third or more of
// what the eye sees of its island:
//
//   home     the ordinary starting trees, and a natural pier of three docks off a beach
//   island   the ordinary starting trees
//   snow     the ordinary starting trees (the view holds it at winter)
//   forest   woods over two thirds of the land: trees in drifts, a clearing at the landing
//   plain    wild wheat over a third or more of the flat ground, in broad strips, and a few trees
//   shoals   a few trees on the grass; the reef and the sand are the land's (land.ts)
//   marble   white marble crags along the cliff tops and outcrops on the heights
//   ruins    a ruined temple on the best flat ground and broken walls round it, at damage stage 3
//   port     a grown harbour town (src/townmaker)
//   nest     a palisade round a camp of dark longhouses, with a watchtower, on the low ground by a beach
//   skerry   nothing
//
// Every piece is placed with the world's own edits, each checked by canApply, so the world is one
// the game could have made. Pure and seeded. (Here rather than in src/terrain/empire because a port's
// town comes from src/townmaker, a later layer than terrain.)

import { columnIndex, inColumnBounds, key, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand, randInt } from '@/core/rand';
import { MAT, type Edit, type Terrain, type World } from '@/core/world';
import type { Bounty } from '../api';
import { planTown } from '@/townmaker/index';
import { packRuin } from '@/world/damage';
import { applyEdit, applyEdits, emptyWorld } from '@/world/world';
import { inChannel } from '@/terrain/empire/land';
import { D4, distanceFrom, fbm, hAt, N } from '@/terrain/noise';
import { initialWorld } from '@/terrain/terrain';

const xOf = (i: number): number => i % SIZE_X;
const zOf = (i: number): number => (i / SIZE_X) | 0;

/** The starting world of a region with this bounty, on its land. `home` is the empire's first island. */
export function bountyWorld(bounty: Bounty, seed: number, t: Terrain, home = false): World {
  if (bounty === 'skerry') return emptyWorld(seed, 2);
  if (home) return withPier(initialWorld(seed, t, 2), t, seed);
  switch (bounty) {
    case 'forest':
      return forest(seed, t);
    case 'plain':
      return plain(seed, t);
    case 'marble':
      return marble(seed, t);
    case 'ruins':
      return ruins(seed, t);
    case 'port':
      return port(seed, t);
    case 'nest':
      return nest(seed, t);
    default:
      return initialWorld(seed, t, 2);
  }
}

// ─────────────────────────────────────────────────────────────── helpers ──

/** Applies what fits, in order. */
function put(w: World, t: Terrain, edits: readonly Edit[]): World {
  return applyEdits(w, t, edits).world;
}

function tree(t: Terrain, i: number): Edit {
  return { type: 'placeBlock', cell: key(xOf(i), t.height[i]!, zOf(i)), kind: 'tree', color: 'auto', from: null };
}

/** Columns of land within `r` steps of a landing beach: kept clear so a boat's crew has somewhere to step ashore. */
function landingClear(t: Terrain, r: number): Uint8Array {
  const out = new Uint8Array(N);
  const pier = pierSite(t, 0);
  if (!pier) return out;
  const d = distanceFrom((i) => i === pier.beach);
  for (let i = 0; i < N; i++) if (d[i]! >= 0 && d[i]! <= r) out[i] = 1;
  return out;
}

// ────────────────────────────────────────────────────────────── the pier ──

/**
 * A beach column with three water columns straight out from it, clear of the channel, the pier's
 * sides open water. Best: a sand beach at level 1 whose pier points away from the island's middle.
 */
function pierSite(t: Terrain, seed: number): { beach: number; dx: number; dz: number } | null {
  const h = t.height;
  let mx = 0, mz = 0, n = 0;
  for (let i = 0; i < N; i++) {
    if (!h[i]) continue;
    mx += xOf(i);
    mz += zOf(i);
    n++;
  }
  mx /= Math.max(1, n);
  mz /= Math.max(1, n);
  let best: { beach: number; dx: number; dz: number } | null = null;
  let bestScore = -Infinity;
  for (let i = 0; i < N; i++) {
    if (h[i] !== 1) continue;
    const x = xOf(i), z = zOf(i);
    for (const [dx, dz] of D4) {
      let ok = true;
      for (let k = 1; k <= 3 && ok; k++) {
        const px = x + dx * k, pz = z + dz * k;
        if (!inColumnBounds(px, pz) || inChannel(px, pz) || hAt(h, px, pz) !== 0) ok = false;
        // Open water either side of the pier, so it stands out from the shore.
        if (hAt(h, px - dz, pz + dx) !== 0 || hAt(h, px + dz, pz - dx) !== 0) ok = false;
      }
      // One more column of water beyond its head, for a boat to lie at.
      if (!ok || hAt(h, x + dx * 4, z + dz * 4) !== 0 || inChannel(x + dx * 4, z + dz * 4)) continue;
      const out = (x - mx) * dx + (z - mz) * dz;
      const score = (t.material[i] === MAT.sand ? 4 : 0) + out / 8 + rand(seed, 'pier', i, dx, dz) * 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = { beach: i, dx, dz };
      }
    }
  }
  return best;
}

/** Home's natural pier: three docks straight out from a beach (design 6.4, Landing). */
function withPier(w: World, t: Terrain, seed: number): World {
  const site = pierSite(t, seed);
  if (!site) return w;
  const x = xOf(site.beach), z = zOf(site.beach);
  // A tree standing where the pier meets the land would block the landing: it goes.
  for (let k = 0; k <= 1; k++) {
    const i = columnIndex(x - site.dx * k, z - site.dz * k);
    const cell = key(xOf(i), t.height[i]!, zOf(i));
    if (w.blocks.get(cell)?.kind === 'tree') w = applyEdit(w, t, { type: 'eraseBlock', cell });
  }
  const docks: Edit[] = [];
  for (let k = 1; k <= 3; k++) docks.push({ type: 'placeBlock', cell: key(x + site.dx * k, 0, z + site.dz * k), kind: 'dock', color: 'auto', from: null });
  return put(w, t, docks);
}

/** Where a home's pier is, for the session's landing cog: its head (the third dock) and which way it points. */
export function pierOf(t: Terrain): { head: [number, number]; dx: number; dz: number } | null {
  const site = pierSite(t, t.seed);
  if (!site) return null;
  return { head: [xOf(site.beach) + site.dx * 3, zOf(site.beach) + site.dz * 3], dx: site.dx, dz: site.dz };
}

// ──────────────────────────────────────────────────────────────── forest ──

function forest(seed: number, t: Terrain): World {
  const clear = landingClear(t, 3);
  const edits: Edit[] = [];
  for (let i = 0; i < N; i++) {
    if (!t.height[i] || t.material[i] !== MAT.grass || clear[i]) continue;
    const x = xOf(i), z = zOf(i);
    // Woods where a slow noise is high (about four fifths of the grass), dense inside, thinning at the edge.
    const wood = fbm(seed, 'woods', x, z, 9);
    if (wood < 0.3) continue;
    const density = wood > 0.42 ? 0.78 : 0.45;
    if (rand(seed, 'tree', i) < density) edits.push(tree(t, i));
  }
  // Sand dunes carry a few pines (trees) too, so the wood comes down to the shore.
  for (let i = 0; i < N; i++) {
    if (t.height[i] !== 1 || t.material[i] !== MAT.sand || clear[i]) continue;
    if (rand(seed, 'dune', i) < 0.18) edits.push(tree(t, i));
  }
  return put(emptyWorld(seed, 2), t, edits);
}

// ───────────────────────────────────────────────────────────────── plain ──

function plain(seed: number, t: Terrain): World {
  const clear = landingClear(t, 3);
  const edits: Edit[] = [];
  // Wild wheat in broad strips: a slow noise, banded, over the flat grass.
  const angle = rand(seed, 'strips') * Math.PI;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  for (let i = 0; i < N; i++) {
    if (!t.height[i] || t.material[i] !== MAT.grass || clear[i]) continue;
    const x = xOf(i), z = zOf(i);
    const band = Math.floor((x * ca + z * sa) / 3.5);
    if (fbm(seed, 'wheat', x, z, 8) + (rand(seed, 'band', band) - 0.5) * 0.35 < 0.4) continue;
    edits.push({ type: 'placeFloor', cell: key(x, t.height[i]!, z), floor: 'field' });
  }
  let w = put(emptyWorld(seed, 2), t, edits);
  // A few lone trees in the hedgerows between the strips.
  const trees: Edit[] = [];
  for (let i = 0; i < N; i++) {
    if (!t.height[i] || t.material[i] !== MAT.grass || clear[i]) continue;
    if (w.floors.has(key(xOf(i), t.height[i]!, zOf(i)))) continue;
    if (rand(seed, 'hedge', i) < 0.06) trees.push(tree(t, i));
  }
  w = put(w, t, trees);
  return w;
}

// ──────────────────────────────────────────────────────────────── marble ──

function marble(seed: number, t: Terrain): World {
  const h = t.height;
  const edits: Edit[] = [];
  for (let i = 0; i < N; i++) {
    if (h[i]! < 2) continue;
    const x = xOf(i), z = zOf(i);
    let drop = 0;
    for (const [dx, dz] of D4) drop = Math.max(drop, h[i]! - hAt(h, x + dx, z + dz));
    // Crags on the cliff tops; outcrops scattered on rock.
    const rim = drop >= 2;
    const p = rim ? 0.75 : t.material[i] === MAT.rock ? 0.3 : 0;
    if (rand(seed, 'crag', i) >= p) continue;
    const tall = rim ? randInt(1, 3, seed, 'cragH', i) : 1;
    for (let k = 0; k < tall; k++) edits.push({ type: 'placeBlock', cell: key(x, h[i]! + k, z), kind: 'marble', color: 0, from: k ? key(x, h[i]! + k - 1, z) : null });
  }
  return put(initialWorld(seed, t, 2), t, edits);
}

// ───────────────────────────────────────────────────────────────── ruins ──

/** The flat w × d rectangle of land nearest the island's middle, at one level, or null. */
function flatSite(t: Terrain, w: number, d: number, avoid?: Uint8Array): { x: number; z: number; h: number } | null {
  const h = t.height;
  let mx = 0, mz = 0, n = 0;
  for (let i = 0; i < N; i++) {
    if (!h[i]) continue;
    mx += xOf(i);
    mz += zOf(i);
    n++;
  }
  mx /= Math.max(1, n);
  mz /= Math.max(1, n);
  let best: { x: number; z: number; h: number } | null = null;
  let bestD = Infinity;
  for (let z = 0; z + d <= SIZE_Z; z++) {
    for (let x = 0; x + w <= SIZE_X; x++) {
      const lv = h[columnIndex(x, z)]!;
      if (lv < 1) continue;
      let ok = true;
      for (let dz = 0; dz < d && ok; dz++) {
        for (let dx = 0; dx < w && ok; dx++) {
          const i = columnIndex(x + dx, z + dz);
          if (h[i] !== lv || avoid?.[i]) ok = false;
        }
      }
      if (!ok) continue;
      const dist = Math.hypot(x + w / 2 - mx, z + d / 2 - mz);
      if (dist < bestD) {
        bestD = dist;
        best = { x, z, h: lv };
      }
    }
  }
  return best;
}

function ruins(seed: number, t: Terrain): World {
  let w = initialWorld(seed, t, 2);
  // The precinct: a temple of 4 × 2 on pillars, in a walled court of 10 × 8 on one level.
  const large = flatSite(t, 10, 8);
  const site = large ?? flatSite(t, 8, 6);
  if (!site) return w;
  const W = large ? 10 : 8, D = large ? 8 : 6;
  // Trees inside the precinct go (the ruins stand in a clearing).
  for (const [cell, b] of w.blocks) {
    const x = cell & 63, z = (cell >> 6) & 63;
    if (b.kind === 'tree' && x >= site.x - 1 && x <= site.x + W && z >= site.z - 1 && z <= site.z + D) w = applyEdit(w, t, { type: 'eraseBlock', cell });
  }
  const edits: Edit[] = [];
  const ox = site.x + Math.floor((W - 4) / 2), oz = site.z + Math.floor((D - 2) / 2);
  const y = site.h;
  for (let dx = 0; dx < 4; dx++) {
    for (let dz = 0; dz < 2; dz++) {
      const x = ox + dx, z = oz + dz;
      edits.push({ type: 'placeBlock', cell: key(x, y, z), kind: 'pillar', color: 0, from: null });
      edits.push({ type: 'placeBlock', cell: key(x, y + 1, z), kind: 'pillar', color: 0, from: key(x, y, z) });
      edits.push({ type: 'placeBlock', cell: key(x, y + 2, z), kind: 'marble', color: 0, from: key(x, y + 1, z) });
    }
  }
  // The court's wall, with gaps where it has fallen, and a gateway on one side.
  const gate = randInt(0, 3, seed, 'gate');
  for (let k = 0; k < 2 * (W + D); k++) {
    let x: number, z: number, side: number;
    if (k < W) [x, z, side] = [site.x + k, site.z, 0];
    else if (k < W + D) [x, z, side] = [site.x + W - 1, site.z + (k - W), 1];
    else if (k < 2 * W + D) [x, z, side] = [site.x + W - 1 - (k - W - D), site.z + D - 1, 2];
    else [x, z, side] = [site.x, site.z + D - 1 - (k - 2 * W - D), 3];
    const mid = side % 2 === 0 ? Math.abs(x - (site.x + W / 2 - 0.5)) < 1 : Math.abs(z - (site.z + D / 2 - 0.5)) < 1;
    if (side === gate && mid) continue;
    if (rand(seed, 'fallen', k) < 0.22) continue;
    edits.push({ type: 'placeBlock', cell: key(x, y, z), kind: 'wall', color: 0, from: null });
  }
  w = put(w, t, edits);
  // Everything of the precinct at damage stage 3: a shell, a heap of rubble. Some of it by fire, most of it fallen.
  const ruin: Edit[] = [];
  for (const [cell, b] of w.blocks) {
    if (b.kind === 'tree') continue;
    const cause = rand(seed, 'cause', cell) < 0.3 ? 'fire' : 'blast';
    // The temple's pillars stand (stage 2, broken); its roof and the wall are rubble.
    const stage = b.kind === 'pillar' && rand(seed, 'stands', cell) < 0.6 ? 2 : 3;
    ruin.push({ type: 'setRuin', cell, ruin: packRuin({ stage, cause }) });
  }
  return put(w, t, ruin);
}

// ────────────────────────────────────────────────────────────────── port ──

function port(seed: number, t: Terrain): World {
  const plan = planTown(t, seed, { character: 'harbour' });
  return put(emptyWorld(seed, 2), t, plan.edits);
}

// ────────────────────────────────────────────────────────────────── nest ──

function nest(seed: number, t: Terrain): World {
  let w = initialWorld(seed, t, 2);
  // The camp: 9 × 9 of one level, as near a beach as can be found.
  const h = t.height;
  const beach = distanceFrom((i) => h[i] === 1 && t.material[i] === MAT.sand);
  let best: { x: number; z: number; h: number } | null = null;
  let bestScore = Infinity;
  const S = 9;
  for (let z = 0; z + S <= SIZE_Z; z++) {
    for (let x = 0; x + S <= SIZE_X; x++) {
      const lv = h[columnIndex(x, z)]!;
      if (lv < 1 || lv > 2) continue;
      let ok = true;
      for (let dz = 0; dz < S && ok; dz++) for (let dx = 0; dx < S && ok; dx++) if (h[columnIndex(x + dx, z + dz)] !== lv) ok = false;
      if (!ok) continue;
      const score = beach[columnIndex(x + 4, z + 4)]! + rand(seed, 'camp', x, z);
      if (score < bestScore) {
        bestScore = score;
        best = { x, z, h: lv };
      }
    }
  }
  if (!best) return w;
  const c = best;
  for (const [cell, b] of w.blocks) {
    const x = cell & 63, z = (cell >> 6) & 63;
    if (b.kind === 'tree' && x >= c.x - 1 && x <= c.x + S && z >= c.z - 1 && z <= c.z + S) w = applyEdit(w, t, { type: 'eraseBlock', cell });
  }
  const edits: Edit[] = [];
  // The palisade: fence on the ring, a gap for the gate on the side toward the sea.
  for (let k = 0; k < S; k++) {
    for (const [x, z] of [[c.x + k, c.z], [c.x + k, c.z + S - 1], [c.x, c.z + k], [c.x + S - 1, c.z + k]] as const) {
      if (k === 4) continue;
      edits.push({ type: 'placeBlock', cell: key(x, c.h, z), kind: 'fence', color: 0, from: null });
    }
  }
  // Two longhouses (dark, three long) and a watchtower three tall at a corner.
  const dark = 7;
  for (let k = 0; k < 3; k++) {
    edits.push({ type: 'placeBlock', cell: key(c.x + 2 + k, c.h, c.z + 2), kind: 'house', color: dark, from: null });
    edits.push({ type: 'placeBlock', cell: key(c.x + 2 + k, c.h, c.z + 6), kind: 'house', color: dark, from: null });
  }
  for (let k = 0; k < 3; k++) edits.push({ type: 'placeBlock', cell: key(c.x + 6, c.h + k, c.z + 4), kind: 'tower', color: dark, from: k ? key(c.x + 6, c.h + k - 1, c.z + 4) : null });
  w = put(w, t, edits);
  return w;
}
