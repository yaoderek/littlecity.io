// The dock card's side in the town (Slice 05): her ships and where each one is, and a click on a dock where a ship
// of hers lies. Owner: Ships. The card itself is src/ui/lights/dock.ts.
//
//   her ships   the first boat (mended and afloat) and every shipyard ship launched, first boat first, then by id;
//               where each one is: at the helm, following her, on a trade route, lying at a dock (within DOCK.lies
//               columns of a dock square of hers, the first boat's pier, a pier she built, the shipyard's quay), or
//               out at sea (left lying where the helm let her go). A sunk ship is no longer hers: not listed.
//   the click   every dock square (a `dock` block at the water's level) within DOCK.lies columns of a ship of hers
//               lying at a dock is a tap target: a click on it opens the card on the nearest such ship. Squares of
//               the shipyard's slip are the yard's (its card); at most DOCK.cap squares.

import { keyX, keyY, keyZ, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire, Ship } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import fleet from '../fighting/fleet/fleet.rules';
import { addTapTargets, hitSphere } from '../taps';

export const DOCK = {
  /** A ship lies at a dock within this many columns of one of its squares (her middle to the square's). */
  lies: 3.2,
  /** The sphere a dock square is clicked by (columns), and its height over the water. */
  r: 0.8,
  up: 0.25,
  /** Dock squares made clickable at most. */
  cap: 80,
} as const;

export type DockWhere = 'helm' | 'following' | 'route' | 'dock' | 'sea';
export type DockKind = 'first' | Ship['kind'];

export interface DockShip {
  ship: 'first' | number;
  kind: DockKind;
  where: DockWhere;
  /** Where she is (NaN: not known, as a ship on her route the fleet does not sail). */
  x: number;
  z: number;
}

const squaresBy = new WeakMap<World, { x: number; z: number }[]>();
/** The dock squares of the world (a `dock` block at the water's level), as columns; worked out once a world. */
export function dockSquares(w: World): { x: number; z: number }[] {
  let out = squaresBy.get(w);
  if (out) return out;
  out = [];
  for (const [c, b] of w.blocks) if (b.kind === 'dock' && keyY(c) === 0) out.push({ x: keyX(c) + 0.5, z: keyZ(c) + 0.5 });
  squaresBy.set(w, out);
  return out;
}

/** Her ships, first boat first, and where each one is. `squares`: the dock squares (for "at the dock"). */
export function dockShips(e: Empire, squares: readonly { x: number; z: number }[] | null): DockShip[] {
  const f = contentOf(e, fleet);
  const seen = f?.ships() ?? [];
  const by = new Map(seen.map((s) => [s.ship, s]));
  const atDock = (x: number, z: number): boolean => !!squares && Number.isFinite(x) && squares.some((q) => Math.hypot(q.x - x, q.z - z) <= DOCK.lies);
  const out: DockShip[] = [];
  const add = (ship: 'first' | number, kind: DockKind, route: boolean): void => {
    const v = by.get(ship);
    const x = v?.x ?? NaN, z = v?.z ?? NaN;
    const where: DockWhere = route ? 'route' : v?.helm ? 'helm' : v?.following ? 'following' : !v || !v.out || atDock(x, z) ? 'dock' : 'sea';
    out.push({ ship, kind, where, x, z });
  };
  if (by.has('first')) add('first', 'first', false);
  for (const s of [...e.ships()].sort((a, b) => a.id - b.id)) {
    if (s.state === 'building') continue;
    // (Sunk: gone from her ships; a ship the fleet calls gone, going down now, is not listed either.)
    if (s.state !== 'route' && f && !by.has(s.id)) continue;
    add(s.id, s.kind, s.state === 'route');
  }
  return out;
}

/**
 * A click on a dock square where a ship of hers lies opens the dock card on her (`open`, with the square's middle
 * to stand the card beside). Returns the unregister.
 */
export function addDockTaps(stage: LifeStage, o: { empire(): Empire; world(): World; busy(): boolean; open(ship: 'first' | number, at: { x: number; y: number; z: number }): void; slip?(x: number, z: number): boolean }): () => void {
  const squaresOf = (): { x: number; z: number }[] => dockSquares(o.world());
  return addTapTargets(stage, () => {
    if (o.busy()) return [];
    const squares = squaresOf();
    if (!squares.length) return [];
    const lying = dockShips(o.empire(), squares).filter((s) => s.where === 'dock' && Number.isFinite(s.x));
    if (!lying.length) return [];
    const out: { hit: (a: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }) => number | null; act: () => void; card?: boolean }[] = [];
    for (const q of squares) {
      if (out.length >= DOCK.cap) break;
      if (o.slip?.(q.x, q.z)) continue;
      let best: DockShip | null = null, bd = Infinity;
      for (const s of lying) {
        const d = Math.hypot(s.x - q.x, s.z - q.z);
        if (d <= DOCK.lies && d < bd) [best, bd] = [s, d];
      }
      if (!best) continue;
      const c = { x: q.x, y: SEA_Y + DOCK.up, z: q.z }, ship = best.ship;
      out.push({ hit: (a, d) => hitSphere(a, d, c, DOCK.r), act: () => o.open(ship, c), card: true });
    }
    return out;
  });
}
