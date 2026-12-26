// The sky as the shell reports it (Round A: "the first night is the sky's"). The rules only read what they
// are told through `Empire.sky(part, progress)`; this is the loop the shell runs (src/style/time.ts, the Shore
// owner's), for the simulator and the tests to report the same sky. Owner: Rules. Pure.

export type SkyPart = 'day' | 'dusk' | 'night' | 'dawn';

/** One loop of the sky, in seconds of play: dusk 60, night 105, dawn 45, day 270 (a town day: 480 s). */
export const SKY_LOOP: readonly { part: SkyPart; lasts: number }[] = [
  { part: 'dusk', lasts: 60 },
  { part: 'night', lasts: 105 },
  { part: 'dawn', lasts: 45 },
  { part: 'day', lasts: 270 },
];
export const SKY_DAY = SKY_LOOP.reduce((a, p) => a + p.lasts, 0);
/** A new game starts this many seconds before dusk. */
export const SKY_START_BEFORE_DUSK = 30;

/** The sky `t` seconds of play into a new game. */
export function skyAt(t: number): { part: SkyPart; progress: number } {
  const day = SKY_LOOP[SKY_LOOP.length - 1]!.lasts;
  // The game opens in the last 30 s of the day before the first dusk.
  let x = (((t - SKY_START_BEFORE_DUSK) % SKY_DAY) + SKY_DAY) % SKY_DAY;
  if (t < SKY_START_BEFORE_DUSK) return { part: 'day', progress: (day - SKY_START_BEFORE_DUSK + t) / day };
  for (const p of SKY_LOOP) {
    if (x < p.lasts) return { part: p.part, progress: x / p.lasts };
    x -= p.lasts;
  }
  return { part: 'day', progress: 0 };
}

/** When the first night falls and its dawn comes, in seconds of play into a new game. */
export const FIRST_DARK = SKY_START_BEFORE_DUSK + 60;
export const FIRST_DAWN = FIRST_DARK + 105;

/** Seconds from this sky till it is `least` on and by day, with no more than `most` of that day gone: seen from the sky as it is told, which keeps its own time. */
export function clearDayIn(now: { part: SkyPart; progress: number }, least: number, most: number): number {
  let x = 0;
  for (const p of SKY_LOOP) {
    if (p.part === now.part) {
      x += p.lasts * now.progress;
      break;
    }
    x += p.lasts;
  }
  const day = SKY_LOOP[SKY_LOOP.length - 1]!.lasts, dawn = SKY_DAY - day;
  const then = (x + least) % SKY_DAY;
  if (then < dawn) return least + dawn - then;
  return then <= dawn + day * most ? least : least + SKY_DAY - then + dawn;
}
