// `?empire=new&ready=next-light-mission` (Neighbours 09b): the Missions name the next lighthouse. Wreckers' Rock's scene
// (chapter 4, 1 to 3 lit, 2,000 gold, the first boat with her gun 20 columns off number 4, bow to it, their sloop
// holding in the rock's lee), the helm taken: the Missions at the helm read "Relight Wreckers' Rock: 1,200 gold" with
// "Their ship guards it: beat it first." under it. Beat their ship and relight it: the line ticks and "Relight The Mole
// Light: 1,500 gold" (or her town's own line) comes next. Ashore the same line is the Missions' last; tapped, the guide
// says what guards it and points at the tower.

import { defineScene } from '@/app/ready/scene';
import wreckersRock from './wreckers-rock/wreckers-rock.scene';

export default defineScene({
  id: 'next-light-mission',
  name: 'The next lighthouse in the Missions',
  sees: "Chapter 4 at the helm, 20 columns off Wreckers' Rock (1 to 3 lit, 2,000 gold): the Missions read \"Relight Wreckers' Rock: 1,200 gold\" with \"Their ship guards it: beat it first.\" under it. Beat their ship and relight it: the line ticks and the next lighthouse comes.",
  from: 'trader',
  make: (kit) => wreckersRock.make(kit),
  up: (lc) => void lc.sea?.takeHelm(),
});
