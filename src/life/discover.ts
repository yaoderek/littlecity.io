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
let shows: Record<string, unknown> = {};
let showing: Promise<void> | null = null, later: Promise<System[]> | null = null;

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
 * Loads the Empire's systems (every *.system.ts under src/life/lights) and the contents' drawings (`*.show.ts`) a new Empire starts with
 * into allSystems() (once; later calls wait on the first). The Empire's boot awaits it before any empire is made.
 */
export function loadFirstShows(): Promise<void> {
  // (Platform 31) All of them in one module, one fetch (./content-all.ts), not a file each.
  return (showing ??= import('./content-all').then((m) => take(m.default)));
}
/** (Platform 44) The drawings a first island does not need (./content-later.ts), into allSystems() too: those are given back, for a life already made (LifeRuntime.add). */
export function loadLaterShows(): Promise<System[]> {
  return (later ??= import('./content-later').then(
    (m) => {
      take(m.default);
      return collectSystems(m.default);
    },
    (error) => {
      later = null;
      throw error;
    },
  ));
}
/** All of them. */
export const loadContentShows = async (): Promise<void> => void (await Promise.all([loadFirstShows(), loadLaterShows()]));

function take(all: Record<string, unknown>): void {
  shows = Object.fromEntries(Object.entries({ ...shows, ...all }).sort(([a], [b]) => (a < b ? -1 : 1)));
  systems = null;
}
