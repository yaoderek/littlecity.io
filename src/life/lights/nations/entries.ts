// The nations' entries, found by file name: every `./<name>/<name>.rules.ts` that default-exports `defineNation`
// (src/empire/lights/neighbours/nations.ts). Nobody edits a list. Owner: Neighbours.

import { isNationRules, type NationApi, type NationDef, type NationRules } from '@/empire/lights/neighbours/nations';
import type { NationId } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';

const modules = import.meta.glob('./*/*.rules.ts', { eager: true });
let found: NationRules[] | null = null;

/** Every nation's entry, by id. */
export function allNations(): readonly NationRules[] {
  return (found ??= Object.keys(modules)
    .sort()
    .flatMap((f) => Object.values(modules[f] as Record<string, unknown>).filter(isNationRules))
    .sort((a, b) => (a.nation.id < b.nation.id ? -1 : a.nation.id > b.nation.id ? 1 : 0)));
}

/** A nation's entry (what it says, installed or not), or null (none). */
export const entryOf = (id: NationId): NationDef | null => allNations().find((r) => r.nation.id === id)?.nation ?? null;

/** A nation's part of the Empire, or null (her entry is not installed in `e`). */
export function nationIn(e: object, id: NationId): NationApi | null {
  const r = allNations().find((x) => x.nation.id === id);
  return r ? contentOf(e, r) : null;
}
