// The one health bar as it is seen at the helm (Fighting 24), from ./bar.ts:
//
//   the foe's    top middle: its name and one wide bar. A hit leaves a chip of white, the part just lost, which is then
//                drawn in. In segments (the kraken), a severed arm's cracks and drops off. A group's ships are pips.
//   hers         bottom middle, only when she is hurt or a foe has a bar: a slim bar, her fleet's ships with her as pips
//                beside it (dark: sunk in this fight), and over it what she may throw at the foe (the kraken spear).
//
// It replaces the foes' corner cards. The foes that draw themselves give it their ships (`addFoeBar`); the plain ones
// (a sloop, longships, a man-o'-war, a hulk she has hit) are read here from the guns' own list of foes.
//
// Cheap: what it shows is worked out PER times a second and the page touched only where that changed; where it stands
// is measured only when the screen, the Missions, the chart or the stick change.

import { SEA_Y } from '@/core/grid';
import type { EyePose } from '@/render/api';
import type { Foe } from '@/empire/lights/fighting/foes';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import jobs from '@/life/lights/sea/jobs/jobs.rules';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import gun from '@/life/lights/sea/acts/gun.rules';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import duel from '../duel/duel.rules';
import { HAMMER, wholeOf } from '../mends/hull-bar';
import { awayOf } from '../mate/away';
import fleet from '../fleet/fleet.rules';
import hulkLines from '../foes/hulk/hulk.lines';
import longshipLines from '../foes/longship/longship.lines';
import sloopLines from '../foes/sloop/sloop.lines';
import { chooseFoes, chooseShip, foeBarsOf, ownActOf, PLACE, placeOwn, placeTop, viewOf, type BarFoe, type BarView, type Box } from './bar';
import lines from './bar.lines';
import { holds } from '../../boxes';
import './bar.css';
import { seaLayer, theOne } from '@/life/page';

/** Times a second what it shows is worked out. */
const PER = 12;
/** Seconds a beaten foe's empty bar stands before the next, or before it fades. */
const LINGER = 0.9;
/** Columns within which a plain foe has a bar. */
const NEAR = 32;
/** CSS pixels round the crosshair a ship's middle is still under her aim, at least. */
const AIM = 46;

/** (Home 38) The raider with a price on it goes by its own name (../../sea/jobs/jobs.rules.ts). */
const RAIDER = 'warship-bounty';

const PLAIN: Readonly<Record<string, () => string>> = {
  sloop: () => sloopLines.line('sloop.name'),
  longship: () => longshipLines.line('longship.name'),
  warship: () => lines.line('foe-bar.warship'),
  hulk: () => hulkLines.line('hulk.name'),
};

/** One bar on the page. */
interface Bar {
  el: HTMLElement;
  name: HTMLElement;
  track: HTMLElement;
  pips: HTMLElement;
  key: string;
  segs: { el: HTMLElement; fill: HTMLElement; chip: HTMLElement; share: number; gone: boolean }[];
  pipSig: string;
}

interface Own {
  el: HTMLElement;
  row: HTMLElement;
  bar: Bar;
  act: HTMLButtonElement | null;
  actSig: string;
  /** (Sea 48) The hammer by her bar while she mends. */
  mark: HTMLElement;
}

interface State {
  stage: LifeStage;
  /** Seconds till it is worked out again. */
  in: number;
  now: number;
  el: HTMLElement | null;
  main: Bar | null;
  thin: Bar | null;
  own: Own | null;
  /** The foe that has the bar, and the ship it is of, by foe. */
  had: string | null;
  ships: Map<string, string>;
  /** The bar stands empty a moment, its foe beaten: till when. */
  hold: number;
  /** The ship it is of is close by (gone from here, it was beaten). */
  close: boolean;
  /** The last of her hits read (the gun's falls, seconds of play). */
  hitAt: number;
  /** Her fleet's ships seen with her in this fight (by key), so one sunk is a dark pip. */
  mates: Map<string, { share: number; sunk: boolean }>;
  run: (() => void) | null;
  /** What it stands clear of, and the watcher of their sizes. */
  watch: ResizeObserver | null;
  watched: (HTMLElement | null)[];
  dirty: boolean;
  onResize: (() => void) | null;
}

const make = (cls: string, parent?: HTMLElement): HTMLElement => {
  const e = document.createElement('div');
  e.className = cls;
  parent?.appendChild(e);
  return e;
};
const layerOf = seaLayer;
const mapK = (): number => (appView() as { nav?: { map(): { k: number } } } | undefined)?.nav?.map().k ?? 0;

