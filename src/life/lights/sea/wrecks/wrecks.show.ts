// Wrecks that give things, as they are seen (Sea 50; the rules: ./wrecks.rules.ts). Owner: Sea.
//
//   a full one   what the ship was lies on her (a net, crates, a gun, harpoons, a chest), a glint stands over her now and then and a
//                gull wheels: seen from far off. Once, as she comes near, a passing line says what she was. Emptied, all of it is gone
//   it comes up  she sails close by: the water breaks, the thing rises out of it, large and turning, and hangs off her side as she
//                sails on, its name and what it does over it. E puts it on her (../../ask); it flies to her and is on her
//                as it lands (../../ships/dress.ts). What needs no place goes to her by itself
//   the finds    the ghost lantern's green light over every full wreck, the ship's cat, the old bell, the raiders that turn from the flag
//
// Nothing stops her or covers the sea. Caps: LOADS wrecks drawn full at once, the nearest; one gull each (none on a phone's least).

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { hash } from '@/core/rand';
import { hasRare } from '@/empire/lights/sea/gear';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { ask, unask } from '@/life/lights/ask/ask';
import { empireOf } from '@/life/lights/empire';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { passLine } from '@/life/lights/tag/passing';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { appView, capFor, facingCamera, mapK, rough } from '@/life/lights/view';
import { arc, clamp01, easeInOut, easeOut, lerp, pop } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { onPage, seaLayer } from '@/life/page';
import gunRules from '../acts/gun.rules';
import { Fx } from '../acts/gun.show';
import areaLines from '../areas/areas.lines';
import areaRules from '../areas/areas.rules';
import { areaName } from '../areas/names';
import { seenOnScreen } from '../eye';
import { SeaGull } from '../life/seabirds';
import { splash } from '../life/splash';
import shopLines from '../shop/shop.lines';
import shopRules from '../shop/shop.rules';
import { seaOf, type SeaShow } from '../show';
import { glintMesh } from '../treasure/glint';
import { sizeOfMesh } from '../treasure/haul';
import { unrollMap } from '../treasure/treasure.show';
import { HANG, hangAt } from './hang';
import { ghostMesh, loadMesh, thingMesh } from './things.meshes';
import lines from './wrecks.lines';
import rules, { WRECKS, type Raised, type Standing, type Thing, type Wrecks } from './wrecks.rules';
import './wrecks.css';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Columns at which a full wreck is drawn so, how many at once, and at which its line is said; seconds between two glints. */
const NEAR = 170, LOADS = 4, SAY = 42, GLINT = 2.6;
/** Seconds what needs no answer hangs before it goes to her; its flight; its words after. */
const HOLD = 2.8, FLIGHT = 0.75, WORDS = 1.3;
/** The ship's cat: how far she notices, and seconds between two calls. The bell: how far off an area. */
const CAT = { wreck: 75, foe: 65, every: 25 }, BELL = 55;

interface Load {
  w: Standing;
  h: InstanceHandle;
  gull: SeaGull | null;
  glint: number;
}

interface Up {
  r: Raised;
  t: number;
  h: InstanceHandle;
  size: { lo: number; hi: number; wide: number };
  k: number;
  el: HTMLElement | null;
  /** Seconds since it left for her (−1: not yet), and where from. */
  go: number;
  from: { x: number; y: number; z: number };
  landed: boolean;
  did: number;
}

interface State {
  stage: LifeStage;
  fx: Fx;
  loads: Load[];
  ghosts: InstanceHandle[];
  up: Up | null;
  /** The last raised that was shown. */
  shown: number;
  said: Set<string>;
  called: Set<string>;
  callIn: number;
  bellIn: number;
  rung: Set<number>;
  ran: number;
  /** E waits for it now. */
  asks: boolean;
  untodo: (() => void) | null;
}

/** The answer's name (../../ask). */
const ASK = 'wreck';
const M: Mat4 = new Array<number>(16).fill(0);

