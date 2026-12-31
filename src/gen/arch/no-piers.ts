import type { CellKey } from '@/core/grid';

// (Fighting 60) Arch cells that grow no pier: the bones inside a giant of the Empire's, which is drawn by hand. They are hidden
// while it is drawn, but a chunk drawn anew showed them for a moment or for good, and the piers under its raised arm stood out
// of it down to the sea, as posts under the houses it holds up. Nobody asks for any in Free build.

const asked: (() => readonly CellKey[])[] = [];
const cells = new Set<CellKey>();
/** `of` is asked for once, as the first arch is drawn. */
export const growNoPiers = (of: () => readonly CellKey[]): void => void asked.push(of);
/** All of them (the page tells the town's worker, which draws too: src/app/town-worker.ts). */
export function noPiers(): ReadonlySet<CellKey> {
  for (const of of asked.splice(0)) for (const c of of()) cells.add(c);
  return cells;
}
