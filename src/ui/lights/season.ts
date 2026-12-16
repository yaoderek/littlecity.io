// (Slice 04d) The season and the year the game is in, said in the Missions' title line: "Autumn, Year 1". Derek,
// 2026-12-16: "Somewhere on one of the bars: Autumn, Year 1 or Winter, Year 1, to keep track of the seasons."
//
// The season is the sky's own (src/life/season.ts: the signals the town is drawn with, read from the app's handle
// as the lights' systems read the view). The year is counted from the play clock: a new Empire opens late in
// summer of Year 1 (src/app/lights.ts FIRST_YEAR) and the sky turns a year every `yearSeconds()` of play, so the
// whole years since are the play clock's turns, snapped to where the sky's year now stands. Spring begins a year.

import { SEASONS, yearSeconds, type Season } from '@/life/season';
import lines from './season.lines';

/** Where a new Empire's year starts (src/app/lights.ts FIRST_YEAR: late summer; the shared test checks they agree). */
export const START_YEAR = 0.25 + 0.6 * 0.25;

/** The year's count (1 for the first) from `played` seconds of play and the sky's year now (0 to 1 from spring). */
export function yearCount(played: number, year: number, length = yearSeconds()): number {
  const turns = START_YEAR + Math.max(0, played) / Math.max(1, length);
  return Math.max(1, Math.round(turns - year) + 1);
}

/** The season at a position in the year (0 to 1 from spring). */
export const seasonAt = (year: number): Season => SEASONS[Math.min(3, Math.max(0, Math.floor(year * 4)))]!;

/** "Autumn, Year 1". */
export function seasonWords(season: Season, n: number): string {
  return lines.line(`season.${season}`, { n });
}

/** The sky's season now (the app's signals), or null where there are none (a test, a page without a town). */
export function skySeason(): { year: number; season: Season } | null {
  const s = (globalThis as { __lc?: { signals?: { season?: { year?: unknown; season?: unknown } } } }).__lc?.signals?.season;
  if (!s || typeof s.year !== 'number' || !Number.isFinite(s.year)) return null;
  const season = SEASONS.includes(s.season as Season) ? (s.season as Season) : seasonAt(s.year);
  return { year: s.year, season };
}

/** What the Missions' title line says now, or null (no sky to read). */
export function seasonNow(played: number | undefined): string | null {
  const sky = skySeason();
  if (!sky) return null;
  return seasonWords(sky.season, yearCount(played ?? 0, sky.year));
}
