// The ships that call at the quays, those passing far out and the barges under her guns (2026-12-29, Derek: "this green
// ship was unshootable. idk why"; and before: "You should be able to shoot anything"). Pure.
//
// They are the harbour's (src/life/ships/visit.ts), drawing alone: ./callers.show.ts tells these rules where each is, and
// each is claimed as a foe that is no enemy (`town`: nobody's), so her hand, her fleet's picked target and what she flies
// hit it as any hull; nothing fires on it by itself. Its hits are told back to the drawing (`struck`), which has the
// harbour answer: hurt, she gives up her call and limps off; at the last hit she goes down, and leaves her wreckage.
// Nothing is saved. Owner: Fighting.

import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { CALLERS } from '@/empire/lights/fighting/hulls';
import { defineRules } from '@/empire/lights/shared/content';

export interface Caller {
  id: string;
  x: number;
  z: number;
  heading: number;
  long: number;
  beam: number;
  /** Hits that sink her. */
  hits: number;
}
export interface Callers {
  tell(list: readonly Caller[]): void;
  /** Hits on her so far. */
  struck(id: string): number;
}

export default defineRules<Record<string, never>, Callers>({
  name: 'callers',
  read: () => ({}),
  install({ ctx }) {
    let told: readonly Caller[] = [];
    const struck = new Map<string, number>();
    ctx.claimFoes(
      CALLERS,
      () => told.map((c): FoeClaim => ({ id: c.id, x: c.x, z: c.z, heading: c.heading, hits: c.hits, taken: struck.get(c.id) ?? 0, afloat: true, long: c.long, beam: c.beam, r: c.beam / 2, town: '' })),
      (id) => {
        const c = told.find((q) => q.id === id);
        if (!c) return;
        struck.set(id, Math.min(c.hits, (struck.get(id) ?? 0) + 1));
        ctx.emit('changed', null);
      },
    );
    return {
      api: {
        tell(list) {
          told = list;
          for (const id of struck.keys()) if (!list.some((c) => c.id === id)) struck.delete(id);
        },
        struck: (id) => struck.get(id) ?? 0,
      },
    };
  },
});
