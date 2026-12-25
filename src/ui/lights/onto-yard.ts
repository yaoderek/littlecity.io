// (Home 30) With a Dock or a House in hand, a click on the shipyard builds onto it. Owner: Home.
//
// Pointed at the yard's own pieces, the click is that piece's: where it fits as pointed (against a wall, on a roof), there;
// else (a Dock on a deck, a House on a Dock) the nearest square joined to the yard where it may go, a pale square of its
// next part a little before another. The card opens with an empty hand only (src/life/lights/taps.ts `card`). Pure.

import { CELL_H, key, keyX, keyY, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import { isBoathouse, type Yard } from '@/empire/lights-api';
import { PART_OF, PIECE } from '@/empire/lights/sea/yard';
import { rayBox, yardBoxes, type Pointed } from '@/life/lights/ships/yard-hover';

type V3 = readonly [number, number, number];
/** How much nearer a pale square of the yard's next part counts (columns). */
const PALE = 0.6;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * The cell a click along the ray builds on, or null: the ray meets no yard, or what it points at (`target`, the plain
 * pick's) does already. `lay(x, z)`: the cell there where one of the piece may be built on its own ground, or null.
 */
export function ontoYard(yards: readonly (Pointed & Pick<Yard, 'grow'>)[], piece: 'dock' | 'house', o: V3, d: V3, target: CellKey, lay: (x: number, z: number) => CellKey | null): CellKey | null {
  const at = { x: o[0], y: o[1], z: o[2] }, to = { x: d[0], y: d[1], z: d[2] };
  let yard: (typeof yards)[number] | null = null, t = Infinity;
  for (const y of yards) {
    // (Sea 43: a boathouse too; Houses are nothing to it.)
    for (const b of yardBoxes({ ...y, pieces: [] })) {
      const k = rayBox(at, to, b);
      if (k !== null && k < t) [t, yard] = [k, y];
    }
    for (const p of y.pieces ?? [])
      for (const b of yardBoxes({ pieces: [p] })) {
        // (The Docks themselves, not the room for a hull over the slip.)
        const k = rayBox(at, to, p.kind === 'slip' ? { ...b, y1: CELL_H } : b);
        if (k !== null && k < t) [t, yard] = [k, y];
      }
  }
  if (!yard?.pieces || (piece === 'house' && yard.house !== undefined)) return null;
  const cols = [...yard.pieces!.flatMap((p) => p.cols), ...(yard.grow?.onto ?? [])];
  const own = new Set(cols.map((c) => `${c.x},${c.z}`));
  const joined = (x: number, z: number): boolean => SIDES.some(([dx, dz]) => own.has(`${x + dx},${z + dz}`));
  if (target !== NO_CELL) {
    const x = keyX(target), z = keyZ(target);
    // As pointed: on its own ground beside the yard, or a House on a House of it.
    if (joined(x, z) && lay(x, z) === target) return null;
    if (piece === 'house' && yard.pieces!.some((p) => p.y > 0 && p.cols.some((c) => c.x === x && c.z === z)) && keyY(target) > 1) return null;
  }
  const slip = yard.pieces!.find((p) => p.kind === 'slip');
  /** Straight out past the slip's long run: her ships' way to the sea. */
  const ahead = (x: number, z: number): boolean => {
    if (!slip) return false;
    const out = (x - slip.x) * slip.dx + (z - slip.z) * slip.dz, across = (x - slip.x) * -slip.dz + (z - slip.z) * slip.dx;
    return out >= PIECE.slip.long && across >= 0 && across <= 1;
  };
  const g = yard.grow, pale = new Set(g && PART_OF[g.part].piece === piece ? g.cols.map((c) => `${c.x},${c.z}`) : []);
  const px = o[0] + d[0] * t, pz = o[2] + d[2] * t;
  let best: CellKey | null = null, least = Infinity;
  const told = new Set<string>();
  for (const c of cols)
    for (const [dx, dz] of SIDES) {
      const x = c.x + dx, z = c.z + dz, id = `${x},${z}`;
      if (told.has(id) || own.has(id) || ahead(x, z)) continue;
      told.add(id);
      const far = Math.hypot(x + 0.5 - px, z + 0.5 - pz) - (pale.has(id) ? PALE : 0);
      if (far >= least) continue;
      const cell = lay(x, z);
      if (cell !== null) [best, least] = [cell, far];
    }
  return best;
}

/** Her yards to build onto: (Sea 43) a boathouse's Docks built onto it already are its own. */
export const yardsToBuild = (list: readonly Yard[]): (Pointed & Pick<Yard, 'grow'>)[] =>
  list.map((y) => !isBoathouse(y) ? y : ({ pieces: y.pieces ?? [], house: y.house, rot: y.rot, grow: { part: 'quay', cols: [], y: 0, onto: y.onto.map((c) => ({ x: keyX(c), z: keyZ(c) })) } }));

/** A piece's cell on the ground of a column of level `h`: a Dock on the water, a House on the land; null: not its ground. */
export const onGround = (piece: 'dock' | 'house', x: number, z: number, h: number): CellKey | null => (piece === 'dock' ? (h === 0 ? key(x, 0, z) : null) : h > 0 ? key(x, h, z) : null);
