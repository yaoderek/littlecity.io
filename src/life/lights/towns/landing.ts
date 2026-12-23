// Where the trader's cog lies at the player's shore (CONTRACTS Stage 3; the coordinator's Stage 3 pass). Owner:
// Towns. Pure: the world's plan, its heights, what stands at the sea's level, and the player's lit land.

import { CELL_H } from '@/core/grid';
import type { WorldPlan } from '@/world/big/empire-world';
import { distanceToLand } from '@/world/big/finds';
import { TRADER_CLEAR } from '@/world/big/towns';

/** Where she lies at the player's shore: the last of her way (`approach`, then `water`) and where her plank comes down. */
export interface Landing {
  /** Open water a cog reaches, her way's end before she comes in. */
  open: number;
  /** Where she comes to lie (a column of water). */
  water: number;
  /** Where her plank comes down (world units: a pier's deck, or the beach). */
  shore: { x: number; y: number; z: number };
  /** At a pier of the player's (else the landing beach). */
  pier: boolean;
}

/**
 * (Platform 33) How far each column is from land, and the open sea a cog may reach (TRADER_CLEAR off land), from the
 * seaway's start. The whole chart is read for them, so they are kept: the first while the heights are the same, the
 * second while the same columns are built on (`atSea`, the same set for as long as nothing on the water changed).
 */
let far: { height: Uint8Array; size: number; dl: Uint8Array } | null = null;
let sea: { height: Uint8Array; atSea: ReadonlySet<number>; blocks: number; from: number; reach: Uint8Array } | null = null;
function openSea(height: Uint8Array, size: number, from: number, atSea: ReadonlySet<number>): { dl: Uint8Array; reach: Uint8Array } {
  if (far?.height !== height || far.size !== size) {
    far = { height, size, dl: distanceToLand(height, size) };
    sea = null;
  }
  const { dl } = far;
  if (sea?.height === height && sea.atSea === atSea && sea.blocks === atSea.size && sea.from === from) return { dl, reach: sea.reach };
  const reach = new Uint8Array(size * size);
  const q = [from];
  reach[from] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    const x = c % size;
    for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) {
      if (m < 0 || m >= size * size || reach[m] || height[m] !== 0 || dl[m]! < TRADER_CLEAR || atSea.has(m)) continue;
      reach[m] = 1;
      q.push(m);
    }
  }
  sea = { height, atSea, blocks: atSea.size, from, reach };
  return { dl, reach };
}

/**
 * Where her route ends at the player's shore. A pier of the player's (a dock at the sea's level on lit water)
 * with water beside its head she can reach from the open sea: she lies there, her plank on its deck. Else the landing
 * beach: water touching the player's lit land nearest the fire, with room round it, her bow to the sand.
 */
export function landingFor(plan: Pick<WorldPlan, 'size' | 'seaway' | 'landing'>, height: Uint8Array, atSea: ReadonlySet<number>, landClear: (x: number, z: number) => boolean, docks: ReadonlySet<number> = new Set()): Landing | null {
  const size = plan.size;
  const start = plan.seaway[0];
  if (!start) return null;
  const { dl, reach } = openSea(height, size, start.x + start.z * size, atSea);
  const fire = plan.landing.fire;
  const free = (c: number): boolean => c >= 0 && c < size * size && height[c] === 0 && !atSea.has(c);
  // A pier: a dock of the player's at the sea's level, lit, with water beside its head she can reach.
  let pier: (Landing & { d: number }) | null = null;
  for (const c of docks) {
    const x = c % size, z = Math.floor(c / size);
    if (!landClear(x, z) || Math.hypot(x - fire.x, z - fire.z) > 40) continue;
    // Its head: one neighbour toward the land (a dock or the shore).
    const along = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([ox, oz]) => docks.has(x + ox + (z + oz) * size) || height[x + ox + (z + oz) * size]! > 0);
    if (along.length !== 1) continue;
    const [lx, lz] = along[0]!;
    // Beside the head (either side), else off its end; from the open sea she reaches.
    for (const [sx, sz, end] of [[lz, lx, 0], [-lz, -lx, 0], [-lx, -lz, 1]] as const) {
      const w = x + sx + (z + sz) * size;
      if (!free(w)) continue;
      let open = reach[w] ? w : -1;
      if (open < 0) for (const m of [w - 1, w + 1, w - size, w + size, w - size - 1, w - size + 1, w + size - 1, w + size + 1]) if (m >= 0 && m < size * size && reach[m]) open = m;
      if (open < 0) continue;
      const d = Math.hypot(x - fire.x, z - fire.z) + end * 2;
      if (!pier || d < pier.d) pier = { open, water: w, shore: { x: x + 0.5, y: CELL_H, z: z + 0.5 }, pier: true, d };
    }
  }
  if (pier) return { open: pier.open, water: pier.water, shore: pier.shore, pier: true };
  let best: (Landing & { d: number }) | null = null;
  for (let dz = -18; dz <= 18; dz++) for (let dx = -18; dx <= 18; dx++) {
    const x = fire.x + dx, z = fire.z + dz;
    if (x < 1 || z < 1 || x >= size - 1 || z >= size - 1) continue;
    const c = x + z * size;
    if (height[c] !== 0 || atSea.has(c) || dl[c] !== 1) continue;
    // Beside the open sea she can reach…
    let open = -1;
    for (const m of [c - 1, c + 1, c - size, c + size, c - size - 1, c - size + 1, c + size - 1, c + size + 1]) if (reach[m]) open = m;
    if (open < 0) continue;
    // …and touching the player's own lit land (where her plank comes down).
    let shore: { x: number; y: number; z: number } | null = null;
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const lx = x + ox, lz = z + oz;
      if (height[lx + lz * size]! > 0 && landClear(lx, lz)) shore = { x: lx + 0.5, y: height[lx + lz * size]! * CELL_H, z: lz + 0.5 };
    }
    if (!shore) continue;
    // Room to lie: open water round the place she comes in (not squeezed into the head of a cove).
    let wet = 0, all = 0;
    const ox = open % size, oz = Math.floor(open / size);
    for (let rz = -4; rz <= 4; rz++) for (let rx = -4; rx <= 4; rx++) {
      if (rx * rx + rz * rz > 16) continue;
      all++;
      if (height[ox + rx + (oz + rz) * size] === 0) wet++;
    }
    const d = Math.hypot(x - fire.x, z - fire.z) + (wet / all < 0.72 ? 30 : 0);
    if (!best || d < best.d) best = { open, water: c, shore, pier: false, d };
  }
  return best ? { open: best.open, water: best.water, shore: best.shore, pier: false } : null;
}

