// The races of the Stacks (Sea 44): at the racers' dock E opens the board of the races. The board, the courses and what they pay: ../race.

import { DOCK } from '../race/dock';
import { openBoard, racing } from '../race/race';
import lines from '../race/race.lines';
import { defineAct } from './act';

export default defineAct({
  name: 'race',
  targets: (w) => (racing(w.empire) || w.voyage.helm === false ? [] : [{ id: 'race-dock', x: DOCK.at.x, z: DOCK.at.z, reach: DOCK.reach, r: 1.6 }]),
  word: () => lines.line('race.open'),
  can: () => true,
  do: (w) => openBoard(w.empire),
});
