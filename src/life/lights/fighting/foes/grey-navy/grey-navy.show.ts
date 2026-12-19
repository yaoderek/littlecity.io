// The Grey Court's navy as it is seen (Fighting 15), drawn from its rules (./grey-navy.rules.ts) and nothing else.
//
//   its ships      the frigate's part in the Court's livery (rig.ts GREY_LOOK: slate sides, a white band down each
//                  row of black ports; the ship of the line a three-decker), riding the swell, its square sails
//                  filling and breathing as hers do (Look 01's billow), a wake as it makes way. A mast shot away is
//                  drawn as a stump, its sails gone; mended, it stands again. At its last hit it settles by the stern,
//                  lists and goes under in DOWN seconds. Drawn only within NEAR columns of her.
//   its card       at the helm, while a patrol is in sight: a small paper card on the left, its ships one to a line,
//                  each with its hull's bar in the foe's red; limping home or mending said under it; sunk, struck out.
//   the words      the first sight of the Court's navy (the helm's caption; its hint is the helm's Missions'), a
//                  patrol seen again, a ship limping home, a ship sunk, the Court's gunnery learnt.
//   the Missions   her mission while it holds (the logbook's hook, ../../../todo.ts), with its hint: shown in the
//                  Missions on the right ashore, and at the helm (../../helm-missions); (Fighting 16) the first line
//                  while its patrol is in sight (`lead`).
//
// Its broadsides, its rings round her and its balls are the duel's (../../duel/duel.show.ts); its red pins and "!"
// are the pins' (../../pins). Nothing loops.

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
import duel from '../../duel/duel.rules';
import fleet from '../../fleet/fleet.rules';
import lines from './grey-navy.lines';
import navy, { hullOfKind, NAVY, type Navy, type NavyKind, type NavyTold, type NavyView } from './grey-navy.rules';
import './grey-navy.css';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { foeCards } from './cards';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds a ship takes to go under; columns from her within which its ships are drawn; at most this many drawn. */
const DOWN = 4;
const NEAR = 170;
const CAP = 8;
/** Seconds a said line stays. */
const SAY = 4;
/** Masts shot away, by how many: the mizzen first, then the foremast (bits of the part's `lost`). */
const LOST_BITS = [0, 4, 5];
const LOST_MAST = [2, 0];

interface Drawn {
  body: ShipBody;
  kind: NavyKind;
  masts: number;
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
  ships: Map<string, Drawn>;
  seenTold: WeakSet<NavyTold>;
  later: { in: number; text: string; ui: string; life: number }[];
  card: HTMLElement | null;
  cardKey: string;
  untodo: (() => void) | null;
}

/** A ship's body, its masts shot away as told. */
function bodyOf(st: State, kind: NavyKind, masts: number): ShipBody {
  const look = NAVY.kinds[kind].look;
  const body = new ShipBody(st.stage, 'frigate', look, HIDDEN, 1);
  if (masts > 0) {
    const hull = st.stage.spawn({ actor: 'frigate', params: { look, lost: LOST_BITS[Math.min(2, masts)]! } }, HIDDEN);
    body.damage({ mast: LOST_MAST[0]!, hull });
    if (masts > 1) body.damage({ mast: LOST_MAST[1]! });
  }
  body.setAll(1);
  return body;
}

