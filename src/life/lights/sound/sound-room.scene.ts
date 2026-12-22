// `?empire=new&ready=sound-room` (Look 05): every piece and every sound of the Empire on one page of buttons
// (./sound-room.ts), over the voyage's scene. The game under it makes no sound of its own while the room is open.

import { defineScene, type SceneHandle } from '@/app/ready/scene';
import type { LifeStage } from '@/life/api';
import { openSoundRoom } from './sound-room';
import { soundOf, soundRoom } from './sound.show';

export default defineScene({
  id: 'sound-room',
  name: 'The sound room',
  sees: 'A page of buttons: every piece of music, every moment and every sound of the Empire. Click to hear one; ✕ crosses out what should go, "Copy the list" copies the names.',
  from: 'voyage',
  make: ({ look }) => look,
  up(lc) {
    const stage = (lc as SceneHandle & { view: { stage: LifeStage } }).view.stage;
    openSoundRoom(() => soundOf(stage), (on) => soundRoom(stage, on));
  },
});
