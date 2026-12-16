// L42 · tier 3 · Passing sails (town-wide; "Boats and ships": the sea is
// never empty). On any island, far out beyond where the small boats sail, a
// tall ship crosses once in a while without calling; a lighthouse in the
// town makes it a little more often (the `often` param).
//
// "Far out" on this map is a line close along one edge, where a whole hull
// fits all the way across (the side most open to the sea is tried first).
// The rule names the line; the harbour system sails it (visit.ts): the ship
// sails in through the edge of the map at one end and out through it at the
// other, and never while a ship is coming in or going out.

import { columnIndex, key, keyX, keyZ, SCAN_X0, SCAN_X1, SCAN_Z0, SCAN_Z1, SIZE_X, SIZE_Z } from '@/core/grid';
import { hash } from '@/core/rand';
import { defineRule } from '@/resolve/engine/api';
import type { Facts } from '@/resolve/facts/api';
import { townFacts } from '@/resolve/facts/town.fact';
import { hullSize } from './berths.fact';
import { hullClear, obstacleColumns, seaField } from './ship-routes';
import { SHIP_LOOKS } from './ships.lib';

/** How far beyond the edge of the map a tall ship starts and ends: its whole length and a bit. */
export const PASS_BEYOND = 8;

export interface PassingLine {
  x: number;
  z: number;
  x2: number;
  z2: number;
}

/**
 * (Platform 19b) Columns from each edge of the map whose land or pieces can move the line: it runs within 4.8 of the
 * edge, its hull reads the sea field there, and the field counts the obstacles within its reach (6) of a point, each
 * as the edge of its obstacle or not by its neighbours.
 */
const PASS_BAND = 16;

/**
 * (Platform 19b) The lines worked out lately, by what they read: the scan box and the obstacles near the map's edges.
 * Each of the big chart's districts asks in a box of its own, so as many as it has (a key far from the edges is short).
 */
const passing = new Map<string, PassingLine | null>();
const PASS_KEPT = 1024;

/**
 * (Platform 19b) What the line reads, as a string: the map and scan box, and every obstacle column (land, or anything
 * built) within PASS_BAND of the map's edge. A district far from the edges, dug or built on, asks the same.
 */
function passingKey(f: Facts): string {
  const out: number[] = [SIZE_X, SIZE_Z, SCAN_X0, SCAN_Z0, SCAN_X1, SCAN_Z1, -1];
  const h = f.terrain.height;
  const inBand = (x: number, z: number): boolean => x < PASS_BAND || z < PASS_BAND || x >= SIZE_X - PASS_BAND || z >= SIZE_Z - PASS_BAND;
  for (let z = 0; z < SIZE_Z; z++) {
    const side = z >= PASS_BAND && z < SIZE_Z - PASS_BAND;
    for (let x = 0; x < SIZE_X; x++) {
      if (side && x === PASS_BAND) x = Math.max(x, SIZE_X - PASS_BAND);
      if (h[x + z * SIZE_X]! > 0) out.push(x + z * SIZE_X);
    }
  }
  out.push(-1);
  const built: number[] = [];
  for (const c of f.kinds.keys()) if (inBand(keyX(c), keyZ(c))) built.push(columnIndex(keyX(c), keyZ(c)));
  built.sort((a, b) => a - b);
  return out.concat(built).join(',');
}

/** The line a tall ship crosses along, or null if no edge has room. Pure. */
export function passingLine(f: Facts): PassingLine | null {
  const key = passingKey(f);
  const hit = passing.get(key);
  if (hit !== undefined) {
    passingWays.kept++;
    // The newest last: the oldest goes first.
    passing.delete(key);
    passing.set(key, hit);
    return hit ? { ...hit } : null;
  }
  const line = workPassingLine(f);
  passing.set(key, line);
  if (passing.size > PASS_KEPT) passing.delete(passing.keys().next().value!);
  return line ? { ...line } : null;
}

/** (Platform 19b) Lines kept (passing-sails.test.ts). */
export const passingWays = { kept: 0 };
/** (Platform 19b) For passing-sails.test.ts: the line as worked out, never kept. */
export const passingLineForTest = (f: Facts): PassingLine | null => workPassingLine(f);

function workPassingLine(f: Facts): PassingLine | null {
  const field = seaField(obstacleColumns(f.terrain, f.kinds));
  const h = hullSize('galleon');
  const lines: (PassingLine & { room: number })[] = [];
  // In from beyond one side of the map and out beyond the other, crossing the straight part of the edge
  // (the slab's corners are rounded: the line keeps out of them).
  const out = PASS_BEYOND;
  for (const inset of [4.0, 4.8]) {
    const lo = -out, hiX = SIZE_X + out, hiZ = SIZE_Z + out;
    const cand: PassingLine[] = [
      { x: lo, z: inset, x2: hiX, z2: inset },
      { x: SIZE_X - inset, z: lo, x2: SIZE_X - inset, z2: hiZ },
      { x: hiX, z: SIZE_Z - inset, x2: lo, z2: SIZE_Z - inset },
      { x: inset, z: hiZ, x2: inset, z2: lo },
    ];
    for (const c of cand) {
      const len = Math.hypot(c.x2 - c.x, c.z2 - c.z);
      const yaw = Math.atan2(c.x2 - c.x, c.z2 - c.z);
      let ok = true, room = Infinity;
      // Only the stretch inside the map counts: beyond the edge it is cut off (the edge is a wall).
      for (let s = out + 2; s <= len - out - 2 && ok; s += 0.5) {
        const x = c.x + ((c.x2 - c.x) * s) / len, z = c.z + ((c.z2 - c.z) * s) / len;
        ok = hullClear(field, h, x, z, yaw, 0.4);
        room = Math.min(room, field.at(x, z));
      }
      if (ok) lines.push({ ...c, room });
    }
    if (lines.length) break;
  }
  if (!lines.length) return null;
  lines.sort((a, b) => b.room - a.room || a.x + a.z - b.x - b.z);
  const { x, z, x2, z2 } = lines[0]!;
  return { x, z, x2, z2 };
}

export default defineRule<PassingLine>({
  id: 'L42.passing-sails',
  part: 'life',
  tier: 3,
  priority: 580,
  townWide: true,
  about: 'Reads: the open sea along the edges of the map; lighthouses (more often). Emits: one ship-call (passing) with the line it crosses on.',
  find({ facts }) {
    const line = passingLine(facts);
    return line ? [{ anchor: key(0, 0, 0), key: 'passing', data: line }] : [];
  },
  apply(c, out, ctx) {
    const d = c.data;
    const often = (townFacts(ctx.facts).structuresByKind.get('lighthouse') ?? 0) > 0 ? 1 : 0;
    out.actor({ type: 'ship-call', variant: 'passing', at: null, params: { look: hash(ctx.seed, 'L42', 'look') % SHIP_LOOKS, x: d.x, z: d.z, x2: d.x2, z2: d.z2, often } });
  },
});
