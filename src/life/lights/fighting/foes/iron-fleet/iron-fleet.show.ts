// The Iron Fleet as it is seen (World 13), drawn from its rules (./iron-fleet.rules.ts) and nothing else.
//
//   its ships      the frigate's part in the Iron Fleet's looks (rig.ts IRON_LOOK, drawn by ironclad.ts): iron hulls,
//                  the ironclad's battery and two funnels, the turret ship's two turrets; riding the swell, their sails
//                  filling as hers do, a wake as they make way, and smoke from their funnels while they steam (a soft
//                  puff each funnel every SMOKE seconds, left astern and drifting downwind: the game's drawn cloud, `funnelSmoke`).
//                  A mast shot away is a stump; at its last hit a ship settles by the stern, lists and goes under in
//                  DOWN seconds. Drawn only within NEAR columns of her.
//   its card       at the helm while a squadron is in sight: the Grey Court patrol's card (../grey-navy/grey-navy.css),
//                  its ships one to a line with its hull's bar; steaming home or mending said under; sunk, struck out.
//   the words      the first sight of the Iron Fleet (the helm's caption), a squadron seen again, a ship steaming
//                  home, a ship sunk.
//
// Its broadsides, rings and balls are the duel's; its red pins and "!" the pins'. Its mission is the siege's
// (../../iron-city): sink the walls' squadron.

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
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { fxOf } from '@/life/fx/fx';
import { place } from '@/life/motion/pose';
import { ironFunnels } from '@/parts/actors/ships/rig';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import lines from './iron-fleet.lines';
import fleetRules, { FLEET, hullOfIron, type IronFleet, type IronKind, type IronTold, type IronView } from './iron-fleet.rules';
import '../grey-navy/grey-navy.css';
import { foeCards } from '../grey-navy/cards';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const DOWN = 4;
const NEAR = 170;
const CAP = 8;
const SAY = 4;
/** Seconds between puffs from each funnel while it steams; within this many columns of her only. */
const SMOKE = 0.8;
const SMOKE_NEAR = 150;
const PUFF = { actor: 'puff', variant: 'smoke' } as const;
/** A puff of funnel smoke: seconds it lives, how far it climbs and the wind carries it (world units), its size at first and at its biggest. */
const PLUME = { life: 3.6, rise: 1.5, drift: 2.4, from: 0.2, to: 0.85 } as const;
/** Masts shot away, by how many: the mainmast first (bit 2), then the foremast (bit 1). A turret ship has one mast. */
const lostBits = (kind: IronKind, n: number): number => (kind === 'turret' ? (n > 0 ? 1 : 0) : [0, 2, 3][Math.min(2, n)]!);
const lostMasts = (kind: IronKind): number[] => (kind === 'turret' ? [0] : [1, 0]);

interface Drawn {
  body: ShipBody;
  kind: IronKind;
  masts: number;
  yaw: number;
  swell: Swell;
  sink: number;
  wake: number;
  smoke: number;
  puffs: number;
  m: Mat4;
  x: number;
  z: number;
}

interface State {
  stage: LifeStage;
  ships: Map<string, Drawn>;
  seenTold: WeakSet<IronTold>;
  card: HTMLElement | null;
  cardKey: string;
}

/**
 * (World 13b) A puff of smoke from a funnel's top at (x, y, z): the game's own drawn cloud (a chimney's, and the Iron
 * City's stacks': ../../iron-city/iron-city.show.ts), at a funnel's size. It is left where it rose, swelling and leaning
 * downwind, so a ship under way trails a line of them astern; it thins to nothing at the end of its life.
 */
function funnelSmoke(stage: LifeStage, x: number, y: number, z: number, wind: { dirX: number; dirZ: number; strength: number }, n: number): void {
  const carry = PLUME.drift * (0.5 + wind.strength);
  fxOf(stage).play(PUFF, PLUME.life, (t, m) => {
    const grow = Math.min(1, t / 0.5), fade = t > 0.75 ? (1 - t) / 0.25 : 1;
    const s = (PLUME.from + (PLUME.to - PLUME.from) * grow) * fade;
    place(x + wind.dirX * carry * t, y + PLUME.rise * (1 - (1 - t) * (1 - t)), z + wind.dirZ * carry * t, n * 2.3, s, s * 0.9, s, m);
  });
}

