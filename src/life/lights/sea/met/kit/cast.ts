// The drawings of a beast on the sea (Sea 36): asked for by name each frame, each from its own small pool, and hidden the
// frame nobody asks. Nothing is made after the first time it is wanted, and nothing at all till a beast is met.

import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { Pool } from './signs';

export class Cast {
  private pools = new Map<string, Pool>();
  constructor(private stage: LifeStage) {}
  begin(): void {
    for (const p of this.pools.values()) p.begin();
  }
  /** One of `key`, at `m`, with its numbers if it has any. */
  put(key: string, mesh: () => MeshData, m: Mat4Like, a?: number, b = 0, c = 0, d = 0): InstanceHandle | null {
    let p = this.pools.get(key);
    if (!p) this.pools.set(key, (p = new Pool(this.stage, mesh, 16)));
    const h = p.next();
    h?.setMatrix(m);
    if (a !== undefined) h?.setParams(a, b, c, d);
    return h;
  }
  end(): void {
    for (const p of this.pools.values()) p.end();
  }
  /** All of them hidden. */
  clear(): void {
    this.begin();
    this.end();
  }
  release(): void {
    for (const p of this.pools.values()) p.release();
    this.pools.clear();
  }
}

/** What was told and not yet drawn, each once. */
export class Fresh<T extends object> {
  private seen = new WeakSet<T>();
  *of(list: readonly T[]): Generator<T> {
    for (const t of list) {
      if (this.seen.has(t)) continue;
      this.seen.add(t);
      yield t;
    }
  }
}
