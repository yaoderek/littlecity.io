// The world map at the helm (Home 31; Derek, 2026-12-24: "M opens the world map everywhere, at the helm too"). Owner: Sea.
//
// M (the map button beside the small chart, or a phone's chart tapped) lays the world map over the middle of the sea: the
// map's own painting (./chart.ts says how it is asked for), north up, with its marks and names, her ship and her fleet,
// the foes she has seen, the next lighthouse and the treasure's line. The wheel (or two fingers) brings it nearer, a drag
// moves it; M, Escape, the button or its cross puts it away. She sails on behind it, and so does a fight: only the
// cursor is hers while it is up (src/empire/jobs/frame.ts `hand`), and the small chart steps aside (one is painted at a time).
//
// The pure part (how far it may be moved and how near) is tested in Node.

import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { ChartPicture } from '@/render/chart-window';
import { anchorOf, artBox, drawArt, homeNameNow, layMarks, rankOf, type MapMark, type MarkArt } from '@/render/mapmarks';
import { besideMark, placeLabels, type Box, type LabelAsk } from '@/render/maplabels';
import { inkCross, inkRoute, inkScroll } from '../treasure/ink';
import { ROUTE } from '../treasure/route';
import { trailButton, trailOn } from '../treasure/trail-toggle';
import { boatTurn, chartMarks, type ChartSource } from './chart';
import lines from './chart.lines';
import './world-map.css';

/** Its side at most, the room kept round it (CSS pixels); columns across at the nearest and as it is first opened; seconds between paintings. */
export const WORLD = { most: 700, room: { x: 24, y: 226 }, near: 110, first: 420, every: 0.7, wheel: 0.0016 } as const;
const PX = { art: 24, boat: 27, dot: 4, ring: 8, goal: 14, name: 12.5, nameH: 14, edge: 3 } as const;
const RED = '#c8412f', GOLD = 'rgb(214, 146, 28)', INK = '#3a2f2a', PAPER = '#fbf7ee';
const SHOWN: readonly MarkArt[] = ['home', 'light', 'goal', 'wreck', 'ruin', 'beacon', 'beacon-lit', 'timber', 'town', 'smoke', 'raiders', 'fort', 'fort-taken', 'boat'];

export interface MapLook {
  x: number;
  z: number;
  /** Columns across. */
  span: number;
}
/** A look kept on the world: never nearer than WORLD.near, never past its edges. */
export function keptLook(l: MapLook): MapLook {
  const span = Math.max(WORLD.near, Math.min(EMPIRE_SIZE, l.span)), h = span / 2;
  const on = (v: number): number => Math.max(h, Math.min(EMPIRE_SIZE - h, v));
  return { x: on(l.x), z: on(l.z), span };
}
/** Nearer or further by `k`, the point (u, v: −0.5 to 0.5 from the map's middle) staying where it is. */
export function zoomedLook(l: MapLook, k: number, u: number, v: number): MapLook {
  const span = Math.max(WORLD.near, Math.min(EMPIRE_SIZE, l.span * k));
  return keptLook({ x: l.x + u * (l.span - span), z: l.z + v * (l.span - span), span });
}

export interface WorldMap {
  readonly open: boolean;
  toggle(): boolean;
  close(): boolean;
  step(dt: number, atHelm: boolean): void;
  dispose(): void;
}

