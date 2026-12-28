// The sea's steady work as it is seen (Home 38, ./jobs.rules.ts): the merchant's cog lying where a cargo is loaded or
// unloaded, in the towns' traders' plain oiled wood, its sails furled; the work in the Missions, each with where it is; and a
// line over the water as one is paid. The raider is the warship's drawing (../../fighting/foes/warship), the rafts the
// wreckage's.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, hullMiddleOf } from '@/empire/voyage/sailing';
import type { Caller } from '@/empire/lights/sea/calls';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { billowSails } from '@/life/lights/ships/billow';
import { drawingOf } from '@/life/lights/ships/director';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { nameOf } from '../../lighthouses/chain';
import { sayKept } from '../acts/gun.show';
import { townsAtSea } from '../../towns/hail';
import lines from './jobs.lines';
import jobs, { type JobPaid, type Port } from './jobs.rules';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const LOOK = 71;

/** What a place is called: a town, a lighthouse, home. */
export function portName(e: Pick<Empire, 'lighthouses'>, p: Pick<Port, 'id' | 'kind'>): string {
  if (p.kind === 'light') return nameOf(e.lighthouses().find((l) => l.id === p.id)?.n ?? 0);
  return (p.kind === 'town' ? townsAtSea()?.towns.find((t) => t.id === p.id)?.name : null) ?? lines.line('jobs.home');
}

interface State {
  stage: LifeStage;
  bodies: Map<number, ShipBody>;
  swell: Swell;
  m: Mat4;
  said: WeakSet<JobPaid>;
  back: (() => void)[];
  untodo: (() => void) | null;
}

export default defineSystem<State>({
  id: 'lights.sea.jobs',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, bodies: new Map(), swell: { heave: 0, roll: 0, pitch: 0 }, m: new Array<number>(16).fill(0), said: new WeakSet(), back: [], untodo: null }),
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
      const c = q.j.cargo, at = q.j.merchant(), b = q.j.bounty, r = q.j.raider();
      if (c && at) out.push({ id: 'jobs-cargo', text: lines.line(c.aboard ? 'jobs.todo-carry' : 'jobs.todo-load', { to: portName(q.e, c.to) }), picture: 'dock', at, hint: lines.line('jobs.pays', { n: c.gold }) });
      if (b && r) out.push({ id: 'jobs-bounty', text: lines.line('jobs.todo-raider', { name: b.name }), picture: 'cannon', at: { x: r.x, z: r.z }, hint: lines.line('jobs.pays', { n: b.gold }) });
      return out;
    });
    for (const p of on.j.paid) {
      if (st.said.has(p)) continue;
      st.said.add(p);
      sayKept(st.back, st.stage, { ui: `jobs-${p.what}`, text: lines.line(p.what === 'cargo' ? 'jobs.delivered' : 'jobs.sunk', { n: p.gold, name: p.name }), x: p.x, y: SEA_Y + 3, z: p.z, life: 4 });
    }
    const boats = on.j.boats;
    for (const [n, body] of st.bodies) {
      if (boats.some((b) => b.n === n)) continue;
      body.release();
      st.bodies.delete(n);
    }
    for (const m of boats) {
      let body = st.bodies.get(m.n);
      if (!body) st.bodies.set(m.n, (body = new ShipBody(st.stage, 'cog', LOOK, HIDDEN, 0, { style: EMPIRE_STYLE.merchant })));
      drawn(st, body, m, dt, signals);
    }
  },
  dispose(st) {
    for (const b of st.bodies.values()) b.release();
    st.untodo?.();
    for (const b of st.back.splice(0)) b();
  },
});

/** One merchant's cog: lying to with her sails furled, or under sail as she comes in and stands off. */
function drawn(st: State, body: ShipBody, m: Readonly<Caller>, dt: number, signals: Signals): void {
    const { scale } = drawingOf('cog'), [fx, fz] = directionOf(m.heading), yaw = Math.atan2(fx, fz), mid = hullMiddleOf('cog'), w = signals.wind(m.x, m.z), t = signals.time.seconds;
    body.setAll(m.lies ? 0.12 : 1);
    body.trim(dt, { lee: w.dirX * fz - w.dirZ * fx, along: w.dirX * fx + w.dirZ * fz, strength: w.strength }, 1.2);
    swellAt(t, 0.47, 1.6, w.strength, st.swell);
    fly(m.x - fx * mid, SEA_Y + st.swell.heave * 0.5, m.z - fz * mid, yaw, st.swell.pitch * 0.5, st.swell.roll * 0.5, scale, st.m);
    body.pose(st.m, Math.atan2(w.dirX, w.dirZ), scale);
    billowSails(body, st.m, 1, w.dirX * fx + w.dirZ * fz, w.strength, m.lies ? 0 : 0.6, dt, t, LOOK);
}
const read = (e: Empire) => contentOf(e, jobs);
