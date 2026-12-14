// Home 06b7's prepared scene: `?empire=new&ready=waits`. The ripe town (./ripe.scene.ts) with the waits' notes
// still to say (a ripe thing to gather, a home when none stands empty): the guide opens on the ripe note and,
// once the bubbles are gathered, asks for a home; as more crops ripen the note on screen holds still.

import { defineScene } from '@/app/ready/scene';
import ripe, { PAST_RIPE } from './ripe.scene';
import { pastMarks } from './settlers.scene';

/** The town's waits (the guide's steps of Home 06b3, and the Windmill's saving): left to say in this scene. */
export const WAITS: readonly string[] = ['town-ripe', 'town-homes', 'wish-goods', 'chain-save'];

export default defineScene({
  id: 'waits',
  name: 'The town waits',
  sees: 'Chapter 2, the ripe town: "Something is ripe. Tap its bubble to gather it." Once the bubbles are gathered the note asks for House blocks, and it holds still while more crops ripen.',
  from: 'night',
  make(o) {
    const look = ripe.make(o);
    pastMarks(o.state, PAST_RIPE.filter((id) => !WAITS.includes(id)));
    return look;
  },
});
