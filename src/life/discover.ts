// Behaviour and system discovery (Stage 0, real). Nobody edits a list:
//   src/life/**/*.behaviour.ts  exports made with defineBehaviour
//   src/life/**/*.system.ts     exports made with defineSystem (src/life/lights' fetched by the Empire's boot)
//   src/life/**/*.show.ts       a piece of content's drawing, made with defineSystem, loaded only by the
//                               Empire's boot (loadContentShows, src/app/lights.ts): Free build never loads one

import { collectExports } from '@/core/discover';
import { isBehaviour, isSystem, type Behaviour, type System } from './api';

const behaviourModules = import.meta.glob('/src/life/**/*.behaviour.ts', { eager: true });
// (Platform 18) The Empire's own systems (src/life/lights) are not in Free build's first load: they are fetched with
// the content's drawings by the Empire's boot (loadContentShows). In Free build there is no Empire for them to run.
const systemModules = import.meta.glob(['/src/life/**/*.system.ts', '!/src/life/lights/**'], { eager: true });
const empireSystemModules = import.meta.glob('/src/life/lights/**/*.system.ts');
// Lazy: each content's drawing is its own chunk.
const showModules = import.meta.glob('/src/life/**/*.show.ts');
let shows: Record<string, unknown> = {};
let showing: Promise<void> | null = null;

export function collectBehaviours(modules: Record<string, unknown>): Behaviour[] {
  const found = collectExports(modules, isBehaviour).map((b) => b.item);
  const seen = new Set<string>();
  for (const b of found) {
    const k = `${b.category}:${b.type}`;
    if (seen.has(k)) throw new Error(`two behaviours animate the ${b.category} type '${b.type}'`);
    seen.add(k);
  }
  return found;
}

export function collectSystems(modules: Record<string, unknown>): System[] {
  const found = collectExports(modules, isSystem).map((s) => s.item);
  const seen = new Set<string>();
  for (const s of found) {
    if (seen.has(s.id)) throw new Error(`two systems share the id '${s.id}'`);
    seen.add(s.id);
  }
  return found.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

let behaviours: Behaviour[] | null = null;
let systems: System[] | null = null;

export function allBehaviours(): readonly Behaviour[] {
  return (behaviours ??= collectBehaviours(behaviourModules));
}
export function allSystems(): readonly System[] {
  return (systems ??= collectSystems({ ...systemModules, ...shows }));
}

/**
 * Loads the Empire's systems (every *.system.ts under src/life/lights) and every content's drawing (`*.show.ts`) into
 * allSystems() (once; later calls wait on the first). The Empire's boot awaits it before any empire is made.
 */
export function loadContentShows(): Promise<void> {
  return (showing ??= (async () => {
    const lazy = { ...empireSystemModules, ...showModules };
    const files = Object.keys(lazy).sort();
    const mods = await Promise.all(files.map((f) => lazy[f]!()));
    shows = Object.fromEntries(files.map((f, i) => [f, mods[i]]));
    systems = null;
  })());
}
