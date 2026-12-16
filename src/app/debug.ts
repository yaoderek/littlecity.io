// The playtest mode (Platform 10, Derek 2026-12-13: "make it on debug mode so that I have infinite gold, infinite
// blocks… and then I can tweak various settings"). Owner: Platform.
//
//   ?empire=…&debug=1   any Empire address (a prepared scene too) opens as it is, plus the playtest panel
//                       (src/ui/lights/debug.ts, its own chunk, loaded only here). Nothing else turns it on: not
//                       Free build, not an address without it. main.ts reads it once (`debugAsked`) and hands
//                       it on: the save's key to bootLights, the clock to runLights, the panel its handles.
//
// His real empire is never written by a debug session: it is kept under its own key (DEBUG_SAVE, `debug` in the
// Empire's own database, `little-city-lights` / `empires`; its `.prev` and `.kept.*` beside it), so a reload
// with `debug=1` comes back to the debug town and one without it to his real one, untouched.
//
// Never short: gold and Blocks are topped back up after every price is paid, through the rules' own hook
// (`Empire.debug.topUp`, src/empire/lights/empire.ts), so the coin, the count and the unlocks still play.

import type { Empire } from '@/empire/lights-api';

/** The record key a debug session keeps its empire under (never `main`, the player's own). */
export const DEBUG_SAVE = 'debug';
/** The record key of the player's own empire (src/app/lights.ts). */
export const MAIN_SAVE = 'main';
/** Never short: gold and Blocks are topped back up to at least these at once (the order's line 2). */
export const NEVER_SHORT = { gold: 100_000, blocks: 500 } as const;
/** The game speeds offered (the rules' clock, the sky and life). */
export const SPEEDS = [1, 2, 4, 10] as const;
export type Speed = (typeof SPEEDS)[number];

/** Whether this address asks for the playtest mode: an Empire address with `debug=1`, and nothing else. */
export function debugAsked(params: URLSearchParams): boolean {
  return params.has('empire') && params.get('debug') === '1';
}

/**
 * Whether this address asks for the survey (2026-12-15, Derek: "no fog so I can just see the whole map at once"):
 * an Empire address with `survey=1`. No mist, and fly mode high over the chart (src/fly/flight.ts SURVEY). It is a
 * playtest session too: kept under DEBUG_SAVE, never the player's own empire.
 */
export function surveyAsked(params: URLSearchParams): boolean {
  return params.has('empire') && params.get('survey') === '1';
}

/** The record key the empire is kept under: its own for a debug session. */
export function saveKeyOf(debug: boolean): string {
  return debug ? DEBUG_SAVE : MAIN_SAVE;
}

/**
 * The debug session's clock: real time, run `speed` times as fast from the moment the speed was set. Never goes
 * back (a slower speed only slows it). Without debug the shell keeps `Date.now()`.
 */
export interface DebugClock {
  speed: number;
  now(): number;
}

export function createDebugClock(real: () => number = () => Date.now()): DebugClock {
  let at = real();
  let virt = at;
  let speed = 1;
  const catchUp = (): number => {
    const r = real();
    virt += Math.max(0, r - at) * speed;
    at = r;
    return virt;
  };
  return {
    get speed() {
      return speed;
    },
    set speed(v: number) {
      catchUp();
      speed = Number.isFinite(v) && v > 0 ? v : 1;
    },
    now: catchUp,
  };
}

/** Never short: gold and Blocks back to at least NEVER_SHORT (the rules' hook; a fake without it: nothing). */
export function keepTopped(e: Pick<Empire, 'debug'>): boolean {
  return e.debug?.topUp(NEVER_SHORT.gold, NEVER_SHORT.blocks) ?? false;
}

/** The address of a prepared scene with the debug mode kept (and the language, a seed, if the page has them). */
export function sceneLink(id: string, search: string): string {
  const now = new URLSearchParams(search);
  const p = new URLSearchParams({ empire: 'new', ready: id });
  for (const k of ['seed', 'lang']) if (now.has(k)) p.set(k, now.get(k)!);
  p.set('debug', '1');
  return `?${p.toString()}`;
}
