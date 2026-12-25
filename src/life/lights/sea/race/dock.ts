// The racers' dock (Sea 44): a jetty on a rock in the midst of the Stacks, where the races start. Where it stands, what of it is
// solid to a hull, where the captains' boats lie when nobody races, and where her other ships are moored while she does. It is drawn
// by ./dock.show.ts and laid on the chart by nobody (no column of the world changes, so an old save's sea is as it was). Pure. Owner: Sea.

import { headingOf, hullOf, type Afloat, type HullBox } from '@/empire/voyage/sailing';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { P2 } from './course';
import type { Captain } from './courses';

/** The jetty: out from the rock (x0) to its head (x1), its middle line, half its width, its deck over the sea. */
export const JETTY = { x0: 601.6, x1: 611.8, z: 877.1, half: 0.95, deck: 0.62 } as const;
export const DOCK = {
  x: 610, z: 877.1,
  /** Where E is offered, and from how far. */
  at: { x: 611, z: 876 }, reach: 11,
  /** Seen from here on (columns), once the water there is out of the mist: its pin on the map. */
  sight: 46,
} as const;

/** The boats that may enter: the quick ones. */
export const ENTRANTS: readonly CraftKind[] = ['sloop', 'catamaran', 'skiff', 'whaler', 'steamer', 'pathfinder'];
export const mayEnter = (kind: string): boolean => (ENTRANTS as readonly string[]).includes(kind);

export interface Berth extends P2 {
  heading: number;
}
export interface Mooring extends Berth {
  who: Captain;
  kind: 'sloop' | 'catamaran' | 'whaler' | 'steamer';
  dye: number;
}
/** The captains' boats at the dock. */
export const MOORED: readonly Mooring[] = [
  { who: 'finn', kind: 'sloop', dye: 4, x: 605.2, z: 880, heading: 90 },
  { who: 'marten', kind: 'sloop', dye: 1, x: 610, z: 879.3, heading: 270 },
  { who: 'brask', kind: 'steamer', dye: 0, x: 615.3, z: 879, heading: 270 },
  { who: 'oda', kind: 'catamaran', dye: 2, x: 605.4, z: 861.4, heading: 250 },
  { who: 'pell', kind: 'whaler', dye: 6, x: 611.6, z: 859.6, heading: 300 },
];
/** Where her other ships are moored while she races: a pool the courses do not cross. */
export const HARBOUR: readonly Berth[] = [590, 595.5, 601].flatMap((x) => [848, 854].map((z) => ({ x, z, heading: 0 })));

/** The jetty as a hull meets it. */
export const JETTY_HULL: Afloat = { what: 'race:jetty', x: (JETTY.x0 + JETTY.x1) / 2, z: JETTY.z, heading: headingOf(1, 0), long: JETTY.x1 - JETTY.x0, beam: JETTY.half * 2 };
export const boxAt = (m: { kind: CraftKind } & Berth): HullBox => {
  const [long, beam] = hullOf(m.kind);
  return { x: m.x, z: m.z, heading: m.heading, long, beam };
};
/** The jetty as a racing boat meets it: a row of round piles. */
export const JETTY_ROUNDS: readonly { x: number; z: number; r: number }[] = Array.from({ length: 7 }, (_, i) => ({ x: JETTY.x0 + JETTY.half + ((JETTY.x1 - JETTY.x0 - JETTY.half * 2) * i) / 6, z: JETTY.z, r: JETTY.half }));