/** What it is and what it does, in a few words. */
export function wordsOf(t: Thing, area: (i: number) => string): { name: string; what: string } {
  if (t.kind === 'gold') return { name: areaLines.line('areas.gold', { n: t.n.toLocaleString() }), what: '' };
  if (t.kind === 'map' || t.kind === 'chart') return { name: lines.line(`wrecks.${t.kind}`), what: lines.line(`wrecks.${t.kind}-what`, { name: t.kind === 'chart' ? area(t.area) : '' }) };
  if (t.kind === 'rare') return { name: lines.line(`wrecks.${t.id}`), what: lines.line(`wrecks.${t.id}-what`) };
  if (t.id === 'firework' || t.id === 'spear') {
    const k = t.id === 'spear' ? 'spears' : 'rockets';
    return { name: lines.line(`wrecks.${k}`, { n: t.n }), what: lines.line(`wrecks.${k}-what`) };
  }
  return { name: shopLines.line(`shop.${t.id}` as 'shop.net'), what: shopLines.line(`shop.${t.id}-what` as 'shop.net-what') };
}

function write(r: Raised, area: (i: number) => string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('div'), w = wordsOf(r.thing, area);
  el.className = 'lc-find';
  el.dataset.ui = 'wreck-find';
  el.setAttribute('role', 'status');
  const ui = document.querySelector<HTMLElement>('.lc-ui');
  if (ui) el.style.fontFamily = getComputedStyle(ui).fontFamily;
  for (const [cls, text] of [['name', w.name], ...(w.what ? [['what', w.what] as const] : []), ...(r.how === 'full' ? [['note', lines.line('wrecks.full')]] : [])] as const) {
    const d = document.createElement('div');
    d.className = `lc-find-${cls}`;
    d.textContent = text;
    el.append(d);
  }
  (seaLayer() ?? document.body).append(el);
  return el;
}

function glint(st: State, x: number, y: number, z: number, size: number, life = 0.9, delay = 0): void {
  st.fx.play('treasure-glint', glintMesh, life, (t, m) => void facingCamera(x, y + 0.4 * t, z, Math.max(0.001, size * arc(t)), m), delay);
}

// ── the full ones ──

/** How high her deck lies over the water: the near sea's are hulls on a reef, the chart's are built. */
const deck = (w: Standing): number => w.y ?? (/^wreck-\d/.test(w.id) ? SEA_Y + 0.55 : 0.8);

function stepLoads(st: State, api: Wrecks, sea: SeaShow, her: { x: number; z: number; heading: number }, dt: number, s: number, ghost: boolean): void {
  const seen = (w: Standing): boolean => sea.seen?.(Math.floor(w.x), Math.floor(w.z)) ?? true;
  const far = (w: Standing): number => Math.hypot(w.x - her.x, w.z - her.z);
  const near = api.standing.filter((w) => far(w) < NEAR && seen(w)).sort((a, b) => far(a) - far(b)).slice(0, LOADS);
  for (const l of st.loads)
    if (!near.some((w) => w.id === l.w.id)) {
      l.h.release();
      l.gull?.release();
    }
  st.loads = st.loads.filter((l) => near.some((w) => w.id === l.w.id));
  for (const w of near) {
    if (st.loads.some((l) => l.w.id === w.id)) continue;
    const seed = hash(0x50a, w.id);
    st.loads.push({ w, h: st.stage.spawnMesh(loadMesh(w.ship), place(w.x, deck(w), w.z, (seed % 628) / 100, 1.05)), gull: capFor(1, 1, 0) ? new SeaGull(st.stage, seed) : null, glint: (seed % 20) / 10 });
  }
  for (const l of st.loads) {
    l.gull?.wheel(l.w.x, l.w.z, dt, { sits: false, wide: 1.1, lift: 2.2 }, rough());
    if ((l.glint -= dt) > 0) continue;
    l.glint = GLINT;
    // (Larger the further off she is: a spark on the water, wherever it is seen from.)
    glint(st, l.w.x, deck(l.w) + 1.5, l.w.z, 0.9 + Math.min(4, far(l.w) * 0.034), 1.1);
  }
  const lit = ghost && mapK() < 0.5 ? api.standing.filter((w) => far(w) < 420).sort((a, b) => far(a) - far(b)).slice(0, 6) : [];
  while (st.ghosts.length > lit.length) st.ghosts.pop()!.release();
  lit.forEach((w, i) => {
    const h = (st.ghosts[i] ??= st.stage.spawnMesh(ghostMesh(), HIDDEN)), k = 1.2 + Math.min(3.2, far(w) / 70), beat = 1 + 0.07 * Math.sin(s * 1.3 + i);
    h.setMatrix(place(w.x, SEA_Y + 0.7, w.z, s * 0.2, k * beat, k, k * beat, M));
    h.setParams(1, 0, 0, 2);
  });
  // What she was, once, as she comes near.
  const w = near[0];
  if (w && far(w) < SAY && !st.said.has(w.id) && !st.up && !sea.fighting && !sea.discovering) {
    st.said.add(w.id);
    passLine(st.stage, { key: 'wreck-near', text: lines.line(`wrecks.near-${w.ship}`), life: 5 });
  }
}

