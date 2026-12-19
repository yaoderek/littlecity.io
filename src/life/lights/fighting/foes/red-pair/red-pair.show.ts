// The Red Sails' raiders as they are seen (Fighting 16), drawn from their rules (./red-pair.rules.ts) and nothing else.
//
//   its brigs      the frigate's part in the Red Sails' look (rig.ts RED_LOOK: a long low brig, dark wood with red
//                  upper works over a cream band of black ports, two raked masts of red sails striped cream), riding
//                  the swell, its sails filling and breathing as hers do (Look 01's billow), a wake as it makes way.
//                  Its mainmast shot away is drawn as a stump; mended, it stands again. At its last hit it settles by
//                  the stern, lists and goes under in DOWN seconds. Drawn only within NEAR columns of her.
//   its card       at the helm, while a pair is in sight: the Grey Court patrol's card (../grey-navy/grey-navy.css),
//                  its two brigs one to a line, each with its hull's bar; running, limping home or mending said under it.
//   the words      the first sight of the Red Sails (the helm's caption; its hint is the helm's Missions'), a pair seen
//                  again, a brig running and coming back, limping home, sunk, the pair beaten, the canvas learnt, a
//                  lookout's call.
//   the Missions   her mission while it holds (the logbook's hook, ../../../todo.ts), its hint with it, leading the
//                  Missions while the pair is in sight (`lead`).
//
// Its broadsides, rings and balls are the duel's (../../duel/duel.show.ts); its pins and "!" the pins' (../../pins).

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage } from '@/life/api';
import { swellAt, wakeRing, type Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import { billowSails } from '@/life/lights/ships/billow';
import { addTodos } from '@/life/lights/todo';
import { lookingFrom } from '../../sight';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import lines from './red-pair.lines';
import pairs, { BRIG, hullOfBrig, type BrigView, type PairTold, type RedPairs } from './red-pair.rules';
import '../grey-navy/grey-navy.css';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { foeCards } from '../grey-navy/cards';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds a brig takes to go under; columns from her within which brigs are drawn; at most this many drawn. */
const DOWN = 3.5;
const NEAR = 160;
const CAP = 6;
/** Seconds a said line stays. */
const SAY = 4;
/** Its mainmast shot away: the part's `lost` bit, and the mast's index. */
const LOST_BIT = 2;
const MAIN = 1;

interface Drawn {
  body: ShipBody;
  mast: boolean;
  yaw: number;
  swell: Swell;
  sink: number;
  wake: number;
  m: Mat4;
  x: number;
  z: number;
}

interface State {
  stage: LifeStage;
  brigs: Map<string, Drawn>;
  seenTold: WeakSet<PairTold>;
  later: { in: number; text: string; ui: string; life: number }[];
  card: HTMLElement | null;
  cardKey: string;
  untodo: (() => void) | null;
}

function bodyOf(st: State, mast: boolean): ShipBody {
  const body = new ShipBody(st.stage, 'frigate', BRIG.look, HIDDEN, 1);
  if (mast) body.damage({ mast: MAIN, hull: st.stage.spawn({ actor: 'frigate', params: { look: BRIG.look, lost: LOST_BIT } }, HIDDEN) });
  body.setAll(1);
  return body;
}

type Signals = Parameters<NonNullable<Parameters<typeof defineSystem<State>>[0]['update']>>[2];

function drawBrigs(st: State, all: readonly BrigView[], her: { x: number; z: number } | null, dt: number, signals: Signals): void {
  const t = signals.time.seconds;
  const live = new Set<string>();
  const h = hullOfBrig();
  const near = her ? all.filter((b) => Math.hypot(b.x - her.x, b.z - her.z) <= NEAR).sort((a, b) => Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z)) : [];
  for (const b of near) {
    if (live.size >= CAP) break;
    let d = st.brigs.get(b.id);
    if (b.sunk && (!d || d.sink >= 1)) continue;
    live.add(b.id);
    const [fx, fz] = directionOf(b.heading);
    const yaw = Math.atan2(fx, fz);
    if (d && !b.sunk && d.mast !== b.mast) {
      if (b.mast) d.body.damage({ mast: MAIN, hull: st.stage.spawn({ actor: 'frigate', params: { look: BRIG.look, lost: LOST_BIT } }, HIDDEN) });
      else {
        d.body.release();
        d.body = bodyOf(st, false);
      }
      d.mast = b.mast;
    }
    if (!d) {
      d = { body: bodyOf(st, b.mast), mast: b.mast, yaw, swell: { heave: 0, roll: 0, pitch: 0 }, sink: 0, wake: 0, m: new Array<number>(16).fill(0), x: b.x, z: b.z };
      st.brigs.set(b.id, d);
    }
    d.x = b.x;
    d.z = b.z;
    let dy = yaw - d.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    d.yaw += dy * Math.min(1, dt * 5);
    if (b.sunk) d.sink = Math.min(1, d.sink + dt / DOWN);
    d.wake -= dt;
    if (b.way > 0.2 && d.wake <= 0 && !b.sunk) {
      wakeRing(st.stage, d.x - fx * h.long * 0.45, d.z - fz * h.long * 0.45, 0.4, 2.6, 1.6);
      d.wake = 0.5;
    }
    const w = signals.wind(d.x, d.z);
    const sin = Math.sin(d.yaw), cos = Math.cos(d.yaw);
    d.body.setAll(b.sunk ? 0 : 1);
    d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, 1.2);
    const way = Math.min(1, b.way / 2.4);
    swellAt(t, (b.slot * 0.37 + b.x * 0.013) % 1, h.long * 0.35, w.strength * (1 + way), d.swell);
    joltOf(st.stage, d.x, d.z, t, d.swell); // (Fighting 19) a hit shakes her
    const k = d.sink;
    const ox = d.x - sin * h.mid, oz = d.z - cos * h.mid;
    // A brig heels a little under full sail; going down, it settles by the stern and lists.
    fly(ox, SEA_Y + d.swell.heave * 0.5 - k * k * 3.6, oz, d.yaw, d.swell.pitch * 0.5 - k * 0.3, d.swell.roll * 0.5 + way * 0.05 + k * 0.55, BRIG.scale, d.m);
    d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), BRIG.scale);
    billowSails(d.body, d.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, t, 47 + b.slot);
  }
  for (const [id, d] of st.brigs) {
    if (live.has(id)) continue;
    d.body.release();
    st.brigs.delete(id);
  }
}