function bodyOf(st: State, kind: IronKind, masts: number): ShipBody {
  const look = FLEET.kinds[kind].look;
  const body = new ShipBody(st.stage, 'frigate', look, HIDDEN, 1);
  const lost = lostMasts(kind);
  const shown = Math.min(masts, lost.length);
  if (shown > 0) {
    const hull = st.stage.spawn({ actor: 'frigate', params: { look, lost: lostBits(kind, shown) } }, HIDDEN);
    body.damage({ mast: lost[0]!, hull });
    if (shown > 1) body.damage({ mast: lost[1]! });
  }
  body.setAll(1);
  return body;
}

function drawShips(st: State, all: readonly IronView[], her: { x: number; z: number } | null, dt: number, signals: Parameters<NonNullable<Parameters<typeof defineSystem<State>>[0]['update']>>[2]): void {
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
    const masts = Math.min(s.masts, lostMasts(s.kind).length);
    if (d && !s.sunk && d.masts !== masts) {
      d.body.release();
      d.body = bodyOf(st, s.kind, masts);
      d.masts = masts;
    }
    if (!d) {
      d = { body: bodyOf(st, s.kind, masts), kind: s.kind, masts, yaw, swell: { heave: 0, roll: 0, pitch: 0 }, sink: 0, wake: 0, smoke: (s.slot * 0.37) % SMOKE, puffs: s.slot * 3, m: new Array<number>(16).fill(0), x: s.x, z: s.z };
      st.ships.set(s.id, d);
    }
    d.x = s.x;
    d.z = s.z;
    let dy = yaw - d.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    d.yaw += dy * Math.min(1, dt * 4);
    if (s.sunk) d.sink = Math.min(1, d.sink + dt / DOWN);
    d.wake -= dt;
    const h = hullOfIron(s.kind);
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
    joltOf(st.stage, d.x, d.z, t, d.swell);
    const k = d.sink, scale = FLEET.kinds[s.kind].scale;
    const ox = d.x - sin * h.mid, oz = d.z - cos * h.mid;
    fly(ox, SEA_Y + d.swell.heave * 0.5 - k * k * 4.2, oz, d.yaw, d.swell.pitch * 0.5 - k * 0.32, d.swell.roll * 0.5 + k * 0.5, scale, d.m);
    d.body.pose(d.m, Math.atan2(w.dirX, w.dirZ), scale);
    billowSails(d.body, d.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, t, 41 + s.slot);
    // Smoke from its funnels while it steams (none once it is going down, none far from her).
    d.smoke -= dt;
    if (d.smoke <= 0 && !s.sunk && her && Math.hypot(d.x - her.x, d.z - her.z) <= SMOKE_NEAR) {
      d.smoke = SMOKE * (s.mode === 'mend' ? 2.5 : 1);
      for (const [fxl, fyl, fzl] of ironFunnels(FLEET.kinds[s.kind].look)) {
        const x = ox + (fxl * cos + fzl * sin) * scale, z = oz + (-fxl * sin + fzl * cos) * scale;
        funnelSmoke(st.stage, x, SEA_Y + fyl * scale, z, w, d.puffs++);
      }
    }
  }
  for (const [id, d] of st.ships) {
    if (live.has(id)) continue;
    d.body.release();
    st.ships.delete(id);
  }
}

function caption(st: State, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'iron-fleet', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}