// ── one comes up ──

function begin(st: State, r: Raised, area: (i: number) => string): void {
  const { key, mesh } = thingMesh(r.thing), size = sizeOfMesh(`wreck:${key}`, mesh);
  const h = st.stage.spawnMesh(mesh, HIDDEN);
  h.setParams(1, 0, 0, 2);
  st.up = { r, t: 0, h, size, k: HANG.size / Math.max(size.hi - size.lo, size.wide * 1.7), el: write(r, area), go: -1, from: { x: 0, y: 0, z: 0 }, landed: false, did: 0 };
  splash(st.fx, st.stage, r.x, r.z, 1.5);
  wakeRing(st.stage, r.x, r.z, 0.7, 3, 1.6);
  soundAt(st.stage, 'splash-big', r, { gain: 0.8 });
  momentOf(st.stage, r.thing.kind === 'rare' ? 'wonder' : 'mission');
}

function end(st: State): void {
  if (st.asks) unask(ASK);
  st.asks = false;
  st.up?.h.release();
  st.up?.el?.remove();
  st.up = null;
}

function stepUp(st: State, u: Up, her: { x: number; z: number; heading: number }, kind: string, dt: number, s: number, hush: boolean): void {
  u.t += dt;
  const r = u.r, t = u.t, hang = hangAt(her, kind, r.side), mid = (u.size.lo + u.size.hi) / 2;
  // Out of the water by the wreck, then over to her side while she sails on.
  const over = easeInOut(clamp01((t - 0.35) / 1.2)), rise = pop(clamp01(t / 0.8), 1.1);
  let x = lerp(r.x, hang.x, over), z = lerp(r.z, hang.z, over), y = lerp(SEA_Y - 1.6, SEA_Y + HANG.high, rise) + 0.09 * Math.sin(s * 2.1), k = u.k * (0.55 + 0.45 * easeOut(clamp01(t / 0.9)));
  if (u.did < 1 && t > 0.5) {
    u.did = 1;
    for (let i = 0; i < 10; i++) {
      const a = i * 0.63;
      glint(st, x + Math.cos(a) * 1.5, y - 0.6 + (i % 4) * 0.5, z + Math.sin(a) * 1.5, 0.5 + 0.2 * (i % 3), 0.8 + 0.1 * (i % 3), i * 0.05);
    }
  }
  const leaves = r.how === 'on' || r.how === 'store' || (r.how !== 'ask' && t > WRECKS.up + HOLD);
  if (u.go < 0 && leaves && t > WRECKS.up) {
    u.go = 0;
    u.from = { x: x - her.x, y, z: z - her.z };
  }
  if (u.go >= 0) {
    u.go += dt;
    const e = easeInOut(clamp01(u.go / FLIGHT));
    x = her.x + u.from.x * (1 - e);
    z = her.z + u.from.z * (1 - e);
    y = lerp(u.from.y, SEA_Y + 1.2, e) + 1.5 * arc(e);
    k = u.k * (1 - 0.65 * e);
    if (e >= 1 && !u.landed) {
      u.landed = true;
      u.h.setMatrix(HIDDEN);
      soundAt(st.stage, r.how === 'on' ? 'set' : 'buy', her);
      for (let i = 0; i < 5; i++) glint(st, her.x + Math.cos(i * 1.26), SEA_Y + 1.4 + 0.2 * (i % 2), her.z + Math.sin(i * 1.26), 0.5, 0.7, i * 0.03);
      if (r.thing.kind === 'map') unrollMap(st.stage);
    }
  }
  if (!u.landed) u.h.setMatrix(fly(x, y - mid * k, z, s * 0.9, 0, 0, Math.max(0.001, k), M));
  const view = appView(), el = u.el;
  if (el && view) {
    const at = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [x, (u.go >= 0 ? u.from.y : y) + HANG.size * 0.76, z]), w = window.innerWidth;
    // (On a phone held upright the map's two buttons have the right of the view there: left of them.)
    const narrow = w <= 620, half = narrow ? w * 0.3 : Math.min(200, w * 0.39), right = narrow ? 116 : 8;
    const on = !hush && t > 0.55 && u.go < FLIGHT + WORDS && at[0] > -9000;
    el.classList.toggle('lc-on', on);
    // (Over it; kept on the page, and under the top's bar.)
    if (on) el.style.transform = `translate(${Math.round(Math.max(half + 8, Math.min(w - half - right, at[0])))}px, ${Math.round(Math.max(150, at[1]))}px) translate(-50%, -100%)`;
  }
  if (u.go > FLIGHT + WORDS + 0.4) end(st);
}

