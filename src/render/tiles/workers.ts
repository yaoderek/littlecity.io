// (Tiles 2) The pool of tile builders (docs/performance/05-quadtree-tiles.md §4.8): meshing in a pool of workers, as
// Sodium's and Minecraft's chunk-builder threads. The main thread posts jobs (./tile-build.ts), keeps each worker's copy
// of the chart and the style values up to date, and collects the results; the view uploads them a few a frame and
// gives each buffer back to the worker that made it, so steady building allocates nothing new on either side.

import { SIZE_X } from '@/core/grid';
import { styleVersion } from '@/core/style';
import type { Terrain } from '@/core/world';
import { movedColumns } from '@/terrain/moved';
import { styleSnapshot, type TileJob, type TileResult, type ToWorker } from './tile-build';

/** Workers the page runs already, besides these: near generation, the chart's painter, geography. */
export const OTHER_WORKERS = 3;
/** Jobs a worker holds at once: one building, one waiting (so it never idles until the next frame posts). */
const DEPTH = 2;

/** How many builders: one a core, less the page's own thread and the other workers, 1 to 4. */
export function poolSize(cores: number | undefined): number {
  return Math.max(1, Math.min(4, (cores ?? 4) - 1 - OTHER_WORKERS));
}

/** A result as it arrived, with the worker it came from (its buffer goes back there). */
export interface Arrived extends TileResult {
  from: number;
  failed?: string;
}

export class TileWorkers {
  private readonly workers: Worker[] = [];
  private readonly load: number[] = [];
  /** (Tiles 5) The transfer list of a job's post, one array reused. */
  private readonly transfer: ArrayBuffer[] = [];
  /** Results in, oldest first, for the view to upload (`take`). */
  readonly done: Arrived[] = [];
  private terrain: Terrain | null = null;
  private size = 0;
  private style = -1;
  /** Jobs posted and results in (the view's stats). */
  posted = 0;
  arrived = 0;
  /** Milliseconds the workers spent building, since the stats last read it. */
  workMs = 0;

  private constructor(n: number, make: () => Worker) {
    for (let i = 0; i < n; i++) {
      const w = make();
      w.onmessage = (e: MessageEvent<Arrived>) => {
        this.load[i]!--;
        this.arrived++;
        this.workMs += e.data.ms;
        e.data.from = i;
        this.done.push(e.data);
      };
      this.workers.push(w);
      this.load.push(0);
    }
  }

  /** A pool, or null where there is no Worker (tests in Node): the view then builds on its own thread. */
  static create(n = poolSize(typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined)): TileWorkers | null {
    if (typeof Worker === 'undefined') return null;
    try {
      return new TileWorkers(n, () => new Worker(new URL('./tile-build.worker.ts', import.meta.url), { type: 'module' }));
    } catch {
      return null;
    }
  }

  get count(): number {
    return this.workers.length;
  }
  /** Jobs that can be posted now. */
  free(): number {
    let n = 0;
    for (const l of this.load) n += Math.max(0, DEPTH - l);
    return n;
  }
  /** Jobs out. */
  busy(): number {
    let n = 0;
    for (const l of this.load) n += l;
    return n;
  }

  /** The workers' copy of the chart is this one's. */
  has(terrain: Terrain): boolean {
    return terrain === this.terrain;
  }

  /**
   * Each worker's copy of the chart made the same as `terrain`: all of it for a new chart, else the rectangle where it
   * differs from the one sent last (an edit, a district worked out). Call before posting jobs that read it.
   */
  syncTerrain(terrain: Terrain): void {
    if (terrain === this.terrain) return;
    const old = this.terrain;
    const whole = old === null || this.size !== SIZE_X || old.height.length !== terrain.height.length;
    this.terrain = terrain;
    this.size = SIZE_X;
    if (whole) {
      for (const w of this.workers) {
        const height = terrain.height.slice(), material = terrain.material.slice();
        w.postMessage({ t: 'terrain', size: SIZE_X, seed: terrain.seed, height, material } satisfies ToWorker, [height.buffer, material.buffer]);
      }
      return;
    }
    const moved = movedColumns(old, terrain);
    const dirty = moved ? rectOf(moved) : changedRect(old.height, terrain.height, changedRect(old.material, terrain.material, null));
    if (!dirty) return;
    const [x0, z0, x1, z1] = dirty, w = x1 - x0, d = z1 - z0;
    const height = new Uint8Array(w * d), material = new Uint8Array(w * d);
    for (let z = 0; z < d; z++) {
      const at = (z0 + z) * SIZE_X + x0;
      height.set(terrain.height.subarray(at, at + w), z * w);
      material.set(terrain.material.subarray(at, at + w), z * w);
    }
    // (Small: the rectangle of an edit. Copied to each worker by the structured clone.)
    for (const wk of this.workers) wk.postMessage({ t: 'patch', x0, z0, w, d, height, material } satisfies ToWorker);
  }

