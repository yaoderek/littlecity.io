// The serpent as the one health bar has it (../bar): one long bar. Pure.
import type { BarFoe } from '../bar/bar';
import type { SerpentNow } from './serpent.rules';

/** Seconds its empty bar stands once it is beaten. */
const LAST = 1.1;

export function barOfSerpent(k: Readonly<SerpentNow> | null, name: string): BarFoe | null {
  if (!k || k.ending === 'fled' || (k.ending === 'won' && k.t - k.endAt > LAST)) return null;
  return { id: 'serpent', prefix: `serpent-${k.n}-`, name, x: k.x, z: k.z, parts: [{ id: 'serpent', left: Math.max(0, k.of - k.taken), of: k.of, gone: false }], last: null, act: null };
}
