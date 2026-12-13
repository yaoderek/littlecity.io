// Lit water and the lamp (the Sea's core, 2026-12-13), pure. Owner: Sea.
//
//   lit water   the sea within LIT_WATER columns of the home pier, of every lit lighthouse or relit beacon, or
//               within its own reach of a sea light (the lightship, a bell buoy): calm and bright
//   dark        `darkAt`: columns from the nearest lit water, 0 inside it
//   the lamp    a craft's lamp carries her LAMP[kind] columns into the dark. `seaAt` says what she feels where
//               she is: `lamp` 1 in lit water falling evenly to 0 at her reach; `heavy` 1 past her reach or in
//               a rough patch she does not ride; `taking` 0 to 1 over the TAKING columns past her reach (at 1
//               she founders). All of it is a function of where she is: turning back mends it at once
//   rough patch a squall's patch (`{ x, z, radius, adds }`) adds its `adds` to the dark felt inside it; a cog or
//               a galleon rides it (85% speed, nothing added)

import { CRAFT, HEAVY, LAMP, LIT_WATER, TAKING, type CraftKind } from './tuning';

/** A source of lit water: its middle, and how far its light lies on the sea (LIT_WATER unless said). */
export interface SeaLight {
  id: string;
  x: number;
  z: number;
  reach: number;
}

/** A patch of rough sea (a squall's): it adds `adds` columns of dark to what is felt inside it. */
export interface RoughPatch {
  x: number;
  z: number;
  radius: number;
  adds: number;
}

/** What a craft feels where she is. */
export interface SeaFelt {
  /** Columns from the nearest lit water (0 inside it), rough patches included. */
  dark: number;
  /** 1 in lit water, falling evenly to 0 at her lamp's reach. */
  lamp: number;
  /** 1 past her reach, or inside a rough patch she does not ride. */
  heavy: 0 | 1;
  /** 0 to 1 over the TAKING columns past her reach: at 1 she founders. */
  taking: number;
  /** Her top speed's share here: HEAVY.speed in a heavy sea, HEAVY.ride riding a patch, else 1. */
  speed: number;
}

/** Columns from the nearest lit water at a point: 0 inside it. With no light at all, everything is far. */
export function darkAt(sources: readonly { x: number; z: number; reach?: number }[], x: number, z: number): number {
  let best = Infinity;
  for (const l of sources) best = Math.min(best, Math.max(0, Math.hypot(x - l.x, z - l.z) - (l.reach ?? LIT_WATER)));
  return best;
}

/** How far a craft's lamp carries her past lit water (the dinghy: none). */
export function lampOf(kind: CraftKind): number {
  return kind === 'dinghy' ? 0 : LAMP[kind];
}

/** A cog and a galleon ride a rough patch. */
export function ridesRough(kind: CraftKind): boolean {
  return kind === 'cog' || kind === 'galleon';
}

/** Speed and turn at the helm by kind. */
export function craftOf(kind: CraftKind): { top: number; turn: number } {
  return CRAFT[kind];
}

/** What a craft of `kind` feels at a point `dark` columns from lit water, with the rough patches. */
export function seaAt(kind: CraftKind, dark: number, patches: readonly RoughPatch[], x: number, z: number): SeaFelt {
  if (kind === 'dinghy') return { dark, lamp: 0, heavy: 0, taking: 0, speed: 1 };
  const rides = ridesRough(kind);
  let felt = dark;
  let inPatch = false;
  for (const p of patches) {
    if (Math.hypot(x - p.x, z - p.z) > p.radius) continue;
    inPatch = true;
    if (!rides) felt += p.adds;
  }
  const reach = lampOf(kind);
  const lamp = Math.max(0, Math.min(1, 1 - felt / reach));
  const heavy: 0 | 1 = felt > reach || (inPatch && !rides) ? 1 : 0;
  const taking = Math.max(0, Math.min(1, (felt - reach) / TAKING));
  const speed = heavy ? HEAVY.speed : inPatch && rides ? HEAVY.ride : 1;
  return { dark: felt, lamp, heavy, taking, speed };
}

/**
 * The next lighthouse to chase: of the dead ones, the nearest to the last one lit (to home before any). One
 * function, so the director's lighthouse slot can replace it.
 */
export function nextLighthouse<T extends { id: string; x: number; z: number }>(dead: readonly T[], lit: readonly { x: number; z: number }[], home: { x: number; z: number }): T | null {
  const from = lit[lit.length - 1] ?? home;
  let best: T | null = null, bd = Infinity;
  for (const d of dead) {
    const dist = Math.hypot(d.x - from.x, d.z - from.z);
    if (dist < bd) [bd, best] = [dist, d];
  }
  return best;
}
