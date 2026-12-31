// The walled city as the battle has it (Fighting 55; docs/studio/areas/wonders/orders/04-the-walled-city.md): where its ships lie, what
// each outpost is made of and when it is down, the shield over its middle. Pure data on the city's plan
// (../../wonders/walled-city/whole.ts, World's), in chart columns.
//
// Nothing here is counted in strikes: an outpost is down when its own blocks are. One with guns, when the last of them is silent; a mirror
// with its lens; the foundry and the generator's dome when half of what they were is rubble. What has too little left under it falls in
// (`givesWay`), as the towers do (../../wonders/walled-city/towers-fall.show.ts).

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import type { WarshipKind, WarshipSide } from '@/parts/actors/ships/warships/plan';
import { wonderOf } from '@/world/big/wonders';
import { ruinStage } from '@/world/damage';
import type { Berth } from '../foes/squadrons/squadrons.rules';
import { ACROSS, ORIGIN } from '../../wonders/great-lighthouse.plan';
import { GREATEST, INNER_TOWERS, POSTS, sideOf, type Post } from '../../wonders/walled-city/whole';

export const onChart = (p: { x: number; z: number }): { x: number; z: number } => ({ x: ORIGIN.x + p.x + 0.5, z: ORIGIN.z + p.z + 0.5 });
/** 0: outside the wall; 1: in the city; 2: within the inner wall. */
export const sideAt = (x: number, z: number): number => sideOf(Math.floor(x) - ORIGIN.x, Math.floor(z) - ORIGIN.z);

/** The shield: over the inner wall, its towers, the hill and the greatest dome. */
export const SHIELD = { ...onChart({ x: 117, z: 116 }), r: 52, high: 118 } as const;
export const GENERATOR = { id: 'generator', ...onChart(GREATEST), land: GREATEST.land, r: 10.6, top: 27 } as const;

// ── its ships ──
/** Those that lie at one water wake together. `guard`: within the inner wall, for the last stand; the flagship in its widest water, before the greatest dome. */
export type Water = 'harbour' | 'west' | 'east' | 'south' | 'north' | 'guard' | 'foundry';
const lies = (id: string, side: WarshipSide, kind: WarshipKind, x: number, z: number, heading: number): Berth => ({ id, kind, side, ...onChart({ x, z }), heading, with: id.split('-')[0]! });
export const BERTHS: Readonly<Record<Water, readonly Berth[]>> = {
  // (The harbour's names are v217's saves'.)
  harbour: [lies('harbour-great', 'red', 'firstrate', 88.5, 30, 0), lies('harbour-west', 'red', 'gunboat', 64, 31, 0), lies('harbour-mid', 'red', 'gunboat', 74, 30.5, 0), lies('harbour-east', 'red', 'gunboat', 83.5, 30.5, 0)],
  west: [lies('west-great', 'iron', 'cruiser', 50, 147, 90), lies('west-1', 'iron', 'gunboat', 44, 153, 60), lies('west-2', 'iron', 'gunboat', 58, 152, 300)],
  east: [lies('east-great', 'red', 'firstrate', 169, 125, 15), lies('east-1', 'red', 'gunboat', 166, 136, 0), lies('east-2', 'red', 'gunboat', 167, 111, 0)],
  south: [lies('south-great', 'iron', 'cruiser', 133, 171, 45), lies('south-1', 'iron', 'gunboat', 124, 164, 90)],
  north: [lies('north-1', 'red', 'dart', 154, 83, 135), lies('north-2', 'red', 'dart', 161, 79, 60), lies('north-3', 'red', 'dart', 169, 75, 90)],
  guard: [lies('guard-great', 'iron', 'battleship', 118, 143, 270), lies('guard-1', 'iron', 'gunboat', 130, 82, 130), lies('guard-2', 'iron', 'gunboat', 142, 121, 200)],
  // (Built anew while it stands: never in the save.)
  foundry: [lies('foundry-0', 'iron', 'gunboat', 113, 193, 90)],
};
export const WATERS = Object.keys(BERTHS) as Water[];
export const waterOf = (berth: string): Water => berth.split('-')[0] as Water;
/** The prison's own, hers once it is broken. */
export const PRISONERS = [[193, 94, 150], [194, 99, 135], [187, 93, 90]].map(([x, z, heading]) => ({ ...onChart({ x: x!, z: z! }), heading: heading! }));

