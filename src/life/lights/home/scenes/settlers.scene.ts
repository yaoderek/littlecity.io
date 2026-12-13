// Home 06a's prepared scene: `?empire=new&ready=settlers`. The first morning, and the boat the night's fire
// promised about to come in: within a quarter of a minute she lands, her people walk up to the door, and the
// note says "They have a roof now. More House blocks bring more boats." (Home 06a2.)

import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';
import { PROMISED_AFTER } from '@/life/lights/shore/promised.rules';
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

/** The first night with one spar on the fire (no boat is promised), then the morning: two more houses, standing empty. */
export function emptyHomes(st: Stage, houses = 2): string[] {
  st.tickTo(95);
  st.e.feedSpar();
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
  name: 'The promised boat lands',
  sees: 'The first morning: a second roof just up and the boat the night\'s fire promised about to come in. Within a quarter of a minute she lands in sight, her people step onto the sand and walk up to the door, and the note says "They have a roof now. More House blocks bring more boats."',
  from: 'night',
  make({ st, state, look }) {
    // (Home 06a2: a boat brings as many as there are empty homes, so nobody stands roofless on the sand and
    // nothing is staged as if they did. Three spars on the first night's fire promise a boat; she lies at
    // anchor from the dawn until a home stands empty, and then comes in.)
    st.tickTo(95);
    for (let i = 0; i < PROMISED_AFTER; i++) {
      st.e.feedSpar();
      st.tick(2);
    }
    for (let i = 0; i < 400 && st.e.chapter < 2; i++) st.tick(1);
    // WRITTEN: the Blocks the second house took, spent at once.
    st.grant({ blocks: 20 });
    const built: string[] = [];
    for (const p of HOMES) if (built.length < 1) built.push(...st.build([p]));
    st.look();
    // Nothing is played on from here: the rules send for her at their next turn, which is the page's first
    // (the survivor the fire was owed a bed for is counted in, and the promised boat brings her): the page that
    // opens sees her come in from her anchor.
    st.grant({ setBlocks: 6, setGold: 0 });
    pastMarks(state);
    return { x: (look.x + st.fire.x) / 2, z: (look.z + st.fire.z) / 2, zoom: 2.2 };
  },
});