function sayTold(st: State, f: IronFleet): void {
  for (const tl of f.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    const kind = tl.ship ? f.ship(tl.ship)?.kind : undefined;
    switch (tl.what) {
      case 'first-seen':
        caption(st, lines.line('iron-fleet.first'));
        break;
      case 'seen':
        if (seaOf(st.stage)?.voyage.helm && !f.told.some((x) => x.what === 'first-seen' && x.at === tl.at)) caption(st, lines.line('iron-fleet.seen'));
        break;
      case 'withdraws':
        sayAtSea({ ui: 'iron-fleet', text: lines.line(kind === 'turret' ? 'iron-fleet.limps-turret' : 'iron-fleet.limps-ironclad'), x: 0, y: 0, z: 0, life: SAY }, st.stage);
        break;
      case 'sunk':
        caption(st, lines.line(kind === 'turret' ? 'iron-fleet.sunk-turret' : 'iron-fleet.sunk-ironclad'));
        break;
      default:
        break;
    }
  }
}

function drawCard(st: State, ships: readonly IronView[], show: boolean): void {
  const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!layer || !show || !ships.length) {
    if (st.card) st.card.hidden = true;
    return;
  }
  if (!st.card || !st.card.isConnected) {
    st.card?.remove();
    const el = document.createElement('div');
    el.className = 'lc-card lc-grey-card';
    el.dataset.ui = 'iron-fleet-card';
    foeCards(layer).appendChild(el);
    st.card = el;
  }
  const card = st.card;
  card.hidden = false;
  const key = ships.map((s) => `${s.id}:${s.taken}:${s.sunk}:${s.mode}`).join('|');
  if (key === st.cardKey) return;
  st.cardKey = key;
  const title = document.createElement('h3');
  title.textContent = lines.line('iron-fleet.card');
  const rows = ships.map((s) => {
    const row = document.createElement('div');
    row.className = 'lc-grey-row';
    row.dataset.kind = s.kind;
    if (s.sunk) row.dataset.sunk = '';
    else if (s.mode !== 'line') row.dataset.away = '';
    const name = document.createElement('span');
    name.className = 'lc-grey-name';
    name.textContent = lines.line(s.kind === 'turret' ? 'iron-fleet.turret' : 'iron-fleet.ironclad');
    const bar = document.createElement('span');
    bar.className = 'lc-grey-bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.round((100 * (s.of - s.taken)) / s.of)}%`;
    bar.appendChild(fill);
    row.append(name, bar);
    if (!s.sunk && s.mode !== 'line') {
      const note = document.createElement('span');
      note.className = 'lc-grey-note';
      note.textContent = lines.line(s.mode === 'mend' ? 'iron-fleet.mending' : 'iron-fleet.limping');
      row.appendChild(note);
    }
    return row;
  });
  card.replaceChildren(title, ...rows);
}

export default defineSystem<State>({
  id: 'lights.fighting.iron-fleet',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, ships: new Map(), seenTold: new WeakSet(), card: null, cardKey: '' }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const f = empire ? contentOf(empire, fleetRules) : null;
    if (!f) {
      drawCard(st, [], false);
      return;
    }
    // (The page handle, for scripts: `window.__lc.ironFleet`, its rules' api, and where each ship lies on the screen.)
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.ironFleet !== f) {
      lc.ironFleet = f;
      lc.ironFleetOnScreen = () => {
        const view = appView() as Parameters<typeof seenOnScreen>[0] | undefined;
        return view ? f.ships().filter((s) => !s.sunk).map((s) => ({ id: s.id, kind: s.kind, mode: s.mode, taken: s.taken, of: s.of, p: seenOnScreen(view, [s.x, SEA_Y + 0.4, s.z]) })) : [];
      };
    }
    sayTold(st, f);
    const voyage = seaOf(st.stage)?.voyage;
    const her = voyage ? { x: voyage.boat.x, z: voyage.boat.z } : null;
    drawShips(st, f.ships(), her, dt, signals);
    drawCard(st, her ? f.inSight(her.x, her.z) : [], !!voyage?.helm);
  },
  dispose(st) {
    for (const d of st.ships.values()) d.body.release();
    st.ships.clear();
    st.card?.remove();
  },
});
