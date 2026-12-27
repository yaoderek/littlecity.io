// The moment an area is discovered (Sea 49; the rules: ./areas.rules.ts). Owner: Sea.
//
// She sails over an area's edge, and in about three seconds, while she sails on:
//
//   the mist    rolls off the whole of it from her ship outward: its columns opened nearest first on the light field
//               (src/empire/light.ts `open`), a ring every ROLL.every seconds; the light field's own ease softens the edge
//   windows     of the houses there light one after another as the mist leaves them, and stay lit while she is about
//   gulls       go up ahead of her
//   its name    low, in her wake, the place itself in sight ahead; its gold, and once under it what her town earns now (./areas.css)
//   the gold    leaps up by her ship and streams to the count (../../gold.system.ts); a few rising notes (../../sound)
//
// Nothing takes the view or a key from her. While she is fired at, in a great fight, or under a film, it waits for the end
// (a foe only near is no fight: they lie by half the islands), or a race's count. One at a time. It stands alone: a foe's
// bar and a pointing hand wait for it (`discovering`); the first shot at her, or a race's count, sends it off.
// Caps: PANES windows (half on a phone), GULLS gulls; nothing at all drawn between two of them but the lit windows.

import { key, keyX, keyZ, SEA_Y } from '@/core/grid';
import { multiply } from '@/core/mat4';
import { hash, rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import { num } from '@/i18n';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { onPage, seaLayer } from '@/life/page';
import type { ShapePlan } from '@/resolve/plan';
import type { AreaMap } from '@/world/big/areas';
import { empireOf } from '../../empire';
import { inGreatFight } from '../../fighting/wonder-fights/quiet.show';
import { paneMesh, paneOf, paneZ } from '../../firstwindow.system';
import { keepCoins, pourGold } from '../../gold.system';
import { groundY } from '../../paths';
import { momentOf } from '../../sound/hooks';
import { passLine } from '../../tag/passing';
import { capFor, rough } from '../../view';
import { SeaGull } from '../life/seabirds';
import { seaOf, type SeaShow } from '../show';
import rules, { type Areas, type Discovered } from './areas.rules';
import lines from './areas.lines';
import { areaName } from './names';
import './areas.css';

/** Seconds the mist takes to roll off an area, and between two rings of it. */
export const ROLL = { over: 3, every: 0.05 } as const;
/** Seconds: its name stands, its coins leap up, its gulls are about. */
const NAMED = 4.2, POUR = 0.9, GULLS_FOR = 9;
/** A race's "3, 2, 1", and the card of how it ended, stand where the name would. */
const counting = (): boolean => onPage('lc-race-card') || (onPage('lc-racing') && !!document.querySelector('.lc-race-count:not([hidden])'));
/** Seconds a window takes to light; columns from her at which they are put out. */
const LIGHTS = { up: 0.7, off: 130 } as const;

interface Roll {
  at: Uint32Array;
  far: Float32Array;
  k: number;
  t: number;
  wait: number;
}

interface Pane {
  id: string;
  variant: string;
  x: number;
  z: number;
  /** Seconds till it lights; how far it is lit. */
  wait: number;
  up: number;
  h: InstanceHandle | null;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  map: AreaMap | null;
  /** Areas sailed into while something else had the view. */
  due: number[];
  rolls: Roll[];
  now: { t: number; gold: number; poured: boolean; el: HTMLElement | null } | null;
  panes: Pane[];
  gulls: { g: SeaGull; t: number; x: number; z: number }[];
  /** Said once a moment after the game opens: what an older save had been in. */
  before: { n: number; gold: number; wait: number } | null;
}

/** The mist off a whole area, from (x, z) outward. */
function roll(st: State, i: number, x: number, z: number): void {
  st.rolls.push({ ...st.map!.columns(i, x, z), k: 0, t: 0, wait: 0 });
}

function stepRolls(st: State, sea: SeaShow, dt: number): void {
  for (const r of st.rolls) {
    r.t += dt;
    if ((r.wait -= dt) > 0) continue;
    r.wait = ROLL.every;
    const u = Math.min(1, r.t / ROLL.over), most = r.far[r.far.length - 1] ?? 0, to = most * (0.35 * u + 0.65 * easeInOut(u)) + 1;
    const from = r.k;
    if (u >= 1) r.k = r.at.length;
    else while (r.k < r.at.length && r.far[r.k]! <= to) r.k++;
    if (r.k > from) sea.areas!.open(r.at, from, r.k);
  }
  if (st.rolls.some((r) => r.k >= r.at.length)) st.rolls = st.rolls.filter((r) => r.k < r.at.length);
}

/** The windows of an area's houses, the nearest to her first, each with its wait: lit as the mist leaves it. */
function windowsOf(st: State, i: number, x: number, z: number): Pane[] {
  const out: (Pane & { far: number })[] = [];
  for (const fs of st.shape?.featuresByStructure.values() ?? []) {
    const c = fs.find((f) => f.type === 'window' && f.cell !== undefined)?.cell;
    if (c === undefined || st.map!.at(keyX(c), keyZ(c)) !== i) continue;
    for (const f of fs) {
      if (f.type !== 'window' || f.cell === undefined || !paneOf(f.variant)) continue;
      const wx = keyX(f.cell) + 0.5, wz = keyZ(f.cell) + 0.5, far = Math.hypot(wx - x, wz - z);
      out.push({ id: f.id, variant: f.variant ?? 'square', x: wx, z: wz, wait: 0, up: 0, h: null, far });
    }
  }
  out.sort((a, b) => a.far - b.far);
  const n = Math.min(out.length, capFor(60, 30, 16));
  // (One after another, however many there are, the last a little after the mist is gone.)
  return out.slice(0, n).map(({ far: _far, ...p }, k) => ({ ...p, wait: 0.9 + (3 * k) / Math.max(8, n) + 0.12 * rand(k, 'lit', p.id) }));
}

const local = new Array<number>(16).fill(0);
function stepPanes(st: State, dt: number, her: { x: number; z: number }): void {
  if (st.panes.length === 0) return;
  let gone = false;
  for (const p of st.panes) {
    if ((p.wait -= dt) > 0) continue;
    if (Math.hypot(p.x - her.x, p.z - her.z) > LIGHTS.off) {
      p.h?.release();
      p.h = null;
      p.up = -1;
      gone = true;
      continue;
    }
    if (p.h && p.up >= 1) continue;
    const frame = st.stage.socket(`${p.id}/window`);
    if (!frame) continue;
    p.up = Math.min(1, p.up + dt / LIGHTS.up);
    const k = Math.max(0.001, easeOut(p.up)), pts = paneOf(p.variant)!, ys = pts.map((q) => q[1]), cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    local.fill(0);
    local[0] = local[5] = k;
    local[10] = local[15] = 1;
    local[13] = cy * (1 - k);
    local[14] = paneZ(p.variant);
    const m = multiply(frame, local);
    if (p.h) p.h.setMatrix(m);
    else p.h = st.stage.spawnMesh(paneMesh(p.variant, pts), m);
    p.h.setParams(1, 0, 0, 2);
  }
  if (gone) st.panes = st.panes.filter((p) => p.up >= 0);
}

function gullsUp(st: State, i: number, her: { x: number; z: number }): void {
  const a = st.map!.list[i]!, d = Math.hypot(a.x - her.x, a.z - her.z) || 1, off = Math.min(24, d * 0.6);
  const x = her.x + ((a.x - her.x) / d) * off, z = her.z + ((a.z - her.z) / d) * off, n = capFor(7, 4, 0);
  for (let k = 0; k < n; k++) {
    const g = new SeaGull(st.stage, hash(i, k, 'area-gull'), k, n);
    g.flurry = 5;
    st.gulls.push({ g, t: 0, x, z });
  }
}

function stepGulls(st: State, dt: number): void {
  if (st.gulls.length === 0) return;
  st.gulls.forEach((q, i) => {
    q.t += dt;
    const k = Math.min(1, q.t / GULLS_FOR);
    if (k >= 1) q.g.release();
    else q.g.wheel(q.x + k * 12, q.z - k * 9, dt, { sits: false, wide: 0.3 + easeOut(k) * (2.5 + (i % 3)), lift: -1.2 + easeOut(k) * (5 + (i % 4) * 1.3) }, rough());
  });
  st.gulls = st.gulls.filter((q) => q.t < GULLS_FOR);
}

function write(name: string, got: Discovered): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('div');
  el.className = 'lc-area';
  el.dataset.ui = 'new-area';
  el.setAttribute('role', 'status');
  const ui = document.querySelector<HTMLElement>('.lc-ui');
  if (ui) el.style.fontFamily = getComputedStyle(ui).fontFamily;
  const row = (cls: string, text: string): void => {
    const d = document.createElement('div');
    d.className = cls;
    d.textContent = text;
    el.append(d);
  };
  row('lc-area-new', lines.line('areas.new'));
  row('lc-area-name', name);
  row('lc-area-gold', lines.line('areas.gold', { n: num(got.gold) }));
  const a = Math.round(got.was), b = Math.round(got.now);
  if (b > a) row('lc-area-more', lines.line('areas.earns', { a: num(a), b: num(b) }));
  // (On the sea's own layer, under its cards and the map.)
  (seaLayer() ?? document.body).append(el);
  // (One style read, so that it comes up from nothing.)
  void el.offsetWidth;
  el.classList.add('lc-on');
  return el;
}

