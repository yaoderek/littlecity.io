// Home 05's prepared scene: `?empire=new&ready=almanac`. The first afternoon, a little on: the Long house by
// the fire, a Tall house beside it and an orchard, three Discoveries found, and the almanac open over the
// middle of the town (src/ui/lights/almanac.ts): to try next on the left page, what is found on the right.

import { defineScene } from '@/app/ready/scene';
import type { Piece } from '@/app/lights-ready';
import { orchardPlace } from './hands.scene';
import { firstRoof, roofPiece } from './second-block.scene';

/** A second Block beside the first roof (the Long house), and two Blocks one on the other (the Tall house). */
const pieces = (x: number, z: number): Piece[] => [
  { id: 'long', kind: 'house', cols: [[x + 1, z]], floors: 1, color: 2, phase: 'first' },
  { id: 'tall', kind: 'house', cols: [[x + 3, z + 1]], floors: 2, color: 4, phase: 'first' },
];

export default defineScene({
  id: 'almanac',
  name: 'The almanac',
  sees: 'Afternoon at the landing: a Long house, a Tall house and an orchard, and the almanac open over the town: three to try next drawn as their Blocks, what is found small and in colour. Tap outside to close it; tap a drawing to pencil its plot.',
  from: 'night',
  make({ st }) {
    const roof = roofPiece(st);
    const [x, z] = firstRoof(st, roof);
    // WRITTEN: the Blocks these took (the builder sets pieces down without the hand's price).
    st.build(pieces(roof.cols[0]![0], roof.cols[0]![1]));
    st.build(orchardPlace(st));
    st.look();
    st.tick(3);
    st.grant({ setBlocks: 6 });
    return { x: x + 0.5, z: z + 0.5, zoom: 3 };
  },
  up() {
    // Opened as the player opens it, once the button has come.
    setTimeout(() => document.querySelector<HTMLElement>('[data-ui="almanac-open"]')?.click(), 900);
  },
});
