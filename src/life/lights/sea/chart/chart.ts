// The helm's small chart (Sea 26; Derek, 2026-12-16: "You should have a mini-map when sailing"). Owner: Sea.
//
// A round chart in the bottom left corner while she is at the helm, clear of the Missions (top right), a patrol's
// card (top left) and the keys line (bottom middle). It is the world map itself: the view's own painting of it
// (src/render/worldmap-pass.ts, through `view.chart`: the land in the map's colours, the same warm mist over what
// nobody has seen, the thin haze over the water she has explored) round her, 44 columns to the rim, painted four times
// a second into a small picture (never a full-screen one) and slid under the rim every frame as she moves.
//
//   turned      with the view: what is ahead on the screen is up on the chart (the helm's view follows the mouse,
//               and a dot to the upper left is a ship ahead to the left). A small paper N on the rim says where north
//               is. North up read worse: every look round had to be turned in the head before a turn of the wheel
//   her ship    the map's own boat (src/render/mapmarks.ts), in the middle, pointing her way
//   her fleet   her gold, a dot a ship, a paper ring round each as the map's places have
//   foes        the duel's red, a dot each, those on water she has seen; her fleet's target ringed in her gold
//   the marks   home, her lights and the dead ones, met towns and forts, as the map draws them (its own drawings,
//               small), and the places the map marks (a guarded one red, then gold once it is hers)
//   the goal    (Home 30) the next lighthouse to light, ringed in gold: at its place, or while it is further than the
//               chart reaches held on the rim the way it lies (nothing at the helm said which way the Missions' light was)
//   the names   (World 16) every found place's name beside its mark in the map's lettering, small and upright as the
//               chart turns: only those wholly inside the rim, never over another name or a mark (src/render/maplabels.ts:
//               home and the wonders first, then the towns and the foes' homes, then the rest). Only what she has found
//               is on the chart: the map's marks are its own (src/render/mapmarks.ts `marksOfMask`), the places ./source.ts
//
// (Look 04) On a phone it is half the size, top right, with no names and no N (a place's name is a tap away): a tap opens
// it over the sea as the map, TOUCH.wide columns to its rim with every name, and the next tap (anywhere) puts it back.
//
// With a mouse nothing on it is clicked: it is a picture (pointer-events none). The pure parts (where a point stands on the turned
// chart; the picture's slide and turn) are tested in Node; the rest needs a document.

import { anchorOf, artBox, drawArt, homeNameNow, rankOf, type MapMark, type MarkArt } from '@/render/mapmarks';
import { Drawn, STEP } from '../../drawn';
import { besideMark, placeLabels, type Box, type LabelAsk } from '@/render/maplabels';
import type { ChartAsk, ChartPicture } from '@/render/chart-window';
import { inkCross, inkRoute, inkScroll } from '../treasure/ink';
import { ROUTE } from '../treasure/route';
import lines from './chart.lines';
import './chart.css';

/** The chart: its width on the screen (CSS pixels), columns from her to its rim, seconds between paintings, and how much larger than the rim the painting is (it slides under the rim between paintings). */
export const CHART = { size: 168, reach: 44, every: 0.25, margin: 1.2 } as const;
/** (Look 04) On a phone: its width, and opened by a tap: at most this wide, the space kept round it, columns to its rim, seconds between paintings, and its marks' and lettering's size. */
export const TOUCH = { size: 84, open: 460, room: 28, wide: 100, every: 0.6, marks: 1.35 } as const;
/** Mark sizes on the chart (CSS pixels): a drawing's box, her boat's, a dot's radius, the target's ring, the next lighthouse's disc. */
const SIZE = { art: 17, boat: 21, dot: 3.2, ring: 6.4, goal: 10.5 } as const;
/** (World 16) A name on the chart: its lettering's size and box height (CSS pixels), the paper edge round it. */
const NAME = { px: 10, h: 11, edge: 2.6 } as const;
/** The rim: the paper band's width round the disc (./chart.css padding), and how far past the disc's edge the north tag's middle stands. */
const RIM = { pad: 4, on: 4 } as const;
const RED = '#c8412f';
const GOLD = 'rgb(214, 146, 28)';
const INK = '#3a2f2a';
const PAPER = '#fbf7ee';
/** The map's drawings the chart shows (the rest, finds and smoke, would crowd a small round; Fighting 26b: a raid's sails are shown while it is on). */
const SHOWN = new Set<MarkArt>(['home', 'light', 'beacon', 'beacon-lit', 'town', 'fort', 'fort-taken', 'goal', 'raiders']);

