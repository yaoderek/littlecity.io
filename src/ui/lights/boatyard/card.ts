// The Boatyard's card (Sea 43), in the shipyard's own card (../shipyard.ts): what differs is said here. Owner: Sea. Pure.
//
//   its title    "Boatyard · level 2 of 3"
//   its tiles    every boat there is, what it builds now first; a boat it cannot build yet says how many more Docks the yard
//                wants for her. Three bars: how fast she is, how she turns, how far she sees
//   to grow      the Docks still to build onto it, and the boats they open; a slip with a Dock gone says so first

import { keyX, keyZ } from '@/core/grid';
import type { Boatyard, Ship, ShipKind } from '@/empire/lights-api';
import { boatsOpenedAt, LEVELS } from '@/empire/lights/sea/boatyard';
import { BOATS, isBoat, type BoatKind } from '@/empire/lights/sea/boats';
import { CRAFT, LAMP } from '@/empire/lights/sea/tuning';
import type { YardCard } from '../shipyard';
import lines from './boatyard.lines';

export const boatName = (k: BoatKind): string => lines.line(`boatyard.name-${k}`);
export const boatRole = (k: BoatKind): string => lines.line(`boatyard.role-${k}`);
export const boatFor = (k: BoatKind): string => lines.line(`boatyard.for-${k}`);
export const boatyardTitle = (c: Pick<YardCard, 'level' | 'of'>): string => lines.line('boatyard.level', { n: c.level, of: c.of });
export const growTitle = (): string => lines.line('boatyard.grow');
export const turningWord = (): string => lines.line('boatyard.turning');

/** Her three bars among the boats, 0–1. */
export function boatBars(k: ShipKind, among: readonly ShipKind[]): { speed: number; turning: number; sight: number } {
  const most = (f: (x: ShipKind) => number): number => Math.max(...among.map(f));
  const sees = (x: ShipKind): number => LAMP[x] * (isBoat(x) ? (BOATS[x].sees ?? 1) : 1);
  return { speed: CRAFT[k].top / most((x) => CRAFT[x].top), turning: CRAFT[k].turn / most((x) => CRAFT[x].turn), sight: sees(k) / most(sees) };
}

/**
 * (Home 30) What a Boatyard says as `n` Docks are held where they would join it at (x, z), as a shipyard does (../shipyard.ts
 * `becomesLine`): the level they make and the boats it opens, or how many more make it. Null: they join none that grows.
 */
export function boatyardBecomes(yards: readonly Pick<Boatyard, 'slip' | 'more' | 'onto' | 'pieces'>[], piece: string, x: number, z: number, n = 1): string | null {
  if (piece !== 'dock') return null;
  const beside = (cx: number, cz: number): boolean => Math.abs(cx - x) + Math.abs(cz - z) <= 1;
  for (const y of yards) {
    if (y.slip === 0 || y.more === null) continue;
    if (!y.pieces?.some((p) => p.cols.some((c) => beside(c.x, c.z))) && !y.onto.some((c) => beside(keyX(c), keyZ(c)))) continue;
    const k = y.more - n, level = y.slip + 1, boats = boatsOpenedAt(level).map(boatName).join(', ');
    return k > 0 ? lines.line('boatyard.becomes-more', { k, n: level, boats }) : lines.line('boatyard.becomes', { n: level, boats });
  }
  return null;
}

export function boatyardCardOf(y: Pick<Boatyard, 'slip' | 'top' | 'offers' | 'building' | 'more' | 'onto'>, gold: number, ships: readonly Pick<Ship, 'id' | 'kind' | 'state' | 'progress'>[], launched: number | null, blocks = Infinity): YardCard {
  const level = y.slip, of = y.top ?? level;
  const on = y.building !== null ? ships.find((x) => x.id === y.building) : undefined;
  const out = launched !== null ? ships.find((x) => x.id === launched && x.state !== 'building') : undefined;
  const slip: YardCard['slip'] = on ? { state: 'building', id: on.id, kind: on.kind, progress: on.progress } : out ? { state: 'launched', id: out.id, kind: out.kind } : { state: 'free' };
  const tiles = y.offers
    .map((x) => {
      const need = isBoat(x.kind) ? BOATS[x.kind].level : 1, can = level >= need;
      const docks = level === 0 ? (y.more ?? 0) : LEVELS[need - 1]! - y.onto.length;
      return { kind: x.kind, price: x.price, can, short: Math.max(0, x.price - gold), blocks: x.blocks ?? 0, shortBlocks: Math.max(0, (x.blocks ?? 0) - blocks), need: can ? null : lines.line('boatyard.why-docks', { n: docks }), show: false, need0: need };
    })
    .sort((a, b) => Number(b.can) - Number(a.can) || a.need0 - b.need0 || a.price - b.price)
    .map(({ need0: _n, ...tile }) => tile);
  const said = level === 0 ? lines.line('boatyard.mend', { n: y.more ?? 1 }) : y.more === null ? lines.line('boatyard.top') : lines.line('boatyard.next', { n: y.more, boats: boatsOpenedAt(level + 1).map(boatName).join(', ') });
  return { level, of, slip, tiles, grow: { said, show: false, top: level > 0 && y.more === null } };
}
