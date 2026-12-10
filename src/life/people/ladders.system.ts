// The ladders the town puts up (src/life/people/footing.ts): one against each face of two or more levels
// that a walk of its people has used, from the moment the walk sets out (so it stands there before
// anybody reaches it), until the step it stands at is gone. Both modes. Owner: People.
//
// The ladders are few (a handful in a town) and still: each is one instance placed once, re-placed only
// when the book changes, so they cost nothing a frame.

import { DIR4 } from '@/core/grid';
import { defineSystem, type InstanceHandle } from '@/life/api';
import { ladderMesh } from '@/parts/people/ladder';
import { LADDER_FOOT, ladderKey, laddersOf, type Ladder } from './footing';

interface State {
  version: number;
  up: Map<string, { l: Ladder; h: InstanceHandle }>;
}

/** The matrix of a ladder: the face's middle, turned so its +z goes into the face. */
export function ladderMatrix(l: Ladder): number[] {
  const [dx, dz] = DIR4[l.dir]!;
  // Ry(yaw) with yaw such that +z maps onto (dx, dz).
  const yaw = Math.atan2(dx, dz);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, l.x, l.y0, l.z, 1];
}

export default defineSystem<State>({
  id: 'people.ladders',
  order: 22,
  create() {
    return { version: -1, up: new Map() };
  },
  update(state, _dt, _signals, ctx) {
    const book = laddersOf(ctx.stage);
    if (book.version === state.version) return;
    state.version = book.version;
    for (const [k, u] of state.up) {
      const now = book.list.get(k);
      if (now && now === u.l) continue;
      u.h.release();
      state.up.delete(k);
    }
    for (const [k, l] of book.list) {
      if (state.up.has(k) || ladderKey(l) !== k) continue;
      state.up.set(k, { l, h: ctx.stage.spawnMesh(ladderMesh(l.y1 - l.y0, LADDER_FOOT + 0.02), ladderMatrix(l)) });
    }
  },
  dispose(state) {
    for (const u of state.up.values()) u.h.release();
    state.up.clear();
  },
});
