// `?empire=new&ready=bread-mill` (Slice 04e): her field is laid by her stall; the note says "Build a windmill beside
// your field: it grinds the wheat. Pick the Mill.", the Mill on the bar (2 Blocks) with the hand on it, its square pale
// beside the field. She holds the 2 Blocks it costs.

import { defineScene } from '@/app/ready/scene';
import { breadTown, PAST_MORE } from './bread-field.scene';

export default defineScene({
  id: 'bread-mill',
  name: 'Bread: the windmill',
  sees: 'Her four Garden squares laid by the stall; the note asks for a windmill beside the field, the Mill on the bar at 2 Blocks with the hand on it, its square pale.',
  from: 'night',
  make({ st, state, look }) {
    const { look: at } = breadTown(st, 'mill', look);
    state.guide = { v: 1, taught: [...PAST_MORE, 'bread-field'], off: false };
    return at;
  },
});