export function mountWorldMap(parent: HTMLElement, src: ChartSource, o: { touch: boolean; opened(on: boolean): void }): WorldMap {
  const dpr = Math.min(2, Math.max(1, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
  const el = document.createElement('div');
  el.className = `lc-card lc-world-map${o.touch ? ' lc-world-map-touch' : ''}`;
  el.dataset.ui = 'world-map';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', lines.line('chart.open'));
  const disc = document.createElement('div');
  disc.className = 'lc-world-map-sheet';
  const map = document.createElement('canvas');
  map.className = 'lc-world-map-paint';
  const marks = document.createElement('canvas');
  marks.className = 'lc-world-map-marks';
  disc.append(map, marks);
  const shut = document.createElement('button');
  shut.type = 'button';
  shut.className = 'lc-world-map-shut';
  shut.dataset.ui = 'world-map-shut';
  shut.setAttribute('aria-label', lines.line('chart.shut'));
  shut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  const how = document.createElement('p');
  how.className = 'lc-world-map-how';
  how.textContent = lines.line(o.touch ? 'chart.how-touch' : 'chart.how');
  const trail = trailButton(() => draw());
  disc.append(trail);
  trail.addEventListener('pointerup', (e) => e.stopPropagation());
  el.append(disc, shut, how);
  parent.appendChild(el);
  const mg = map.getContext('bitmaprenderer'), g = marks.getContext('2d');

  const cell = Math.round(32 * dpr), atlas = document.createElement('canvas');
  atlas.width = cell * SHOWN.length;
  atlas.height = cell;
  const ag = atlas.getContext('2d');
  if (ag) {
    ag.scale(dpr, dpr);
    SHOWN.forEach((art, i) => {
      ag.save();
      ag.translate(i * 32, 0);
      drawArt(ag, art);
      ag.restore();
    });
  }

  let on = false, S = 0, paintIn = 0, drawIn = 0, owed = false;
  let look: MapLook | null = null;
  let painted: MapLook & { flipped: boolean } | null = null;
  let still: ReturnType<ChartSource['still']> = { lights: [], places: [] };
  let font = '';
  const widths = new Map<string, number>();
  const width = (name: string): number => {
    let w = widths.get(name);
    if (w === undefined) {
      g!.font = font;
      widths.set(name, (w = Math.ceil(g!.measureText(name).width)));
    }
    return w;
  };
  const size = (): void => {
    const s = Math.round(Math.max(240, Math.min(WORLD.most, window.innerWidth - WORLD.room.x, window.innerHeight - WORLD.room.y)));
    if (s === S) return;
    S = s;
    el.style.setProperty('--map', `${S}px`);
    marks.width = marks.height = Math.round(S * dpr);
    [painted, paintIn] = [null, 0];
  };

  const ask = (): void => {
    const l = look!;
    src.view.chart?.({ x: l.x, z: l.z, span: l.span, px: S * dpr, css: S / l.span }, (p: ChartPicture) => {
      if (!mg || !on) return p.bitmap.close();
      if (map.width !== p.px) map.width = map.height = p.px;
      mg.transferFromImageBitmap(p.bitmap);
      painted = { x: p.x, z: p.z, span: p.span, flipped: p.flipped };
      map.classList.add('lc-on');
      slide();
    });
  };
  /** The painting under the look as it is now: slid and drawn larger or smaller till the next one comes. */
  const slide = (): void => {
    if (!painted || !look) return;
    const k = S / look.span, z = painted.span / look.span;
    map.style.transform = `translate(${((painted.x - look.x) * k).toFixed(1)}px, ${((painted.z - look.z) * k).toFixed(1)}px) scale(${z.toFixed(4)}, ${(painted.flipped ? -z : z).toFixed(4)})`;
  };

  const draw = (): void => {
    if (!g || !look) return;
    const l = look, k = S / l.span, R = S / 2;
    const at = (x: number, z: number): [number, number] => [R + (x - l.x) * k, R + (z - l.z) * k];
    const inside = (x: number, y: number, pad: number): boolean => x >= pad && y >= pad && x <= S - pad && y <= S - pad;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    const her = src.her(), [hx, hy] = at(her.x, her.z);
    const race = src.hunt?.() ?? null, some = !!race && !race.gate && !!(race.route || race.x || race.lead), hunt = some && !trailOn() ? null : race;
    if (trail.hidden === some) trail.hidden = !some;
    if (hunt?.route) inkRoute(g, hunt.route.pts, hunt.route.at, (x, z, out) => ([out[0], out[1]] = at(x, z)), 2.4, ROUTE.pitch * k);
    // The map's own marks, those close together as one (as the town's map has them), then the lights it has none for.
    const names: { id: string; name: string; box: Box; rank: number }[] = [];
    const boxes: Box[] = [{ x: hx - 10, y: hy - 10, w: 20, h: 20 }];
    const list = (src.view.chartMarks?.() ?? []).filter((m) => SHOWN.includes(m.art) && m.art !== 'boat');
    const all: MapMark[] = [...list];
    for (const m of chartMarks(list, still.lights, l.x, l.z, l.span)) if (!all.some((a) => Math.hypot(a.x - m.x, a.z - m.z) < 3)) all.push({ id: m.id ?? `${m.art}@${m.x},${m.z}`, x: m.x, z: m.z, art: m.art, ...(m.name ? { name: m.name } : {}) });
    const named = new Map(chartMarks(list, still.lights, l.x, l.z, l.span).map((m) => [m.id, m.name]));
    for (const m of layMarks(all, at, S, S)) {
      if (!inside(m.x, m.y, 8)) continue;
      const [ax, ay] = anchorOf(m.art);
      g.drawImage(atlas, SHOWN.indexOf(m.art) * cell, 0, cell, cell, m.x - ax * PX.art, m.y - ay * PX.art, PX.art, PX.art);
      const box = artBox(m.art, m.x, m.y, PX.art);
      boxes.push(box);
      const name = m.count > 1 ? '' : ((all.find((a) => a.id === m.id)?.name ?? named.get(m.id) ?? '') || (m.art === 'home' ? homeNameNow() : ''));
      if (name) names.push({ id: m.id, name, box, rank: rankOf(m) });
    }
    const dot = (x: number, y: number, tone: 'gold' | 'red' | 'ink', ringed = false): void => {
      if (ringed) {
        g.beginPath();
        g.arc(x, y, PX.ring, 0, Math.PI * 2);
        g.lineWidth = 2;
        g.strokeStyle = GOLD;
        g.stroke();
      }
      g.beginPath();
      g.arc(x, y, PX.dot + 1.6, 0, Math.PI * 2);
      g.fillStyle = PAPER;
      g.fill();
      g.beginPath();
      g.arc(x, y, PX.dot, 0, Math.PI * 2);
      g.fillStyle = tone === 'gold' ? GOLD : tone === 'red' ? RED : INK;
      g.fill();
    };
    for (const d of [...still.places, ...src.dots()]) {
      const [x, y] = at(d.x, d.z);
      if (!inside(x, y, 6)) continue;
      dot(x, y, d.tone, d.ringed);
      const box: Box = { x: x - 6, y: y - 6, w: 12, h: 12 };
      boxes.push(box);
      if (d.name) names.push({ id: `place@${d.x},${d.z}`, name: d.name, box, rank: d.rank ?? 9 });
    }
    if (still.goal) {
      const [x, y] = at(still.goal.x + 0.5, still.goal.z + 0.5);
      if (inside(x, y, PX.goal)) {
        g.beginPath();
        g.arc(x, y - 5, PX.goal, 0, Math.PI * 2);
        g.lineWidth = 2.4;
        g.strokeStyle = GOLD;
        g.stroke();
      }
    }
    const x = hunt?.x ?? hunt?.lead;
    if (x) {
      const [sx, sy] = at(x.x, x.z);
      if (hunt?.x) inkCross(g, sx, sy, 9);
      else inkScroll(g, sx, sy, 9);
    }
    // The names, each beside its mark and none over another.
    g.font = font;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = PX.edge;
    g.strokeStyle = PAPER;
    g.fillStyle = INK;
    const asks: LabelAsk[] = names.map((n) => ({ id: n.id, rank: n.rank, at: besideMark(n.box, width(n.name), PX.nameH) }));
    const got = placeLabels(asks, boxes, { w: S, h: S });
    names.forEach((n, i) => {
      const w = got.get(n.id);
      if (w === undefined) return;
      const b = asks[i]!.at[w]!;
      g.strokeText(n.name, b.x, b.y + b.h / 2);
      g.fillText(n.name, b.x, b.y + b.h / 2);
    });
    // Her ship, pointing her way, over it all.
    g.save();
    g.translate(hx, hy);
    g.rotate((boatTurn(her.heading, 0) * Math.PI) / 180);
    g.drawImage(atlas, SHOWN.indexOf('boat') * cell, 0, cell, cell, -PX.boat / 2, -PX.boat / 2, PX.boat, PX.boat);
    g.restore();
  };

  const moved = (l: MapLook): void => {
    look = keptLook(l);
    slide();
    owed = true;
  };
  // ── the hand on it: a drag, the wheel, two fingers ──
  const down = new Map<number, { x: number; y: number }>();
  disc.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    disc.setPointerCapture(e.pointerId);
  });
  disc.addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId);
    if (!p || !look) return;
    const k = look.span / S / Math.max(1, down.size);
    const other = [...down].find(([id]) => id !== e.pointerId)?.[1];
    let l: MapLook = { ...look, x: look.x - (e.clientX - p.x) * k, z: look.z - (e.clientY - p.y) * k };
    if (other) {
      const r = disc.getBoundingClientRect(), was = Math.hypot(p.x - other.x, p.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      l = zoomedLook(l, was / Math.max(8, now), ((e.clientX + other.x) / 2 - r.left) / S - 0.5, ((e.clientY + other.y) / 2 - r.top) / S - 0.5);
    }
    [p.x, p.y] = [e.clientX, e.clientY];
    moved(l);
  });
  for (const end of ['pointerup', 'pointercancel'] as const) disc.addEventListener(end, (e) => void down.delete(e.pointerId));
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!look) return;
      const r = disc.getBoundingClientRect();
      moved(zoomedLook(look, Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * WORLD.wheel), (e.clientX - r.left) / S - 0.5, (e.clientY - r.top) / S - 0.5));
    },
    { passive: false },
  );
  for (const what of ['pointerdown', 'click'] as const) el.addEventListener(what, (e) => e.stopPropagation());
  shut.addEventListener('click', () => void api.close());

  const api: WorldMap = {
    get open() {
      return on;
    },
    toggle() {
      if (on) return api.close();
      const her = src.her();
      on = true;
      el.hidden = false;
      size();
      font ||= `600 ${PX.name}px ${getComputedStyle(document.documentElement).getPropertyValue('--lc-font').trim() || 'ui-rounded, system-ui, sans-serif'}`;
      // (On a hunt it opens wide enough for the X.)
      const goal = trailOn() ? src.hunt?.()?.x : null, wide = goal ? Math.max(Math.abs(goal.x - her.x), Math.abs(goal.z - her.z)) * 2 + 60 : 0;
      look = keptLook({ x: her.x, z: her.z, span: Math.max(look?.span ?? WORLD.first, wide) });
      slide();
      [paintIn, drawIn] = [0, 0];
      o.opened(true);
      return true;
    },
    close() {
      if (!on) return false;
      on = false;
      el.hidden = true;
      down.clear();
      o.opened(false);
      return true;
    },
    step(dt, atHelm) {
      if (!on) return;
      if (!atHelm) return void api.close();
      size();
      // (Painted again soon after a hand moved it, else a few times in ten seconds; the marks ten times a second.)
      if ((paintIn -= dt) <= 0 || (owed && paintIn < WORLD.every - 0.12)) {
        [paintIn, owed] = [WORLD.every, false];
        still = src.still(EMPIRE_SIZE);
        ask();
      }
      if ((drawIn -= dt) <= 0 || owed) {
        drawIn = 0.1;
        draw();
      }
    },
    dispose() {
      api.close();
      el.remove();
    },
  };
  return api;
}
