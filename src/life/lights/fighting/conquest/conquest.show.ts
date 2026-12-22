// A conquest as it is seen (Fighting 13), from ./conquest.rules.ts.
//
// The moment a place is conquered in play, its title is said at the top: "<its name> conquered" (its name the
// chain's own, ../../lighthouses/chain.ts), as the helm's own caption (the helm job's `announce`, where the wonder's
// name and "A hit!" are said), with three rising strokes of the ship's bell (the towns' bell, a step higher). Off the
// helm it is the sea's passing line. Its guns' pins are gone with its guns (../pins).
//
// On the world map (M) every place she has conquered is hers to see: a pale wash hatched in gold (her colour, the ally band's),
// as a claimed land is on a chart, inside a gold rim and a pencil line that wobble as if drawn by hand: a wonder's slot, the Red Fort's home
// water. It is drawn on its own canvas at the back of the sea's layer, easing in with the map. Nothing here is saved.
//
// (World 08) A guarded place taken is said "<its name> is yours." and washed round its box; a region turned hers
// says its own line ("The Red Sails' Waters are yours.") and its whole block of the chart is washed, a rounded
// square, so the territory is plain at a glance.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { lighthouseName, nameOf } from '@/life/lights/lighthouses/chain';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import { t } from '@/i18n';
import places from '@/empire/lights/places/places.rules';
import { BLOCK, SLOTS, slotOf } from '@/world/big/chart';
import { REGIONS } from '@/world/big/regions';
import { WONDER_N } from '@/world/big/lighthouses';
import redFort from '../../lighthouses/red-fort/red-fort.rules';
import lines from './conquest.lines';
import conquest, { isFort, isPlace, isRegion } from './conquest.rules';

export const WASH = {
  /** Her colour (the ally band's gold, src/parts/lights/towns.ts) and its wash's alpha over the map. */
  rgb: '240, 189, 60',
  fill: 0.16,
  rim: 0.95,
  /** Its hatching: a deeper gold, this far apart (CSS pixels). */
  deep: '214, 146, 28',
  lines: 0.55,
  hatch: 9,
  /** The pencil's (the sea's rings'). */
  ink: '58, 46, 38',
  pencil: 0.7,
  /** Columns past a wonder's half-width the wash reaches; a fort's region when its home water is not known. */
  past: 6,
  fort: 24,
  /** (World 08) Columns a region's wash keeps in from its block's edges, and how square its corners are (a superellipse's power). */
  inset: 10,
  square: 6,
} as const;

/** The bell: three rising strokes (Hz, seconds apart), a little louder than the towns' welcome. */
const BELL = { notes: [659, 784, 988], apart: 0.32, gain: 0.09 } as const;

interface Region {
  id: string;
  x: number;
  z: number;
  r: number;
  /** A region's block: a rounded square (WASH.square), not a ring. */
  square?: boolean;
}

interface State {
  stage: LifeStage;
  /** Conquests said (`id@at`). */
  said: Set<string>;
  wash: HTMLCanvasElement | null;
  drew: boolean;
}

let bellAc: AudioContext | null = null;
let bellOut: GainNode | null = null;
function ringBell(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  if (!bellAc) {
    bellAc = holdAudio();
    bellOut = bellAc.createGain();
    bellOut.connect(bellAc.destination);
  }
  bellOut!.gain.value = 0.7 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  if (bellAc.state === 'suspended') void bellAc.resume();
  const now = bellAc.currentTime;
  BELL.notes.forEach((f, i) => strike(bellAc!, bellOut!, f, 'bell', BELL.gain - i * 0.01, now + i * BELL.apart));
}

const CHAIN = SLOTS.filter((s) => s.id !== 'great-lighthouse');

const placeOf = (e: object, id: string) => contentOf(e, places)?.all().find((p) => p.id === id.slice('place:'.length)) ?? null;
const regionById = (id: string) => REGIONS.find((r) => r.id === id.slice('region:'.length)) ?? null;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** What is said at the top for a conquest: "<name> conquered", "<place> is yours.", or the region's own line. */
export function titleOf(e: Empire, id: string): string | null {
  if (isRegion(id)) {
    const r = regionById(id);
    return r ? t(`${r.id}.hers`) : null;
  }
  const name = placeName(e, id);
  if (!name) return null;
  return isPlace(id) ? cap(lines.line('conquest.place', { name })) : lines.line('conquest.title', { name });
}

/** A conquered place's name: the chain's (a wonder's, a fort's), a place's or a region's (its region's lines), or null. */
export function placeName(e: Pick<Empire, 'lighthouses'> | null, id: string): string | null {
  if (isPlace(id)) {
    const p = e ? placeOf(e, id) : null;
    return p ? t(`${p.region}.${p.id}`) : null;
  }
  if (isRegion(id)) {
    const r = regionById(id);
    return r ? t(`${r.id}.name`) : null;
  }
  if (isFort(id)) return lighthouseName(e, id) ?? (id === 'fort:red-sails' ? nameOf(6) : null);
  const i = CHAIN.findIndex((s) => s.id === id);
  return lighthouseName(e, `wonder-${id}`) ?? (i >= 0 ? nameOf(WONDER_N + i) || null : null);
}

