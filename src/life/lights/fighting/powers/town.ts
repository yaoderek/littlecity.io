// A town for the powers' tests (order 08a): the powers' rules, `gold`, and what a save of it held. Tests only.
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import powers from './powers.rules';

export function powersTown(o: { gold?: number; saved?: Record<string, unknown> } = {}) {
  const base = createEmpire(3, null, 0, [powers]).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 4, gold: o.gold ?? 5000, ...o.saved }, 0, [powers]);
  return { e, p: contentOf(e, powers)! };
}
