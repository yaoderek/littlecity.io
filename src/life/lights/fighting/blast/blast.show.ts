// One blast as it is seen (Slice 02): where a cannonball came down on blocks (its fall has the height it came
// down at, `y`: ./arc.ts says where), the Free game's mischief blast goes off there, power SHOT.power. The blast
// is the mischief engine's own: the blocks crack, break and fall as rubble, the chunks fly, the dust and smoke
// rise and the bang is heard (src/life/mischief, not changed). A ball that meets no block keeps its splash.
//
// Every gun that fires balls through rules is watched here: her own (../../sea/acts/gun.rules.ts) and a wonder's
// guns of blocks (../wonder-guns). Each fall is blasted once.

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { mischiefOf } from '@/life/mischief/director';
import gun from '../../sea/acts/gun.rules';
import { SHOT } from './arc';

/** A fall that came down on blocks: where, at what height, and when (seconds of play). */
export interface BlockFall {
  x: number;
  y?: number;
  z: number;
  at: number;
}

/** Other rules' falls on blocks, asked for each frame (a wonder's guns add theirs: `blastsFrom`). */
const sources: ((stage: LifeStage) => readonly BlockFall[])[] = [];
/** Adds a source of falls to blast (once, at module load). */
export function blastsFrom(f: (stage: LifeStage) => readonly BlockFall[]): void {
  sources.push(f);
}

interface State {
  stage: LifeStage;
  seen: WeakSet<object>;
}

export default defineSystem<State>({
  id: 'lights.fighting.blast',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, seen: new WeakSet() }),
  update(st) {
    const empire = empireOf(st.stage);
    if (!empire) return;
    const g = contentOf(empire, gun);
    for (const falls of [g ? g.falls : [], ...sources.map((f) => f(st.stage))])
      for (const f of falls) {
        if (f.y === undefined || st.seen.has(f)) continue;
        st.seen.add(f);
        mischiefOf(st.stage).blastNow([f.x, f.y, f.z], SHOT.power);
      }
  },
});