  /** Each worker's style values made the same as the main thread's (when styleVersion() moved). */
  syncStyle(): void {
    const v = styleVersion();
    if (v === this.style) return;
    this.style = v;
    const values = styleSnapshot();
    for (const w of this.workers) w.postMessage({ t: 'style', values } satisfies ToWorker);
  }

  /**
   * Posts a job to the least busy worker, or only to worker `only` (a vector tile goes back to the worker that keeps
   * its traced land). False when that worker, or every worker, is full (try next frame).
   */
  post(job: TileJob, only = -1): boolean {
    let best = -1;
    if (only >= 0 && only < this.load.length) best = this.load[only]! < DEPTH ? only : -1;
    else for (let i = 0; i < this.load.length; i++) if (this.load[i]! < DEPTH && (best < 0 || this.load[i]! < this.load[best]!)) best = i;
    if (best < 0) return false;
    this.load[best]!++;
    this.posted++;
    // (Tiles 5) The structures' arrays handed over, not copied (made for this job alone; the shared empty one has no
    // bytes and stays).
    const tr = this.transfer;
    tr.length = 0;
    if (job.structures.meta.byteLength > 0) tr.push(job.structures.meta.buffer as ArrayBuffer);
    if (job.structures.keys.byteLength > 0) tr.push(job.structures.keys.buffer as ArrayBuffer);
    this.workers[best]!.postMessage({ t: 'job', job } satisfies ToWorker, tr);
    return true;
  }

  /** Gives a result's buffer back to the worker that made it, to fill again. */
  recycle(r: Arrived): void {
    if (r.buffer.byteLength === 0) return;
    this.workers[r.from]?.postMessage({ t: 'recycle', buffer: r.buffer } satisfies ToWorker, [r.buffer]);
  }

  terminate(): void {
    for (const w of this.workers) w.terminate();
    this.workers.length = 0;
    this.load.length = 0;
    this.done.length = 0;
  }
}

/** The rectangle these columns lie in, [x0, z0, x1, z1) as changedRect gives it; null for none. */
function rectOf(cols: readonly number[]): [number, number, number, number] | null {
  if (cols.length === 0) return null;
  const xs = cols.map((c) => c % SIZE_X), zs = cols.map((c) => (c / SIZE_X) | 0);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs) + 1, Math.max(...zs) + 1];
}

/**
 * The columns where two charts' arrays differ, as [x0, z0, x1, z1) (x1, z1 exclusive), grown to hold `into`; `into`
 * when they are the same. Each row is looked at from its two ends inward, four columns a look: a row that differs
 * near both ends costs two looks, and a row that is the same one pass.
 */
export function changedRect(a: Uint8Array, b: Uint8Array, into: [number, number, number, number] | null): [number, number, number, number] | null {
  const W = SIZE_X, rows = Math.floor(Math.min(a.length, b.length) / W);
  let x0 = into ? into[0] : Infinity, z0 = into ? into[1] : Infinity, x1 = into ? into[2] : -Infinity, z1 = into ? into[3] : -Infinity;
  // Four columns a look where the rows lie on whole words (every chart of a multiple of four columns).
  const words = W % 4 === 0 && a.byteOffset % 4 === 0 && b.byteOffset % 4 === 0;
  const a4 = words ? new Uint32Array(a.buffer, a.byteOffset, (rows * W) >> 2) : null, b4 = words ? new Uint32Array(b.buffer, b.byteOffset, (rows * W) >> 2) : null;
  const S = words ? 4 : 1, n = W / S;
  for (let z = 0; z < rows; z++) {
    const at = (z * W) / S;
    let l = 0;
    if (a4) while (l < n && a4[at + l] === b4![at + l]) l++;
    else while (l < n && a[at + l] === b[at + l]) l++;
    if (l === n) continue;
    let r = n - 1;
    if (a4) while (r > l && a4[at + r] === b4![at + r]) r--;
    else while (r > l && a[at + r] === b[at + r]) r--;
    // Down to the columns (within the first and last words that differ).
    let cl = l * S, cr = r * S + S - 1;
    while (cl < cr && a[z * W + cl] === b[z * W + cl]) cl++;
    while (cr > cl && a[z * W + cr] === b[z * W + cr]) cr--;
    if (cl < x0) x0 = cl;
    if (cr + 1 > x1) x1 = cr + 1;
    if (z < z0) z0 = z;
    if (z + 1 > z1) z1 = z + 1;
  }
  return Number.isFinite(x0) && x0 < x1 ? [x0, z0, x1, z1] : null;
}
