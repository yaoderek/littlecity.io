// A wonder's guns of blocks as they are seen (Slice 02, item 2), from ./wonder-guns.rules.ts. The guns' rings,
// balls and hits are the duel's own drawing (../duel/duel.show.ts: each gun is an armed foe, its ball leaving from
// its muzzle). What is added here is the blast: every ball a gun fires comes down as the one blast by her ship
// (a spout and a hit), and every strike on a gun is a blast on its tower (../blast/blast.show.ts does both). A gun
// whose tower is rubble but whose cannon still sits up there is knocked down with a little blast of its own, so
// the gun is seen to fall with its tower.

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { mischiefOf } from '@/life/mischief/director';
import { blastsFrom } from '../blast/blast.show';
import duel from '../duel/duel.rules';
import wonderGuns, { isWonderGun } from './wonder-guns.rules';

/** The little blast that brings a lost gun's cannon down off its rubble. */
const KNOCK = 0.5;

const gunsOf = (stage: LifeStage) => {
  const e = empireOf(stage);
  return e ? contentOf(e, wonderGuns) : null;
};

// A gun's ball: a blast where it falls (just over the water, by her ship).
blastsFrom((stage) => {
  const e = empireOf(stage);
  const d = e && contentOf(e, duel);
  return d ? d.falls.filter((f) => isWonderGun(f.foe)) : [];
});
// A strike on a gun: a blast on its tower.
blastsFrom((stage) => gunsOf(stage)?.blasts ?? [], null);

interface State {
  stage: LifeStage;
  knocked: WeakSet<object>;
}

export default defineSystem<State>({
  id: 'lights.fighting.wonder-guns',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, knocked: new WeakSet() }),
  update(st) {
    const g = gunsOf(st.stage);
    if (!g || !g.lost.length) return;
    for (const l of g.lost) {
      if (st.knocked.has(l)) continue;
      st.knocked.add(l);
      if (l.up !== null) mischiefOf(st.stage).blastNow([keyX(l.up) + 0.5, (keyY(l.up) + 0.5) * CELL_H, keyZ(l.up) + 0.5], KNOCK);
    }
  },
});
