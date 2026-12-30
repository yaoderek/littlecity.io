// Wreckage as it is seen (Slice 02, item 3), from ./wreckage.rules.ts: each piece afloat is a little raft of
// timbers, its gold in coins among them (Derek, 2026-12-30), rocking on the water where something went down (the battle's own timber, as the hulk's), rising as it
// comes up and sinking slowly in its last seconds. Sailed through, it is gone at once: its gold and its
// Blocks fly to the count from where it floated (src/life/lights/gold.system.ts). Caps: WRECK.most rafts, five timbers each.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { fly } from '@/life/motion/pose';
import { coinMesh } from '@/parts/lights/coins';
import { timberMesh } from '@/parts/lights/battle';
import wreckage, { WRECK, type Wreck } from './wreckage.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The timbers of one raft: where each lies from its middle (columns) and its turn; a gun tower's lies wider. */
const TIMBERS: readonly (readonly [number, number, number])[] = [[-0.5, 0.2, 0.4], [0.3, -0.35, 1.9], [0.55, 0.4, 2.8], [-0.15, -0.6, 4.1], [0, 0.1, 5.3]];
/** Seconds it takes to come up, and the last seconds of its float in which it goes under. */
const UP = 0.6, UNDER = 4;
/** A timber's drawn size (big enough to read at the helm's view as a raft, not a stick). */
const SIZE = 3.4;
/** The coin's, over a wonder's gold. */
const COIN = 2;
/** The coins among a raft's timbers: where each floats and how it leans; how many, by what the wreck is worth; their size. */
const LOOSE: readonly (readonly [number, number, number])[] = [[0.1, -0.1, 0.5], [-0.75, 0.55, 2.2], [0.8, -0.4, 4], [-0.5, -0.75, 1.2], [0.35, 0.8, 5.4], [1, 0.45, 3], [-1.05, -0.15, 0.2]];
const looseOf = (gold: number): number => (gold > 0 ? Math.min(LOOSE.length, Math.max(3, Math.round(Math.log2(gold / 12)))) : 0);
const LOOSE_SIZE = 2.1;

interface State {
  stage: LifeStage;
  planks: InstanceHandle[];
  /** (Platform 37) A coin turning over a wonder's own gold, which waits for her. */
  coins: InstanceHandle[];
  /** The coins afloat among the timbers. */
  loose: InstanceHandle[];
  time: number;
  m: number[];
}

export default defineSystem<State>({
  id: 'lights.fighting.wreckage',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, planks: [], coins: [], loose: [], time: 0, m: new Array<number>(16) }),
  update(st, dt) {
    st.time += dt;
    const e = empireOf(st.stage);
    const w = e && contentOf(e, wreckage);
    if (!w) return;
    const afloat: readonly Wreck[] = w.afloat;
    let n = 0, c = 0, l = 0;
    for (const r of afloat) {
      const age = Math.max(0, w.now - r.at);
      const left = r.stays ? Infinity : WRECK.floats - age;
      if (r.stays) {
        const coin = (st.coins[c++] ??= st.stage.spawnMesh(coinMesh(true), HIDDEN));
        coin.setMatrix(fly(r.x, SEA_Y + 1.5 + 0.12 * Math.sin(st.time * 2 + r.id), r.z, st.time * 1.8 + r.id, 0, 0, COIN * Math.min(1, age / UP), st.m));
      }
      const wide = r.from === 'gun' ? 2 : 1.5;
      TIMBERS.forEach(([ox, oz, turn], i) => {
        const p = (st.planks[n] ??= st.stage.spawnMesh(timberMesh(n), HIDDEN));
        n++;
        const up = Math.min(1, Math.max(0, (age - i * 0.1) / UP));
        const down = Math.max(0, Math.min(1, (UNDER - left) / UNDER));
        const y = SEA_Y + 0.03 - (1 - up) * 0.3 - down * 0.35 + 0.02 * Math.sin(st.time * 1.6 + i * 1.7 + r.id);
        p.setMatrix(fly(r.x + ox * wide, y, r.z + oz * wide, turn + r.id + st.time * 0.05, 0, 0.06 * Math.sin(st.time * 1.3 + i + r.id), SIZE, st.m));
      });
      for (let i = looseOf(r.gold) - 1; i >= 0; i--) {
        const [ox, oz, lean] = LOOSE[i]!, p = (st.loose[l] ??= st.stage.spawnMesh(coinMesh(true), HIDDEN));
        l++;
        const up = Math.min(1, Math.max(0, (age - 0.15 - i * 0.07) / UP)), down = Math.max(0, Math.min(1, (UNDER - left) / UNDER));
        const y = SEA_Y + 0.16 - (1 - up) * 0.6 - down * 0.7 + 0.04 * Math.sin(st.time * 1.9 + i * 2.1 + r.id);
        p.setMatrix(fly(r.x + ox * wide, y, r.z + oz * wide, lean + r.id + st.time * 0.25, 0.32 + 0.1 * Math.sin(st.time * 1.5 + i), 0.12 * Math.sin(st.time * 1.2 + i * 1.3), LOOSE_SIZE * up, st.m));
      }
    }
    for (let i = c; i < st.coins.length; i++) st.coins[i]!.setMatrix(HIDDEN);
    for (let i = l; i < st.loose.length; i++) st.loose[i]!.setMatrix(HIDDEN);
    for (let i = n; i < st.planks.length; i++) st.planks[i]!.setMatrix(HIDDEN);
  },
  dispose(st) {
    for (const p of [...st.planks, ...st.coins, ...st.loose]) p.release();
  },
});
