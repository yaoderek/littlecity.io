// The acts, found by file name: every `./<name>.act.ts`. Nobody edits a list. Owner: Sea.

import { collectActs, type Act } from './act';

const modules = import.meta.glob('./*.act.ts', { eager: true });
let found: Act[] | null = null;

/** Every act, sorted by name. */
export function allActs(): readonly Act[] {
  return (found ??= collectActs(modules));
}

export * from './act';