/** The helm's caption (the top line), else the sea's said line. */
function caption(st: State, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'red-pair', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}

function sayTold(st: State, rp: RedPairs): void {
  const atHelm = !!seaOf(st.stage)?.voyage.helm;
  for (const tl of rp.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    // (Only at the helm, where she sees it: a fight her fleet fights on at sea is no news in her town.)
    if (!atHelm && tl.what !== 'canvas' && tl.what !== 'beaten') continue;
    switch (tl.what) {
      case 'first-seen':
        caption(st, lines.line('red-pair.first'));
        break;
      case 'seen':
        if (!rp.told.some((x) => x.what === 'first-seen' && x.at === tl.at)) caption(st, lines.line('red-pair.seen'));
        break;
      case 'runs':
        sayAtSea({ ui: 'red-pair', text: lines.line('red-pair.runs'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'back':
        caption(st, lines.line('red-pair.back'));
        break;
      case 'limps':
        sayAtSea({ ui: 'red-pair', text: lines.line('red-pair.limps'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'sunk':
        if (!rp.told.some((x) => x.what === 'beaten' && x.at === tl.at)) caption(st, lines.line('red-pair.sunk'));
        break;
      case 'beaten':
        caption(st, lines.line('red-pair.beaten'));
        break;
      case 'canvas':
        st.later.push({ in: 1.6, text: lines.line('red-pair.canvas'), ui: 'red-pair-canvas', life: 7 });
        break;
      case 'called':
        caption(st, lines.line('red-pair.called'));
        break;
      default:
        break;
    }
  }
}

/** The pair's card at the helm: its brigs, each with its hull's bar (the Grey Court patrol card's look). */
function drawCard(st: State, brigs: readonly BrigView[], show: boolean): void {
  const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
  // (A Grey Court patrol's card in the same corner wins: only one fight's card at a time.)
  const grey = layer?.querySelector<HTMLElement>('[data-ui="grey-navy-card"]');
  if (!layer || !show || !brigs.length || (grey && !grey.hidden)) {
    if (st.card) st.card.hidden = true;
    return;
  }
  if (!st.card || !st.card.isConnected) {
    st.card?.remove();
    const el = document.createElement('div');
    el.className = 'lc-card lc-grey-card';
    el.dataset.ui = 'red-pair-card';
    foeCards(layer).appendChild(el);
    st.card = el;
  }
  const card = st.card;
  card.hidden = false;
  const key = brigs.map((b) => `${b.id}:${b.taken}:${b.sunk}:${b.mode}`).join('|');
  if (key === st.cardKey) return;
  st.cardKey = key;
  const title = document.createElement('h3');
  title.textContent = lines.line('red-pair.card');
  const rows = brigs.map((b) => {
    const row = document.createElement('div');
    row.className = 'lc-grey-row';
    if (b.sunk) row.dataset.sunk = '';
    else if (b.mode !== 'hunt') row.dataset.away = '';
    const name = document.createElement('span');
    name.className = 'lc-grey-name';
    name.textContent = lines.line('red-pair.brig');
    const bar = document.createElement('span');
    bar.className = 'lc-grey-bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((100 * (b.of - b.taken)) / b.of)}%`;
    bar.appendChild(fill);
    row.append(name, bar);
    if (!b.sunk && b.mode !== 'hunt') {
      const note = document.createElement('span');
      note.className = 'lc-grey-note';
      note.textContent = lines.line(b.mode === 'run' ? 'red-pair.running' : b.mode === 'mend' ? 'red-pair.mending' : 'red-pair.limping');
      row.appendChild(note);
    }
    return row;
  });
  card.replaceChildren(title, ...rows);
}

export default defineSystem<State>({
  id: 'lights.fighting.red-pair',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, brigs: new Map(), seenTold: new WeakSet(), later: [], card: null, cardKey: '', untodo: null }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const rp = empire ? contentOf(empire, pairs) : null;
    for (const l of st.later) l.in -= dt;
    for (const l of st.later.filter((x) => x.in <= 0)) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
    st.later = st.later.filter((x) => x.in > 0);
    if (!rp) {
      drawCard(st, [], false);
      return;
    }
    // (The page handle, for scripts and tests: `window.__lc.redPairs`, its rules' api, and where each brig lies on screen.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.redPairs !== rp) {
      lc.redPairs = rp;
      // (`lead`: seconds ahead along its way, where a ball fired now would find it.)
      lc.redPairsOnScreen = (lead = 0) => {
        const view = appView() as Parameters<typeof seenOnScreen>[0] | undefined;
        return view
          ? rp.brigs().filter((b) => !b.sunk).map((b) => {
              const [fx, fz] = directionOf(b.heading);
              return { id: b.id, mode: b.mode, p: seenOnScreen(view, [b.x + fx * b.way * lead, SEA_Y + 0.1, b.z + fz * b.way * lead]) };
            })
          : [];
      };
    }
    const voyage = seaOf(st.stage)?.voyage;
    const her = voyage ? { x: voyage.boat.x, z: voyage.boat.z } : null;
    // Her mission while it holds, its hint with it; it leads the Missions while the pair is in sight.
    st.untodo ??= addTodos(st.stage, () => {
      const m = rp.mission();
      if (!m) return [];
      const b = lookingFrom(st.stage);
      const lead = !!b && rp.inSight(b.x, b.z).some((x) => x.pair === m.pair && !x.sunk);
      return [{ id: 'red-pair', text: lines.line('red-pair.mission', { n: m.of - m.afloat, of: m.of }), picture: 'cannon', at: m.at, hint: lines.line('red-pair.hint'), lead }];
    });
    sayTold(st, rp);
    drawBrigs(st, rp.brigs(), her, dt, signals);
    drawCard(st, her ? rp.inSight(her.x, her.z) : [], !!voyage?.helm);
  },
  dispose(st) {
    for (const d of st.brigs.values()) d.body.release();
    st.brigs.clear();
    st.card?.remove();
    st.untodo?.();
  },
});