/** A conquered place's region on the water (columns). */
function regionOf(e: Empire, id: string): Region | null {
  if (isRegion(id)) {
    const r = regionById(id);
    return r ? { id, x: (r.block[0] + 0.5) * BLOCK, z: (r.block[1] + 0.5) * BLOCK, r: BLOCK / 2 - WASH.inset, square: true } : null;
  }
  if (isPlace(id)) {
    const p = placeOf(e, id);
    return p ? { id, x: p.x, z: p.z, r: (p.box[2] - p.box[0]) / 2 + WASH.past } : null;
  }
  if (isFort(id)) {
    const home = id === 'fort:red-sails' ? contentOf(e, redFort)?.site()?.home : null;
    if (home) return { id, ...home };
    const l = e.lighthouses().find((x) => x.id === id);
    return l ? { id, x: l.x, z: l.z, r: WASH.fort } : null;
  }
  const s = slotOf(id);
  return s ? { id, x: s.x, z: s.z, r: s.across / 2 + WASH.past } : null;
}

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

/** A ring drawn by hand round (cx, cy): its radius wobbling a little, the same way every frame for one place. */
function handRing(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed: number, square = false): void {
  const a0 = seed * Math.PI * 2, n = square ? 120 : 56, q = WASH.square;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), sn = Math.sin(a);
    // (A region's) a superellipse: a square with rounded corners, its sides wobbling a little less.
    const sq = square ? 1 / Math.pow(Math.abs(c) ** q + Math.abs(sn) ** q, 1 / q) : 1;
    const k = sq * (1 + (square ? 0.006 : 0.018) * Math.sin(3 * a + a0) + (square ? 0.004 : 0.01) * Math.sin(7 * a + a0 * 3));
    const x = cx + c * r * k, y = cy + sn * r * k;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

function drawWash(st: State, e: Empire, ids: readonly string[], k: number): void {
  const view = appView();
  const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!view?.worldToScreen || !view.canvas || !layer) return;
  const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
  let c = st.wash;
  if (!c || c.parentElement !== layer) {
    c?.remove();
    c = document.createElement('canvas');
    c.dataset.ui = 'conquest-wash';
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    layer.prepend(c);
    st.wash = c;
  }
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  const g = c.getContext('2d');
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  for (const id of ids) {
    const rg = regionOf(e, id);
    if (!rg) continue;
    const [cx, cy] = view.worldToScreen([rg.x, SEA_Y, rg.z]);
    const [ex, ey] = view.worldToScreen([rg.x + rg.r, SEA_Y, rg.z]);
    const [sx, sy] = view.worldToScreen([rg.x, SEA_Y, rg.z + rg.r]);
    const r = (Math.hypot(ex - cx, ey - cy) + Math.hypot(sx - cx, sy - cy)) / 2;
    const sq = rg.square === true, far = sq ? r * 1.42 : r;
    if (!(r > 2) || cx < -far || cy < -far || cx > w + far || cy > h + far) continue;
    const seed = hash(id);
    // A pale wash, hatched across in her gold as a claimed land is on a chart, inside a gold rim and its pencil line.
    g.save();
    handRing(g, cx, cy, r, seed, sq);
    g.fillStyle = `rgba(${WASH.rgb}, ${WASH.fill * k})`;
    g.fill();
    g.clip();
    g.beginPath();
    for (let d = -2 * far; d <= 2 * far; d += WASH.hatch) {
      g.moveTo(cx + d - far, cy + far);
      g.lineTo(cx + d + far, cy - far);
    }
    g.lineWidth = 1.5;
    g.strokeStyle = `rgba(${WASH.deep}, ${WASH.lines * k})`;
    g.stroke();
    g.restore();
    handRing(g, cx, cy, r, seed, sq);
    g.lineJoin = 'round';
    g.lineWidth = 3;
    g.strokeStyle = `rgba(${WASH.rgb}, ${WASH.rim * k})`;
    g.stroke();
    handRing(g, cx, cy, r + 2, seed, sq);
    g.lineWidth = 1.5;
    g.strokeStyle = `rgba(${WASH.ink}, ${WASH.pencil * k})`;
    g.stroke();
  }
  st.drew = true;
}

function clearWash(st: State): void {
  if (!st.drew || !st.wash) return;
  st.wash.getContext('2d')?.clearRect(0, 0, st.wash.width, st.wash.height);
  st.drew = false;
}

function say(stage: LifeStage, title: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(stage)?.voyage.helm && helm?.announce) helm.announce(title);
  else sayAtSea({ ui: 'conquest', text: title, x: 0, y: 0, z: 0, life: 4 }, stage);
}

export default defineSystem<State>({
  id: 'lights.fighting.conquest',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, said: new Set(), wash: null, drew: false }),
  update(st) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    const c = e ? contentOf(e, conquest) : null;
    if (!e || !c) return clearWash(st);
    for (const f of c.fresh) {
      const k = `${f.id}@${f.at}`;
      if (st.said.has(k)) continue;
      st.said.add(k);
      const title = titleOf(e, f.id);
      if (title) say(st.stage, title);
      ringBell();
    }
    const view = appView() as { nav?: { map(): { k: number } }; getEyeCamera?(): unknown } | undefined;
    // (Lighthouses 10) Never at the helm: a voyage begun from the map keeps the map's zoom behind it.
    const k = view?.getEyeCamera?.() ? 0 : (view?.nav?.map().k ?? 0);
    if (k > 0.02 && c.won().length) drawWash(st, e, c.won(), Math.min(1, k));
    else clearWash(st);
  },
  dispose(st) {
    st.wash?.remove();
    st.wash = null;
  },
});
