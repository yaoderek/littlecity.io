// The whirlpools as they are seen (Sea 30; drawn again, Look 12), on ./whirlpool.rules.ts.
//
// The nearest one to the view is a hole in the sea: the sea's sheet is open over it (told through ../wild.ts) and its own
// water stands in it, a funnel with a torn lip whose rim is where the pull begins (./funnel.meshes.ts, painted by
// src/render/shaders/whirl.ts). Spray and low mist come off the lip; planks, barrels and a broken mast go round and down and
// are swallowed, and others come over the lip; gulls wheel high over it. Ships lean on its wall (./lean.ts).
//
// The first time she sees one its name is said with a warning; while her ship is near one, the Missions at the helm say
// keep clear, with how (../../../todo.ts); what it does to her ships is said as it happens.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { SeaGull } from '@/life/lights/sea/life/seabirds';
import { barrelMesh } from '@/life/lights/sea/rescue/meshes';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { fly, place } from '@/life/motion/pose';
import { debrisMesh } from '@/parts/lights/landfall';
import { WHIRL, whirlDrop } from '@/render/whirl';
import { rough } from '@/life/lights/view';
import { tellMapWhirls } from '@/render/map-whirls';
import { tellWhirl } from '../wild';
import { whirlName, whirlsFound } from './on-map';
import { funnelMesh, mastMesh, mistMesh, sprayMesh } from './funnel.meshes';
import lines from './whirlpool.lines';
import whirlpool, { type Whirlpool, type Whirlpools, type WhirlpoolTold } from './whirlpool.rules';

/** Drawn within `view` columns of the view; `turn`: how fast its shape goes round (radians a second); how much there is of each thing. */
export const SHOWN = { view: 140, turn: 0.42, caught: 15, mist: 17, gulls: 5, near: 14, say: 4.5 } as const;

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface Drawn {
  funnel: InstanceHandle;
  spray: InstanceHandle[];
  mist: InstanceHandle[];
  caught: InstanceHandle[];
  gulls: SeaGull[];
}

interface State {
  stage: LifeStage;
  drawn: Drawn | null;
  m: number[];
  t: number;
  seen: number;
  heard: WeakSet<WhirlpoolTold>;
  untodo: (() => void) | null;
  /** The whirlpool she is near now (the Missions row), or null. */
  near: Whirlpool | null;
  /** Seconds to the next look at which the maps show. */
  mapIn: number;
}

function makeDrawn(stage: LifeStage): Drawn {
  const some = (n: number, mesh: (i: number) => Parameters<LifeStage['spawnMesh']>[0]): InstanceHandle[] => Array.from({ length: n }, (_, i) => stage.spawnMesh(mesh(i), HIDDEN));
  return {
    funnel: stage.spawnMesh(funnelMesh(), HIDDEN),
    spray: some(rough() ? 1 : 3, sprayMesh),
    mist: some(rough() ? 7 : SHOWN.mist, mistMesh),
    caught: some(rough() ? 6 : SHOWN.caught, (i) => (i === 4 ? mastMesh() : i % 3 === 1 ? barrelMesh() : debrisMesh('planks'))),
    gulls: Array.from({ length: rough() ? 2 : SHOWN.gulls }, (_, i) => new SeaGull(stage, 4100 + i, i, SHOWN.gulls)),
  };
}

