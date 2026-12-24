// (Fighting 23) When a kraken is fair: her fleet's strength and the rest it gives between krakens, and the home
// waters where none ever rises or follows her. Pure. Owner: Fighting.
//
// Derek, 2026-12-19: "your harbor should be a safe space. That sea area shouldn't allow spawning krakens. Second,
// kraken spawn rates should scale with the strength of your fleet, like number of ships."
//
//   strength      the ships she owns, each weighted by kind (FAIR.weight: her first boat 1, a skiff 1, a cog 2, a
//                 pathfinder 2, a frigate 3, a galleon 4), and one more for every FAIR.levels upgrade levels across them
//   the rest      seconds of play between one kraken and the next: none at all below FAIR.least (her first boat and one
//                 small ship are never hunted); FAIR.slow at FAIR.least, shortening smoothly (geometrically) to
//                 FAIR.fast at FAIR.strong and above. The deep and wild water shorten it gently (FAIR.wild), never
//                 below FAIR.floor
//   home waters   the home harbour's water (World 12's bay: its middle, half width, half depth and the way out through
//                 its mouth, as the world plan tells it) and FAIR.mouth columns of sea past its mouth; on an older
//                 landing with no bay, FAIR.away columns round her home berth. Any of her shipyards' water, FAIR.yard
//                 columns round it, is a friendly harbour and as safe

import { ofBoats } from '@/empire/lights/sea/boats';
import { ofGifts } from '@/empire/lights/sea/gifts';
import { levelsOf, type Levels } from '@/empire/lights/sea/upgrades';

export const FAIR = {
  /** Strength a ship of each kind gives (the dinghy is her way home: as her first boat). */
  weight: { first: 1, dinghy: 1, skiff: 1, cog: 2, pathfinder: 2, frigate: 3, galleon: 4, ironclad: 6, ...ofGifts((g) => g.weight), ...ofBoats((b) => b.weight) } as Readonly<Record<string, number>>,
  /** One more strength for every this many upgrade levels across her ships. */
  levels: 2,
  /** No kraken below this strength. */
  least: 3,
  /** Seconds of play between krakens at `least` and at `strong` and above. */
  slow: 900,
  fast: 300,
  strong: 12,
  /** The rest times this in the deep, in rough water, in a storm (the strongest one only); never below `floor` seconds. */
  wild: { deep: 0.7, rough: 0.6, storm: 0.5 },
  floor: 120,
  /** Home waters: columns of sea past the bay's mouth, beside its sides, behind its back. */
  mouth: 12,
  side: 3,
  back: 3,
  /** Columns round her home berth on a landing with no bay (the old rule). */
  away: 45,
  /** Columns round a shipyard of hers: a friendly harbour. */
  yard: 14,
} as const;

/** A ship she owns, as strength counts her. */
export interface OwnedShip {
  kind: string;
  levels?: Readonly<Levels>;
}

/** Her fleet's strength: each ship by its kind, and one for every FAIR.levels upgrade levels across them. */
export function fleetStrength(ships: readonly OwnedShip[]): number {
  let n = 0, levels = 0;
  for (const s of ships) {
    n += FAIR.weight[s.kind] ?? 1;
    if (s.levels) levels += s.levels.hull + s.levels.guns + s.levels.sails;
  }
  return n + Math.floor(levels / FAIR.levels);
}

/** The ships she owns now, from the save: her first boat once mended, and every shipyard ship launched. */
export function shipsOwned(s: { boatRepaired?: boolean; ships?: readonly { id: number; kind: string; state: string }[]; sea?: { up?: Readonly<Record<string, Levels>> } | null }): OwnedShip[] {
  const up = s.sea?.up;
  const out: OwnedShip[] = [];
  if (s.boatRepaired) out.push({ kind: 'first', levels: levelsOf(up, 'first') });
  for (const sh of s.ships ?? []) if (sh.state !== 'building') out.push({ kind: sh.kind, levels: levelsOf(up, String(sh.id)) });
  return out;
}

/** How wild the water is where she sails: the deep, rough water, a storm, or none. */
export type Wild = 'deep' | 'rough' | 'storm' | null;

/** Seconds of play between krakens for a fleet of this strength (Infinity: none come), in water this wild. */
export function restFor(strength: number, wild: Wild = null): number {
  if (!(strength >= FAIR.least)) return Infinity;
  const e = Math.min(1, (strength - FAIR.least) / (FAIR.strong - FAIR.least));
  const calm = FAIR.slow * Math.pow(FAIR.fast / FAIR.slow, e);
  return wild ? Math.max(FAIR.floor, calm * FAIR.wild[wild]) : calm;
}

/** The home harbour as the world plan tells it (World 12): its middle (a column), half width, half depth, the way out. */
export interface Bay {
  x: number;
  z: number;
  across: number;
  deep: number;
  out: { x: number; z: number };
}

/** (x, z) lies in the bay's water or within FAIR.mouth columns past its mouth (a box round the bay: land in it is land). */
export function inBay(bay: Readonly<Bay>, x: number, z: number): boolean {
  const ol = Math.hypot(bay.out.x, bay.out.z) || 1;
  const ox = bay.out.x / ol, oz = bay.out.z / ol;
  const dx = x - (bay.x + 0.5), dz = z - (bay.z + 0.5);
  const u = dx * ox + dz * oz, v = Math.abs(dx * oz - dz * ox);
  return u >= -(bay.deep + FAIR.back) && u <= bay.deep + FAIR.mouth && v <= bay.across + FAIR.side;
}

/** Home waters: the home harbour and past its mouth (or round her berth, with no bay), or round any shipyard of hers. */
export function safeWater(x: number, z: number, home: { x: number; z: number }, bay: Readonly<Bay> | null | undefined, yards: readonly { x: number; z: number }[]): boolean {
  if (bay ? inBay(bay, x, z) : Math.hypot(x - home.x, z - home.z) < FAIR.away) return true;
  for (const y of yards) if (Math.hypot(x - y.x, z - y.z) < FAIR.yard) return true;
  return false;
}