function drawShips(st: State, all: readonly NavyView[], her: { x: number; z: number } | null, dt: number, signals: Parameters<NonNullable<Parameters<typeof defineSystem<State>>[0]['update']>>[2]): void {
  const t = signals.time.seconds;
  const live = new Set<string>();
  const near = her ? all.filter((s) => Math.hypot(s.x - her.x, s.z - her.z) <= NEAR).sort((a, b) => Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z)) : [];
  for (const s of near) {
    if (live.size >= CAP) break;
    let d = st.ships.get(s.id);
    if (s.sunk && (!d || d.sink >= 1)) continue;
    live.add(s.id);
    const [fx, fz] = directionOf(s.heading);
    const yaw = Math.atan2(fx, fz);
    // Its masts as its hits say (mended, they stand again: a fresh body).
    if (d && !s.sunk && d.masts !== s.masts) {
      if (s.masts > d.masts) {
        for (let k = d.masts; k < s.masts; k++) {
          const hull = k === s.masts - 1 ? st.stage.spawn({ actor: 'frigate', params: { look: NAVY.kinds[s.kind].look, lost: LOST_BITS[Math.min(2, s.masts)]! } }, HIDDEN) : undefined;
          d.body.damage({ mast: LOST_MAST[k]!, ...(hull ? { hull } : {}) });
        }
      } else {
        d.body.release();
        d.body = bodyOf(st, s.kind, s.masts);
      }
      d.masts = s.masts;
    }
    if (!d) {
      d = { body: bodyOf(st, s.kind, s.masts), kind: s.kind, masts: s.masts, yaw, swell: { heave: 0, roll: 0, pitch: 0 }, sink: 0, wake: 0, m: new Array<number>(16).fill(0), x: s.x, z: s.z };
      st.ships.set(s.id, d);
    }
    d.x = s.x;
    d.z = s.z;
    let dy = yaw - d.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    d.yaw += dy * Math.min(1, dt * 4);
    if (s.sunk) d.sink = Math.min(1, d.sink + dt / DOWN);
    // Wake rings astern as it makes way.
    d.wake -= dt;
    const h = hullOfKind(s.kind);
    if (s.way > 0.2 && d.wake <= 0 && !s.sunk) {
      wakeRing(st.stage, d.x - fx * h.long * 0.45, d.z - fz * h.long * 0.45, 0.45, 2.8, 1.7);
      d.wake = 0.55;
    }
    const w = signals.wind(d.x, d.z);
    const sin = Math.sin(d.yaw), cos = Math.cos(d.yaw);
    d.body.setAll(s.sunk ? 0 : 1);
    d.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, 1.2);
    const way = Math.min(1, s.way / 2);
    swellAt(t, (s.slot * 0.31 + s.x * 0.013) % 1, h.long * 0.35, w.strength * (1 + way), d.swell);
    joltOf(st.stage, d.x, d.z, t, d.swell); // (Fighting 19) a hit shakes her
    const k = d.sink, scale = NAVY.kinds[s.kind].scale;
    // Its hull's middle where the rules have it; a ship going down settles by the stern and lists.
    const ox = d.x - sin * h.mid, oz = d.z - cos * h.mid;
    fly(ox, SEA_Y + d.swell.heave * 0.5 - k * k * 4.2, oz, d.yaw, d.swell.pitch * 0.5 - k * 0.32, d.swell.roll * 0.5 + k * 0.5, scale, d.m);
    d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), scale);
    billowSails(d.body, d.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, t, 31 + s.slot);
  }
  for (const [id, d] of st.ships) {
    if (live.has(id)) continue;
    d.body.release();
    st.ships.delete(id);
  }
}

/** The helm's caption (the top line), else the sea's said line. */
function caption(st: State, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'grey-navy', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}

