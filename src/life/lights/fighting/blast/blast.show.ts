// One blast as it is seen (Slice 02): where a cannonball came down on blocks (its fall has the height it came
// down at, `y`: ./arc.ts says where), the Free game's mischief blast goes off there, power SHOT.power. The blast
// is the mischief engine's own: the blocks crack, break and fall as rubble, the chunks fly, the dust and smoke
// rise and the bang is heard (src/life/mischief, not changed). A ball that meets no block keeps its splash, and one
// that comes down on a lighthouse breaks nothing (`stone`: Lighthouses 11).
//
// Every gun that fires balls through rules is watched here: her own (../../sea/acts/gun.rules.ts) and a wonder's
// guns of blocks (../wonder-guns: a strike on a gun is a blast on its tower, and its balls a blast where they fall
// by her ship). Each fall is blasted once, and two in the same place in the same moment (her ball on a tower
// that also struck the gun there) are one blast. (Fighting 16) Her ball come down by an armoured lookout gun is the chip
// the guns' rules say instead (`shield`: smaller, on the tower's face), and a source's fall may name its own power.

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { mischiefOf } from '@/life/mischief/director';
import gun from '../../sea/acts/gun.rules';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import { FALL_Y, SHOT } from './arc';
import { ORIGIN } from '../../wonders/great-lighthouse.plan';
import { BITE, inCity } from '../../wonders/walled-city/whole';
import { tellWorld } from './stone';

/** A fall to blast: where, and at what height (world units; left out: its source's). */
export interface BlockFall {
  x: number;
  y?: number;
  z: number;
  /** (Fighting 16) Its power (left out: SHOT.power). */
  power?: number;
  /** (Fighting 41) Its fire and smoke are drawn already (./small). */
  drawn?: boolean;
}

/** Other rules' falls to blast, asked for each frame, each with the height of a fall that names none. */
const sources: { list: (stage: LifeStage) => readonly BlockFall[]; y: number | null }[] = [];
/** Adds a source of falls to blast (once, at module load); `y`: the height of a fall that names none (null: only those that do). */
export function blastsFrom(list: (stage: LifeStage) => readonly BlockFall[], y: number | null = FALL_Y): void {
  sources.push({ list, y });
}

/** (Fighting 16) Her falls as blasted: each the same object every frame (a chip once asked for stays that chip). */
const shielded = new WeakMap<object, BlockFall>();

/** Two blasts this near (columns) within this many seconds are one. */
const ONE = { near: 1.2, within: 0.4 } as const;

interface State {
  stage: LifeStage;
  seen: WeakSet<object>;
  /** The blasts of the last moment: where, and seconds since. */
  recent: { x: number; z: number; age: number }[];
}

export default defineSystem<State>({
  id: 'lights.fighting.blast',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, seen: new WeakSet(), recent: [] }),
  sync: (st, next) => tellWorld(st.stage, next.shape.world),
  update(st, dt) {
    for (const r of st.recent) r.age += dt;
    st.recent = st.recent.filter((r) => r.age < ONE.within);
    const empire = empireOf(st.stage);
    if (!empire) return;
    const g = contentOf(empire, gun);
    const wg = contentOf(empire, wonderGuns);
    // Her own balls: one come down by an armoured gun is its chip (where, its power).
    const hers = (): readonly BlockFall[] => (g?.falls ?? []).filter((f) => !f.stone).map((f) => (f.y === undefined ? f : (shielded.get(f) ?? shieldOf(f))));
    const shieldOf = (f: BlockFall & object): BlockFall => {
      const c = wg?.shield(f.x, f.z) ?? null;
      const out = c ?? f;
      shielded.set(f, out);
      return out;
    };
    for (const { list, y } of [{ list: hers, y: null }, ...sources]) {
      for (const f of list(st.stage)) {
        const at = f.y ?? y;
        if (at === null || st.seen.has(f)) continue;
        st.seen.add(f);
        if (st.recent.some((r) => Math.hypot(r.x - f.x, r.z - f.z) < ONE.near)) continue;
        st.recent.push({ x: f.x, z: f.z, age: 0 });
        // (World 25) The walled city's stone gives way sooner: a hole in it is what she came for.
        const bite = inCity(f.x - ORIGIN.x, f.z - ORIGIN.z) ? BITE : 1;
        mischiefOf(st.stage).blastNow([f.x, at, f.z], (f.power ?? SHOT.power) * bite, f.drawn);
      }
    }
  },
});
