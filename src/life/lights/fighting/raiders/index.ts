// The raiders, found by file name: every `./<name>/<name>.rules.ts` that default-exports `defineRaider`. Nobody
// edits a list. Owner: Fighting.

import { isRaiderRules, type RaiderKind, type RaiderRules } from '@/empire/lights/fighting/raids';
import { contentOf } from '@/empire/lights/shared/content';

const modules = import.meta.glob('./*/*.rules.ts', { eager: true });
let found: RaiderRules[] | null = null;

/** Every kind of raider, sorted by name. */
export function allRaiders(): readonly RaiderRules[] {
  return (found ??= Object.keys(modules)
    .sort()
    .flatMap((f) => Object.values(modules[f] as Record<string, unknown>).filter(isRaiderRules))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)));
}

/** The kind of raid (or assault) `id` in empire `e`, or null (none installed, or it is over). */
export function raiderOf(e: object, id: number): RaiderKind | null {
  for (const r of allRaiders()) if (contentOf(e, r)?.of(id)) return r.kind;
  return null;
}
