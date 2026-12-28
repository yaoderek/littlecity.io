// The logbook's hook (Platform 13): a show that names a to-do while it holds ("Mend her at her pier", "Sink their
// longships, then storm the gate") gives it to the logbook as a row. Owner: Platform.
//
// `addTodos(stage, source)` registers a source, asked afresh each time the logbook is read; `todosOf(stage)` gives
// every source's rows now. The logbook (src/ui/lights/guide/todo.ts `storyOf`) lists them after the town stops,
// never done: a row is listed while its source gives it, and goes when it does not. `picture` is the logbook's
// icon name (src/ui/lights/logbook.ts `picture`, `{ icon }`); `at`: where it is done, on the world (columns).

import type { LifeStage } from '@/life/api';

export interface TodoLine {
  id: string;
  text: string;
  picture: string;
  at?: { x: number; z: number };
  /** (Fighting 15) How it is done, a line: the helm's Missions keep it under the row (../fighting/helm-missions). */
  hint?: string;
  /** (Fighting 16) A fight in sight now (a patrol, a pair, a tower): the row leads the Missions ashore too. */
  lead?: boolean;
  /** (Fighting 46) The great place she besieges now: it stands before every other row at the helm. */
  siege?: boolean;
  /**
   * (Neighbours 09b) Whether it is done now, asked once it has left the list: the helm's Missions strike it through a
   * moment as it goes (the next lighthouse's line, lit). Absent: a row that leaves simply goes.
   */
  isDone?: () => boolean;
  /** (Neighbours 09b) Always among the helm's Missions (the next lighthouse's line): it keeps the last of its three lines. */
  keep?: boolean;
  /** (Wonders 02) The wonder whose waters she is in: before every other row, even the one she chose. */
  first?: boolean;
  /** (Wonders 02) What it gives, beside its small picture (inline SVG). */
  gives?: { text: string; svg: string };
  /** (Wonders 02) The id of a row this one says better: that one is not listed. */
  instead?: string;
  /** (World 25) It can wait: after every other row, here, at the helm and among the pins, however near it is, and it takes no other's place. Until she picks it. */
  waits?: boolean;
}

const sources = new WeakMap<LifeStage, Set<() => readonly TodoLine[]>>();
/** The stage given rows last (one game to a page): the logbook, which has no stage at hand, reads it. */
let inUse: LifeStage | null = null;

/** A show gives the logbook rows while they hold. Returns the unregister. */
export function addTodos(stage: LifeStage, source: () => readonly TodoLine[]): () => void {
  let set = sources.get(stage);
  if (!set) sources.set(stage, (set = new Set()));
  set.add(source);
  inUse = stage;
  return () => {
    set.delete(source);
  };
}

/** Every source's rows now (a source that throws gives none). No stage: the one in use. */
export function todosOf(stage: LifeStage | null = inUse): TodoLine[] {
  const set = stage ? sources.get(stage) : undefined;
  if (!set) return [];
  const out: TodoLine[] = [];
  const ids = new Set<string>();
  for (const source of set) {
    let rows: readonly TodoLine[] = [];
    try {
      rows = source();
    } catch (error) {
      console.error('lights: a to-do could not be read', error);
    }
    for (const r of rows) {
      if (ids.has(r.id)) continue;
      ids.add(r.id);
      out.push(r);
    }
  }
  const instead = new Set(out.map((r) => r.instead));
  const rows = instead.size > 1 || !instead.has(undefined) ? out.filter((r) => !instead.has(r.id)) : out;
  return rows.sort((a, b) => Number(!!a.waits) - Number(!!b.waits));
}
