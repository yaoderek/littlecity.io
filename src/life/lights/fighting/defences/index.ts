// The defences, found by file name: every `./<name>/<name>.rules.ts` that default-exports `defineDefence`. Nobody
// edits a list. `defencesOf` hands `defend` her pieces with every defence known. Owner: Fighting.

import { isDefenceRules, type DefenceKind, type DefencePiece, type DefenceRules, type Defences } from '@/empire/lights/fighting/defence';

const modules = import.meta.glob('./*/*.rules.ts', { eager: true });
let found: DefenceRules[] | null = null;

/** Every defence, sorted by name. */
export function allDefences(): readonly DefenceRules[] {
  return (found ??= Object.keys(modules)
    .sort()
    .flatMap((f) => Object.values(modules[f] as Record<string, unknown>).filter(isDefenceRules))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)));
}

/** What `defend(plan, defences, seed)` takes for her `pieces`, with every defence known (and anything else given in `more`). */
export function defencesOf(pieces: readonly DefencePiece[], more: Omit<Defences, 'cannons' | 'pieces' | 'kinds'> & { cannons?: Defences['cannons'] } = {}, kinds: readonly DefenceKind[] = allDefences().map((d) => d.kind)): Defences {
  return { cannons: [], ...more, pieces, kinds };
}