function makeBar(parent: HTMLElement, cls: string): Bar {
  const el = make(cls, parent);
  return { el, name: make('lc-bar-name', el), track: make('lc-bar-track', el), pips: make('lc-bar-pips', el), key: '', segs: [], pipSig: '?' };
}

const scaled = (el: HTMLElement, share: number): void => void (el.style.transform = `scaleX(${share.toFixed(4)})`);

/** The class put on again so its animation runs once more. */
function again(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/** A bar as `v` says: only what changed is touched. */
function draw(b: Bar, v: BarView): void {
  const fresh = b.key !== v.key || b.segs.length !== v.segs.length;
  if (fresh) {
    b.key = v.key;
    b.name.textContent = v.name;
    b.track.replaceChildren();
    b.segs = v.segs.map((s) => {
      const el = make('lc-bar-seg', b.track);
      el.dataset.seg = s.id;
      const chip = document.createElement('i'), fill = document.createElement('i');
      chip.className = 'lc-bar-chip';
      fill.className = 'lc-bar-fill';
      el.append(chip, fill);
      if (s.gone) el.classList.add('lc-bar-gone');
      scaled(chip, s.share);
      scaled(fill, s.share);
      return { el, fill, chip, share: s.share, gone: s.gone };
    });
    b.track.classList.toggle('lc-bar-refill', v.refill);
  } else {
    let hit = false;
    v.segs.forEach((s, i) => {
      const at = b.segs[i]!;
      if (s.share !== at.share) {
        hit ||= s.share < at.share;
        at.share = s.share;
        scaled(at.fill, s.share);
        scaled(at.chip, s.share);
      }
      if (s.gone && !at.gone) {
        at.gone = true;
        at.el.classList.add('lc-bar-gone');
        make('lc-bar-shard lc-bar-shard-a', at.el);
        make('lc-bar-shard lc-bar-shard-b', at.el);
      }
    });
    if (hit) again(b.track, 'lc-bar-hit');
  }
  const sig = v.pips.map((p) => `${p.id}:${p.share.toFixed(3)}:${p.sunk ? 1 : 0}:${p.on ? 1 : 0}`).join('|');
  if (sig === b.pipSig) return;
  b.pipSig = sig;
  b.pips.hidden = !v.pips.length;
  b.pips.style.display = v.pips.length ? '' : 'none';
  while (b.pips.children.length > v.pips.length) b.pips.lastElementChild!.remove();
  v.pips.forEach((p, i) => {
    let el = b.pips.children[i] as HTMLElement | undefined;
    if (!el) {
      el = make('lc-bar-pip', b.pips);
      el.appendChild(document.createElement('i'));
    }
    el.classList.toggle('lc-bar-pip-on', p.on);
    el.classList.toggle('lc-bar-pip-sunk', p.sunk);
    scaled(el.firstElementChild as HTMLElement, p.share);
  });
}

/** The plain foes near her, a foe an owner. */
function plainFoes(foes: readonly Foe[], her: { x: number; z: number }, raider: string | undefined): BarFoe[] {
  const by = new Map<string, Foe[]>();
  for (const f of foes) {
    if (!PLAIN[f.owner] || f.town !== undefined || Math.hypot(f.x - her.x, f.z - her.z) > NEAR) continue;
    // (A hulk adrift is no fight till she fires on it.)
    if (!f.armed && f.taken === 0) continue;
    const l = by.get(f.owner);
    if (l) l.push(f);
    else by.set(f.owner, [f]);
  }
  return [...by].map(([owner, l]) => ({ id: owner, ships: l.map((f) => ({ id: f.id, name: (f.id === RAIDER ? raider : undefined) ?? PLAIN[owner]!(), x: f.x, z: f.z, left: f.hits - f.taken, of: f.hits, sunk: f.taken >= f.hits })) }));
}

/** The ship under her aim: the one whose middle lies nearest the crosshair, within its own half length as seen. */
function aimedOf(f: BarFoe, eye: EyePose | null, w: number, h: number): string | null {
  if (!eye || !f.ships || f.ships.length < 2) return null;
  let best: string | null = null, bd = Infinity;
  for (const s of f.ships) {
    if (s.sunk) continue;
    const p = eyeToScreen(eye, [s.x, SEA_Y + 0.6, s.z], w, h), q = eyeToScreen(eye, [s.x, SEA_Y + 2.6, s.z], w, h);
    if (!p || !q) continue;
    const d = Math.hypot(p[0] - w / 2, (p[1] + q[1]) / 2 - h / 2);
    if (d <= Math.max(AIM, Math.abs(p[1] - q[1]) * 0.9) && d < bd) [best, bd] = [s.id, d];
  }
  return best;
}

/** (Fighting 32) A place on the water lies on the screen, in the town's view. */
function inView(p: { x: number; z: number }): boolean {
  const v = appView(), at = v?.worldToScreen?.([p.x, SEA_Y, p.z]), c = v?.canvas;
  return !!at && !!c && at[0] >= 0 && at[1] >= 0 && at[0] <= c.clientWidth && at[1] <= c.clientHeight;
}

const boxOf = (el: Element | null | undefined): Box | null => {
  const r = el?.getBoundingClientRect();
  return r && r.width > 0 && r.height > 0 ? r : null;
};

/** Watches what it stands clear of; measures only when one of them came, went or changed its size. */
function look(st: State, layer: HTMLElement): void {
  const find = [
    theOne('[data-ui="job-leave"]'),
    layer.querySelector<HTMLElement>(onTouch() ? '[data-ui="helm-missions"]' : '[data-ui="helm-column"]'),
    layer.querySelector<HTMLElement>('[data-ui="helm-chart"]'),
    st.el,
    st.own?.el ?? null,
  ];
  if (typeof ResizeObserver === 'undefined') return;
  st.watch ??= new ResizeObserver(() => (st.dirty = true));
  find.forEach((el, i) => {
    if (el === st.watched[i]) return;
    if (st.watched[i]) st.watch!.unobserve(st.watched[i]!);
    if (el) st.watch!.observe(el);
    st.watched[i] = el;
    st.dirty = true;
  });
}

/** (Look 04) A finger's screen: ./bar.css places her own bar there, and the thumbs' buttons say what she may throw. */
const onTouch = (): boolean => holds('(pointer: coarse)');

function place(st: State, layer: HTMLElement): void {
  if (!st.dirty) return;
  st.dirty = false;
  const lr = layer.getBoundingClientRect();
  const root = document.documentElement;
  const [leave, missions, chart] = st.watched;
  if (st.el && !st.el.hidden) {
    const c = boxOf(chart);
    const high = c && c.top - lr.top < 60 ? c : null;
    const at = placeTop(lr.width, boxOf(leave), boxOf(missions), high);
    st.el.style.left = `${at.left}px`;
    st.el.style.width = `${at.width}px`;
    root.classList.toggle('lc-foe-bar-push', at.push);
    const under = Math.round(st.el.offsetHeight + 8);
    root.style.setProperty('--lc-foe-bar-h', `${under}px`);
    // (On a phone what to dodge is said in the caption: it stands clear of the Missions, under them, or no wider than the bar.)
    const m = at.push ? boxOf(missions) : null;
    const clear = at.push && high ? Math.round(high.bottom - st.el.getBoundingClientRect().top + 8) : 0;
    root.style.setProperty('--lc-foe-say-h', `${Math.max(clear, under + (m ? Math.round(m.bottom - m.top + 8) : 0))}px`);
    root.style.setProperty('--lc-foe-say-w', `${Math.round(at.push ? lr.width - 28 : at.width)}px`);
  }
  const own = st.own?.el;
  if (own && !own.hidden) {
    const touch = onTouch();
    const c = boxOf(chart);
    const bottom = touch ? PLACE.edge : placeOwn(lr.width, lr.height, 210, Math.max(12, own.offsetHeight), c ? [c] : []);
    own.style.bottom = touch ? '' : `calc(${bottom}px + env(safe-area-inset-bottom))`;
    // (The lines there stand from 16 px up: over her bar, and on a phone her fleet's pips over that. Upright on a phone
    // they stand over the thumbs' buttons, far above it.)
    const lift = touch && lr.height > lr.width ? 0 : bottom + own.offsetHeight + (touch ? 23 : 8) - 16;
    root.style.setProperty('--lc-own-bar-h', `${Math.round(lift)}px`);
  }
}

const show = (el: HTMLElement | null | undefined, on: boolean, st: State): void => {
  if (!el || el.hidden !== on) return;
  el.hidden = !on;
  st.dirty = true;
};

function hide(st: State): void {
  show(st.el, false, st);
  show(st.own?.el, false, st);
  st.had = null;
  st.hold = 0;
  st.ships.clear();
  st.mates.clear();
  if (typeof document !== 'undefined') for (const c of ['lc-foe-bar-up', 'lc-foe-bar-push', 'lc-own-bar-up']) document.documentElement.classList.toggle(c, false);
}

/** Her own bar and her fleet's pips. */
function drawOwn(st: State, e: Empire, layer: HTMLElement, craft: { kind: string; ship: number | null }, main: BarFoe | null): void {
  const d = contentOf(e, duel), f = contentOf(e, fleet);
  if (!d) return show(st.own?.el, false, st);
  const mine = d.hull(craft);
  let hurt = mine.hits > 0;
  const seen = new Set<string>();
  for (const s of f?.ships() ?? []) {
    if (s.helm || !s.following) continue;
    const h = d.hull({ kind: s.kind, ship: s.ship === 'first' ? null : s.ship });
    seen.add(s.key);
    if (h.hits > 0) hurt = true;
    st.mates.set(s.key, { share: h.sunk ? 0 : wholeOf(e, s.ship, s.kind).share, sunk: h.sunk });
  }
  // (One that has gone from her line in a fight at its last hit is sunk; else it only lies elsewhere.)
  for (const [k, m] of st.mates) if (!seen.has(k)) {
    if (main && (m.sunk || m.share < 0.3)) m.sunk = true;
    else st.mates.delete(k);
  }
  const on = hurt || !!main;
  if (!on) st.mates.clear();
  document.documentElement.classList.toggle('lc-own-bar-up', on);
  if (!on) return show(st.own?.el, false, st);
  if (!st.own || !st.own.el.isConnected) {
    const el = make('lc-own-bar', layer);
    el.dataset.ui = 'own-bar';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', lines.line('foe-bar.yours'));
    const row = make('lc-own-row', el);
    const bar = makeBar(row, 'lc-own');
    bar.name.remove();
    const mark = make('lc-mend-mark', row);
    mark.innerHTML = HAMMER;
    row.replaceChildren(bar.track, bar.pips, mark);
    st.own = { el, row, bar, mark, act: null, actSig: '' };
    st.dirty = true;
  }
  const own = st.own;
  show(own.el, true, st);
  const whole = wholeOf(e, craft.ship ?? 'first', craft.kind), share = mine.sunk ? 0 : whole.share;
  own.mark.hidden = mine.sunk || !whole.how;
  own.row.classList.toggle('lc-own-low', share <= 0.34);
  draw(own.bar, {
    key: `${craft.kind}:${craft.ship ?? ''}`,
    name: '',
    segs: [{ id: 'own', share, gone: false }],
    pips: [...st.mates].map(([id, m]) => ({ id, share: m.sunk ? 0 : m.share, sunk: m.sunk, on: false })),
    refill: false,
  });
  // (Look 04: on a touch screen the thumbs' own button is it.)
  const act = onTouch() ? null : (main?.act ?? (main ? ownActOf(st.stage) : null));
  st.run = act?.run ?? null;
  const sig = act ? `${act.key}:${act.word}` : '';
  if (sig === own.actSig) return;
  own.actSig = sig;
  own.act?.remove();
  own.act = null;
  if (act) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-own-act';
    b.dataset.ui = 'foe-act';
    const key = document.createElement('kbd'), word = document.createElement('span');
    key.textContent = act.key;
    word.textContent = act.word;
    b.append(key, word);
    for (const ev of ['pointerdown', 'pointerup', 'mousedown'] as const) b.addEventListener(ev, (x) => x.stopPropagation());
    b.addEventListener('click', (x) => {
      x.stopPropagation();
      st.run?.();
    });
    own.el.prepend(b);
    own.act = b;
  }
  st.dirty = true;
}

