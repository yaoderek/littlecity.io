// Helpers for the squads' tests (not a test file): a chapter 6 town with a barracks, made through `createEmpire`
// with any content. Owner: Fighting.

import { createEmpire, type Empire } from '@/empire/lights-api';
import type { ContentRules } from '@/empire/lights/shared/content';
import { play, town, TOWNS } from '@/empire/lights/testing';

export type At = { play: number; now: number };

/** An empire in chapter 6 with `gold`, a barracks among her houses, settled for 400 s (its homes full). */
export function withBarracks(gold: number, content: readonly ContentRules[] = [], snap: Record<string, unknown> | null = null): { e: Empire; at: At; see: (e: Empire) => void } {
  const base = snap ?? (createEmpire(1, null, 0).snapshot() as Record<string, unknown>);
  const e = createEmpire(1, snap ? structuredClone(snap) : { ...base, chapter: 6, gold, baseSeq: 1 }, 0, content);
  const t = town((b) => {
    b.house(6, 6, { w: 5, d: 4, floors: 2 });
    b.house(20, 6, { w: 4, d: 2 });
  });
  const pit = [...t.shape.structures.values()].find((s) => s.kind === 'house' && s.cells.some((c) => (c & 63) === 20))!;
  (t.shape.roles as unknown as Map<number, { role: string; rule: string }>).set(pit.id, { role: 'barracks', rule: 'test' });
  const see = (x: Empire) => {
    x.setTowns(TOWNS);
    x.see(t.world, t.shape, t.dressing, null);
  };
  see(e);
  const at = snap ? { play: 0, now: 0 } : play(e, 400);
  return { e, at, see };
}
