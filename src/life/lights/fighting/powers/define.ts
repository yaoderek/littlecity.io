// A power (Fighting, order 08a): one folder `powers/<name>/` whose `<name>.rules.ts` default-exports
// `definePower({...})`, found by its file name (nobody edits a list). Fighting's rules (src/empire/lights/fighting/
// rules.ts) price, sell and spend them all by name: each one bought makes the next of it 15% dearer. Its blast and fire are
// the raid's (src/life/lights/raid/). Pure: a name and a price (a *.rules.ts that is not a content's: `collectRules`
// skips it).

import type { Power } from '@/empire/lights-api';

export interface PowerDef {
  /** The folder's name. */
  name: Power;
  /** Gold for the first; each one bought makes the next 15% dearer. */
  price: number;
}

export interface PowerKind extends PowerDef {
  readonly $type: 'power';
}

export function definePower(d: PowerDef): PowerKind {
  if (!(Number.isFinite(d.price) && d.price > 0)) throw new Error(`definePower('${d.name}'): its price must be above 0`);
  return Object.freeze({ ...d, $type: 'power' as const });
}

export function isPower(x: unknown): x is PowerKind {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'power';
}

/** Every power in a glob's modules, the cheapest first (then by name); two of one name are refused. */
export function collectPowers(modules: Record<string, unknown>): PowerKind[] {
  const out: PowerKind[] = [];
  for (const file of Object.keys(modules).sort()) for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) if (isPower(v)) out.push(v);
  out.sort((a, b) => a.price - b.price || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (let i = 1; i < out.length; i++) if (out.slice(0, i).some((p) => p.name === out[i]!.name)) throw new Error(`two powers are '${out[i]!.name}'`);
  return out;
}