function sayTold(st: State, nv: Navy): void {
  for (const tl of nv.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    const kind = tl.ship ? nv.ship(tl.ship)?.kind : undefined;
    switch (tl.what) {
      case 'first-seen':
        // (Its hint is the Missions' at the helm, under her mission: ../../helm-missions.)
        caption(st, lines.line('grey-navy.first'));
        break;
      case 'seen':
        // (Only at the helm, where she sees it come: never news on her return home.)
        if (seaOf(st.stage)?.voyage.helm && !nv.told.some((x) => x.what === 'first-seen' && x.at === tl.at)) caption(st, lines.line('grey-navy.seen'));
        break;
      case 'withdraws':
        sayAtSea({ ui: 'grey-navy', text: lines.line(kind === 'line' ? 'grey-navy.limps-line' : 'grey-navy.limps-frigate'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'sunk':
        caption(st, lines.line(kind === 'line' ? 'grey-navy.sunk-line' : 'grey-navy.sunk-frigate'));
        break;
      case 'gunnery':
        st.later.push({ in: 1.4, text: lines.line('grey-navy.gunnery'), ui: 'grey-navy-gunnery', life: 7 });
        break;
      default:
        break;
    }
  }
}

/** The patrol's card at the helm: its ships, each with its hull's bar. */
function drawCard(st: State, ships: readonly NavyView[], show: boolean): void {
  const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!layer || !show || !ships.length) {
    if (st.card) st.card.hidden = true;
    return;
  }
  if (!st.card || !st.card.isConnected) {
    st.card?.remove();
    const el = document.createElement('div');
    el.className = 'lc-card lc-grey-card';
    el.dataset.ui = 'grey-navy-card';
    foeCards(layer).appendChild(el);
    st.card = el;
  }
  const card = st.card;
  card.hidden = false;
  const key = ships.map((s) => `${s.id}:${s.taken}:${s.sunk}:${s.mode}`).join('|');
  if (key === st.cardKey) return;
  st.cardKey = key;
  const title = document.createElement('h3');
  title.textContent = lines.line('grey-navy.card');
  const rows = ships.map((s) => {
    const row = document.createElement('div');
    row.className = 'lc-grey-row';
    row.dataset.kind = s.kind;
    if (s.sunk) row.dataset.sunk = '';
    else if (s.mode !== 'line') row.dataset.away = '';
    const name = document.createElement('span');
    name.className = 'lc-grey-name';
    name.textContent = lines.line(s.kind === 'line' ? 'grey-navy.line' : 'grey-navy.frigate');
    const bar = document.createElement('span');
    bar.className = 'lc-grey-bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((100 * (s.of - s.taken)) / s.of)}%`;
    bar.appendChild(fill);
    row.append(name, bar);
    if (!s.sunk && s.mode !== 'line') {
      const note = document.createElement('span');
      note.className = 'lc-grey-note';
      note.textContent = lines.line(s.mode === 'mend' ? 'grey-navy.mending' : 'grey-navy.limping');
      row.appendChild(note);
    }
    return row;
  });
  card.replaceChildren(title, ...rows);
}

export default defineSystem<State>({
  id: 'lights.fighting.grey-navy',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, ships: new Map(), seenTold: new WeakSet(), later: [], card: null, cardKey: '', untodo: null }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const nv = empire ? contentOf(empire, navy) : null;
    for (const l of st.later) l.in -= dt;
    for (const l of st.later.filter((x) => x.in <= 0)) sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
    st.later = st.later.filter((x) => x.in > 0);
    if (!nv) {
      drawCard(st, [], false);
      return;
    }
    // (The page handle, for scripts and tests: `window.__lc.greyNavy`, its rules' api.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.greyNavy !== nv) {
      lc.greyNavy = nv;
      // (And where each ship afloat lies on the screen, its waterline: for scripts that aim as she does.)
      lc.greyNavyOnScreen = () => {
        const view = appView() as Parameters<typeof seenOnScreen>[0] | undefined;
        return view ? nv.ships().filter((s) => !s.sunk).map((s) => ({ id: s.id, kind: s.kind, mode: s.mode, p: seenOnScreen(view, [s.x, SEA_Y + 0.4, s.z]) })) : [];
      };
      // (Her ships' hulls, for the same scripts: each of hers out, hits taken of hits.)
      lc.greyNavyHers = () => {
        const d = contentOf(empire!, duel), f = contentOf(empire!, fleet);
        return (f?.ships() ?? []).map((s) => ({ ship: s.ship, kind: s.kind, ...(d?.hull(s.ship === 'first' ? { kind: 'first', ship: null } : { kind: s.kind, ship: s.ship }) ?? {}) }));
      };
    }
    // Her mission while it holds, with its hint (the logbook's hook).
    st.untodo ??= addTodos(st.stage, () => {
      const m = nv.mission();
      if (!m) return [];
      const text = m.frigates > 0 ? lines.line('grey-navy.mission', { n: m.of - m.frigates, of: m.of }) : lines.line('grey-navy.mission-line');
      // (Fighting 16) While its patrol is in sight it leads the Missions ashore too.
      const b = lookingFrom(st.stage);
      const lead = !!b && nv.inSight(b.x, b.z).some((x) => x.patrol === m.patrol && !x.sunk);
      return [{ id: 'grey-navy', text, picture: 'cannon', at: m.at, hint: lines.line('grey-navy.hint'), lead }];
    });
    sayTold(st, nv);
    const voyage = seaOf(st.stage)?.voyage;
    const her = voyage ? { x: voyage.boat.x, z: voyage.boat.z } : null;
    drawShips(st, nv.ships(), her, dt, signals);
    drawCard(st, her ? nv.inSight(her.x, her.z) : [], !!voyage?.helm);
  },
  dispose(st) {
    for (const d of st.ships.values()) d.body.release();
    st.ships.clear();
    st.card?.remove();
    st.untodo?.();
  },
});
