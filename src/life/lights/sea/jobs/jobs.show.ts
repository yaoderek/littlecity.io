// The sea's steady work as it is seen (Home 38, ./jobs.rules.ts): the merchant's cog lying where a cargo is loaded or
// unloaded, in the towns' traders' plain oiled wood, its sails furled; the work in the Missions, each with where it is; and a
// line over the water as one is paid. The raider is the warship's drawing (../../fighting/foes/warship), the rafts the
// wreckage's.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, hullMiddleOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { billowSails } from '@/life/lights/ships/billow';
import { drawingOf } from '@/life/lights/ships/director';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { AREA, at as payAt, stageWith, waterAt } from '@/empire/lights/sea/pay';
import { whereFrom } from '../../fighting/where';
import areas from '../areas/areas.rules';
import { seaOf } from '../show';
import { nameOf } from '../../lighthouses/chain';
import { sayKept } from '../acts/gun.show';
import { townsAtSea } from '../../towns/hail';
import lines from './jobs.lines';
import jobs, { type JobPaid, type Port } from './jobs.rules';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const LOOK = 71;
/** Columns within which her raider's line stands in a fight: it is the one she fights. */
const RAIDER_NEAR = 60;

/** (Home 41) The nearest area not found yet in water her best ship is made for, once a lighthouse is lit; no fort's. */
function newWaters(e: Empire, her: { x: number; z: number }): { x: number; z: number; gold: number } | null {
  const a = contentOf(e, areas), map = a?.map, home = map?.list[0];
  if (!a || !map || !home || !e.lighthouses().some((l) => l.state === 'lit')) return null;
  const most = stageWith(e.ships());
  let best: { x: number; z: number; gold: number } | null = null, d = Infinity;
  for (const [i, q] of map.list.entries()) {
    const w = waterAt(Math.hypot(q.x - home.x, q.z - home.z)), far = Math.hypot(q.x - her.x, q.z - her.z);
    if (far >= d || w > most || q.id.startsWith('fort:') || a.has(i)) continue;
    [best, d] = [{ ...map.middle(i), gold: payAt(AREA, w) }, far];
  }
  return best;
}

/** What a place is called: a town, a lighthouse, home. */
export function portName(e: Pick<Empire, 'lighthouses'>, p: Pick<Port, 'id' | 'kind'>): string {
  if (p.kind === 'light') return nameOf(e.lighthouses().find((l) => l.id === p.id)?.n ?? 0);
  return (p.kind === 'town' ? townsAtSea()?.towns.find((t) => t.id === p.id)?.name : null) ?? lines.line('jobs.home');
}

interface State {
  stage: LifeStage;
  body: ShipBody | null;
  swell: Swell;
  m: Mat4;
  said: WeakSet<JobPaid>;
  back: (() => void)[];
  untodo: (() => void) | null;
}

export default defineSystem<State>({
  id: 'lights.sea.jobs',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, body: null, swell: { heave: 0, roll: 0, pitch: 0 }, m: new Array<number>(16).fill(0), said: new WeakSet(), back: [], untodo: null }),
  update(st, dt, signals) {
    const now = (): { e: Empire; j: NonNullable<ReturnType<typeof read>> } | null => {
      const e = empireOf(st.stage) as Empire | null, j = e && read(e);
      return e && j ? { e, j } : null;
    };
    const on = now();
    if (!on) return;
    st.untodo ??= addTodos(st.stage, () => {
      const q = now(), out: TodoLine[] = [];
      if (!q) return out;
      // (Home 41) While she saves for a bigger ship there is always a trip here that pays, the nearest first.
      const c = q.j.cargo, at = q.j.merchant(), b = q.j.bounty, r = q.j.raider(), sea = seaOf(st.stage), her = sea?.voyage?.boat, fights = sea?.voyage?.helm === true && sea.fighting === true;
      const far = (p: { x: number; z: number } | undefined): number => (p && her ? Math.hypot(p.x - her.x, p.z - her.z) : 0);
      const isle = fights || !her ? null : newWaters(q.e, her);
      if (isle) out.push({ id: 'jobs-area', text: lines.line('jobs.todo-area', { where: whereFrom(her!, isle) }), picture: 'guide', at: { x: isle.x, z: isle.z }, hint: lines.line('jobs.pays', { n: isle.gold }), gold: isle.gold });
      if (c && at && !fights) out.push({ id: 'jobs-cargo', text: lines.line(c.aboard ? 'jobs.todo-carry' : 'jobs.todo-load', { to: portName(q.e, c.to) }), picture: 'dock', at, hint: lines.line('jobs.pays', { n: c.gold }), gold: c.gold });
      if (b && r && (!fights || far(r) < RAIDER_NEAR)) out.push({ id: 'jobs-bounty', text: lines.line('jobs.todo-raider', { name: b.name }), picture: 'cannon', at: { x: r.x, z: r.z }, hint: lines.line('jobs.pays', { n: b.gold }), gold: b.gold });
      return out.sort((p, o) => far(p.at) - far(o.at));
    });
    for (const p of on.j.paid) {
      if (st.said.has(p)) continue;
      st.said.add(p);
      sayKept(st.back, st.stage, { ui: `jobs-${p.what}`, text: lines.line(p.what === 'cargo' ? 'jobs.delivered' : 'jobs.sunk', { n: p.gold, name: p.name }), x: p.x, y: SEA_Y + 3, z: p.z, life: 4 });
    }
    const m = on.j.merchant();
    if (!m) {
      st.body?.release();
      st.body = null;
      return;
    }
    st.body ??= new ShipBody(st.stage, 'cog', LOOK, HIDDEN, 0, { style: EMPIRE_STYLE.merchant });
    const { scale } = drawingOf('cog'), [fx, fz] = directionOf(m.heading), yaw = Math.atan2(fx, fz), mid = hullMiddleOf('cog'), w = signals.wind(m.x, m.z), t = signals.time.seconds;
    st.body.setAll(0.12);
    st.body.trim(dt, { lee: w.dirX * fz - w.dirZ * fx, along: w.dirX * fx + w.dirZ * fz, strength: w.strength }, 1.2);
    swellAt(t, 0.47, 1.6, w.strength, st.swell);
    fly(m.x - fx * mid, SEA_Y + st.swell.heave * 0.5, m.z - fz * mid, yaw, st.swell.pitch * 0.5, st.swell.roll * 0.5, scale, st.m);
    st.body.pose(st.m, Math.atan2(w.dirX, w.dirZ), scale);
    billowSails(st.body, st.m, 1, w.dirX * fx + w.dirZ * fz, w.strength, 0, dt, t, LOOK);
  },
  dispose(st) {
    st.body?.release();
    st.untodo?.();
    for (const b of st.back.splice(0)) b();
  },
});
const read = (e: Empire) => contentOf(e, jobs);