export default defineSystem<State>({
  id: 'lights.fighting.bar',
  order: 48,
  create: (ctx) => ({
    stage: ctx.stage, in: 0, now: 0, el: null, main: null, thin: null, own: null, had: null, ships: new Map(), hold: 0, close: false, hitAt: -Infinity,
    mates: new Map(), run: null, watch: null, watched: [], dirty: true, onResize: null,
  }),
  update(st, dt) {
    st.now += dt;
    if ((st.in -= dt) > 0) return;
    st.in = 1 / PER;
    const e = empireOf(st.stage) as unknown as Empire | null;
    const voyage = seaOf(st.stage)?.voyage;
    const layer = layerOf();
    // (Fighting 32) A fight that goes on without her: the foe's bar while it is in the view (her ships' hulls are on its
    // mark, src/ui/lights/fight-mark.ts).
    const away = voyage && !voyage.helm && !appView()?.getEyeCamera?.() ? awayOf(st.stage) : null;
    if (!e || !voyage || !(voyage.helm || (away && inView(away))) || !layer || mapK() > 0.05) return hide(st);
    if (!st.onResize) {
      st.onResize = () => (st.dirty = true);
      window.addEventListener('resize', st.onResize);
    }
    const her = away ?? voyage.boat;
    const g = contentOf(e, gun);
    const target = contentOf(e, fleet)?.focused ?? null;
    // Her last hit: the newest ball of hers that struck a foe.
    let hit: string | null = null;
    for (const f of g?.falls ?? []) if (f.at > st.hitAt) {
      st.hitAt = f.at;
      if (f.hit && f.foe) hit = f.foe;
    }
    const all = [...foeBarsOf(st.stage), ...plainFoes(g?.foes() ?? [], her, contentOf(e, jobs)?.bounty?.name)];
    const had = all.find((f) => f.id === st.had) ?? null;
    const of = st.had ? (st.ships.get(st.had) ?? null) : null;
    const shown = !!st.el && !st.el.hidden;

    // Beaten: its bar runs out and stands empty a moment, then the next has it. (A plain foe beaten is listed no more:
    // gone from close by, it was beaten; from farther, she only left it behind.)
    if (st.now >= st.hold && shown && of && (had ? had.ships?.find((s) => s.id === of)?.sunk : st.close)) {
      drain(st.main!);
      st.hold = st.now + LINGER;
      st.ships.delete(st.had!);
      st.close = false;
    }
    const holding = st.now < st.hold;
    // (A new area's name stands alone a moment: the bar comes after it, at once if she is fired at.)
    const sea = seaOf(st.stage), named = !!sea?.discovering && !sea.underFire;
    const foes = named ? [] : all.filter((f) => f.parts || f.ships?.some((s) => !s.sunk));
    const up = chooseFoes(foes, her, target, st.had);
    const first = up[0] ?? null;
    document.documentElement.classList.toggle('lc-foe-bar-up', !!first || holding);
    if (!holding) {
      if (!first) {
        show(st.el, false, st);
        document.documentElement.classList.toggle('lc-foe-bar-push', false);
        st.had = null;
        st.ships.clear();
      } else {
        if (!st.el || !st.el.isConnected) {
          st.el = make('lc-foe-bars', layer);
          st.el.dataset.ui = 'foe-bar';
          st.main = makeBar(st.el, 'lc-foe-bar');
          st.thin = makeBar(st.el, 'lc-foe-bar lc-foe-bar-thin');
          st.dirty = true;
        }
        show(st.el, true, st);
        const view = appView();
        const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
        const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
        const seen = (f: BarFoe): BarView | null => {
          if (!f.ships) return viewOf(f, null);
          const id = chooseShip(f, her, { target, aimed: aimedOf(f, eye, w, h), hit, now: st.ships.get(f.id) ?? null });
          if (id) st.ships.set(f.id, id);
          return viewOf(f, id);
        };
        const a = seen(first), b = up[1] ? seen(up[1]) : null;
        if (st.had !== first.id) st.dirty = true;
        st.had = first.id;
        const s = first.ships?.find((x) => x.id === st.ships.get(first.id));
        st.close = !!s && Math.hypot(s.x - her.x, s.z - her.z) < NEAR - 4;
        if (a) draw(st.main!, a);
        const thin = st.thin!.el;
        if ((thin.style.display === '') !== !!b) {
          thin.style.display = b ? '' : 'none';
          st.dirty = true;
        }
        if (b) draw(st.thin!, b);
      }
    }
    if (away) show(st.own?.el, false, st);
    else drawOwn(st, e, layer, voyage.craft, first);
    look(st, layer);
    place(st, layer);
  },
  dispose(st) {
    hide(st);
    st.el?.remove();
    st.own?.el.remove();
    st.watch?.disconnect();
    if (st.onResize) window.removeEventListener('resize', st.onResize);
  },
});

/** Its bar run out, as it goes. */
function drain(b: Bar): void {
  for (const s of b.segs) {
    s.share = 0;
    scaled(s.fill, 0);
    scaled(s.chip, 0);
  }
}
