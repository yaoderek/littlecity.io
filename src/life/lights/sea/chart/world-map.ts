// The world map at the helm (Home 31; Derek, 2026-12-24: "M opens the world map everywhere, at the helm too"). Owner: Sea.
//
// M (the map button beside the small chart, or a phone's chart tapped) lays the world map over the middle of the sea: the
// map's own painting (./chart.ts says how it is asked for), north up, with its marks and names, her ship and her fleet,
// the foes she has seen, the next lighthouse and the treasure's line. The wheel (or two fingers) brings it nearer, a drag
// moves it; M, Escape, the button or its cross puts it away. She sails on behind it, and so does a fight: only the
// cursor is hers while it is up (src/empire/jobs/frame.ts `hand`), and the small chart steps aside (one is painted at a time).
//
// (Sea 47) Every ship of hers is on it at every zoom, those close together one mark with their number (./her-ships.ts): a click
// on one says her name and offers her helm, on a number brings the map nearer to them. Every mission that is somewhere has its
// gold pin with its name (./goals.ts), through the mist too: a click on it chooses it, a click on its line in the Missions
// opens the map there.
//
// The pure part (how far it may be moved and how near) is tested in Node.

import { EMPIRE_SIZE } from '@/world/big/empire-world';
import type { ChartPicture } from '@/render/chart-window';
import { mapWhirlReach } from '@/render/map-whirls';
import { anchorOf, artBox, drawArt, homeNameNow, layMarks, rankOf, type MapMark, type MarkArt } from '@/render/mapmarks';
import { besideMark, oncePerId, placeLabels, RANK, type Box, type LabelAsk } from '@/render/maplabels';
import { t } from '@/i18n';
import { besidePin, drawPin, goalName, isPicked, pick, PIN_BOX, tipTo, type Goal } from './goals';
import type { AreasOnMap } from '../areas/names';
import { countOf, drawCount, gathered, SHIP_MARK, type HerShip, type ShipMark } from './her-ships';
import stallLines from '../../towns/stall/stall.lines';
import { inkCross, inkRoute, PITCH } from '../treasure/ink';
import type { homeButton } from '../../fighting/fleet/home-acts';
import { ask, askClose, unask } from '../../ask/ask';
import { boatTurn, chartMarks, type ChartSource } from './chart';
import lines from './chart.lines';
import './world-map.css';
import '../areas/areas.css';

/** Its side at most, the room kept round it (CSS pixels); columns across at the nearest and as it is first opened; seconds between paintings. */
export const WORLD = { most: 700, room: { x: 24, y: 226 }, near: 110, first: 420, every: 0.7, wheel: 0.0016 } as const;
const PX = { art: 24, boat: 30, dot: 4, ring: 8, click: 13, still: 5, name: 12.5, nameH: 14, edge: 3, area: 19, areaH: 21 } as const;
const RED = '#c8412f', GOLD = 'rgb(214, 146, 28)', INK = '#3a2f2a', PAPER = '#fbf7ee';
const SHOWN: readonly MarkArt[] = ['home', 'light', 'goal', 'wreck', 'ruin', 'beacon', 'beacon-lit', 'timber', 'town', 'smoke', 'raiders', 'fort', 'fort-taken', 'runway', 'boat'];

/** A trader's ship at anchor, side on, in the map's ink: hull, mast, and a striped sail. */
function drawTrader(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  [g.lineWidth, g.strokeStyle, g.lineJoin, g.lineCap] = [1.3, INK, 'round', 'round'];
  g.beginPath();
  g.arc(0, -1, 11.5, 0, Math.PI * 2);
  g.fillStyle = PAPER;
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-7.5, 2.5);
  g.quadraticCurveTo(-6, 7, -3, 7);
  g.lineTo(4, 7);
  g.quadraticCurveTo(7, 6.5, 8, 2);
  g.closePath();
  g.fillStyle = '#a2744f';
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(0.5, 2.5);
  g.lineTo(0.5, -9.5);
  g.stroke();
  g.beginPath();
  g.moveTo(-5, -7.5);
  g.lineTo(5.5, -7.5);
  g.quadraticCurveTo(7.5, -3.5, 5.5, 0);
  g.lineTo(-5, 0);
  g.quadraticCurveTo(-3.2, -3.5, -5, -7.5);
  g.closePath();
  g.fillStyle = '#e8b44c';
  g.fill();
  g.stroke();
  g.restore();
}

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
  /** (Sea 47) Open with this place in the middle. */
  lookAt(x: number, z: number): void;
  close(): boolean;
  step(dt: number, atHelm: boolean): void;
  dispose(): void;
}

