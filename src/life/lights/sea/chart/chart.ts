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
//
// Nothing on it is clicked: it is a picture (pointer-events none). The pure parts (where a point stands on the turned
// chart; the picture's slide and turn) are tested in Node; the rest needs a document.

import { anchorOf, drawArt, type MapMark, type MarkArt } from '@/render/mapmarks';
import type { ChartAsk, ChartPicture } from '@/render/chart-window';
import lines from './chart.lines';
import './chart.css';

/** The chart: its width on the screen (CSS pixels), columns from her to its rim, seconds between paintings, and how much larger than the rim the painting is (it slides under the rim between paintings). */
export const CHART = { size: 168, reach: 44, every: 0.25, margin: 1.2 } as const;
/** Mark sizes on the chart (CSS pixels): a drawing's box, her boat's, a dot's radius, the target's ring. */
const SIZE = { art: 17, boat: 21, dot: 3.2, ring: 6.4 } as const;
/** The rim: the paper band's width round the disc (./chart.css padding), and how far past the disc's edge the north tag's middle stands. */
const RIM = { pad: 4, on: 4 } as const;
const RED = '#c8412f';
const GOLD = 'rgb(214, 146, 28)';
const INK = '#3a2f2a';
const PAPER = '#fbf7ee';
/** The map's drawings the chart shows (the rest, finds and smoke and raids, would crowd a small round). */
const SHOWN = new Set<MarkArt>(['home', 'light', 'beacon', 'beacon-lit', 'town', 'fort', 'fort-taken', 'goal']);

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
  /** What stands still: her lighthouses and the dead ones she has seen, and the places the map marks (dots). Read a few times a second. */
  still(): { lights: readonly { x: number; z: number; lit: boolean }[]; places: readonly ChartDot[] };
}

export interface HelmChart {
  readonly el: HTMLElement;
  /** Once a frame: shown (at the helm) or not; while shown, painted a few times a second and drawn. */
  step(dt: number, shown: boolean): void;
  dispose(): void;
}

/** The marks to draw, near enough to be on the chart: the map's own (the kinds SHOWN) and the lights not among them. */
export function chartMarks(map: readonly MapMark[], lights: readonly { x: number; z: number; lit: boolean }[], x: number, z: number, reach: number = CHART.reach): { x: number; z: number; art: MarkArt }[] {
  const out: { x: number; z: number; art: MarkArt }[] = [];
  const near = (px: number, pz: number): boolean => Math.hypot(px - x, pz - z) <= reach;
  for (const m of map) if (SHOWN.has(m.art) && near(m.x, m.z)) out.push({ x: m.x, z: m.z, art: m.art });
  for (const l of lights) {
    const lx = l.x + 0.5, lz = l.z + 0.5;
    if (!near(lx, lz) || out.some((o) => Math.hypot(o.x - lx, o.z - lz) < 3)) continue;
    out.push({ x: lx, z: lz, art: l.lit ? 'light' : 'beacon' });
  }
  return out;
}

export function mountHelmChart(parent: HTMLElement, src: ChartSource, touch = false): HelmChart {
  const dpr = Math.min(2, Math.max(1, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));
  const S = CHART.size, P = Math.round(S * CHART.margin);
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
  map.style.width = map.style.height = `${P}px`;
  map.style.left = map.style.top = `${(S - P) / 2}px`;
  const marks = document.createElement('canvas');
  marks.className = 'lc-helm-chart-marks';
  marks.width = marks.height = Math.round(S * dpr);
  disc.append(map, marks);
  // North: a small paper tag on the rim where north lies (on the rim, so it never lies over a mark).
  const nTag = document.createElement('span');
  nTag.className = 'lc-helm-chart-n';
  nTag.textContent = lines.line('chart.north');
  el.append(disc, nTag);
  parent.appendChild(el);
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

  /** Where the painting shown was painted round, or null: none yet. */
  let painted: { x: number; z: number } | null = null;
  let paintIn = 0;
  let lightsIn = 0;
  let still: ReturnType<ChartSource['still']> = { lights: [], places: [] };
  let shownNow = false;
  /** (Fighting 23 §5) Columns to the rim, and CSS pixels a column, as last asked (a spyglass doubles the reach). */
  let reach: number = CHART.reach;
  let k = PX_A_COLUMN;

  const ask = (): void => {
    const her = src.her();
    const span = (reach * 2 * P) / S;
    src.view.chart?.({ x: her.x, z: her.z, span, px: P * dpr, css: k }, (p) => {
      if (!mg) return p.bitmap.close();
      if (map.width !== p.px) map.width = map.height = p.px;
      mg.transferFromImageBitmap(p.bitmap);
      flipped = p.flipped;
      painted = { x: p.x, z: p.z };
      map.classList.add('lc-helm-chart-on');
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

  const draw = (): void => {
    if (!g) return;
    const her = src.her(), yaw = src.yaw();
    const R = S / 2;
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
    const inside = (sx: number, sy: number, pad: number): boolean => Math.hypot(sx - R, sy - R) <= R - pad;
    for (const m of chartMarks(src.view.chartMarks?.() ?? [], still.lights, her.x, her.z, reach)) {
      const [sx, sy] = at(m.x, m.z);
      if (!inside(sx, sy, 6)) continue;
      const [ax, ay] = anchorOf(m.art);
      g.drawImage(atlas, artAt(m.art), 0, cell, cell, sx - ax * SIZE.art, sy - ay * SIZE.art, SIZE.art, SIZE.art);
    }
    for (const d of [...still.places, ...src.dots()]) {
      const [sx, sy] = at(d.x, d.z);
      if (!inside(sx, sy, 5)) continue;
      if (d.ringed) {
        g.beginPath();
        g.arc(sx, sy, SIZE.ring, 0, Math.PI * 2);
        g.strokeStyle = PAPER;
        g.lineWidth = 3.4;
        g.stroke();
        g.strokeStyle = GOLD;
        g.lineWidth = 1.8;
        g.stroke();
      }
      dot(sx, sy, d.tone === 'gold' ? GOLD : d.tone === 'red' ? RED : INK);
    }
    // Her boat in the middle, pointing her way.
    g.save();
    g.translate(R, R);
    g.rotate((boatTurn(her.heading, yaw) * Math.PI) / 180);
    g.drawImage(atlas, artAt('boat'), 0, cell, cell, -SIZE.boat / 2, -SIZE.boat / 2, SIZE.boat, SIZE.boat);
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
      }
      if (!shown) return;
      if ((lightsIn -= dt) <= 0) {
        lightsIn = 0.3;
        still = src.still();
      }
      const r = src.reach?.() ?? CHART.reach;
      if (r !== reach) {
        // (A spyglass fitted or taken off: painted again at once at the new reach.)
        [reach, k, paintIn] = [r, S / 2 / r, 0];
        painted = null;
        map.classList.remove('lc-helm-chart-on');
      }
      if ((paintIn -= dt) <= 0) {
        paintIn = CHART.every;
        ask();
      }
      draw();
    },
    dispose() {
      el.remove();
    },
  };
}