function discover(st: State, sea: SeaShow, api: Areas, i: number): void {
  const b = sea.voyage.boat, cell = key(Math.floor(b.x), 0, Math.floor(b.z));
  keepCoins(st.stage, cell);
  const got = api.discover(i, cell);
  if (!got) return;
  roll(st, i, b.x, b.z);
  for (const p of st.panes) p.h?.release();
  st.panes = windowsOf(st, i, b.x, b.z);
  gullsUp(st, i, b);
  momentOf(st.stage, 'area');
  st.now = { t: 0, gold: got.gold, poured: false, el: write(areaName(st.map!.list[i]!), got) };
}

export default defineSystem<State>({
  id: 'lights.sea.areas',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, shape: null, map: null, due: [], rolls: [], now: null, panes: [], gulls: [], before: null }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const empire = empireOf(st.stage), sea = seaOf(st.stage), api = empire ? contentOf(empire, rules) : null;
    if (!empire || !sea?.areas || !api) return;
    const { voyage } = sea, b = voyage.boat;
    if (st.map !== sea.areas.map) {
      const map = (st.map = sea.areas.map), home = map.list[0]!;
      const fire = key(home.x, 0, home.z);
      keepCoins(st.stage, fire);
      const got = api.begin(map, sea.areas.been, fire);
      if (got) st.before = { ...got, wait: 2 };
      // What is found is open from the start (an older save's; a page closed on the moment itself).
      map.list.forEach((_a, i) => {
        if (i === 0 ? !api.homeOpen : !api.has(i)) return;
        const all = map.columns(i, home.x, home.z).at;
        sea.areas!.open(all, 0, all.length);
      });
    }
    // (An older save's, told and poured from her fire once the game is seen.)
    if (st.before && !onPage('lc-loading') && (st.before.wait -= dt) <= 0) {
      const f = st.map.list[0]!;
      pourGold(st.stage, f.x + 0.5, (st.shape ? groundY(st.shape, f.x, f.z) : 0) + 0.6, f.z + 0.5, st.before.gold);
      passLine(st.stage, { key: 'areas-before', text: lines.line('areas.before', { n: st.before.n, gold: num(st.before.gold) }), life: 6 });
      st.before = null;
    }
    if (voyage.helm && !voyage.launching) {
      if (!api.homeOpen) {
        api.openHome();
        roll(st, 0, b.x, b.z);
      }
      const i = st.map.at(b.x, b.z);
      if (i >= 0 && !api.has(i) && !st.due.includes(i)) st.due.push(i);
      if (!st.now && st.due.length > 0 && !sea.finding && !sea.underFire && !inGreatFight(st.stage) && !onPage('lc-filming') && !counting()) discover(st, sea, api, st.due.shift()!);
    }
    stepRolls(st, sea, dt);
    stepPanes(st, dt, b);
    stepGulls(st, dt);
    const m = st.now;
    sea.discovering = !!m;
    if (!m) return;
    m.t += dt;
    if (!m.poured && m.t >= POUR) {
      m.poured = true;
      pourGold(st.stage, b.x, SEA_Y + 1.2, b.z, m.gold);
    }
    if (m.poured && m.t < NAMED && (sea.underFire || counting())) m.t = NAMED;
    if (m.t >= NAMED) m.el?.classList.remove('lc-on');
    if (m.t >= NAMED + 0.8) {
      m.el?.remove();
      st.now = null;
    }
  },
  dispose(st) {
    st.now?.el?.remove();
    for (const p of st.panes) p.h?.release();
    for (const q of st.gulls) q.g.release();
  },
});
