// Whose is what of the World Tree is drawn (World 20): each face goes with the bone nearest to it, and stands and falls with it.
// Owner: World. Pure.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { MeshData } from '@/gen/mesh';
import { ACROSS, ROCK } from './shape';

const HIGH = 66, N = ACROSS;
/** What lies on the rock itself goes with no bone: it stands. */
const FOOT = ROCK * CELL_H + 0.4;

/** Every place about the tree, and the bone nearest to it (its number in `cells`; -1: none). Places are about its foot. */
export class Owners {
  private readonly of = new Int16Array(N * N * HIGH).fill(-1);

  constructor(private readonly cells: readonly CellKey[], private readonly x0: number, private readonly z0: number) {}
  /** Finds them, some thousands at a time. */
  *find(): Generator<void, void> {
    const { cells, x0, z0, of } = this;
    // (Platform 35) Every place once, in the order they are come to: with a list for each place's neighbours it left 140 MB behind.
    const all = new Int32Array(of.length);
    let end = 0;
    cells.forEach((c, i) => {
      const at = keyX(c) - x0 + (keyZ(c) - z0) * N + keyY(c) * N * N;
      of[at] = i;
      all[end++] = at;
    });
    // (Outward from all of them at once, a square a round.)
    for (let k = 0; k < end; k++) {
      if (k % 6000 === 5999) yield;
      const at = all[k]!, me = of[at]!, x = at % N, z = Math.floor(at / N) % N, y = Math.floor(at / (N * N));
      if (x > 0 && of[at - 1] === -1) of[(all[end++] = at - 1)] = me;
      if (x < N - 1 && of[at + 1] === -1) of[(all[end++] = at + 1)] = me;
      if (z > 0 && of[at - N] === -1) of[(all[end++] = at - N)] = me;
      if (z < N - 1 && of[at + N] === -1) of[(all[end++] = at + N)] = me;
      if (y > 0 && of[at - N * N] === -1) of[(all[end++] = at - N * N)] = me;
      if (y < HIGH - 1 && of[at + N * N] === -1) of[(all[end++] = at + N * N)] = me;
    }
  }
  /** The bone a place goes with, or -1: the rock's. */
  at(x: number, y: number, z: number): number {
    if (y < FOOT) return -1;
    const c = (v: number, n: number): number => Math.max(0, Math.min(n - 1, Math.floor(v)));
    return this.of[c(x + N / 2, N) + c(z + N / 2, N) * N + c(y / CELL_H, HIGH) * N * N]!;
  }
}

/** The tone of a broken place's inside, by what broke. */
const HEART = [226, 186, 134], SHADE = [84, 122, 88];
/**
 * What of a mesh is kept: the faces `keep` says (by the bone they go with; `about` the mesh's own place). By a broken edge the
 * inside is seen: `torn` faces are given a back.
 */
export function sift(mesh: MeshData, about: readonly [number, number, number], owners: Owners, keep: (bone: number) => boolean, torn: ((bone: number) => boolean) | null, leaves: boolean): MeshData | null {
  const p = mesh.position, n = p.length / 9, take: number[] = [], back: number[] = [];
  for (let t = 0; t < n; t++) {
    const i = t * 9, o = owners.at((p[i]! + p[i + 3]! + p[i + 6]!) / 3 + about[0], (p[i + 1]! + p[i + 4]! + p[i + 7]!) / 3 + about[1], (p[i + 2]! + p[i + 5]! + p[i + 8]!) / 3 + about[2]);
    if (!keep(o)) continue;
    take.push(t);
    if (torn?.(o)) back.push(t);
  }
  if (!take.length) return null;
  if (take.length === n && !back.length) return mesh;
  const v = (take.length + back.length) * 3;
  const out: MeshData = { position: new Float32Array(v * 3), normal: new Float32Array(v * 3), color: new Uint8Array(v * 3), pattern: new Uint8Array(v), inkId: new Uint16Array(v), edge: new Float32Array(v), sway: new Float32Array(v) };
  let o = 0;
  const copy = (from: number, turn: boolean): void => {
    for (let q = 0; q < 3; q++, o++) {
      const i = from * 3 + (turn ? 2 - q : q);
      for (let d = 0; d < 3; d++) {
        out.position[o * 3 + d] = p[i * 3 + d]!;
        out.normal[o * 3 + d] = turn ? -mesh.normal[i * 3 + d]! : mesh.normal[i * 3 + d]!;
        out.color[o * 3 + d] = turn ? (leaves ? SHADE : HEART)[d]! : mesh.color[i * 3 + d]!;
      }
      out.pattern[o] = mesh.pattern[i]!;
      out.inkId[o] = mesh.inkId[i]!;
      out.edge[o] = mesh.edge[i]!;
      out.sway[o] = mesh.sway[i]!;
    }
  };
  for (const t of take) copy(t, false);
  for (const t of back) copy(t, true);
  return out;
}
