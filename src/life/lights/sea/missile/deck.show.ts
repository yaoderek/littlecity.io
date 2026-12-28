// The missile standing in the submersible's hatch (Look 11). Owner: Look. One aboard: her hatch lies open and its nose looks
// out of it, the very one that is flown; its tube empty, the hatch is shut (her hull draws it so). In the held breath it
// climbs out to its shoulders, and it is gone with the water it throws up. She goes under: it draws in its nose and the lid
// comes down over it first.

import { multiply, rotationY, translation, type Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { diveOf } from '@/life/lights/ships/boats/motion';
import { drawnHull, fleetOf } from '@/life/lights/ships/fleet.system';
import { easeOut } from '@/life/motion/ease';
import { fly } from '@/life/motion/pose';
import { MISSILE_HATCH } from '@/parts/actors/ships/boats/submersible/submersible';
import { lidMesh, tubeMesh } from './art';
import { missileMesh } from './body';
import missile from './missile.rules';
import { missileOn } from './pilot';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Its size (as it flies), how far its nose stands out of the hatch (columns), how far in the held breath, and the turn that shows its face and its number to who stands astern. */
export const STANDS = { size: 1.15, out: 0.62, up: 1.0, turn: 1.7, pace: 1.6 } as const;
/** Her hatch's lid, open this far (0 to 1), where the hatch is `at`: hinged on her starboard side, so that it hides nothing from astern. */
export const lidOf = (at: Mat4, open: number): Mat4 => multiply(at, multiply(rotationY(Math.PI / 2), fly(0, 0.02 + 0.08 * (1 - open), -0.27, 0, open * 1.9, 0, 1, [])));

interface Deck {
  lid: InstanceHandle;
  tube: InstanceHandle;
  body: InstanceHandle;
  /** How far open, 0 to 1; how far out its nose is (columns). */
  open: number;
  out: number;
}

export default defineSystem<{ stage: LifeStage; decks: Map<number, Deck>; m: number[] }>({
  id: 'lights.sea.missile-deck',
  // (After her hull is posed for the frame.)
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, decks: new Map(), m: [...HIDDEN] }),
  update(st, dt) {
    const e = empireOf(st.stage), hers = e ? fleetOf(st.stage).filter((s) => s.kind === 'submersible') : [], rules = e ? contentOf(e, missile) : null;
    for (const [id, d] of st.decks) if (!hers.some((s) => s.id === id)) {
      for (const h of [d.lid, d.tube, d.body]) h.release();
      st.decks.delete(id);
    }
    if (!rules) return;
    const o = missileOn(st.stage);
    for (const s of hers) {
      const hull = drawnHull(st.stage, s.id), under = diveOf(st.stage, s.id), climbs = o?.phase === 'breath' && Math.hypot(o.from.x - s.x, o.from.z - s.z) < 3, has = climbs || rules.aboard(s.id);
      let d = st.decks.get(s.id);
      if (!d) {
        if (!has || !hull) continue;
        const put = (mesh: ReturnType<typeof lidMesh>): InstanceHandle => st.stage.spawnMesh(mesh, HIDDEN);
        st.decks.set(s.id, (d = { lid: put(lidMesh()), tube: put(tubeMesh()), body: put(missileMesh()), open: 1, out: STANDS.out }));
      }
      // (It left with the water: gone at once, the lid falling after it.)
      if (!has) d.out = 0;
      const want = has && under <= 0 ? 1 : 0;
      d.open = Math.max(0, Math.min(1, d.open + Math.sign(want - d.open) * dt * 3));
      const to = climbs ? STANDS.up : has && under <= 0 ? STANDS.out : 0;
      d.out += Math.max(-4 * dt, Math.min((climbs ? 2.4 : STANDS.pace) * dt, to - d.out));
      if (!hull || (d.open <= 0 && d.out <= 0)) {
        for (const h of [d.lid, d.tube, d.body]) h.setMatrix(HIDDEN);
        continue;
      }
      const at = multiply(hull.m, translation(0, MISSILE_HATCH.y + 0.06, MISSILE_HATCH.z)), k = easeOut(d.open);
      d.tube.setMatrix(at);
      d.lid.setMatrix(lidOf(at, k));
      // (Nose up: what of it is still below lies inside her, behind her deck.)
      d.body.setMatrix(d.out <= 0.02 ? HIDDEN : multiply(at, fly(0, d.out - 0.79 * STANDS.size, 0, 0, Math.PI / 2, STANDS.turn, STANDS.size, st.m)));
    }
  },
  dispose(st) {
    for (const d of st.decks.values()) for (const h of [d.lid, d.tube, d.body]) h.release();
  },
});