export function mountWorldMap(parent: HTMLElement, src: ChartSource, o: { touch: boolean; opened(on: boolean): void; mayHelm(s: HerShip): boolean; helm(s: HerShip): boolean; home(chosen: () => HerShip['ship'] | null): ReturnType<typeof homeButton> }): WorldMap {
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
  const count = document.createElement('div');
  count.className = 'lc-area-count';
  count.dataset.ui = 'area-count';
  disc.append(map, marks, count);
  const shut = document.createElement('button');
  shut.type = 'button';
  shut.className = 'lc-world-map-shut';
  shut.dataset.ui = 'world-map-shut';
  shut.setAttribute('aria-label', lines.line('chart.shut'));
  shut.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  const how = document.createElement('p');
  how.className = 'lc-world-map-how';
  how.textContent = lines.line(o.touch ? 'chart.how-touch' : 'chart.how');
  // (Sea 47) A ship clicked: her name and, when it is to be had, her helm.
  const tag = document.createElement('div');
  tag.className = 'lc-card lc-world-map-ship';
  tag.dataset.ui = 'world-map-ship';
  tag.hidden = true;
  const tagName = document.createElement('b'), tagHelm = document.createElement('button');
  tagHelm.type = 'button';
  tagHelm.className = 'lc-text-btn lc-primary';
  tagHelm.textContent = t('Take the helm');
  const back = o.home(() => chosen);
  tag.append(tagName, back.bar, tagHelm, back.el);
  disc.append(tag);
  let chosen: HerShip['ship'] | null = null;
  for (const what of ['pointerdown', 'pointerup'] as const) tag.addEventListener(what, (e) => e.stopPropagation());
  const takeHelm = (): void => {
    const s = src.ships().find((q) => q.ship === chosen);
    if (s && o.helm(s)) api.close();
  };
  tagHelm.addEventListener('click', takeHelm);
  /** (Home 41) What E does here: puts the map away, or takes the helm of the ship chosen on it (X puts it away then). */
  const asks = (): void => {
    const shutIt = (): void => void api.close();
    if (chosen !== null && !tagHelm.hidden) ask('world-map', { words: t('Take the helm'), act: takeHelm }, { key: 'X', words: t('Close'), act: shutIt });
    else askClose('world-map', shutIt);
  };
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
  let areas: AreasOnMap | null = null;
  let goals: readonly Goal[] = [], fleet: ShipMark[] = [], pins: { goal: Goal; x: number; y: number; turn?: number }[] = [];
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

  const paint = (): void => {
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

  /** The middle of a pin's drawing: over its tip, or behind it where the pin is turned. */
  const bodyOf = (q: { x: number; y: number; turn?: number }): [number, number] => [q.x + (Math.sin(q.turn ?? 0) * PIN_BOX.h) / 2, q.y - (Math.cos(q.turn ?? 0) * PIN_BOX.h) / 2];
  const draw = (): void => {
    if (!g || !look) return;
    const l = look, k = S / l.span, R = S / 2;
    const at = (x: number, z: number): [number, number] => [R + (x - l.x) * k, R + (z - l.z) * k];
    const inside = (x: number, y: number, pad: number): boolean => x >= pad && y >= pad && x <= S - pad && y <= S - pad;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    const her = src.her(), [hx, hy] = at(her.x, her.z);
    const hunt = src.hunt?.() ?? null;
    if (hunt?.route) inkRoute(g, hunt.route, 0, (x, z, out) => ([out[0], out[1]] = at(x, z)), 2.4, PITCH * k);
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
        g.strokeStyle = RED;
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
    // (Look 12b) A whirlpool is in the map's own painting: its name beside it.
    for (const q of still.whirls ?? []) {
      const [x, y] = at(q.x, q.z), r = mapWhirlReach(q.r, k) * k;
      if (!inside(x, y, 6)) continue;
      const box: Box = { x: x - r, y: y - r, w: 2 * r, h: 2 * r };
      boxes.push(box);
      names.push({ id: `whirl@${q.x},${q.z}`, name: q.name, box, rank: RANK.town });
    }
    // (Sea 54) A trader lying at a port of hers: a small ship side on, her name beside it.
    for (const q of src.traders?.() ?? []) {
      const [x, y] = at(q.x, q.z);
      if (!inside(x, y, 8)) continue;
      drawTrader(g, x, y);
      const box: Box = { x: x - 10, y: y - 11, w: 20, h: 20 };
      boxes.push(box);
      names.push({ id: `trader@${q.x},${q.z}`, name: stallLines.line('stall.trader'), box, rank: RANK.town });
    }
    if (hunt?.x) {
      const [sx, sy] = at(hunt.x.x, hunt.x.z);
      inkCross(g, sx, sy, 9);
    }
    // (Sea 47) Her ships, and the missions' pins: a pin's tip on its place, or over the mark that stands there.
    fleet = gathered(src.ships(), at, [hx, hy]);
    for (const m of fleet) if (!m.hers) boxes.push({ x: m.x - 9, y: m.y - 9, w: 18, h: 18 });
    pins = [];
    for (const q of goals) {
      const [px, py0] = at(q.x, q.z);
      if (!inside(px, py0, 4)) {
        // (Home 42) Beyond the sheet: held at its edge, the tip the way it lies. A click takes the sheet there.
        const m = Math.max(Math.abs(px - R), Math.abs(py0 - R)) / (R - 8);
        pins.push({ goal: q, x: R + (px - R) / m, y: R + (py0 - R) / m, turn: tipTo(px - R, py0 - R) });
        continue;
      }
      const under = boxes.filter((b) => px > b.x - 2 && px < b.x + b.w + 2 && py0 > b.y - 2 && py0 < b.y + b.h + 2);
      const py = Math.max(PIN_BOX.h + 3, Math.min(py0, ...under.map((b) => b.y + 2)));
      pins.push({ goal: q, x: px, y: py });
      // (Its place's own name is in the mission's: written once.)
      for (let i = names.length - 1; i >= 0; i--) if (Math.hypot(names[i]!.box.x + names[i]!.box.w / 2 - px, names[i]!.box.y + names[i]!.box.h / 2 - py0) < 16 && q.text.includes(names[i]!.name)) names.splice(i, 1);
    }
    for (const q of pins) {
      const [bx, by] = bodyOf(q), box: Box = { x: bx - PIN_BOX.half, y: by - PIN_BOX.h / 2, w: PIN_BOX.half * 2, h: PIN_BOX.h };
      boxes.push(box);
      names.push({ id: `goal:${q.goal.id}`, name: goalName(q.goal.text), box, rank: isPicked(q.goal.id) ? -2 : -1 });
    }
    // (Sea 49) Each area's name large over its middle; what stands there under the same name says it no more.
    const big = font.replace(/^.*?px /, `700 ${PX.area}px `);
    g.font = big;
    const wide = (areas?.named ?? []).map((a) => ({ ...a, w: Math.ceil(g.measureText(a.name).width), at: at(a.x, a.z) })).filter((a) => inside(a.at[0], a.at[1], 0));
    for (let i = names.length - 1; i >= 0; i--) if (wide.some((a) => a.name === names[i]!.name)) names.splice(i, 1);
    // (Sea 50) One an old chart shows, not found yet: a dotted ring where it lies, its name under it unless its mission's pin says it.
    const old = (areas?.charted ?? []).map((a) => ({ ...a, at: at(a.x, a.z) })).filter((a) => inside(a.at[0], a.at[1], 0));
    g.save();
    [g.strokeStyle, g.lineWidth, g.lineCap] = [RED, 2.4, 'round'];
    g.setLineDash([0.1, 5.6]);
    for (const a of old) {
      g.beginPath();
      g.arc(a.at[0], a.at[1], 24, 0, Math.PI * 2);
      g.stroke();
      if (!pins.some((q) => q.goal.text.includes(a.name))) names.push({ id: a.id, name: a.name, box: { x: a.at[0] - 24, y: a.at[1] - 24, w: 48, h: 48 }, rank: RANK.area });
    }
    g.restore();
    // The names, each beside its mark and none over another.
    g.font = font;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = PX.edge;
    g.strokeStyle = PAPER;
    g.fillStyle = INK;
    const once = oncePerId(names.filter((n) => !wide.some((a) => a.id === n.id)));
    const asks: LabelAsk[] = once.map((n) => ({ id: n.id, rank: n.rank, at: n.id.startsWith('goal:') ? besidePin(n.box, width(n.name), PX.nameH) : besideMark(n.box, width(n.name), PX.nameH) }));
    for (const a of wide) asks.push({ id: a.id, rank: RANK.area, at: [0, 1, -1, 2, -2].map((r) => ({ x: a.at[0] - a.w / 2, y: a.at[1] - PX.areaH / 2 + r * PX.areaH, w: a.w, h: PX.areaH })) });
    const got = placeLabels(asks, boxes, { w: S, h: S });
    once.forEach((n, i) => {
      const w = got.get(n.id);
      if (w === undefined) return;
      const b = asks[i]!.at[w]!;
      g.strokeText(n.name, b.x, b.y + b.h / 2);
      g.fillText(n.name, b.x, b.y + b.h / 2);
    });
    g.font = big;
    for (const a of wide) {
      const w = got.get(a.id);
      if (w === undefined) continue;
      const b = asks.find((q) => q.id === a.id)!.at[w]!;
      g.strokeText(a.name, b.x, b.y + b.h / 2);
      g.fillText(a.name, b.x, b.y + b.h / 2);
    }
    g.font = font;
    // Her ships, each pointing her way; the one she steers larger, in a gold ring.
    const face = font.replace(/^.*?px /, '');
    for (const m of [...fleet].reverse()) {
      const px = m.hers ? PX.boat : SHIP_MARK.size;
      if (m.hers) {
        g.beginPath();
        g.arc(m.x, m.y, SHIP_MARK.ring, 0, Math.PI * 2);
        g.fillStyle = 'rgba(251, 247, 238, 0.82)';
        g.fill();
        g.lineWidth = 2.2;
        g.strokeStyle = GOLD;
        g.stroke();
      }
      g.save();
      g.translate(m.x, m.y);
      g.rotate((boatTurn(m.hers ? her.heading : m.ships[0]!.heading, 0) * Math.PI) / 180);
      g.drawImage(atlas, SHOWN.indexOf('boat') * cell, 0, cell, cell, -px / 2, -px / 2, px, px);
      g.restore();
      if (countOf(m) > 1) drawCount(g, m.x + (m.hers ? 12 : 8), m.y - (m.hers ? 12 : 9), countOf(m), face);
    }
    for (const q of [...pins].reverse()) drawPin(g, q.x, q.y, isPicked(q.goal.id) ? 1.15 : 1, q.turn);
    const m = chosen === null ? undefined : fleet.find((q) => q.ships.some((w) => w.ship === chosen));
    if (tag.hidden !== !m) tag.hidden = !m;
    if (m) {
      // (Sea 48) What may be done with her now, and her bar filling.
      if (m.ships.length === 1 || look.span > WORLD.near) back.set(chosen);
      const up = m.y > 90;
      tag.style.transform = `translate(${Math.max(80, Math.min(S - 80, m.x)).toFixed(1)}px, ${(up ? m.y - 14 : m.y + 14).toFixed(1)}px) translate(-50%, ${up ? '-100%' : '0'})`;
    }
  };

  const moved = (l: MapLook): void => {
    look = keptLook(l);
    slide();
    owed = true;
  };
  /** (Sea 47) What of hers lies under (x, y) of the sheet: a mission's pin before a ship. */
  const under = (x: number, y: number): { goal: Goal } | { mark: ShipMark } | null => {
    const p = pins.find((q) => {
      const [bx, by] = bodyOf(q);
      return Math.abs(bx - x) <= PIN_BOX.half + 2 && Math.abs(by - y) <= PIN_BOX.h / 2 + 3;
    });
    if (p) return { goal: p.goal };
    const m = fleet.filter((q) => q.ships.length > 0).map((q) => ({ q, d: Math.hypot(q.x - x, q.y - y) })).filter((q) => q.d <= PX.click).sort((a, b) => a.d - b.d)[0];
    return m ? { mark: m.q } : null;
  };
  const clicked = (x: number, y: number): void => {
    const hit = under(x, y);
    chosen = null;
    if (hit && 'goal' in hit) {
      if (look && pins.some((q) => q.goal === hit.goal && q.turn !== undefined)) moved({ ...look, x: hit.goal.x, z: hit.goal.z });
      pick(hit.goal.id);
      goals = src.goals();
    } else if (hit && look) {
      const { ships, hers } = hit.mark;
      if (ships.length === 1 && !hers) {
        const s = ships[0]!;
        chosen = s.ship;
        tagName.textContent = s.name;
        tagHelm.hidden = !o.mayHelm(s);
        back.set(s.ship);
      } else if (look.span > WORLD.near) return moved(zoomedLook(look, 0.4, hit.mark.x / S - 0.5, hit.mark.y / S - 0.5));
      else {
        // (As near as it goes and still together, at one pier: the next of them each click.)
        const s = ships[0]!;
        chosen = s.ship;
        tagName.textContent = ships.map((q) => q.name).join(', ');
        tagHelm.hidden = ships.length > 1 || !o.mayHelm(s);
        back.set(ships.length > 1 ? null : s.ship);
      }
    }
    asks();
    draw();
  };
  /** How far the hand has gone since it came down (CSS pixels): a click is one that stayed. */
  let gone = 0;
  // ── the hand on it: a drag, the wheel, two fingers ──
  const down = new Map<number, { x: number; y: number }>();
  disc.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!down.size) gone = 0;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    disc.setPointerCapture(e.pointerId);
  });
  disc.addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId);
    if (!p && e.pointerType === 'mouse') {
      const r = disc.getBoundingClientRect(), on = under(e.clientX - r.left, e.clientY - r.top) ? 'pointer' : '';
      if (disc.style.cursor !== on) disc.style.cursor = on;
    }
    if (!p || !look) return;
    gone += Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (gone < PX.still && down.size === 1) return;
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
  disc.addEventListener('pointercancel', (e) => void down.delete(e.pointerId));
  disc.addEventListener('pointerup', (e) => {
    if (!down.delete(e.pointerId) || down.size || gone >= PX.still) return;
    const r = disc.getBoundingClientRect();
    clicked(e.clientX - r.left, e.clientY - r.top);
  });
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
      look = keptLook({ x: her.x, z: her.z, span: look?.span ?? WORLD.first });
      slide();
      [paintIn, drawIn] = [0, 0];
      asks();
      o.opened(true);
      return true;
    },
    lookAt(x, z) {
      if (!on) api.toggle();
      // (Home 41) She is on it too, so it says where the place is from her.
      const her = src.her(), span = Math.max(Math.min(look!.span, WORLD.first), Math.max(Math.abs(x - her.x), Math.abs(z - her.z)) * 1.4 + 40);
      look = keptLook({ x: (x + her.x) / 2, z: (z + her.z) / 2, span });
      slide();
      [paintIn, drawIn] = [0, 0];
    },
    close() {
      if (!on) return false;
      chosen = null;
      on = false;
      el.hidden = true;
      unask('world-map');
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
        goals = src.goals();
        areas = src.areas?.() ?? null;
        if (count.textContent !== (areas?.count ?? '')) count.textContent = areas?.count ?? '';
        paint();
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
