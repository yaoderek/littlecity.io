// Home 06a's prepared scene: `?empire=new&ready=settlers`. The first morning, a second roof just up and standing
// empty: within half a minute a boat comes in and her people walk up to the door. (Home 06a2; Platform 29: no boat
// is promised by the first night's fire.)

import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';

/** Houses for the boat to fill, in seed 7's frame (turned to fit any landing): the first two that fit are built. */
const HOMES: readonly Piece[] = [
  { id: 'set-h2', kind: 'house', cols: [[71, 96], [72, 96]], floors: 1, color: 4, phase: 'town' },
  { id: 'set-h3', kind: 'house', cols: [[71, 98], [72, 98]], floors: 1, color: 1, phase: 'town' },
  { id: 'set-h4', kind: 'house', cols: [[68, 98], [69, 98]], floors: 1, color: 3, phase: 'town' },
  { id: 'set-h5', kind: 'house', cols: [[71, 94], [72, 94]], floors: 1, color: 5, phase: 'town' },
  { id: 'set-h6', kind: 'house', cols: [[74, 96], [75, 96]], floors: 1, color: 0, phase: 'town' },
  { id: 'set-h7', kind: 'house', cols: [[65, 96], [66, 96]], floors: 1, color: 2, phase: 'town' },
];

/** The first night, then the morning: two more houses, standing empty. */
export function emptyHomes(st: Stage, houses = 2): string[] {
  st.tickTo(200);
  // WRITTEN: the Blocks the houses took (felled and salvaged through the first day), spent at once below.
  st.grant({ blocks: 40 });
  const built: string[] = [];
  for (const p of HOMES) if (built.length < houses) built.push(...st.build([p]));
  st.look();
  return built;
}

/**
 * (Home 06a2) A prepared scene opens past its chapter's marks: the guide's memory as the shell keeps it
 * (`state.guide`), with every earlier chapter taught, chapter 2's card and the `sail` note read, and `more` of
 * chapter 2's steps the scene's town is already past. The first thing said is the scene's own.
 */
export function pastMarks(state: Record<string, unknown>, more: readonly string[] = []): void {
  state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 2), 'chapter-2', 'sail', ...more]), showing: null, shownFor: 0 }, false);
}
export default defineScene({
  id: 'settlers',
  name: 'A boat lands',
  sees: 'The first morning: a second roof just up and standing empty. Within half a minute a boat lands in sight, her people step onto the sand and walk up to the door.',
  from: 'night',
  make({ st, state, look }) {
    // (Home 06a2: a boat brings as many as there are empty homes, so nobody stands roofless on the sand and
    // nothing is staged as if they did.)
    for (let i = 0; i < 400 && st.e.chapter < 2; i++) st.tick(1);
    // WRITTEN: the Blocks the second house took, spent at once.
    st.grant({ blocks: 20 });
    const built: string[] = [];
    for (const p of HOMES) if (built.length < 1) built.push(...st.build([p]));
    st.look();
    // Nothing is played on from here: the rules send a boat for the empty home, and the page that opens sees her
    // come in.
    st.grant({ setBlocks: 6, setGold: 0 });
    pastMarks(state);
    return { x: (look.x + st.fire.x) / 2, z: (look.z + st.fire.z) / 2, zoom: 2.2 };
  },
});