/** (Sea 42) Points of a treasure's route drawn on the chart: past any reach of it. */
const NEAR_LINE = 200;

/** CSS pixels a column on the chart. */
export const PX_A_COLUMN = CHART.size / 2 / CHART.reach;

/**
 * Where a point `dx, dz` columns from her stands on the chart turned so the view's way (`yaw`, a heading: 0 north,
 * growing to the west) is up: CSS pixels right of and below its middle.
 */
export function onChart(dx: number, dz: number, yaw: number, k: number = PX_A_COLUMN): [number, number] {
  const r = (yaw * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const across = dx * c - dz * s;
  const ahead = -dx * s - dz * c;
  return [across * k, -ahead * k];
}

/**
 * The painting's place under the rim: it was painted north up round (px, pz); she is now at (x, z) and the view looks
 * `yaw`. Slid so she is at the middle, then turned about it (a CSS transform about the painting's middle).
 */
export function pictureTransform(px: number, pz: number, x: number, z: number, yaw: number, k: number = PX_A_COLUMN): string {
  return `rotate(${yaw.toFixed(2)}deg) translate(${(-(x - px) * k).toFixed(2)}px, ${(-(z - pz) * k).toFixed(2)}px)`;
}

/** Her boat's turn on the chart (degrees clockwise from up): her heading against the view's way. */
export const boatTurn = (heading: number, yaw: number): number => ((((yaw - heading) % 360) + 540) % 360) - 180;

/** A dot on the chart: her ship's, a foe's or a place's. */
export interface ChartDot {
  x: number;
  z: number;
  /** Her gold (her fleet, a place she took), the foes' red, or ink (a place marked). */
  tone: 'gold' | 'red' | 'ink';
  /** Her fleet's target: her gold ring round it. */
  ringed?: boolean;
  /** (Lighthouses 10) Past the rim it still shows, small, on the rim the way it lies (Wreckers' Rock's power). */
  rim?: boolean;
  /** (World 16) A place's name, written beside it, and its rank among the names (src/render/maplabels.ts RANK). */
  name?: string;
  rank?: number;
}

/** What the chart is drawn from, read by the sea's layer (../start.ts). */
export interface ChartSource {
  /** The view's painting of the map, and its marks (src/render/api.ts `chart`, `chartMarks`). */
  view: { chart?(ask: ChartAsk, done: (p: ChartPicture) => void): boolean; chartMarks?(): readonly MapMark[] };
  /** Her ship now: where, her heading. */
  her(): { x: number; z: number; heading: number };
  /** The view's way (a heading). */
  yaw(): number;
  /** (Fighting 23 §5) Columns from her to the rim now (a spyglass doubles it). Left out: CHART.reach. */
  reach?(): number;
  /** Ships of hers out with her and the foes she has seen: dots. Read every frame (they move). */
  dots(): readonly ChartDot[];
  /**
   * (Sea 42) The treasure map in hand: its route's line from the point abreast of her, and its X; or where the next map
   * lies. Left out, or null: none. Read every frame.
   */
  hunt?(): { route: { readonly pts: readonly { x: number; z: number }[]; readonly at: number } | null; x: { x: number; z: number } | null; lead: { x: number; z: number } | null; /** (Sea 44) The next gate of a race. */ gate?: { x: number; z: number } | null } | null;
  /** What stands still: her lighthouses and the dead ones she has seen, and the places the map marks (dots). Read a few times a second. */
  still(): { lights: readonly { x: number; z: number; lit: boolean; name?: string }[]; places: readonly ChartDot[]; goal?: { x: number; z: number } | null };
}

export interface HelmChart {
  readonly el: HTMLElement;
  /** Once a frame: shown (at the helm) or not; while shown, painted a few times a second and drawn. */
  step(dt: number, shown: boolean): void;
  dispose(): void;
}

/** The marks to draw, near enough to be on the chart: the map's own (the kinds SHOWN) and the lights not among them. */
export function chartMarks(map: readonly MapMark[], lights: readonly { x: number; z: number; lit: boolean; name?: string }[], x: number, z: number, reach: number = CHART.reach): { x: number; z: number; art: MarkArt; id?: string; name?: string }[] {
  const out: { x: number; z: number; art: MarkArt; id?: string; name?: string }[] = [];
  const near = (px: number, pz: number): boolean => Math.hypot(px - x, pz - z) <= reach;
  for (const m of map) if (SHOWN.has(m.art) && near(m.x, m.z)) out.push({ x: m.x, z: m.z, art: m.art, id: m.id, ...(m.name ? { name: m.name } : {}) });
  for (const l of lights) {
    const lx = l.x + 0.5, lz = l.z + 0.5;
    if (!near(lx, lz)) continue;
    // (World 16) The map's own mark of it stands for it; a ringed one's name is the chain's (the map's mark has none).
    const own = out.find((o) => Math.hypot(o.x - lx, o.z - lz) < 3);
    if (own) {
      if (!own.name && l.name) own.name = l.name;
      continue;
    }
    out.push({ x: lx, z: lz, art: l.lit ? 'light' : 'beacon', ...(l.name ? { name: l.name } : {}) });
  }
  return out;
}

/** (Home 30) A point of the chart (its middle R, R) kept inside the rim less `pad`: itself, or on the rim the way it lies. */
export function heldInRim(sx: number, sy: number, R: number, pad: number): { x: number; y: number; on: boolean } {
  const far = Math.hypot(sx - R, sy - R);
  if (far <= R - pad) return { x: sx, y: sy, on: true };
  const q = (R - pad) / far;
  return { x: R + (sx - R) * q, y: R + (sy - R) * q, on: false };
}

/** A name to write on the chart: where its mark stands (CSS pixels on the chart), its mark's box, its rank. */
export interface ChartName {
  id: string;
  name: string;
  box: Box;
  rank: number;
}

/**
 * (World 16) The names laid on the chart (S across, its rim R from the middle less `pad`): each beside its mark, wholly
 * inside the rim, never over another name or a mark (`marks`: every mark's box, her boat's too). `width`: a name's
 * width in pixels. Returns each name laid with its box.
 */
export function layChartNames(names: readonly ChartName[], marks: readonly Box[], S: number, width: (name: string) => number, pad = 3): { name: string; at: Box }[] {
  const R = S / 2 - pad;
  const inside = (b: Box): boolean => [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].every(([px, py]) => Math.hypot(px! - S / 2, py! - S / 2) <= R);
  const asks: LabelAsk[] = names.map((n) => ({ id: n.id, rank: n.rank, at: besideMark(n.box, width(n.name), NAME.h, 2).filter(inside) }));
  const got = placeLabels(asks, marks);
  const out: { name: string; at: Box }[] = [];
  names.forEach((n, i) => {
    const k = got.get(n.id);
    if (k !== undefined) out.push({ name: n.name, at: asks[i]!.at[k]! });
  });
  return out;
}

export function mountHelmChart(parent: HTMLElement, src: ChartSource, touch = false): HelmChart {
  const dpr = Math.min(2, Math.max(1, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
  /** (Look 04) Its width now, and the painting's (a phone's opens and closes). `big`: opened. */
  let big = false;
  let S: number = touch ? TOUCH.size : CHART.size, P = Math.round(S * CHART.margin);
  const el = document.createElement('div');
  el.className = `lc-helm-chart${touch ? ' lc-helm-chart-touch' : ''}`;
  el.dataset.ui = 'helm-chart';
  el.hidden = true;
  const disc = document.createElement('div');
  disc.className = 'lc-helm-chart-disc';
  const map = document.createElement('canvas');
  map.className = 'lc-helm-chart-map';
  /** (Platform 31) The picture's transform as last written. */
  let mapTransform = '';
  const marks = document.createElement('canvas');
  marks.className = 'lc-helm-chart-marks';
  disc.append(map, marks);
  // North: a small paper tag on the rim where north lies (on the rim, so it never lies over a mark).
  const nTag = document.createElement('span');
  nTag.className = 'lc-helm-chart-n';
  nTag.textContent = lines.line('chart.north');
  el.append(disc, nTag);
  parent.appendChild(el);
  const sized = (): void => {
    P = Math.round(S * CHART.margin);
    map.style.width = map.style.height = `${P}px`;
    map.style.left = map.style.top = `${(S - P) / 2}px`;
    marks.width = marks.height = Math.round(S * dpr);
    if (touch) el.style.setProperty('--chart', `${S}px`);
  };
  sized();
  // (Platform 28) The painting comes as a bitmap made on the graphics card, shown as it is (no copy, no pixels read).
  const mg = map.getContext('bitmaprenderer');
  /** The painting came bottom row first: shown turned over. */
  let flipped = false;
  const g = marks.getContext('2d');

  // The map's drawings, painted once at the screen's sharpness (a 32 box each, in a row).
  const ARTS = [...SHOWN, 'boat'] as MarkArt[];
  const cell = Math.round(32 * dpr);
  const atlas = document.createElement('canvas');
  atlas.width = cell * ARTS.length;
  atlas.height = cell;
  const ag = atlas.getContext('2d');
  if (ag) {
    ag.scale(dpr, dpr);
    ARTS.forEach((art, i) => {
      ag.save();
      ag.translate(i * 32, 0);
      drawArt(ag, art);
      ag.restore();
    });
  }
  const artAt = (art: MarkArt): number => ARTS.indexOf(art) * cell;

  // (World 16) The names' lettering: the map's own face, small; each name's width measured once.
  const lettering = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement).getPropertyValue('--lc-font').trim() : '';
  const font = `600 ${touch ? 12 : NAME.px}px ${lettering || 'ui-rounded, system-ui, sans-serif'}`;
  const widths = new Map<string, number>();
  // (Platform 33) The names are written on a canvas of their own that is never put on the page, and laid over the marks
  // as a picture: writing on one that is on the page made the browser work out the page's styles first, every frame.
  const words = document.createElement('canvas');
  const wg = words.getContext('2d');
  const width = (name: string): number => {
    let w = widths.get(name);
    if (w === undefined && wg) {
      wg.font = font;
      w = Math.ceil(wg.measureText(name).width);
      widths.set(name, w);
    }
    return w ?? name.length * 6;
  };

  /** Where the painting shown was painted round, or null: none yet. */
  let painted: { x: number; z: number } | null = null;
  /**
   * (Platform 33) What the marks were drawn from (../../drawn.ts): drawn again only when something moved by a quarter of
   * a pixel, here or at the rim, and once a second whatever it was (a name changed, its lettering come at last).
   */
  const held = new Drawn();
  let anywayIn = 0;
  let paintIn = 0;
  let lightsIn = 0;
  let still: ReturnType<ChartSource['still']> = { lights: [], places: [] };
  let shownNow = false;
  /** (Fighting 23 §5) Columns to the rim, and CSS pixels a column, as last asked (a spyglass doubles the reach). */
  let reach: number = CHART.reach;
  let k = S / 2 / CHART.reach;
  /** (Look 04) A phone's chart opened to the map, or put back. */
  const open = (on: boolean): void => {
    if (on === big) return;
    big = on;
    S = on ? Math.min(TOUCH.open, Math.min(window.innerWidth, window.innerHeight) - TOUCH.room) : TOUCH.size;
    sized();
    painted = null;
    mapTransform = '';
    [k, paintIn] = [S / 2 / reach, 0];
    map.classList.remove('lc-helm-chart-on');
    el.classList.toggle('lc-helm-chart-open', on);
    // (Opened, the whole screen is its: the next tap anywhere puts it back.)
    if (on) window.addEventListener('pointerdown', shut, true);
    else window.removeEventListener('pointerdown', shut, true);
  };
  const shut = (e: Event): void => {
    e.preventDefault();
    e.stopPropagation();
    open(false);
  };
  if (touch) {
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', lines.line('chart.open'));
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      open(true);
    });
  }

  const ask = (): void => {
    const her = src.her();
    const span = (reach * 2 * P) / S;
    src.view.chart?.({ x: her.x, z: her.z, span, px: P * dpr, css: k }, (p) => {
      // (Look 04: or asked for before a phone's chart opened or closed.)
      if (!mg || p.css !== k) return p.bitmap.close();
      if (map.width !== p.px) map.width = map.height = p.px;
      mg.transferFromImageBitmap(p.bitmap);
      flipped = p.flipped;
      painted = { x: p.x, z: p.z };
      if (!map.classList.contains('lc-helm-chart-on')) map.classList.add('lc-helm-chart-on');
    });
  };

  const dot = (x: number, y: number, fill: string, r: number = SIZE.dot): void => {
    if (!g) return;
    g.beginPath();
    g.arc(x, y, r + 1.6, 0, Math.PI * 2);
    g.fillStyle = PAPER;
    g.fill();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
  };

  const draw = (dt: number): void => {
    if (!g) return;
    const her = src.her(), yaw = src.yaw(), dots = src.dots();
    const R = S / 2;
    // (Columns, and degrees, to a step on the chart.)
    const step = STEP / k, turn = (STEP / R) * (180 / Math.PI);
    held.begin().of(S).of(k, 1e-3).of(her.x, step).of(her.z, step).of(her.heading, turn).of(yaw, turn);
    held.of(painted ? painted.x : -1, 1e-3).of(painted ? painted.z : -1, 1e-3).of(flipped ? 1 : 0);
    held.of(still.lights.length).of(still.places.length);
    for (const l of still.lights) held.of(l.lit ? 1 : 0);
    held.of(still.goal ? still.goal.x + still.goal.z * 1024 : -1);
    for (const d of dots) held.of(d.x, step).of(d.z, step).of(d.tone.charCodeAt(0)).of(d.ringed ? 1 : 0);
    // (Sea 42) The treasure map's line and X.
    const hunt = src.hunt?.() ?? null;
    held.of(hunt?.route ? hunt.route.at : -1).of(hunt?.route ? hunt.route.pts.length : 0).of(hunt?.x ? hunt.x.x + hunt.x.z * 1024 : 0).of(hunt?.lead ? hunt.lead.x + hunt.lead.z * 1024 : 0).of(hunt?.gate ? hunt.gate.x + hunt.gate.z * 1024 : 0);
    if ((anywayIn -= dt) <= 0) {
      anywayIn = 1;
      held.forget();
    }
    if (held.same()) return;
    // (Look 04) A phone's: the marks a little smaller on the half-size round, a little bigger on the map.
    const m1 = !touch ? 1 : big ? TOUCH.marks : 0.8;
    const ART = SIZE.art * m1, BOAT = SIZE.boat * m1, DOT = SIZE.dot * m1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, S, S);
    // The painting slides and turns under the rim (a transform: nothing is painted again for it).
    if (painted) {
      // (Platform 31) Written only when it moved (at anchor, or the view held still, it does not).
      const tf = pictureTransform(painted.x, painted.z, her.x, her.z, yaw, k) + (flipped ? ' scaleY(-1)' : '');
      if (tf !== mapTransform) map.style.transform = mapTransform = tf;
    }
    const at = (x: number, z: number): [number, number] => {
      const [sx, sy] = onChart(x - her.x, z - her.z, yaw, k);
      return [R + sx, R + sy];
    };
    // (Sea 42) The treasure's route lies on the map itself, under every mark; its X (or the next map) on it, held on the
    // rim, smaller, the way it lies while it is further than the chart reaches.
    if (hunt) {
      if (hunt.route) inkRoute(g, hunt.route.pts.length - hunt.route.at > NEAR_LINE ? hunt.route.pts.slice(0, hunt.route.at + NEAR_LINE) : hunt.route.pts, hunt.route.at, (x, z, out) => ([out[0], out[1]] = at(x, z)), 2 * m1, ROUTE.pitch * k);
      const goal = hunt.x ?? hunt.lead;
      if (goal) {
        const [sx, sy] = at(goal.x, goal.z), far = Math.hypot(sx - R, sy - R), on = far <= R - 9;
        const q = on ? 1 : (R - 10) / far, gx = R + (sx - R) * q, gy = R + (sy - R) * q, r = (on ? 7 : 5.5) * m1;
        if (hunt.x) inkCross(g, gx, gy, r);
        else inkScroll(g, gx, gy, r);
      }
      if (hunt.gate) {
        const [sx, sy] = at(hunt.gate.x, hunt.gate.z), far = Math.hypot(sx - R, sy - R), q = far <= R - 9 ? 1 : (R - 10) / far;
        g.beginPath();
        g.arc(R + (sx - R) * q, R + (sy - R) * q, 5 * m1, 0, Math.PI * 2);
        g.fillStyle = '#f0b83c';
        g.strokeStyle = '#3a2f2a';
        g.lineWidth = 1.5 * m1;
        g.fill();
        g.stroke();
      }
    }
    const inside = (sx: number, sy: number, pad: number): boolean => Math.hypot(sx - R, sy - R) <= R - pad;
    // (World 16) The names, and every mark's box no name may cover (her boat's in the middle first).
    const names: ChartName[] = [];
    const boxes: Box[] = [{ x: R - BOAT * 0.35, y: R - BOAT * 0.35, w: BOAT * 0.7, h: BOAT * 0.7 }];
    for (const m of chartMarks(src.view.chartMarks?.() ?? [], still.lights, her.x, her.z, reach)) {
      const [sx, sy] = at(m.x, m.z);
      if (!inside(sx, sy, 6)) continue;
      const [ax, ay] = anchorOf(m.art);
      g.drawImage(atlas, artAt(m.art), 0, cell, cell, sx - ax * ART, sy - ay * ART, ART, ART);
      const box = artBox(m.art, sx, sy, ART);
      boxes.push(box);
      const name = m.name ?? (m.art === 'home' ? homeNameNow() : '');
      if (name) names.push({ id: m.id ?? `${m.art}@${m.x},${m.z}`, name, box, rank: rankOf({ art: m.art, id: m.id ?? '' }) });
    }
    for (const d of still.places) {
      const [sx, sy] = at(d.x, d.z);
      if (!inside(sx, sy, 5)) continue;
      const box: Box = { x: sx - DOT - 1, y: sy - DOT - 1, w: DOT * 2 + 2, h: DOT * 2 + 2 };
      boxes.push(box);
      if (d.name) names.push({ id: `place@${d.x},${d.z}`, name: d.name, box, rank: d.rank ?? 9 });
    }
    for (const d of [...still.places, ...dots]) {
      const [sx, sy] = at(d.x, d.z);
      if (!inside(sx, sy, 5)) {
        if (d.rim) {
          const far = Math.hypot(sx - R, sy - R), k1 = (R - 6) / far;
          dot(R + (sx - R) * k1, R + (sy - R) * k1, RED, DOT * 0.7);
        }
        continue;
      }
      if (!d.name) boxes.push({ x: sx - DOT - 1, y: sy - DOT - 1, w: DOT * 2 + 2, h: DOT * 2 + 2 });
      if (d.ringed) {
        g.beginPath();
        g.arc(sx, sy, SIZE.ring * m1, 0, Math.PI * 2);
        g.strokeStyle = PAPER;
        g.lineWidth = 3.4;
        g.stroke();
        g.strokeStyle = GOLD;
        g.lineWidth = 1.8;
        g.stroke();
      }
      dot(sx, sy, d.tone === 'gold' ? GOLD : d.tone === 'red' ? RED : INK, DOT);
    }
    // (Home 30) The next lighthouse to light, in a gold ring: where it stands, or on the rim the way it lies.
    if (still.goal) {
      const [sx, sy] = at(still.goal.x + 0.5, still.goal.z + 0.5);
      const r = SIZE.goal * m1, p = heldInRim(sx, sy, R, r + 2), art = ART * 1.35;
      g.beginPath();
      g.arc(p.x, p.y, r, 0, Math.PI * 2);
      g.fillStyle = PAPER;
      g.fill();
      g.strokeStyle = GOLD;
      g.lineWidth = 2.2;
      g.stroke();
      // (The drawing's own middle on the ring's.)
      const b = artBox('beacon', 0, 0, art), [ax, ay] = anchorOf('beacon');
      g.drawImage(atlas, artAt('beacon'), 0, cell, cell, p.x - b.x - b.w / 2 - ax * art, p.y - b.y - b.h / 2 - ay * art, art, art);
    }
    // The names, upright, in the map's lettering (ink over a paper edge), small.
    if (wg && names.length > 0 && (!touch || big)) {
      if (words.width !== marks.width) words.width = words.height = marks.width;
      wg.setTransform(1, 0, 0, 1, 0, 0);
      wg.clearRect(0, 0, words.width, words.height);
      wg.setTransform(dpr, 0, 0, dpr, 0, 0);
      wg.font = font;
      wg.textBaseline = 'middle';
      wg.lineJoin = 'round';
      wg.lineWidth = NAME.edge;
      wg.strokeStyle = PAPER;
      wg.fillStyle = INK;
      for (const l of layChartNames(names, boxes, S, width)) {
        wg.strokeText(l.name, l.at.x, l.at.y + l.at.h / 2);
        wg.fillText(l.name, l.at.x, l.at.y + l.at.h / 2);
      }
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(words, 0, 0);
      g.restore();
    }
    // Her boat in the middle, pointing her way.
    g.save();
    g.translate(R, R);
    g.rotate((boatTurn(her.heading, yaw) * Math.PI) / 180);
    g.drawImage(atlas, artAt('boat'), 0, cell, cell, -BOAT / 2, -BOAT / 2, BOAT, BOAT);
    g.restore();
    // North on the rim (the disc's middle is RIM.pad in from the chart's padding edge).
    const [nx, ny] = onChart(0, -1, yaw, R + RIM.on);
    nTag.style.transform = `translate(${(R + RIM.pad + nx).toFixed(1)}px, ${(R + RIM.pad + ny).toFixed(1)}px) translate(-50%, -50%)`;
  };

  return {
    el,
    step(dt, shown) {
      if (shown !== shownNow) {
        shownNow = shown;
        el.hidden = !shown;
        if (shown) paintIn = lightsIn = 0;
        else open(false);
      }
      if (!shown) return;
      if ((lightsIn -= dt) <= 0) {
        lightsIn = 0.3;
        still = src.still();
      }
      const r = (src.reach?.() ?? CHART.reach) * (big ? TOUCH.wide / CHART.reach : 1);
      if (r !== reach) {
        // (A spyglass fitted or taken off: painted again at once at the new reach.)
        [reach, k, paintIn] = [r, S / 2 / r, 0];
        painted = null;
        map.classList.remove('lc-helm-chart-on');
      }
      if ((paintIn -= dt) <= 0) {
        paintIn = big ? TOUCH.every : CHART.every;
        ask();
      }
      draw(dt);
    },
    dispose() {
      open(false);
      el.remove();
    },
  };
}