// ── its outposts ──
export const postAt = (id: string): Post | undefined => POSTS.find((p) => p.id === id);
/** The level of a mirror's lens, its middle (levels over the sea's floor). */
export const LENS = 9 + 1.5;
export interface Building {
  id: string;
  x: number;
  z: number;
  /** How far out it reaches (columns), its lowest level and its highest. */
  r: number;
  land: number;
  top: number;
  /** It falls in where a level of it has no more than this share left standing. */
  on: number;
}
/** What falls by its blocks alone, no guns on it. */
export const BUILDINGS: readonly Building[] = [
  ...POSTS.filter((p) => !p.guns.length).map((p): Building => ({ id: p.id, ...onChart(p), r: p.kind === 'mirror' ? 4.3 : 9.5, land: p.land, top: p.kind === 'mirror' ? p.land + 16 : p.land + 10, on: p.kind === 'mirror' ? 0.5 : 0 })),
  { ...GENERATOR, on: 0.4 },
];
export const buildingAt = (id: string): Building | undefined => BUILDINGS.find((b) => b.id === id);

/** A building's own blocks on the chart by its levels, as the city was built. */
const cells = new Map<string, CellKey[][]>();
/** (Platform 44) The same as the page's build found them: the city's recipe, half a second of a slow laptop's start, is followed only where it is asked for. */
export const giveLevels = (made: readonly (readonly [string, CellKey[][]])[]): void => made.forEach(([id, l]) => cells.set(id, l));
export function levelsOf(b: Building): readonly (readonly CellKey[])[] {
  let out = cells.get(b.id);
  if (out) return out;
  out = Array.from({ length: b.top - b.land }, () => []);
  for (const [c, q] of wonderOf('great-lighthouse')?.blocks ?? []) {
    const y = keyY(c), x = ORIGIN.x + keyX(c), z = ORIGIN.z + keyZ(c);
    if (y < b.land || y >= b.top || Math.hypot(x + 0.5 - b.x, z + 0.5 - b.z) > b.r || q.kind === 'tree' || q.kind === 'dock') continue;
    out[y - b.land]!.push(key(x, y, z));
  }
  while (out.length && !out[out.length - 1]!.length) out.pop();
  cells.set(b.id, out);
  return out;
}
export const stands = (w: World, c: CellKey): boolean => {
  const b = w.blocks.get(c);
  return !!b && ruinStage(b.ruin) < 3;
};
/** Its blocks stand on this world, as built or broken; false: another thing does (an old save's), or it is not there yet. */
export const laidIn = (w: World, b: Building): boolean => levelsOf(b)[0]?.some((c) => w.blocks.has(c)) ?? false;
const shareOf = (w: World, list: readonly CellKey[]): number => (list.length ? list.reduce((n, c) => n + (stands(w, c) ? 1 : 0), 0) / list.length : 1);
export function isDown(w: World, b: Building): boolean {
  if (!laidIn(w, b)) return false;
  const all = levelsOf(b);
  if (b.id.startsWith('mirror')) return !all.flat().some((c) => w.blocks.get(c)?.kind === 'lighthouse' && stands(w, c));
  return shareOf(w, all.flat()) < 0.5;
}
/** What is left of the level that gives, if one does. */
export function givesWay(w: World, b: Building): CellKey[] | null {
  if (!b.on) return null;
  const all = levelsOf(b);
  // (Its foot and what bears; the caps on top come down with them.)
  for (const list of all.slice(0, Math.ceil(all.length * 0.7))) {
    if (list.length < 9) continue;
    const share = shareOf(w, list);
    if (share > 0 && share <= b.on) return list.filter((c) => stands(w, c));
  }
  return null;
}

// ── how high all of it stands: where a light from above does not reach ──
let heights: { of: World | null; top: Uint8Array } = { of: null, top: new Uint8Array(0) };
/** The level of the top of what stands at a chart column (0: open water). */
export function topAt(w: World | null, x: number, z: number): number {
  const sx = x - ORIGIN.x, sz = z - ORIGIN.z;
  if (sx < 0 || sz < 0 || sx >= ACROSS || sz >= ACROSS) return 0;
  if (heights.of !== w || !heights.top.length) heights = { of: w, top: new Uint8Array(ACROSS * ACROSS).fill(255) };
  const i = sx + sz * ACROSS, had = heights.top[i]!;
  if (had !== 255) return had;
  const land = wonderOf('great-lighthouse')?.height[i] ?? 0;
  let y = 27;
  while (y >= land && !(w && stands(w, key(x, y, z)))) y--;
  return (heights.top[i] = Math.max(land, y + 1));
}
export { INNER_TOWERS };
