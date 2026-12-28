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
import { defineSystem, type LifeStage } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { SeaGull } from '@/life/lights/sea/life/seabirds';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { rough } from '@/life/lights/view';
import { tellMapWhirls } from '@/render/map-whirls';
import { tellWhirl } from '../wild';
import { whirlName, whirlsFound } from './on-map';
import { WhirlDraw } from './whirl.draw';
import lines from './whirlpool.lines';
import whirlpool, { type Whirlpool, type Whirlpools, type WhirlpoolTold } from './whirlpool.rules';

/** Drawn within `view` columns of the view; how many gulls. */
export const SHOWN = { view: 140, gulls: 5, near: 14, say: 4.5 } as const;

interface Drawn {
  whirl: WhirlDraw;
  gulls: SeaGull[];
}

interface State {
  stage: LifeStage;
  drawn: Drawn | null;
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
  return { whirl: new WhirlDraw(stage), gulls: Array.from({ length: rough() ? 2 : SHOWN.gulls }, (_, i) => new SeaGull(stage, 4100 + i, i, SHOWN.gulls)) };
}

/** The whole of it at `p`, `t` seconds on (null: none near). */
function draw(st: State, p: Whirlpool | null, dt: number): void {
  if (!p && !st.drawn) return;
  const d = (st.drawn ??= makeDrawn(st.stage));
  d.whirl.draw(p, st.t);
  if (p) d.gulls.forEach((g, i) => g.wheel(p.x + Math.cos(i * 2.4) * p.r * 0.3, p.z + Math.sin(i * 2.4) * p.r * 0.3, dt, { sits: false, lift: 2.5 + i * 0.9, wide: 1.6 + 0.25 * i }));
  else for (const g of d.gulls) g.hide();
}

export default defineSystem<State>({
  id: 'lights.sea.whirlpool',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, drawn: null, t: 0, seen: -1, heard: new WeakSet(), untodo: null, near: null, mapIn: 0 }),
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
      d.whirl.release();
      for (const g of d.gulls) g.release();
    }
    st.drawn = null;
    st.untodo?.();
    tellWhirl(null);
    tellMapWhirls([]);
  },
});
