// What the jobs write into the empire's record, through the ledger when it has the means and kept here
// meanwhile (docs/empire/requests/jobs.md asks the ledger for both):
//
//   fishLanded(kind, cm)          the Fish page's record: each kind landed, how many, the longest
//   harvested(field, squares)     squares of a wheat field paid this year (design 10: a field pays for
//                                 each of its squares once a year of the empire's calendar)
//
// Until the ledger has them they live in memory for the page's life, keyed by the empire's id: a reload
// forgets what was landed and mown since (the saved record, state.fish and the regions' `harvested`, is
// read as well).

import { yearSeconds } from '@/life/season';
import type { EmpireStage } from '../api';

interface LedgerJobs {
  fishLanded?(kind: string, cm: number): void;
  harvested?(field: string, squares: number): void;
}

const fishKept = new Map<string, Record<string, { n: number; best: number }>>();
const fieldsKept = new Map<string, Record<string, { year: number; squares: number }>>();

/** A catch landed: into the record (the ledger's state.fish, or kept here). */
export function recordFish(empire: EmpireStage, kind: string, cm: number): void {
  const ledger = empire as EmpireStage & LedgerJobs;
  if (ledger.fishLanded) return ledger.fishLanded(kind, cm);
  const mine = fishKept.get(empire.state.id) ?? {};
  fishKept.set(empire.state.id, mine);
  const had = mine[kind] ?? empire.state.fish[kind] ?? { n: 0, best: 0 };
  mine[kind] = { n: had.n + 1, best: Math.max(had.best, cm) };
}

/** Every kind landed in this empire: how many, the longest (cm). */
export function fishRecord(empire: EmpireStage): Readonly<Record<string, { n: number; best: number }>> {
  return { ...empire.state.fish, ...fishKept.get(empire.state.id) };
}

/** The year of the empire's calendar now (0 the first). */
export function calendarYear(empire: EmpireStage): number {
  return Math.floor(Math.max(0, empire.state.calendar) / yearSeconds());
}

/** Squares of a field (its earner key) already paid this year. */
export function paidThisYear(empire: EmpireStage, field: string): number {
  const year = calendarYear(empire);
  const kept = fieldsKept.get(empire.state.id)?.[field];
  if (kept && kept.year === year) return kept.squares;
  const saved = empire.state.regions[empire.state.at]?.harvested[field];
  return saved && saved.year === year ? saved.squares : 0;
}

/** Some more squares of a field were paid for this year. */
export function recordHarvest(empire: EmpireStage, field: string, squares: number): void {
  const ledger = empire as EmpireStage & LedgerJobs;
  if (ledger.harvested) return ledger.harvested(field, squares);
  const year = calendarYear(empire);
  const mine = fieldsKept.get(empire.state.id) ?? {};
  fieldsKept.set(empire.state.id, mine);
  mine[field] = { year, squares: paidThisYear(empire, field) + squares };
}
