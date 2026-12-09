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

import { markRaidersWorld } from '@/gen/flag/raiders';
import { columnIndex, DIR4, inColumnBounds, key, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand, randInt } from '@/core/rand';
import { MAT, type Edit, type Terrain, type World } from '@/core/world';
import type { Bounty } from '../api';
import { planTown } from '@/townmaker/index';
import { packRuin } from '@/world/damage';
import { applyEdit, applyEdits, emptyWorld } from '@/world/world';
import { inChannel } from '@/terrain/empire/land';
import { components, D4, distanceFrom, fbm, hAt, N } from '@/terrain/noise';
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

/**
 * Wheat in broad strips over the flat grass, each strip ripening round an old windmill (a garden within
 * two of a windmill is a wheat field: R-G01), and a few lone trees in the hedgerows between.
 */
function plain(seed: number, t: Terrain): World {
  const clear = landingClear(t, 3);
  const h = t.height;
  const angle = rand(seed, 'strips') * Math.PI;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const mask = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!h[i] || t.material[i] !== MAT.grass || clear[i]) continue;
    const x = xOf(i), z = zOf(i);
    const band = Math.floor((x * ca + z * sa) / 4);
    if (fbm(seed, 'wheat', x, z, 8) + (rand(seed, 'band', band) - 0.5) * 0.3 < 0.36) continue;
    mask[i] = 1;
  }
  // Strips are joined pieces of one level; the biggest get a mill at the cell nearest their middle.
  const comps = components((i) => mask[i] === 1);
  const sizes = comps.sizes.map((n, c) => [c, n] as const).filter(([, n]) => n >= 8).sort((a, z) => z[1] - a[1]);
  const keep = new Set(sizes.slice(0, 6).map(([c]) => c));
  const mills: number[] = [];
  for (const [c, size] of sizes.slice(0, 6)) {
    // One mill for every 60 cells of a strip, up to four: each at the cell furthest from the strip's
    // edge and from the mills already in it.
    const edge = distanceFrom((i) => comps.label[i] !== c);
    const mine: number[] = [];
    for (let k = 0; k < Math.min(4, Math.max(1, Math.round(size / 60))); k++) {
      let best = -1, bestScore = -Infinity;
      for (let i = 0; i < N; i++) {
        if (comps.label[i] !== c || edge[i]! < 2) continue;
        let near = 99;
        for (const m of mine) near = Math.min(near, Math.abs(xOf(m) - xOf(i)) + Math.abs(zOf(m) - zOf(i)));
        const score = Math.min(edge[i]!, 3) + Math.min(near, 12) + rand(seed, 'mill', i) * 0.5;
        if (score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      if (best < 0) break;
      mine.push(best);
    }
    mills.push(...mine);
  }
  const edits: Edit[] = [];
  for (const m of mills) {
    edits.push({ type: 'placeBlock', cell: key(xOf(m), h[m]!, zOf(m)), kind: 'windmill', color: 'auto', from: null });
    edits.push({ type: 'placeBlock', cell: key(xOf(m), h[m]! + 1, zOf(m)), kind: 'windmill', color: 'auto', from: key(xOf(m), h[m]!, zOf(m)) });
  }
  const milled = new Set(mills);
  for (let i = 0; i < N; i++) {
    if (!mask[i] || milled.has(i) || !keep.has(comps.label[i]!)) continue;
    edits.push({ type: 'placeFloor', cell: key(xOf(i), h[i]!, zOf(i)), floor: 'garden' });
  }
  let w = put(emptyWorld(seed, 2), t, edits);
  const trees: Edit[] = [];
  for (let i = 0; i < N; i++) {
    if (!h[i] || t.material[i] !== MAT.grass || clear[i] || mask[i]) continue;
    if (rand(seed, 'hedge', i) < 0.07) trees.push(tree(t, i));
  }
  w = put(w, t, trees);
  return w;
}

// ──────────────────────────────────────────────────────────────── marble ──

/**
 * The old marble quarry (land.ts cut the benches, pale cut stone): stretches of fresh-cut face in white
 * marble, loose blocks lying on the benches, and two ramps of stairs climbing from the shore bench to the
 * top, where the quarrymen went up.
 */
function marble(seed: number, t: Terrain): World {
  const h = t.height;
  const clad = new Map<number, number>();
  for (let i = 0; i < N; i++) {
    if (h[i]! < 2) continue;
    const x = xOf(i), z = zOf(i);
    for (const [dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      const n = hAt(h, nx, nz);
      if (n === 0 || n >= h[i]! || !inColumnBounds(nx, nz)) continue;
      const j = columnIndex(nx, nz);
      clad.set(j, Math.max(clad.get(j) ?? 0, h[i]!));
    }
  }
  // Two ramps: from a bench by the shore, uphill a level at a time, stairs on each lower step.
  const stairs = new Map<number, number>();
  const starts = shuffledCells(seed, 'ramp', [...clad.keys()].filter((i) => h[i] === 1));
  for (const s0 of starts.slice(0, 2)) {
    let cur = s0;
    for (let guard = 0; guard < 20; guard++) {
      const x = xOf(cur), z = zOf(cur);
      const up = DIR4.findIndex(([dx, dz]) => hAt(h, x + dx, z + dz) === h[cur]! + 1);
      if (up < 0) break;
      stairs.set(cur, up);
      cur = columnIndex(x + DIR4[up]![0], z + DIR4[up]![1]);
    }
  }
  const edits: Edit[] = [];
  for (const [i, top] of [...clad].sort((a, z) => a[0] - z[0])) {
    if (stairs.has(i)) continue;
    // Fresh-cut faces in stretches (where a slow noise says); elsewhere the bench's own pale stone.
    if (fbm(seed, 'cut', xOf(i), zOf(i), 6) < 0.62) continue;
    const x = xOf(i), z = zOf(i);
    for (let y = h[i]!; y < top; y++) edits.push({ type: 'placeBlock', cell: key(x, y, z), kind: 'marble', color: 0, from: y > h[i]! ? key(x, y - 1, z) : null });
  }
  for (const [i, rot] of stairs) edits.push({ type: 'placeBlock', cell: key(xOf(i), h[i]!, zOf(i)), kind: 'stairs', color: 0, from: null, rot: rot as 0 | 1 | 2 | 3 });
  // Loose blocks on the cut benches.
  for (let i = 0; i < N; i++) {
    if (h[i]! < 2 || t.material[i] !== MAT.rock || clad.has(i) || stairs.has(i)) continue;
    if (rand(seed, 'loose', i) < 0.04) edits.push({ type: 'placeBlock', cell: key(xOf(i), h[i]!, zOf(i)), kind: 'marble', color: 0, from: null });
  }
  return put(emptyWorld(seed, 2), t, edits);
}

function shuffledCells(seed: number, tag: string, cells: number[]): number[] {
  return cells.map((c) => [c, rand(seed, tag, c)] as const).sort((a, b) => a[1] - b[1]).map(([c]) => c);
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
  w = put(w, t, oldTown(seed, t, w, site.x + W / 2, site.z + D / 2, site));
  // Everything at damage stage 3: a shell, a heap of rubble. Some of it by fire, most of it fallen.
  const ruin: Edit[] = [];
  for (const [cell, b] of w.blocks) {
    if (b.kind === 'tree') continue;
    const cause = rand(seed, 'cause', cell) < 0.3 ? 'fire' : 'blast';
    // The temple's pillars and some walls of the houses still stand (stage 2, broken); the rest is rubble.
    const stands = b.kind === 'pillar' ? 0.6 : b.kind === 'house' || b.kind === 'tower' ? 0.35 : 0;
    const stage = rand(seed, 'stands', cell) < stands ? 2 : 3;
    ruin.push({ type: 'setRuin', cell, ruin: packRuin({ stage, cause }) });
  }
  return put(w, t, ruin);
}

/**
 * The old town round the precinct, fallen: houses one and two storeys in little rows, a tower or two,
 * and stretches of the town wall, over the land within fourteen columns of the temple (most of what
 * the eye sees of the island). Trees grow through it.
 */
function oldTown(seed: number, t: Terrain, w: World, cx: number, cz: number, court: { x: number; z: number }): Edit[] {
  const h = t.height;
  const edits: Edit[] = [];
  const taken = new Set<number>();
  for (const cell of w.blocks.keys()) taken.add(columnIndex(cell & 63, (cell >> 6) & 63));
  const free = (x: number, z: number): boolean => {
    if (!inColumnBounds(x, z) || inChannel(x, z)) return false;
    const i = columnIndex(x, z);
    return h[i]! > 0 && t.material[i] !== MAT.sand && !taken.has(i) && !(x >= court.x - 1 && x <= court.x + 10 && z >= court.z - 1 && z <= court.z + 8);
  };
  // Rows of houses along old streets: every fourth line one way, broken by a noise.
  const along = rand(seed, 'streets') < 0.5;
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const r = Math.hypot(x - cx, z - cz);
      if (r > 14 || !free(x, z)) continue;
      const line = along ? z : x;
      const across = along ? x : z;
      if (((line % 4) + 4) % 4 !== 1) continue;
      if (fbm(seed, 'houses', x, z, 5) < 0.42 - (14 - r) * 0.01) continue;
      if (((across * 7 + line * 3) % 5) === 0) continue; // the gaps between houses
      const i = columnIndex(x, z);
      const floors = rand(seed, 'storeys', i) < 0.35 ? 2 : 1;
      for (let k = 0; k < floors; k++) edits.push({ type: 'placeBlock', cell: key(x, h[i]! + k, z), kind: 'house', color: 'auto', from: k ? key(x, h[i]! + k - 1, z) : null });
      taken.add(i);
    }
  }
  // Two towers on the edge of the old town.
  for (let n = 0; n < 2; n++) {
    for (let tries = 0; tries < 40; tries++) {
      const a = rand(seed, 'towerA', n, tries) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * 11), z = Math.round(cz + Math.sin(a) * 11);
      if (!free(x, z)) continue;
      const i = columnIndex(x, z);
      for (let k = 0; k < 3; k++) edits.push({ type: 'placeBlock', cell: key(x, h[i]! + k, z), kind: 'tower', color: 'auto', from: k ? key(x, h[i]! + k - 1, z) : null });
      taken.add(i);
      break;
    }
  }
  // Stretches of the town wall on a ring round it.
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * Math.PI * 2;
    if (fbm(seed, 'townWall', k, 0, 9) < 0.45) continue;
    const x = Math.round(cx + Math.cos(a) * 15), z = Math.round(cz + Math.sin(a) * 15);
    if (!free(x, z)) continue;
    const i = columnIndex(x, z);
    edits.push({ type: 'placeBlock', cell: key(x, h[i]!, z), kind: 'wall', color: 0, from: null });
    taken.add(i);
  }
  return edits;
}

