// The racers' dock and the people of the races (Sea 44): the jetty with its hut, the board and the start mast, bunting from the mast to
// the rock and between the piles, people on the planks, and watchers on the rocks along the courses, who cheer as the boats go by.
// Drawn only while she (or the builder's eye) is near; and the dock's Mission. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { translation } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { lookingFrom } from '@/life/lights/fighting/sight';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { capFor } from '@/life/lights/view';
import { Walker } from '@/life/lights/walker';
import type { Empire } from '@/empire/lights-api';
import { BOARD } from './courses';
import { DOCK, JETTY, mayEnter } from './dock';
import { raceOf } from './race';
import lines from './race.lines';
import { buntingMesh, dockMesh } from './race.meshes';
import rules from './race.rules';

const NEAR = 110;
/** A watcher is drawn within this of her. */
const SEEN = 62;

interface Person {
  x: number;
  y: number;
  z: number;
  to: { x: number; z: number };
  idle: 'stand' | 'chat' | 'wave' | 'look' | 'clap' | 'sit';
  w: Walker | null;
}
interface State {
  stage: LifeStage;
  things: InstanceHandle[];
  people: Person[];
  t: number;
  off: (() => void) | null;
}

/** Everyone there: along the jetty, and by the course's crowds (their feet on the rock under them: ../../walker.ts lifts them to it). */
function everyone(): Person[] {
  const out: Person[] = [], y = SEA_Y + JETTY.deck, race = { x: 616, z: 871 };
  const deck: [number, number, Person['idle']][] = [[604.6, -0.6, 'chat'], [605.3, -0.35, 'chat'], [607, 0.55, 'wave'], [607.8, -0.6, 'look'], [608.9, -0.55, 'clap'], [609.8, 0.5, 'stand'], [610.6, -0.6, 'wave']];
  for (const [x, o, idle] of deck) out.push({ x, y, z: JETTY.z + o, to: idle === 'chat' ? { x: x < 605 ? 606 : 604, z: JETTY.z } : race, idle, w: null });
  let k = 0;
  for (const c of BOARD) for (const q of c.crowds) for (let i = 0; i < q.n; i++, k++) {
    const a = i * 2.399, r = 0.75 * Math.sqrt(i + 0.3);
    out.push({ x: q.x + Math.cos(a) * r, y: SEA_Y, z: q.z + Math.sin(a) * r, to: q.to, idle: (['stand', 'wave', 'look', 'clap', 'stand'] as const)[k % 5]!, w: null });
  }
  return out;
}

/** The dock's Mission: once a quick boat of hers is afloat, till she has won there (Home 44: it was over as she found the dock, and paid nothing then). */
export function raceTodos(won: boolean, ships: readonly { kind: string; state: string }[]): TodoLine[] {
  if (won || !ships.some((s) => s.state !== 'building' && s.kind !== 'skiff' && s.kind !== 'pathfinder' && mayEnter(s.kind))) return [];
  return [{ id: 'race-dock', text: lines.line('race.todo'), picture: 'dock', at: { x: DOCK.x, z: DOCK.z }, hint: lines.line('race.todo-hint') }];
}

function clear(st: State): void {
  for (const h of st.things) h.release();
  st.things.length = 0;
  for (const p of st.people) p.w?.release();
  st.people.length = 0;
}

export default defineSystem<State>({
  id: 'lights.sea.racers-dock',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, things: [], people: [], t: 0, off: null }),
  update(st, dt) {
    st.off ??= addTodos(st.stage, () => {
      const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
      const r = e && contentOf(e, rules);
      return r ? raceTodos(r.of('stacks').won > 0 || r.golds > 0, e.ships?.() ?? []) : [];
    });
    const r = raceOf(st.stage), from = lookingFrom(st.stage);
    if (!r || !from || (!r.run && Math.hypot(DOCK.x - from.x, DOCK.z - from.z) > NEAR)) {
      if (st.things.length) clear(st);
      return;
    }
    st.t += dt;
    if (!st.things.length) {
      const long = JETTY.x1 - JETTY.x0, d = JETTY.deck, m = long - 0.45, h = JETTY.half;
      st.things.push(st.stage.spawnMesh(dockMesh(long, h, d), translation(JETTY.x0, SEA_Y, JETTY.z)));
      st.things.push(st.stage.spawnMesh(buntingMesh('dock', [[[m, d + 4.3, 0], [2.4, d + 2.2, 0]], [[2.3, d + 2.3, 0], [-1.4, 6.8, -0.6]], [[m, d + 3.4, 0], [5.35, d + 2.15, -h + 0.25]]]), translation(JETTY.x0, SEA_Y, JETTY.z)));
      st.people = everyone();
    }
    const most = capFor(26, 12, 10);
    let shown = 0;
    st.people.forEach((p, i) => {
      const d = Math.hypot(p.x - from.x, p.z - from.z);
      if (d > SEEN || shown >= most) {
        p.w?.release();
        p.w = null;
        return;
      }
      shown++;
      p.w ??= new Walker(st.stage, 0xd0c4 + i * 17, i + 3);
      // (They cheer whoever goes by: every one a little out of step with the next.)
      const near = r.run && r.run.t > -1 && (d < 17 || r.boats.some((b) => b.boat.speed > 1.5 && Math.hypot(b.boat.x - p.x, b.boat.z - p.z) < 14)), u = (st.t * 1.5 + i * 0.37) % 1, up = near && u < 0.5;
      p.w.still = near ? (up ? 'hop' : i % 3 ? 'cheer' : 'wave') : p.idle;
      p.w.lift = up ? 0.16 * Math.sin(u * 2 * Math.PI) : 0;
      const to = near && d < 20 ? from : p.to;
      p.w.at({ x: p.x, y: p.y, z: p.z }, Math.atan2(to.x - p.x, to.z - p.z));
      p.w.update(dt);
    });
  },
  dispose(st) {
    clear(st);
    st.off?.();
  },
});
