// Sea's part of the save (`LightsState.sea`): the boat's kit, the sea lights, the sunk hulls. Owner: Sea.
// Plain data only; readSea never throws. Absent in older saves: a boat already mended loads with all three
// pieces of kit aboard, so no old voyage is stopped short.

import type { SeaLight } from './water';
import { CRAFT, KIT_PIECES, type CraftKind, type KitPiece } from './tuning';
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
  /** Her kit aboard when she sank (kept). */
  kit: Record<KitPiece, boolean>;
  /** Her hold (good: count), kept. */
  hold: Record<string, number>;
}

export interface SeaState {
  /** The first boat's kit: bought once each, kept with her. */
  kit: Record<KitPiece, boolean>;
  /** Sea lights (the lightship, bell buoys): lit water of their own reach. */
  seaLights: SeaLight[];
  sunk: Sunk[];
  nextSunk: number;
  /**
   * (Sea order 15) The first boat has cast off once (`castOff('first', true)`): her steps are all done. A save from
   * before it, mended with her lamp oil aboard, reads as sailed.
   */
  sailed: boolean;
  /** (Slice 05) Her ships' upgrades by ship (`'first'` or a shipyard ship's id): ./upgrades.ts. Absent: level 0. */
  up: Record<string, Levels>;
  /**
   * (Sea 28) Her shipyards, each kept from the moment its slip of four Docks was first seen until every Dock of that
   * slip is taken up (./yard.ts `seeYards`). Absent in older saves: their yards are found again by their blocks.
   */
  yards: KeptYard[];
}

export function newSea(): SeaState {
  return { kit: { oil: false }, seaLights: [], sunk: [], nextSunk: 1, sailed: false, up: {}, yards: [] };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
const kitOf = (x: unknown, all: boolean): Record<KitPiece, boolean> => {
  const k = rec(x);
  // An old save's spyglass and grapnel (cut in Slice 03) are read and dropped.
  return { oil: all || k.oil === true };
};

/** Sea's part of a saved state read back. `mended`: the save's boat is mended (an older save then has all the kit). */
export function readSea(saved: unknown, mended: boolean): SeaState {
  const s = newSea();
  if (!saved || typeof saved !== 'object') {
    if (mended) for (const p of KIT_PIECES) s.kit[p] = true;
    s.sailed = mended;
    return s;
  }
  const o = rec(saved);
  s.kit = kitOf(o.kit, false);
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
        kit: kitOf(h.kit, false),
        hold,
      });
    }
  s.nextSunk = Math.max(1, num(o.nextSunk, 1), ...s.sunk.map((h) => h.id + 1));
  // A save from before Sea 15 has no word of it: mended with her oil aboard, she had cast off as she pleased.
  s.sailed = 'sailed' in o ? o.sailed === true && mended : mended && s.kit.oil;
  s.up = readUpgrades(o.up);
  s.yards = readKeptYards(o.yards);
  return s;
}