// ────────────────────────────────────────────────────────────────── port ──

function port(seed: number, t: Terrain): World {
  const plan = planTown(t, seed, { character: 'harbour' });
  return put(emptyWorld(seed, 2), t, plan.edits);
}

// ────────────────────────────────────────────────────────────────── nest ──


/**
 * The raiders' camp: a walled square of 11 on the low ground nearest a beach, a tower at each corner and
 * a gate toward the sea, longhouses inside, everything blackened by their own fires (scorched, damage
 * stage 1); round it the burnt shells of the huts they did not bother to mend. The longships drawn up on
 * the beach are the sea's (src/empire/sea), not blocks.
 */
function nest(seed: number, t: Terrain): World {
  let w = initialWorld(seed, t, 2);
  markRaidersWorld(w.seed); // its Flags are the raiders' banner, red and black (src/gen/flag/raiders.ts)
  const h = t.height;
  const beach = distanceFrom((i) => h[i] === 1 && t.material[i] === MAT.sand);
  let best = null as { x: number; z: number; h: number } | null;
  let bestScore = Infinity;
  let S = 11;
  for (const size of [11, 9, 7]) {
    for (let z = 0; z + size <= SIZE_Z; z++) {
      for (let x = 0; x + size <= SIZE_X; x++) {
        const lv = h[columnIndex(x, z)]!;
        if (lv < 1 || lv > 3) continue;
        let ok = true;
        for (let dz = 0; dz < size && ok; dz++) for (let dx = 0; dx < size && ok; dx++) { const v = h[columnIndex(x + dx, z + dz)]!; if (v < 1 || v > 3 || Math.abs(v - lv) > 1) ok = false; }
        if (!ok) continue;
        const score = beach[columnIndex(x + (size >> 1), z + (size >> 1))]! + rand(seed, 'camp', x, z);
        if (score < bestScore) {
          bestScore = score;
          best = { x, z, h: lv };
        }
      }
    }
    if (best) {
      S = size;
      break;
    }
  }
  if (!best) return w;
  const c = best;
  for (const [cell, b] of w.blocks) {
    const x = cell & 63, z = (cell >> 6) & 63;
    if (b.kind === 'tree' && x >= c.x - 2 && x <= c.x + S + 1 && z >= c.z - 2 && z <= c.z + S + 1) w = applyEdit(w, t, { type: 'eraseBlock', cell });
  }
  // The gate faces the nearest beach.
  const mid = S >> 1;
  const sides: [number, number][] = [[c.x + mid, c.z], [c.x + S - 1, c.z + mid], [c.x + mid, c.z + S - 1], [c.x, c.z + mid]];
  let gate = 0;
  for (let k = 1; k < 4; k++) if (beach[columnIndex(sides[k]![0], sides[k]![1])]! < beach[columnIndex(sides[gate]![0], sides[gate]![1])]!) gate = k;
  const edits: Edit[] = [];
  const corner = (x: number, z: number): boolean => (x === c.x || x === c.x + S - 1) && (z === c.z || z === c.z + S - 1);
  for (let k = 0; k < S; k++) {
    const ring: [number, number, number][] = [[c.x + k, c.z, 0], [c.x + S - 1, c.z + k, 1], [c.x + k, c.z + S - 1, 2], [c.x, c.z + k, 3]];
    for (const [x, z, side] of ring) {
      if (side === gate && Math.abs(k - mid) <= 0) continue;
      if (corner(x, z)) continue;
      edits.push({ type: 'placeBlock', cell: key(x, hAt(h, x, z), z), kind: 'wall', color: 0, from: null });
    }
  }
  for (const [x, z] of [[c.x, c.z], [c.x + S - 1, c.z], [c.x, c.z + S - 1], [c.x + S - 1, c.z + S - 1]] as const) {
    for (let k = 0; k < 3; k++) edits.push({ type: 'placeBlock', cell: key(x, hAt(h, x, z) + k, z), kind: 'tower', color: 'auto', from: k ? key(x, hAt(h, x, z) + k - 1, z) : null });
    // The raiders' banner inside every corner tower.
    const fx = x === c.x ? x + 1 : x - 1, fz = z === c.z ? z + 1 : z - 1;
    edits.push({ type: 'placeBlock', cell: key(fx, hAt(h, fx, fz), fz), kind: 'flag', color: 2, from: null });
  }
  // Longhouses: rows of four along the inside, two storeys at the hall.
  const rows = S >= 11 ? [2, 5, 8] : [2, 6];
  for (const r of rows) {
    for (let k = 0; k < 4; k++) {
      const x = c.x + 2 + k + (S >= 11 ? 1 : 0), z = c.z + r;
      const y = hAt(h, x, z);
      edits.push({ type: 'placeBlock', cell: key(x, y, z), kind: 'house', color: 'auto', from: null });
      if (r === rows[1] && (k === 1 || k === 2)) edits.push({ type: 'placeBlock', cell: key(x, y + 1, z), kind: 'house', color: 'auto', from: key(x, y, z) });
    }
  }
  w = put(w, t, edits);
  // Burnt huts round the camp.
  const huts: Edit[] = [];
  for (let n = 0; n < 28; n++) {
    const a = rand(seed, 'hutA', n) * Math.PI * 2, r = S / 2 + 2 + rand(seed, 'hutR', n) * 10;
    const x = Math.round(c.x + mid + Math.cos(a) * r), z = Math.round(c.z + mid + Math.sin(a) * r);
    if (!inColumnBounds(x, z) || inChannel(x, z) || !h[columnIndex(x, z)] || t.material[columnIndex(x, z)] === MAT.sand) continue;
    const cell = key(x, h[columnIndex(x, z)]!, z);
    if (w.blocks.has(cell)) continue;
    huts.push({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null });
  }
  w = put(w, t, huts);
  const camp = (x: number, z: number): boolean => x >= c.x && x < c.x + S && z >= c.z && z < c.z + S;
  const soot: Edit[] = [];
  for (const [cell, b] of w.blocks) {
    if (b.kind === 'tree' || b.kind === 'flag') continue;
    const inside = camp(cell & 63, (cell >> 6) & 63);
    // Inside, the longhouses are charred and half fallen (stage 2), the walls and towers sooted (1).
    const stage = !inside ? 3 : b.kind === 'house' ? 2 : 1;
    soot.push({ type: 'setRuin', cell, ruin: packRuin({ stage, cause: 'fire' }) });
  }
  return put(w, t, soot);
}
