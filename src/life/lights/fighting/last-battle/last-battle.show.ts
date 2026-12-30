// The last battle as it is seen and heard (Fighting 52, 55): the horns as his fleets come out, and an outpost's end. What it is and
// does: ./last-battle.rules.ts. The city's stone breaks as any does (../blast); this adds two things to it:
//
//   falls in   a mirror's tower, or the greatest dome, with too little left of one of its storeys (./city.ts `givesWay`): what is left of
//              that storey goes, and all over it comes down by the world's own rule
//   powder     what an outpost had in it goes off over it, one blast after another
//   again      a gun the save says is down, and that stands (the city laid anew by a later version): taken out quietly.

import { below, CELL_H, NO_CELL, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import type { World } from '@/core/world';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { mischiefOf } from '@/life/mischief/director';
import { Fx } from '../../sea/acts/gun.show';
import { soundAt } from '../../sound/hooks';
import { MID } from '../../wonders/great-lighthouse.plan';
import { blastsFrom } from '../blast/blast.show';
import { hitAt } from '../blast/hit';
import { lookingFrom } from '../sight';
import { breaches } from './breach';
import { buildingAt, BUILDINGS, givesWay, onChart, postAt } from './city';
import lastBattle, { type LastBattle, type LastTold } from './last-battle.rules';

/** Seconds a storey stands on too little before it goes: seen to crack, then down. */
const CRACK = 0.5;

interface State {
  stage: LifeStage;
  world: World | null;
  looked: World | null;
  told: WeakSet<LastTold>;
  /** Storeys about to go, and the seconds till they do. */
  going: { id: string; left: CellKey[]; in: number }[];
  /** Quiet work left to do, asked for again this many seconds from now. */
  again: number;
  fx: Fx;
  /** An outpost's own blasts to come. */
  bursts: { at: number; x: number; y: number; z: number; great: boolean }[];
}
const battle = (stage: LifeStage): LastBattle | null => {
  const e = empireOf(stage);
  return e ? contentOf(e, lastBattle) : null;
};
blastsFrom((stage) => battle(stage)?.blasts ?? [], null);

function ends(st: State, id: string): void {
  const b = buildingAt(id), p = postAt(id), at = b ?? (p && { ...onChart(p), r: p.r, land: p.land, top: p.gunLevel + 2 });
  if (!at) return;
  const n = id === 'generator' ? 12 : 7;
  for (let i = 0; i < n; i++) st.bursts.push({ at: i * 0.17, x: at.x + (rand(i, id, 'x') - 0.5) * at.r * 1.5, y: (at.land + (at.top - at.land) * (0.15 + 0.6 * rand(i, id, 'y'))) * CELL_H, z: at.z + (rand(i, id, 'z') - 0.5) * at.r * 1.5, great: i === 0 });
}

export default defineSystem<State>({
  id: 'lights.fighting.last-battle',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, world: null, looked: null, told: new WeakSet(), going: [], again: 0, fx: new Fx(ctx.stage), bursts: [] }),
  sync(st, next) {
    st.world = next.shape.world;
  },
  update(st, dt) {
    const api = battle(st.stage);
    if (!api || !st.world) return;
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.lastBattle !== api) lc.lastBattle = api;
    const at = lookingFrom(st.stage), d = mischiefOf(st.stage);
    for (const t of api.told) {
      if (st.told.has(t)) continue;
      st.told.add(t);
      if (!at) continue;
      if (t.what === 'post') ends(st, t.id);
      // (From the city over her.)
      else if (t.what === 'out') soundAt(st.stage, 'horn', { x: at.x * 0.7 + MID.x * 0.3, z: at.z * 0.7 + MID.z * 0.3 }, { gain: 1.5, rate: t.id === 'iron' ? 0.55 : t.id === 'grey' ? 0.72 : 0.9 });
      else if (t.what === 'won') soundAt(st.stage, 'war-horn-away', { x: at.x, z: at.z }, { gain: 1.5, rate: 0.7 });
    }
    for (const b of st.bursts) b.at -= dt;
    for (const b of st.bursts.filter((q) => q.at <= 0)) {
      hitAt(st.fx, st.stage, b.x, b.y, b.z, { kill: true });
      soundAt(st.stage, b.great ? 'blast-great' : 'missile-boom', b, { gain: b.great ? 1 : 0.7, rate: 0.9 + 0.3 * rand(b.x, b.z) });
    }
    st.bursts = st.bursts.filter((q) => q.at > 0);
    st.fx.step(dt);
    if (api.on && st.looked !== st.world) {
      st.looked = st.world;
      const was = new Map(st.going.map((g) => [g.id, g.in]));
      st.going = BUILDINGS.flatMap((b) => {
        const left = givesWay(st.world!, b);
        return left ? [{ id: b.id, left, in: was.get(b.id) ?? CRACK }] : [];
      });
      // (Fighting 56: and what is left standing in a hole of the walls.)
      const left = breaches(st.world);
      if (left.length) st.going.push({ id: 'breach', left, in: was.get('breach') ?? CRACK });
    }
    if (st.going.length) {
      for (const g of st.going) if ((g.in -= dt) <= 0) for (const c of g.left) d.engine.applyDamage(c, 'blast', 3);
      st.going = st.going.filter((g) => g.in > 0);
    }
    if ((st.again -= dt) > 0) return;
    st.again = 0.7;
    if (d.blowing) return;
    const cells = api.again().slice(0, 6).flatMap((g) => {
      const under = below(g.cell);
      return under === NO_CELL ? [g.cell] : [g.cell, under];
    });
    if (cells.length) d.liftOut(cells);
  },
  dispose(st) {
    st.fx.release();
  },
});
