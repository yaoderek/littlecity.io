// (Platform 33) The town worker's side, as plain functions (./town.worker.ts posts what `handle` answers; the test calls
// it): it works districts out (src/resolve/district-work.ts) and draws their pieces with the very generators the page
// has. A generator may read only what its structure's hash covers, which lies in the structure's own district, so the
// district's own plan is all it needs. The last few districts' plans are kept: a district's pieces follow its shape.

import type { CellKey } from '@/core/grid';
import { growNoPiers } from '@/gen/arch/no-piers';
import type { StructureId } from '@/resolve/plan';
import { cutResult, type DistrictHead, type DistrictPiece } from '@/resolve/district-pieces';
import { planOf, runDistrict, type DistrictJob } from '@/resolve/district-work';
import type { Mat4Like } from '@/core/mat4';
import type { StyleValue } from '@/core/style';
import { finishSteps } from '@/gen/api';
import { allGenerators, allParts } from '@/gen/discover';
import type { MeshData } from '@/gen/mesh';
import type { ShapePlan } from '@/resolve/plan';
import { applyStyles, packMeshes, type PackedPart } from '@/render/tiles/tile-build';

/** Districts whose plans the worker keeps, the least lately used let go first: the page keeps the same list (`Kept`). */
export const PLANS_KEPT = 6;

/** The last few of something by number: the worker's plans, and the page's own note of which those are. */
export class Kept<T> {
  private readonly map = new Map<number, T>();
  get(no: number): T | undefined {
    const v = this.map.get(no);
    if (v === undefined) return undefined;
    this.map.delete(no);
    this.map.set(no, v);
    return v;
  }
  put(no: number, v: T): void {
    this.map.delete(no);
    this.map.set(no, v);
    if (this.map.size > PLANS_KEPT) this.map.delete(this.map.keys().next().value!);
  }
}

export type ToTown =
  /** The style values as they are on the page (sent again when styleVersion() moves). */
  | { t: 'style'; values: [string, Record<string, StyleValue>][]; noPiers?: readonly CellKey[] }
  /** A district to work out; `of` null: its plan is kept. */
  | { t: 'district'; id: number; no: number; dress: boolean; of: DistrictJob | null }
  /** Pieces of a district to draw. */
  | { t: 'pieces'; id: number; no: number; ids: readonly StructureId[]; of: DistrictJob | null };

export interface DrawnPieces {
  id: number;
  /** Every piece's vertices, side by side (./../render/tiles/tile-build.ts packMeshes), handed over. */
  buffer: ArrayBuffer;
  /** Each piece asked for, in order: null where the district has no such structure. */
  pieces: ({ id: StructureId; hash: number; part: PackedPart; anchors: Record<string, Mat4Like>; ms: number } | null)[];
}
export type FromTown =
  /** A district worked out: how much there is of it, and then that many pieces of the plan. */
  | { t: 'district'; r: DistrictHead }
  | { t: 'plan'; p: DistrictPiece }
  | { t: 'pieces'; r: DrawnPieces }
  | { t: 'failed'; why: string };

export function createTownHost(): { handle(msg: ToTown): FromTown[] } {
  const plans = new Kept<{ job: DistrictJob; plan: ShapePlan }>();
  const kept = (no: number, of: DistrictJob | null): { job: DistrictJob; plan: ShapePlan } => {
    const had = plans.get(no);
    if (had) return had;
    if (!of) throw new Error(`district ${no} is not kept`);
    const now = { job: of, plan: planOf(of) };
    plans.put(no, now);
    return now;
  };
  return {
    handle(msg) {
      if (msg.t === 'style') {
        applyStyles(msg.values);
        const { noPiers } = msg;
        if (noPiers) growNoPiers(() => noPiers);
        return [];
      }
      const { job, plan } = kept(msg.no, msg.of);
      if (msg.t === 'district') {
        const { head, pieces } = cutResult(runDistrict({ ...job, id: msg.id, dress: msg.dress }, plan));
        return [{ t: 'district', r: head }, ...pieces.map((p) => ({ t: 'plan', p }) as const)];
      }
      const gens = allGenerators(), parts = allParts();
      const meshes: (MeshData | null)[] = [];
      const drawn = msg.ids.map((id) => {
        const s = plan.structures.get(id);
        if (!s) {
          meshes.push(null);
          return null;
        }
        const t0 = performance.now(), out = finishSteps(gens.steps(s, plan, parts));
        meshes.push(out.mesh);
        return { id, hash: s.hash, anchors: out.anchors, ms: performance.now() - t0 };
      });
      const { buffer, parts: packed } = packMeshes(meshes);
      return [{ t: 'pieces', r: { id: msg.id, buffer, pieces: drawn.map((d, i) => d && { ...d, part: packed[i]! }) } }];
    },
  };
}