// ── the finds at work ──

function sideOf(her: { x: number; z: number; heading: number }, x: number, z: number): 'ahead' | 'left' | 'right' | 'behind' {
  const [fx, fz] = directionOf(her.heading), dx = x - her.x, dz = z - her.z, f = dx * fx + dz * fz, r = dx * -fz + dz * fx;
  return Math.abs(r) > Math.abs(f) ? (r > 0 ? 'right' : 'left') : f > 0 ? 'ahead' : 'behind';
}

function catLooks(st: State, api: Wrecks, foes: readonly { id: string; x: number; z: number; afloat: boolean; town?: string }[], her: { x: number; z: number; heading: number }): void {
  const far = (p: { x: number; z: number }): number => Math.hypot(p.x - her.x, p.z - her.z);
  const say = (key: 'cat-wreck' | 'cat-foe', id: string, p: { x: number; z: number }): void => {
    st.called.add(id);
    st.callIn = CAT.every;
    passLine(st.stage, { key: 'ship-cat', text: lines.line(`wrecks.${key}`, { side: lines.line(`wrecks.${sideOf(her, p.x, p.z)}`) }), life: 4 });
  };
  const foe = foes.find((f) => f.afloat && f.town === undefined && far(f) < CAT.foe && !st.called.has(f.id));
  if (foe) return say('cat-foe', foe.id, foe);
  const w = api.standing.find((q) => far(q) < CAT.wreck && !st.called.has(q.id));
  // (Hers is the word then: the wreck's own line comes when she is by it.)
  if (w) say('cat-wreck', w.id, w);
}

