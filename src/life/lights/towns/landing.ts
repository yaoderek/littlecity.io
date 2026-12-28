// Where the trader's cog lies at the player's shore (CONTRACTS Stage 3; the coordinator's Stage 3 pass). Owner:
// Towns. Pure: the world's plan, its heights, what stands at the sea's level, and the player's lit land.

import { CELL_H } from '@/core/grid';
import type { WorldPlan } from '@/world/big/empire-world';
import { landDistance } from '@/world/big/finds';
import { TRADER_CLEAR } from '@/world/big/towns';
import { askAbout, columnIn, type HullBox } from '@/empire/voyage/sailing';
import { SOLID_TOL } from '@/empire/voyage/solid';

/** (Sea 43) Whether a hull lies clear of everything built on the water (`atSea`'s columns: piers, slips, quays). */
export function clearOfBuilt(h: HullBox, atSea: ReadonlySet<number>, size: number): boolean {
  askAbout(h);
  const r = Math.hypot(h.long, h.beam) / 2;
  for (let z = Math.floor(h.z - r); z <= Math.floor(h.z + r); z++) for (let x = Math.floor(h.x - r); x <= Math.floor(h.x + r); x++) if (atSea.has(x + z * size) && columnIn(x, z) > SOLID_TOL) return false;
  return true;
}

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
 * `may`: open water that far off land, whatever is built.
 */
let far: { height: Uint8Array; size: number; dl: Uint8Array; may: Uint8Array } | null = null;
let sea: { height: Uint8Array; atSea: ReadonlySet<number>; blocks: number; from: number; reach: Uint8Array } | null = null;
/**
 * (Sea 53) The open water nearest a town's berth (TRADER_CLEAR off land, nothing built): the sea a cog sails is all that
 * joins it. The seaway's own start lies off the landing's beach, where a first pier is built: shut in by it, there was no
 * open sea at all, and no trader ever came.
 */
export function openBy(size: number, height: Uint8Array, atSea: ReadonlySet<number>, berth: { x: number; z: number }): { x: number; z: number } | null {
  const dl = landDistance(height, size);
  let best: { x: number; z: number } | null = null, near = Infinity;
  for (let dz = -6; dz <= 6; dz++)
    for (let dx = -6; dx <= 6; dx++) {
      const x = Math.floor(berth.x) + dx, z = Math.floor(berth.z) + dz, c = x + z * size, d = dx * dx + dz * dz;
      if (x < 6 || z < 6 || x >= size - 6 || z >= size - 6 || d >= near) continue;
      if (height[c] === 0 && dl[c]! >= TRADER_CLEAR && !atSea.has(c)) [near, best] = [d, { x, z }];
    }
  return best;
}

/** (Exported for its test.) */
export function openSea(height: Uint8Array, size: number, from: number, atSea: ReadonlySet<number>): { dl: Uint8Array; reach: Uint8Array } {
  if (far?.height !== height || far.size !== size) {
    const dl = landDistance(height, size), may = new Uint8Array(size * size);
    for (let c = 0; c < may.length; c++) if (height[c] === 0 && dl[c]! >= TRADER_CLEAR) may[c] = 1;
    far = { height, size, dl, may };
    sea = null;
  }
  const { dl } = far;
  if (sea?.height === height && sea.atSea === atSea && sea.blocks === atSea.size && sea.from === from) return { dl, reach: sea.reach };
  // (Platform 33) A row's run of open water at a time, over a mask of where she may go: a list made for each of the
  // million columns, and the set asked for each, took 28 ms of the frame a ship set out in; this takes 3.
  const n = size * size, may = far.may.slice(), reach = new Uint8Array(n);
  for (const c of atSea) if (c >= 0 && c < n) may[c] = 0;
  may[from] = 1;
  const q = [from];
  while (q.length > 0) {
    const c = q.pop()!;
    if (may[c] === 0) continue;
    // (Looked for within its row: past it the next shut column may be the whole chart away.)
    const x = c % size, row = c - x, line = may.subarray(row, row + size), shut = line.indexOf(0, x);
    const a = line.lastIndexOf(0, x) + 1, b = shut < 0 ? size : shut;
    line.fill(0, a, b);
    reach.fill(1, row + a, row + b);
    // The runs beside it in the rows above and below, each by a column of it.
    for (const by of [row - size, row + size]) {
      if (by < 0 || by >= n) continue;
      const beside = may.subarray(by, by + size);
      for (let m = beside.indexOf(1, a); m >= 0 && m < b; ) {
        q.push(by + m);
        const end = beside.indexOf(0, m);
        if (end < 0) break;
        m = beside.indexOf(1, end);
      }
    }
  }
  sea = { height, atSea, blocks: atSea.size, from, reach };
  return { dl, reach };
}

/**
 * Where her route ends at the player's shore. A pier of the player's (a dock at the sea's level on lit water)
 * with water beside its head she can reach from the open sea: she lies there, her plank on its deck. Else the landing
 * beach: water touching the player's lit land nearest the fire, with room round it, her bow to the sand. `room`: whether
 * a column of the beach's water has room for her whole hull (Sea 43: nothing built and no ship within her reach there).
 * `from`: where on the open sea she comes from (Sea 53: the seaway's own start may lie shut in by what is built).
 */
export function landingFor(plan: Pick<WorldPlan, 'size' | 'seaway' | 'landing'>, height: Uint8Array, atSea: ReadonlySet<number>, landClear: (x: number, z: number) => boolean, docks: ReadonlySet<number> = new Set(), room: (x: number, z: number) => boolean = () => true, from?: { x: number; z: number }): Landing | null {
  const size = plan.size;
  const start = from ?? plan.seaway[0];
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
    if (!shore || !room(x, z)) continue;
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