/** The whole of it at `p`, `t` seconds on (null: none near). */
function draw(st: State, p: Whirlpool | null, dt: number): void {
  if (!p && !st.drawn) return;
  const d = (st.drawn ??= makeDrawn(st.stage)), m = st.m, t = st.t;
  if (!p) {
    for (const h of [d.funnel, ...d.spray, ...d.mist, ...d.caught]) h.setMatrix(HIDDEN);
    for (const g of d.gulls) g.hide();
    return;
  }
  // (Anticlockwise from above is a growing yaw, and a shrinking atan2(z, x).)
  d.funnel.setMatrix(place(p.x, SEA_Y, p.z, SHOWN.turn * t, p.r, p.r, p.r, m));
  d.spray.forEach((h, i) => {
    // Each ring of it leaps and falls in its own time, faster round than the lip it comes off.
    const u = (t * 0.55 + i / d.spray.length) % 1, up = Math.sin(Math.PI * u);
    h.setMatrix(place(p.x, SEA_Y + p.r * 0.02 - p.r * 0.05 * u, p.z, (SHOWN.turn + 0.16) * t + i * 2.1, p.r * (1.01 - 0.05 * u), p.r * (0.25 + 1.1 * up), p.r * (1.01 - 0.05 * u), m));
    h.setParams(1);
  });
  d.mist.forEach((h, i) => {
    const a = (i / d.mist.length) * Math.PI * 2 - 0.3 * t, k = p.r * (0.06 + 0.025 * Math.sin(i * 2.7)), breath = 0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.9);
    h.setMatrix(place(p.x + Math.cos(a) * p.r * 0.99, SEA_Y + 0.1, p.z + Math.sin(a) * p.r * 0.99, Math.PI / 2 - a + Math.PI / 2, k * 1.5, k * (0.7 + 0.5 * breath), k, m));
    h.setParams(0.08 + 0.1 * breath);
  });
  d.caught.forEach((h, i) => {
    // Down the water's own path, by the time the water takes: over the lip, round and round, and under.
    const whole = p.r / (2 * WHIRL.pace), was = (t / whole + i * 0.6180339) % 1, e = Math.sqrt(1 - was) * 0.97 + 0.02;
    const a = i * 2.39996 + Math.floor(t / whole + i * 0.6180339) * 1.7 + WHIRL.wind * Math.log(e), r = e * p.r;
    const slope = Math.atan2(whirlDrop(r + 0.3, p.r) - whirlDrop(r - 0.3, p.r), 0.6), size = (i === 4 ? 1.25 : i % 3 === 1 ? 3 : 2.8) * Math.min(1, was * 14, (1 - was) * 9) * (0.6 + p.r / 40);
    const yaw = Math.PI - a + 0.5 * Math.sin(t * 0.8 + i * 2) + (i % 2 ? 0.4 : -0.3), rock = 0.16 * Math.sin(t * 2.3 + i);
    // (Its lean: up the wall is outward.)
    const along = Math.sin(yaw) * Math.cos(a) + Math.cos(yaw) * Math.sin(a), across = Math.cos(yaw) * Math.cos(a) - Math.sin(yaw) * Math.sin(a);
    h.setMatrix(fly(p.x + Math.cos(a) * r, SEA_Y + whirlDrop(r, p.r) + 0.12, p.z + Math.sin(a) * r, yaw, slope * along + rock, slope * across + rock * 0.7, Math.max(0.001, size), m));
  });
  d.gulls.forEach((g, i) => g.wheel(p.x + Math.cos(i * 2.4) * p.r * 0.3, p.z + Math.sin(i * 2.4) * p.r * 0.3, dt, { sits: false, lift: 2.5 + i * 0.9, wide: 1.6 + 0.25 * i }));
}

export default defineSystem<State>({
  id: 'lights.sea.whirlpool',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, drawn: null, m: new Array<number>(16).fill(0), t: 0, seen: -1, heard: new WeakSet(), untodo: null, near: null, mapIn: 0 }),
  update(st, dt) {
    const empire = empireOf(st.stage);
    const wp: Whirlpools | null = empire ? contentOf(empire, whirlpool) : null;
    if (!wp) return;
    st.t += dt;
    const f = lifeFocus();
    const voyage = seaOf(st.stage)?.voyage ?? null;
    const at = voyage?.helm ? voyage.boat : f;
    const n = at ? wp.nearest(at.x, at.z) : null;
    const p = n && n.d <= SHOWN.view ? n.pool : null;
    tellWhirl(p);
    draw(st, p, dt);
    if ((st.mapIn -= dt) <= 0) {
      st.mapIn = 0.5;
      const seen = seaOf(st.stage)?.seen;
      tellMapWhirls(seen ? whirlsFound(seen) : []);
    }
    // Said: the first sight of each, and what one did to her ships.
    if (st.seen < 0) st.seen = wp.seen.length;
    while (st.seen < wp.seen.length) {
      const id = wp.seen[st.seen++]!;
      sayAtSea({ ui: 'whirlpool-seen', text: lines.line('whirlpool.seen', { name: whirlName(id) }), x: 0, y: 0, z: 0, life: SHOWN.say + 1.5 }, st.stage);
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
    const d = st.drawn;
    if (d) {
      for (const h of [d.funnel, ...d.spray, ...d.mist, ...d.caught]) h.release();
      for (const g of d.gulls) g.release();
    }
    st.drawn = null;
    st.untodo?.();
    tellWhirl(null);
    tellMapWhirls([]);
  },
});