function bellRings(st: State, sea: SeaShow, has: (i: number) => boolean, her: { x: number; z: number }): void {
  const map = sea.areas?.map;
  if (!map) return;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, i = map.at(her.x + Math.cos(a) * BELL, her.z + Math.sin(a) * BELL);
    if (i < 0 || has(i) || st.rung.has(i)) continue;
    st.rung.add(i);
    st.bellIn = 20;
    soundAt(st.stage, 'bell', her);
    soundAt(st.stage, 'bell', her, { wait: 0.9 });
    passLine(st.stage, { key: 'old-bell', text: lines.line('wrecks.rings'), life: 4 });
    return;
  }
}

export default defineSystem<State>({
  id: 'lights.sea.wrecks',
  // (Before the ships are dressed: what flies to her is not on her that frame.)
  order: -4,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), loads: [], ghosts: [], up: null, shown: -1, said: new Set(), called: new Set(), callIn: 4, bellIn: 3, rung: new Set(), ran: -1, asks: false, untodo: null }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage), sea = seaOf(st.stage), api = empire ? contentOf(empire, rules) : null;
    if (!empire || !sea || !api || !sea.voyage.repaired) return;
    const v = sea.voyage, her = v.boat, bag = contentOf(empire, shopRules)?.bag, areas = contentOf(empire, areaRules);
    const area = (i: number): string => (areas?.map?.list[i] ? areaName(areas.map.list[i]!) : '');
    st.untodo ??= addTodos(st.stage, (): TodoLine[] => {
      const map = areas?.map;
      return map ? areas!.charted.slice(0, 1).map((i) => ({ id: `wreck-chart-${i}`, text: lines.line('wrecks.find', { name: area(i) }), picture: 'guide', at: map.middle(i) })) : [];
    });
    stepLoads(st, api, sea, her, dt, signals.time.seconds, v.helm && hasRare(bag, 'ghostlamp'));
    const next = api.raised.find((r) => r.n > st.shown);
    // (Not over a new area's name: after it.)
    if (next && !st.up && !sea.discovering) {
      st.shown = next.n;
      begin(st, next, area);
    }
    if (st.up) {
      if (!v.helm) end(st);
      else if (onPage('lc-filming')) {
        // (A wonder's film begins: it waits out of the picture, and goes on after.)
        st.up.h.setMatrix(HIDDEN);
        st.up.el?.classList.remove('lc-on');
        if (st.asks) unask(ASK);
        st.asks = false;
      } else {
        // What E does, at the foot of the screen, while it hangs by her.
        const r = st.up.r, waits = api.asking === r;
        if (waits !== st.asks) {
          st.asks = waits;
          if (waits) ask(ASK, { words: lines.line(r.thing.kind === 'rare' && r.thing.id !== 'patched' ? 'wrecks.take' : 'wrecks.put'), act: () => void api.put() });
          else unask(ASK);
        }
        stepUp(st, st.up, her, v.craft.kind, dt, signals.time.seconds, !!sea.discovering);
      }
    }
    // (One that waits for her answer may hang there long: that one's words give way instead.)
    sea.finding = !!st.up && st.up.r.how !== 'ask';
    if (v.helm && !v.launching && !st.up && !sea.discovering) {
      if (api.ran > st.ran) {
        st.ran = api.ran;
        passLine(st.stage, { key: 'pirate-flag', text: lines.line('wrecks.runs'), life: 4 });
      }
      if ((st.callIn -= dt) <= 0 && !sea.fighting) {
        st.callIn = 0.5;
        if (hasRare(bag, 'cat')) catLooks(st, api, contentOf(empire, gunRules)?.foes() ?? [], her);
      }
      if ((st.bellIn -= dt) <= 0) {
        st.bellIn = 1;
        if (areas && hasRare(bag, 'oldbell') && !sea.fighting) bellRings(st, sea, areas.has, her);
      }
    }
    st.fx.step(dt);
  },
  dispose(st) {
    st.untodo?.();
    end(st);
    for (const l of st.loads) {
      l.h.release();
      l.gull?.release();
    }
    for (const h of st.ghosts) h.release();
    st.fx.release();
  },
});
