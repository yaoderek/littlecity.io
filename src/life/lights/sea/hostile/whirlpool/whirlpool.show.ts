// The whirlpools as they are seen (Sea 30), on ./whirlpool.rules.ts.
//
// The water itself is the sea's own (src/render/shaders/surface.ts `seaWild`, told through ../wild.ts): within its reach
// the sea darkens and turns, foam arms winding in round a bowl that sinks to a dark eye with white water churning at its
// lip. Over it, the nearest whirlpool to the view throws spray: fans of white drops riding round with the current
// (faster near the eye, as the water goes), and now and then a column of white water bursting up off its lip (the big
// splash, ../../../fighting/blast/hit.ts), which is how one is seen from far across the sea.
//
// The first time she sees one its name is said with a warning; while her ship is near one, the Missions at the helm say
// keep clear, with how (../../../todo.ts); what it does to her ships is said as it happens.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { crownMesh, splash } from '@/life/lights/sea/life/splash';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { place } from '@/life/motion/pose';
import { tellWild } from '../wild';
import lines from './whirlpool.lines';
import whirlpool, { eyeOf, POOL, WHIRLPOOLS, type Whirlpool, type Whirlpools, type WhirlpoolTold } from './whirlpool.rules';

/** Spray drawn round the nearest whirlpool within VIEW columns of the view: fans at two rings, a burst every `burst` seconds. */
export const SHOWN = { view: 140, fans: 6, burst: 0.75, near: 14, say: 4.5 } as const;

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface State {
  stage: LifeStage;
  fans: InstanceHandle[];
  fx: Fx | null;
  m: number[];
  t: number;
  burstIn: number;
  bursts: number;
  seen: number;
  heard: WeakSet<WhirlpoolTold>;
  untodo: (() => void) | null;
  /** The whirlpool she is near now (the Missions row), or null. */
  near: Whirlpool | null;
}

/** The ring a fan rides (columns from the eye) and its angular speed (radians a second, + as the water goes: anticlockwise from above). */
function ringOf(p: Whirlpool, k: number): { d: number; w: number } {
  const d = k === 0 ? eyeOf(p) * 3 : p.r * 0.42;
  const u = 1 - d / p.r;
  return { d, w: (POOL.swirl * u ** 0.7) / d };
}

const nameOf = (id: string): string => lines.line(`whirlpool.name.${id}` as 'whirlpool.name.maw');

export default defineSystem<State>({
  id: 'lights.sea.whirlpool',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fans: [], fx: null, m: new Array<number>(16).fill(0), t: 0, burstIn: 0, bursts: 0, seen: -1, heard: new WeakSet(), untodo: null, near: null }),
  update(st, dt) {
    const empire = empireOf(st.stage);
    const wp: Whirlpools | null = empire ? contentOf(empire, whirlpool) : null;
    if (!wp) return;
    st.t += dt;
    st.fx ??= new Fx(st.stage);
    st.fx.step(dt);
    if (st.fans.length === 0) {
      for (let i = 0; i < SHOWN.fans; i++) st.fans.push(st.stage.spawnMesh(crownMesh(6), HIDDEN));
    }
    // The water: every whirlpool told to the sea's shader (it draws only what is on the screen).
    tellWild('swirls', WHIRLPOOLS.map((p) => ({ x: p.x, z: p.z, r: p.r, turn: 1 })));
    // Spray over the nearest one to the view.
    const f = lifeFocus();
    const voyage = seaOf(st.stage)?.voyage ?? null;
    const at = voyage?.helm ? voyage.boat : f;
    const n = at ? wp.nearest(at.x, at.z) : null;
    const p = n && n.d <= SHOWN.view ? n.pool : null;
    st.fans.forEach((h, i) => {
      if (!p) return h.setMatrix(HIDDEN);
      const ring = ringOf(p, 0);
      const j = i;
      // (Anticlockwise from above is toward a smaller atan2(z, x): the current's own way, ./whirlpool.rules.ts.)
      const a = (j / SHOWN.fans) * Math.PI * 2 - ring.w * st.t;
      const x = p.x + Math.cos(a) * ring.d, z = p.z + Math.sin(a) * ring.d;
      // White water standing where the current tears over the lip: each crown swells and slumps in a slow breath of
      // its own as it rides round (Look 03: the sea life's own splash, in place of fans of round drops).
      const yaw = Math.atan2(Math.sin(a), -Math.cos(a));
      const breath = 0.5 + 0.5 * Math.sin(st.t * 1.6 + j * 2.1);
      const s = eyeOf(p) * 0.55;
      h.setMatrix(place(x, SEA_Y - 0.05, z, yaw + j, s * (1.5 - 0.3 * breath), s * (0.45 + 0.75 * breath), s * (1.5 - 0.3 * breath), st.m));
    });
    if (p) {
      st.burstIn -= dt;
      if (st.burstIn <= 0) {
        st.burstIn = SHOWN.burst;
        const k = st.bursts++;
        const a = k * 2.39996 - st.t * ringOf(p, 0).w;
        const d = eyeOf(p) * (2.7 + (k % 3) * 0.4);
        splash(st.fx, st.stage, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 1.5 + (k % 4) * 0.25);
      }
    }
    // Said: the first sight of each, and what one did to her ships.
    if (st.seen < 0) st.seen = wp.seen.length;
    while (st.seen < wp.seen.length) {
      const id = wp.seen[st.seen++]!;
      sayAtSea({ ui: 'whirlpool-seen', text: lines.line('whirlpool.seen', { name: nameOf(id) }), x: 0, y: 0, z: 0, life: SHOWN.say + 1.5 }, st.stage);
    }
    for (const t of wp.told) {
      if (st.heard.has(t)) continue;
      st.heard.add(t);
      const key = t.what === 'held' ? 'whirlpool.held' : t.what === 'thrown' ? 'whirlpool.thrown' : t.what === 'caught' ? 'whirlpool.caught' : t.helm ? 'whirlpool.lost' : 'whirlpool.taken';
      sayAtSea({ ui: `whirlpool-${t.what}`, text: lines.line(key), x: t.x, y: SEA_Y + 2, z: t.z, life: SHOWN.say }, st.stage);
    }
    // The Missions at the helm: keep clear, while her ship is near one.
    const b = voyage?.helm ? voyage.boat : null;
    const nb = b ? wp.nearest(b.x, b.z) : null;
    st.near = nb && nb.d <= SHOWN.near ? nb.pool : null;
    st.untodo ??= addTodos(st.stage, () => (st.near ? [{ id: 'whirlpool', text: lines.line('whirlpool.mission'), picture: 'weather-storm', at: { x: st.near.x, z: st.near.z }, hint: lines.line('whirlpool.hint'), lead: true }] : []));
  },
  dispose(st) {
    for (const h of st.fans) h.release();
    st.fans = [];
    st.fx?.release();
    st.untodo?.();
    tellWild('swirls', []);
  },
});
