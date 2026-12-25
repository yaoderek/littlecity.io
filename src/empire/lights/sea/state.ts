// Sea's part of the save (`LightsState.sea`): the boat's kit, the sea lights, the sunk hulls. Owner: Sea.
// Plain data only; readSea never throws. Absent in older saves: a boat already mended loads with all three
// pieces of kit aboard, so no old voyage is stopped short.

import type { SeaLight } from './water';
import { CRAFT, SHIP_KINDS, type CraftKind } from './tuning';
import { readUpgrades, type Levels } from './upgrades';
import { readKeptYards, type KeptYard } from './yard';

/** A hull lying where she sank: kept for good (never expires). A save's `raised` (Slice 03: raising is cut) is read and dropped. */
export interface Sunk {
  id: number;
  /** What she was: the first boat or a shipyard's kind. */
  kind: Exclude<CraftKind, 'dinghy'>;
  /** A shipyard ship's own id and yard (null for the first boat), so she comes back as she was. */
  ship: { id: number; yard: string } | null;
  x: number;
  z: number;
  /** Her hold (good: count), kept. */
  hold: Record<string, number>;
}

export interface SeaState {
  /** Sea lights (the lightship, bell buoys): lit water of their own reach. */
  seaLights: SeaLight[];
  sunk: Sunk[];
  nextSunk: number;
  /**
   * (Sea order 15) The first boat has cast off once (`castOff('first', true)`): her steps are all done. A save from
   * before it, mended with her lamp oil aboard (cut in Platform 26), reads as sailed.
   */
  sailed: boolean;
  /** (Slice 05) Her ships' upgrades by ship (`'first'` or a shipyard ship's id): ./upgrades.ts. Absent: level 0. */
  up: Record<string, Levels>;
  /**
   * (Sea 28) Her shipyards, each kept from the moment its slip of four Docks was first seen until every Dock of that
   * slip is taken up (./yard.ts `seeYards`). Absent in older saves: their yards are found again by their blocks.
   */
  yards: KeptYard[];
  /** (Home 37) The kinds of ship she has paid to unlock, or has had (./unlocks.ts). Absent in older saves: those she has. */
  unlocked: (typeof SHIP_KINDS)[number][];
}

export function newSea(): SeaState {
  return { seaLights: [], sunk: [], nextSunk: 1, sailed: false, up: {}, yards: [], unlocked: [] };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});

/** Sea's part of a saved state read back. `mended`: the save's boat is mended. An old save's kit (the lamp oil, the spyglass, the grapnel: cut) is read and dropped. */
export function readSea(saved: unknown, mended: boolean): SeaState {
  const s = newSea();
  if (!saved || typeof saved !== 'object') {
    s.sailed = mended;
    return s;
  }
  const o = rec(saved);
  if (Array.isArray(o.seaLights))
    for (const l of o.seaLights.map(rec)) if (typeof l.id === 'string') s.seaLights.push({ id: l.id, x: num(l.x, 0), z: num(l.z, 0), reach: Math.max(0, num(l.reach, 0)) });
  if (Array.isArray(o.sunk))
    for (const h of o.sunk.map(rec)) {
      if (!(typeof h.kind === 'string' && h.kind in CRAFT && h.kind !== 'dinghy')) continue;
      const sh = h.ship ? rec(h.ship) : null;
      const hold: Record<string, number> = {};
      for (const [k, v] of Object.entries(rec(h.hold))) if (num(v, -1) > 0) hold[k] = v as number;
      s.sunk.push({
        id: num(h.id, 0),
        kind: h.kind as Sunk['kind'],
        ship: sh && typeof sh.id === 'number' ? { id: sh.id, yard: typeof sh.yard === 'string' ? sh.yard : '' } : null,
        x: num(h.x, 0),
        z: num(h.z, 0),
        hold,
      });
    }
  s.nextSunk = Math.max(1, num(o.nextSunk, 1), ...s.sunk.map((h) => h.id + 1));
  // A save from before Sea 15 has no word of it: mended with her oil aboard, she had cast off as she pleased.
  s.sailed = 'sailed' in o ? o.sailed === true && mended : mended && rec(o.kit).oil === true;
  s.up = readUpgrades(o.up);
  s.yards = readKeptYards(o.yards);
  if (Array.isArray(o.unlocked)) s.unlocked = SHIP_KINDS.filter((k) => (o.unlocked as unknown[]).includes(k));
  return s;
}
