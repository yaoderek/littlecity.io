// The chart (design 8.1, 8.3): what the sheet of paper under the world turns out to be when the
// builder's view draws back past six regions. Painted into canvases covering the whole sea and a
// margin of paper round it (./chart-space.ts) whenever the chart, the inked sea or a coastline
// changes, and laid on the sea's surface by the water's shader (shaders/sea.ts), so the islands stand
// on it as small models.
//
//   the known sea   washed in watercolour blue with a soft, ragged edge that thins out into the paper,
//                   cloud scalloped along it in pencil (`inkedMask`, which is also the mist on the
//                   water in the 3D view); never a straight line or a corner
//   islands         from their real outlines where they really lie: a pale ring of shallows, the coast
//                   in ink, the land washed green with a sandy rim; a skerry is a little rock mark
//   furniture       a compass rose with rhumb lines across the sea, soundings in the channels, the
//                   border ruled round the whole sea and the serpents outside it
//   routes          the player's ships' courses in dotted ink (the ships are marks: ./fleet.ts)
//   names           a layer of their own (`paintNames`), two sets: drawn right back only the player's
//                   islands, the home waters and the special bounties, large; closer, every name
//
// Everything is drawn by hand from seeded noise, so the same sea always gives the same chart.

import { columnIndex, SIZE_X, SIZE_Z } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Terrain } from '@/core/world';
import { HOME, REGION, SEA, SEA_REGIONS, type ChartPicture, type RegionId } from '@/empire/api';
import { t } from '@/i18n';
import { PALETTE } from '@/style/palette';
import { keyX, keyZ } from '@/core/grid';
import type { ShapePlan } from '@/resolve/plan';
import { CHART_COLS, CHART_MARGIN } from './chart-space';

/** Pixels the chart is painted at, a side (desktop, phone), and its names and the mask of the known sea. */
export function chartSize(phone: boolean): number {
  return phone ? 2048 : 3072;
}
/** Texels of the known sea's mask a side: six columns each. */
export const MASK_TEXELS = Math.round(CHART_COLS / 6);

type Ctx = CanvasRenderingContext2D;

const rgba = (hex: string, a: number): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const mixHex = (a: string, b: string, t: number): string => {
  const p = (h: string): number[] => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return `rgb(${[0, 1, 2].map((i) => Math.round(x[i]! + (y[i]! - x[i]!) * t)).join(',')})`;
};

/** Smooth value noise over the sea, seeded, 0 to 1 (`f` cycles per column). */
function noise(seed: number, x: number, y: number, f: number): number {
  const px = x * f, py = y * f;
  const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy;
  const s = (v: number): number => v * v * (3 - 2 * v);
  const h = (a: number, b: number): number => rand(seed, a, b);
  const top = h(ix, iy) + (h(ix + 1, iy) - h(ix, iy)) * s(fx);
  const bot = h(ix, iy + 1) + (h(ix + 1, iy + 1) - h(ix, iy + 1)) * s(fx);
  return top + (bot - top) * s(fy);
}

/** Columns over which the mist on the water thickens from the edge of the known sea to the paper. */
export const MIST_DEPTH = 40;

/**
 * The mist on the water in the 3D view, MASK_TEXELS a side over the chart: 1 over every inked region
 * (exactly: nothing of an island the player knows is ever under mist, half drawn), falling to 0 outside
 * them over about MIST_DEPTH columns, how far wandering a little so it is no square. The regions not
 * inked are not drawn at all; this is the one soft, still gradient that stands for them.
 */
export function mistField(inked: (id: RegionId) => boolean, seed = 0x5ea): Float32Array {
  const n = MASK_TEXELS, cols = CHART_COLS / n;
  const squares: [number, number][] = [];
  for (let gz = 0; gz < SEA_REGIONS; gz++) for (let gx = 0; gx < SEA_REGIONS; gx++) if (inked(gx + gz * SEA_REGIONS)) squares.push([gx * REGION, gz * REGION]);
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const sx = (i + 0.5) * cols - CHART_MARGIN, sz = (j + 0.5) * cols - CHART_MARGIN;
      let d = Infinity;
      for (const [x0, z0] of squares) {
        const dx = Math.max(x0 - sx, 0, sx - (x0 + REGION)), dz = Math.max(z0 - sz, 0, sz - (z0 + REGION));
        d = Math.min(d, Math.hypot(dx, dz));
      }
      // (A texel's middle is half a texel in from what it stands for: the edge itself is known.)
      d = Math.max(0, d - cols * 0.75);
      const reach = MIST_DEPTH * (0.75 + 0.5 * noise(seed, sx, sz, 1 / 70));
      const e = Math.min(1, d / reach);
      out[j * n + i] = 1 - e * e * (3 - 2 * e);
    }
  }
  return out;
}

/**
 * The known sea, soft: 1 over inked regions, 0 over the rest, with an edge that wanders a region's
 * width in and out (two octaves of noise against a blurred square-by-square map), MASK_TEXELS a side
 * over the chart (sea and margin). The water's mist and the chart's wash both read it.
 */
export function inkedMask(inked: (id: RegionId) => boolean, seed = 0x5ea): Float32Array {
  const n = MASK_TEXELS, cols = CHART_COLS / n;
  const raw = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const sx = (i + 0.5) * cols - CHART_MARGIN, sz = (j + 0.5) * cols - CHART_MARGIN;
      const gx = Math.floor(sx / REGION), gz = Math.floor(sz / REGION);
      raw[j * n + i] = gx >= 0 && gz >= 0 && gx < SEA_REGIONS && gz < SEA_REGIONS && inked(gx + gz * SEA_REGIONS) ? 1 : 0;
    }
  }
  // Blurred (a box three times over: about a region wide), so no corner survives.
  const r = Math.round(REGION / cols / 2);
  let a: Float32Array<ArrayBuffer> = raw, b: Float32Array<ArrayBuffer> = new Float32Array(n * n);
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 0; j < n; j++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[j * n + Math.min(n - 1, Math.max(0, i))]!;
      for (let i = 0; i < n; i++) {
        b[j * n + i] = acc / (2 * r + 1);
        acc += a[j * n + Math.min(n - 1, i + r + 1)]! - a[j * n + Math.max(0, i - r)]!;
      }
    }
    [a, b] = [b, a];
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = -r; j <= r; j++) acc += a[Math.min(n - 1, Math.max(0, j)) * n + i]!;
      for (let j = 0; j < n; j++) {
        b[j * n + i] = acc / (2 * r + 1);
        acc += a[Math.min(n - 1, j + r + 1) * n + i]! - a[Math.max(0, j - r) * n + i]!;
      }
    }
    [a, b] = [b, a];
  }
  // A ragged threshold: the edge pushed in and out by noise, then softened over a few columns.
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = i * cols, y = j * cols;
      const wander = (noise(seed, x, y, 1 / 40) - 0.5) * 0.5 + (noise(seed + 1, x, y, 1 / 11) - 0.5) * 0.22;
      const v = a[j * n + i]! + wander;
      const e = Math.min(1, Math.max(0, (v - 0.42) / 0.16));
      out[j * n + i] = e * e * (3 - 2 * e);
    }
  }
  return out;
}

const PARCH = '#eadcbc';

/** A hill as old charts draw one: a rounded hump in ink, its side away from the light hatched. */
function hill(g: Ctx, x: number, y: number, s: number): void {
  g.save();
  g.strokeStyle = rgba(PALETTE.ink, 0.75);
  g.lineWidth = Math.max(0.8, s * 0.18);
  g.beginPath();
  g.moveTo(x - s * 1.3, y + s * 0.5);
  g.quadraticCurveTo(x - s * 0.2, y - s * 1.4, x + s * 1.3, y + s * 0.5);
  g.stroke();
  g.lineWidth = Math.max(0.6, s * 0.1);
  for (let i = 0; i < 3; i++) {
    const t = 0.2 + i * 0.22;
    g.beginPath();
    g.moveTo(x + s * (t * 1.2), y - s * (0.75 - t * 0.9));
    g.lineTo(x + s * (t * 1.2 + 0.15), y + s * 0.35);
    g.stroke();
  }
  g.restore();
}

/** A tree as a chart's little sign: a round crown on a stem. */
function tree(g: Ctx, x: number, y: number, s: number): void {
  g.strokeStyle = rgba(PALETTE.ink, 0.8);
  g.lineWidth = Math.max(0.6, s * 0.12);
  g.beginPath();
  g.moveTo(x, y + s * 0.1);
  g.lineTo(x, y + s * 0.75);
  g.stroke();
  g.fillStyle = '#7f9e62';
  g.beginPath();
  g.arc(x, y - s * 0.25, s * 0.55, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

/** A building as a chart's sign: a little house with a red roof; a tower tall; more storeys, larger. */
function roof(g: Ctx, x: number, y: number, s: number, kind: string, cells: number): void {
  const big = Math.min(1.6, 0.8 + cells * 0.08);
  const w = s * 0.8 * big, h = kind === 'tower' || kind === 'lighthouse' || kind === 'windmill' ? s * 1.5 * big : s * 0.6 * big;
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = Math.max(0.6, s * 0.12);
  g.fillStyle = kind === 'marble' ? '#f2eee4' : '#f4ead2';
  g.fillRect(x - w / 2, y - h, w, h);
  g.strokeRect(x - w / 2, y - h, w, h);
  g.fillStyle = kind === 'lighthouse' ? PALETTE.red : '#b8563f';
  g.beginPath();
  g.moveTo(x - w * 0.65, y - h);
  g.lineTo(x, y - h - w * 0.6);
  g.lineTo(x + w * 0.65, y - h);
  g.closePath();
  g.fill();
  g.stroke();
}

/** A sea serpent in ink: humps breaking the water, a crested head, a curling tail (about 230 × 70 at s = 1). */
function serpent(g: Ctx, cx: number, cy: number, s: number, flip: boolean): void {
  g.save();
  g.translate(cx, cy);
  g.scale(flip ? -s : s, s);
  g.lineWidth = 2.2;
  g.lineJoin = 'round';
  g.strokeStyle = PALETTE.ink;
  g.fillStyle = 'rgba(127,174,143,0.85)';
  for (const x of [-60, -15, 30]) {
    g.beginPath();
    g.moveTo(x - 18, 0);
    g.bezierCurveTo(x - 16, -34, x + 16, -34, x + 18, 0);
    g.lineTo(x + 10, 0);
    g.bezierCurveTo(x + 8, -20, x - 8, -20, x - 10, 0);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.moveTo(58, 0);
  g.bezierCurveTo(60, -40, 76, -62, 96, -58);
  g.bezierCurveTo(112, -55, 118, -46, 108, -42);
  g.bezierCurveTo(96, -40, 84, -40, 78, -30);
  g.bezierCurveTo(72, -18, 70, -8, 70, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = PALETTE.ink;
  g.beginPath();
  g.arc(96, -52, 2.2, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    g.moveTo(80 - i * 5, -52 + i * 9);
    g.lineTo(72 - i * 6, -60 + i * 9);
  }
  g.stroke();
  g.beginPath();
  g.moveTo(-80, 0);
  g.bezierCurveTo(-92, -22, -110, -18, -104, -6);
  g.stroke();
  g.lineWidth = 1.4;
  for (const x of [-98, -40, 5, 50, 90]) {
    g.beginPath();
    g.moveTo(x - 10, 6);
    g.quadraticCurveTo(x, 1, x + 10, 6);
    g.stroke();
  }
  g.restore();
}

/** A seeded outline for a region whose ground the view has never been given: a blob or two, off the middle. */
function blobColumns(seed: number): [number, number][] {
  const out: [number, number][] = [];
  const lobes = 1 + Math.floor(rand(seed, 'lobes') * 3);
  const cx0 = 12 + rand(seed, 'cx') * 24, cz0 = 12 + rand(seed, 'cz') * 24;
  const size = 0.4 + rand(seed, 'size') * 0.8;
  const centres = Array.from({ length: lobes }, (_, i) => [cx0 + (rand(seed, 'x', i) - 0.5) * 12, cz0 + (rand(seed, 'z', i) - 0.5) * 12, (3 + rand(seed, 'r', i) * 6) * size] as const);
  for (let z = 4; z < SIZE_Z - 4; z++) for (let x = 4; x < SIZE_X - 4; x++) if (centres.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < r * r)) out.push([x, z]);
  return out;
}

/** The land columns of a region, from its terrain, or a seeded blob. */
function landOf(terrain: Terrain | undefined, seed: number): [number, number][] {
  if (!terrain) return blobColumns(seed);
  const out: [number, number][] = [];
  for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) if (terrain.height[columnIndex(x, z)]! > 0) out.push([x, z]);
  return out;
}

/** Which names the chart shows drawn right back: the player's islands, the home waters, the special bounties. */
export function namedFar(r: ChartPicture['regions'][number]): boolean {
  const ring = Math.max(Math.abs((r.id % SEA_REGIONS) - (HOME % SEA_REGIONS)), Math.abs(Math.floor(r.id / SEA_REGIONS) - Math.floor(HOME / SEA_REGIONS)));
  return r.yours || ring <= 2 || (r.bounty !== 'island' && r.bounty !== 'skerry');
}

export interface ChartPainter {
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  /** The names, every one (red the letters, green their halo); and the chief ones, large, for the map drawn right back. */
  readonly names: HTMLCanvasElement | OffscreenCanvas;
  readonly namesFar: HTMLCanvasElement | OffscreenCanvas;
  /** Paints the chart and its names; `plans` the regions' towns where they are known (their signs grow with them). */
  paint(chart: ChartPicture, terrains: ReadonlyMap<RegionId, Terrain>, mask: Float32Array, plans?: ReadonlyMap<RegionId, ShapePlan>): void;
}

const canvasOf = (size: number): HTMLCanvasElement | OffscreenCanvas =>
  typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });

/** A window of the sea a chart layer covers: its corner (sea columns) and how many columns it spans. */
export interface ChartWindow {
  x0: number;
  z0: number;
  span: number;
}

/** The chart, whole, and a sharper layer over the sea round the focus (the flat map close in). */
export function createChartPainter(phone: boolean): ChartPainter & { readonly local: ChartLayer; paintLocal(w: ChartWindow): void } {
  const whole = chartLayer(chartSize(phone), null);
  const local = chartLayer(phone ? 1536 : 2048, { x0: 0, z0: 0, span: REGION * 7 });
  let last: Parameters<ChartPainter['paint']> | null = null;
  return {
    canvas: whole.canvas,
    names: whole.names,
    namesFar: whole.namesFar,
    local,
    paint(...args) {
      last = args;
      whole.paint(...args);
      local.paint(...args);
    },
    paintLocal(w) {
      local.window = w;
      if (last) local.paint(...last);
    },
  };
}

export interface ChartLayer extends ChartPainter {
  /** The window it covers (null: the whole chart, its margin and all). */
  window: ChartWindow | null;
}

function chartLayer(size: number, start: ChartWindow | null): ChartLayer {
  const canvas = canvasOf(size), names = canvasOf(size), namesFar = canvasOf(size);
  const g = canvas.getContext('2d') as Ctx;
  let window: ChartWindow | null = start;
  // The layer is drawn as if its canvas were the whole chart at its own resolution (V a side), moved so the
  // window lies on the canvas: every mark keeps its size in columns, whatever the layer.
  let V = size, k = size / CHART_COLS;
  /** Chart pixels of a sea position (columns). */
  const px = (sea: number): number => (sea + CHART_MARGIN) * k;
  const place = (c: Ctx): void => {
    V = window ? (size * CHART_COLS) / window.span : size;
    k = V / CHART_COLS;
    c.setTransform(1, 0, 0, 1, window ? -px(window.x0) : 0, window ? -px(window.z0) : 0);
  };

  const paintNames = (chart: ChartPicture, land: Map<RegionId, [number, number][]>): void => {
    // Two sets in two channel pairs of one canvas: each drawn white on black alone, then packed.
    const one = (far: boolean): ImageData => {
      const c = canvasOf(size);
      const h = c.getContext('2d') as Ctx;
      h.fillStyle = '#000';
      h.fillRect(0, 0, size, size);
      place(h);
      h.textAlign = 'center';
      h.textBaseline = 'top';
      const font = Math.round(k * (far ? 12 : 4.6));
      // [name, x, y under the island, yours, rank, y over the island, the island's left and right edges and middle (pixels)]
      const items: [string, number, number, boolean, number, number, number, number, number][] = [];
      // Every inked island's land, a box each (pixels): a name is never written across an island.
      const lands: [number, number, number, number][] = [];
      for (const r of chart.regions) {
        const cols = land.get(r.id);
        if (!r.inked || !cols || !cols.length) continue;
        const gx = r.id % SEA_REGIONS, gz = Math.floor(r.id / SEA_REGIONS);
        let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
        for (const [x, z] of cols) {
          x0 = Math.min(x0, x);
          z0 = Math.min(z0, z);
          x1 = Math.max(x1, x + 1);
          z1 = Math.max(z1, z + 1);
        }
        lands.push([px(gx * REGION + x0), px(gz * REGION + z0), px(gx * REGION + x1), px(gz * REGION + z1)]);
      }
      for (const r of chart.regions) {
        if (!r.inked || !r.name || r.bounty === 'skerry' || (far && !namedFar(r))) continue;
        const gx = r.id % SEA_REGIONS, gz = Math.floor(r.id / SEA_REGIONS);
        const cols = land.get(r.id);
        let maxZ = 30, minZ = 18, sx = 24, minX = 18, maxX = 30;
        if (cols && cols.length) {
          maxZ = Math.max(...cols.map(([, z]) => z));
          minZ = Math.min(...cols.map(([, z]) => z));
          minX = Math.min(...cols.map(([x]) => x));
          maxX = Math.max(...cols.map(([x]) => x));
          sx = cols.reduce((a, [x]) => a + x, 0) / cols.length;
        }
        // Under the island (or, where that would cross land or another name, over it).
        const rank = r.yours ? 0 : r.bounty !== 'island' ? 1 : 2;
        items.push([t(r.name), px(gx * REGION + sx), px(gz * REGION + maxZ + (far ? 3 : 2.4)), r.yours, rank, px(gz * REGION + minZ - (far ? 2 : 1.6)), px(gx * REGION + minX - 1.5), px(gx * REGION + maxX + 2.5), px(gz * REGION + (minZ + maxZ) / 2)]);
      }
      // Most important first. A name never runs wider than about an island and a half (a long one, German on a
      // phone, is set smaller), never crosses an island or a name already lettered: under its island, else over
      // it, else left out. (They lay across the islands below them and ran off a phone's screen.)
      items.sort((a, b) => a[4] - b[4]);
      const placed: [number, number, number, number][] = [];
      const sizes: number[] = [];
      const widest = REGION * (far ? 1.35 : 0.9) * k;
      const hits = (b: [number, number, number, number], list: [number, number, number, number][]): boolean => list.some((p) => p[0] < b[2] && b[0] < p[2] && p[1] < b[3] && b[1] < p[3]);
      for (let i = 0; i < items.length; i++) {
        const [name, x, under, yours, , over, left, right, mid] = items[i]!;
        h.font = `italic ${yours ? 700 : 500} ${font}px Georgia, 'Times New Roman', serif`;
        const full = h.measureText(name).width + font * (yours ? 1.6 : 0.6);
        const f = full > widest ? Math.max(Math.round(font * 0.6), Math.floor((font * widest) / full)) : font;
        const w = (full * f) / font;
        let chosen: [number, number, number, number] | null = null;
        // Under, over, then beside it to the right (not the left: there, at the known sea's west edge, it ran
        // off the screen of a phone drawn right back).
        void left;
        for (const [cx, y] of [[x, under], [x, over - f * 1.35], [right + w / 2, mid - f * 0.6]] as const) {
          const box: [number, number, number, number] = [cx - w / 2, y - f * 0.2, cx + w / 2, y + f * 1.35];
          if (hits(box, placed) || hits(box, lands)) continue;
          chosen = box;
          items[i]![1] = cx;
          items[i]![2] = y;
          break;
        }
        // An island of yours always has its name, under it as ever, whatever it crosses.
        if (!chosen && yours) chosen = [x - w / 2, under - f * 0.2, x + w / 2, under + f * 1.35];
        if (!chosen) {
          items.splice(i--, 1);
          continue;
        }
        placed.push(chosen);
        sizes.push(f);
      }
      // The halo first (green), then the letters (red), so a name never loses a letter to its neighbour's halo.
      for (const pass of ['halo', 'ink'] as const) {
        for (let i = 0; i < items.length; i++) {
          const [name, x, y, yours] = items[i]!;
          const font = sizes[i]!;
          h.font = `italic ${yours ? 700 : 500} ${font}px Georgia, 'Times New Roman', serif`;
          if (pass === 'halo') {
            h.lineWidth = font * 0.32;
            h.strokeStyle = 'rgb(0,255,0)';
            h.lineJoin = 'round';
            h.strokeText(name, x, y);
            continue;
          }
          h.fillStyle = 'rgb(255,0,0)';
          h.fillText(name, x, y);
          if (yours) {
            const w = h.measureText(name).width;
            h.fillRect(x - w / 2, y + font * 1.08, w, Math.max(1.5, font * 0.07));
            // A little flag before the name.
            const fx = x - w / 2 - font * 0.75, fy = y + font * 1.0;
            h.fillRect(fx, fy - font * 1.05, Math.max(1, font * 0.06), font * 1.05);
            h.beginPath();
            h.moveTo(fx, fy - font * 1.05);
            h.lineTo(fx + font * 0.55, fy - font * 0.86);
            h.lineTo(fx, fy - font * 0.67);
            h.fill();
          }
        }
      }
      return h.getImageData(0, 0, size, size);
    };
    // Two canvases, each opaque (red the letters, green their halo): a canvas keeps its colours premultiplied,
    // so packing the far set into the alpha channel lost the near set wherever the far one was empty.
    for (const [far, into] of [[false, names], [true, namesFar]] as const) {
      const got = one(far);
      for (let i = 0; i < got.data.length; i += 4) {
        got.data[i + 1] = Math.max(got.data[i]!, got.data[i + 1]!);
        got.data[i + 2] = 0;
        got.data[i + 3] = 255;
      }
      (into.getContext('2d') as Ctx).putImageData(got, 0, 0);
    }
  };

  return {
    canvas,
    names,
    namesFar,
    get window() {
      return window;
    },
    set window(w) {
      window = w;
    },
    paint(chart, terrains, mask, plans) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, size, size);
      place(g);
      const n = MASK_TEXELS;
      const cell0 = V / n;
      // ── parchment: an even tone, mottled with old stains, darker toward its edges
      g.fillStyle = PARCH;
      g.fillRect(0, 0, V, V);
      for (let i = 0; i < 60; i++) {
        const x = rand(1, i, 'stx') * V, y = rand(1, i, 'sty') * V, r = (0.03 + rand(1, i, 'str') * 0.12) * V;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, `rgba(150,120,70,${0.04 + rand(1, i, 'sta') * 0.05})`);
        grad.addColorStop(1, 'rgba(150,120,70,0)');
        g.fillStyle = grad;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      {
        const grad = g.createRadialGradient(V / 2, V / 2, V * 0.42, V / 2, V / 2, V * 0.72);
        grad.addColorStop(0, 'rgba(120,90,50,0)');
        grad.addColorStop(1, 'rgba(120,90,50,0.22)');
        g.fillStyle = grad;
        g.fillRect(0, 0, V, V);
      }
      // ── the unknown: parchment under pencilled cloud
      for (let y = 2; y < n - 2; y += 3) {
        for (let x = 2; x < n - 2; x += 3) {
          if ((mask[y * n + x] ?? 0) > 0.15 || rand(x, y, 'cloud') < 0.78) continue;
          const cx = (x + rand(x, y, 'cx')) * cell0, cy = (y + rand(x, y, 'cy')) * cell0;
          const puffs = 3 + Math.floor(rand(x, y, 'np') * 3);
          g.fillStyle = 'rgba(255,252,244,0.5)';
          g.strokeStyle = rgba(PALETTE.ink, 0.16);
          g.lineWidth = Math.max(1, k * 0.3);
          for (let j = 0; j < puffs; j++) {
            const px2 = cx + (j - puffs / 2) * cell0 * 0.9, py2 = cy - Math.sin((j / Math.max(1, puffs - 1)) * Math.PI) * cell0 * 0.7;
            const r = cell0 * (0.7 + rand(x, y, j, 'pr') * 0.6);
            g.beginPath();
            g.arc(px2, py2, r, Math.PI * 0.95, Math.PI * 2.05);
            g.fill();
            g.stroke();
          }
          g.beginPath();
          g.moveTo(cx - (puffs / 2 + 0.6) * cell0 * 0.9, cy + cell0 * 0.2);
          g.lineTo(cx + (puffs / 2 - 0.4) * cell0 * 0.9, cy + cell0 * 0.2);
          g.stroke();
        }
      }
      // ── the known sea: the mask, as a wash of watercolour, deeper away from its edge
      const wash = canvasOf(n);
      const wg = wash.getContext('2d') as Ctx;
      const img = wg.createImageData(n, n);
      const sea = [0xa7, 0xd1, 0xf0], deep = [0x8f, 0xc0, 0xea];
      for (let i = 0; i < n * n; i++) {
        const m = mask[i]!, x = i % n, y = Math.floor(i / n);
        const d = Math.min(1, m * m * (0.6 + 0.4 * noise(77, x, y, 1 / 9)));
        for (let c = 0; c < 3; c++) img.data[i * 4 + c] = Math.round(sea[c]! + (deep[c]! - sea[c]!) * d * 0.7);
        img.data[i * 4 + 3] = Math.round(255 * m * (0.78 + 0.22 * noise(91, x, y, 1 / 5)));
      }
      wg.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(wash, 0, 0, V, V);
      // Cloud along the edge in pencil: scallops on the paper side, where the wash runs out.
      g.strokeStyle = rgba(PALETTE.ink, 0.28);
      g.lineWidth = Math.max(1, k * 0.35);
      const cell = V / n;
      for (let y = 1; y < n - 1; y++) {
        for (let x = 1; x < n - 1; x++) {
          const m = mask[y * n + x]!;
          if (m < 0.12 || m > 0.42 || rand(5, x, y) < 0.55) continue;
          const gx = mask[y * n + x + 1]! - mask[y * n + x - 1]!, gy = mask[(y + 1) * n + x]! - mask[(y - 1) * n + x]!;
          const len = Math.hypot(gx, gy);
          if (len < 0.05) continue;
          const ox = -gx / len, oy = -gy / len;
          const r = cell * (0.9 + rand(6, x, y) * 1.1);
          const cx = (x + 0.5) * cell + ox * cell * 0.8, cy = (y + 0.5) * cell + oy * cell * 0.8;
          const a = Math.atan2(oy, ox);
          g.beginPath();
          g.arc(cx, cy, r, a - 1.2, a + 1.2);
          g.stroke();
        }
      }
      // (The compass rose and its rhumb lines are drawn on the page, clear of the interface: ./rose.ts.)
      // ── islands: shallows, coast in ink, land washed green on a sandy rim; skerries as rock marks
      const land = new Map<RegionId, [number, number][]>();
      for (const r of chart.regions) if (r.inked) land.set(r.id, r.bounty === 'skerry' ? [] : landOf(terrains.get(r.id), r.id * 7919 + 17));
      const fillDiscs = (style: string, rr: number): void => {
        g.fillStyle = style;
        for (const [id, cols] of land) {
          if (cols.length === 0) continue;
          const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
          g.beginPath();
          for (const [x, z] of cols) {
            const cx = px(gx * REGION + x + 0.5), cy = px(gz * REGION + z + 0.5);
            g.moveTo(cx + rr, cy);
            g.arc(cx, cy, rr, 0, Math.PI * 2);
          }
          g.fill();
        }
      };
      fillDiscs(rgba(PALETTE.shallow, 0.85), 3.0 * k);
      fillDiscs(rgba(PALETTE.foam, 0.7), 1.9 * k);
      fillDiscs(PALETTE.ink, 1.2 * k);
      fillDiscs(mixHex(PALETTE.sand, PALETTE.paper, 0.2), 0.98 * k);
      fillDiscs(mixHex(PALETTE.grass, PARCH, 0.35), 0.62 * k);
      // ── signs on the land: hills where the ground stands high, woods where trees stand, a town's roofs
      for (const [id, cols] of land) {
        if (cols.length === 0) continue;
        const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
        const at = (x: number, z: number): [number, number] => [px(gx * REGION + x + 0.5), px(gz * REGION + z + 0.5)];
        const ter = terrains.get(id);
        if (ter) {
          for (const [x, z] of cols) {
            const h = ter.height[columnIndex(x, z)]!;
            if (h < 3 || (x + z * 3) % 4 !== 0) continue;
            let top = true;
            for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if ((ter.height[columnIndex(Math.min(47, Math.max(0, x + dx!)), Math.min(47, Math.max(0, z + dz!)))] ?? 0) > h) top = false;
            if (!top) continue;
            hill(g, ...at(x, z), k * (1.1 + Math.min(1.2, (h - 3) * 0.2)));
          }
        }
        const plan = plans?.get(id);
        if (!plan) {
          if (chart.regions.find((r) => r.id === id)?.bounty === 'forest') for (let i = 0; i < cols.length; i += 9) tree(g, ...at(cols[i]![0], cols[i]![1]), k);
          continue;
        }
        let trees = 0, roofs = 0;
        for (const st of plan.structures.values()) {
          const c = st.cells[0];
          if (c === undefined) continue;
          const [x, y] = at(keyX(c), keyZ(c));
          if (st.kind === 'tree') {
            if (trees++ % 2 === 0 && trees < 300) tree(g, x, y, k);
          } else if (st.kind === 'house' || st.kind === 'tower' || st.kind === 'lighthouse' || st.kind === 'windmill' || st.kind === 'marble' || st.kind === 'stall') {
            if (roofs++ < 90) roof(g, x, y, k, st.kind, st.cells.length);
          }
        }
      }
      for (const r of chart.regions) {
        if (!r.inked || r.bounty !== 'skerry') continue;
        const gx = r.id % SEA_REGIONS, gz = Math.floor(r.id / SEA_REGIONS);
        const ter = terrains.get(r.id);
        const rock = ter ? landOf(ter, 0) : [[12 + Math.floor(rand(r.id, 'kx') * 24), 12 + Math.floor(rand(r.id, 'kz') * 24)] as [number, number]];
        if (rock.length === 0) continue;
        const cx = px(gx * REGION + rock.reduce((a, [x]) => a + x, 0) / rock.length + 0.5), cy = px(gz * REGION + rock.reduce((a, [, z]) => a + z, 0) / rock.length + 0.5);
        // A rock: a little cross with dots in its angles, as charts mark one awash.
        const s = k * 1.4;
        g.strokeStyle = PALETTE.ink;
        g.lineWidth = Math.max(1, k * 0.3);
        g.beginPath();
        g.moveTo(cx - s, cy);
        g.lineTo(cx + s, cy);
        g.moveTo(cx, cy - s);
        g.lineTo(cx, cy + s);
        g.stroke();
        g.fillStyle = PALETTE.ink;
        for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          g.beginPath();
          g.arc(cx + dx! * s * 0.55, cy + dy! * s * 0.55, Math.max(0.8, k * 0.22), 0, Math.PI * 2);
          g.fill();
        }
      }
      // ── soundings: tiny depths in the channels of the known sea, away from any coast
      g.fillStyle = rgba(PALETTE.ink, 0.6);
      g.font = `italic ${Math.max(6, Math.round(k * 2))}px Georgia, 'Times New Roman', serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let gz = 0; gz <= SEA_REGIONS; gz++) {
        for (let gx = 0; gx <= SEA_REGIONS; gx++) {
          for (let s = 0; s < 2; s++) {
            if (rand(gx, gz, s, 'sound') < 0.45) continue;
            const along = 8 + rand(gx, gz, s, 'at') * 32;
            const sx = s === 0 ? gx * REGION + (rand(gx, gz, 'o') - 0.5) * 2 : gx * REGION + along;
            const sz = s === 0 ? gz * REGION + along : gz * REGION + (rand(gx, gz, 'p') - 0.5) * 2;
            const mi = Math.round(((sz + CHART_MARGIN) / CHART_COLS) * n) * n + Math.round(((sx + CHART_MARGIN) / CHART_COLS) * n);
            if ((mask[mi] ?? 0) < 0.8) continue;
            g.fillText(String(6 + Math.floor(rand(gx, gz, s, 'depth') * 34)), px(sx), px(sz));
          }
        }
      }
      // ── routes: dotted ink along the player's ships' courses
      g.save();
      g.strokeStyle = rgba(PALETTE.ink, 0.8);
      g.lineWidth = Math.max(1.5, k * 0.45);
      g.setLineDash([k * 1.6, k * 1.6]);
      g.lineCap = 'round';
      for (const route of chart.routes) {
        g.beginPath();
        route.forEach(([x, z], i) => {
          const p = [px(x - chart.origin[0]), px(z - chart.origin[1])] as const;
          if (i === 0) g.moveTo(p[0], p[1]);
          else g.lineTo(p[0], p[1]);
        });
        g.stroke();
      }
      g.restore();
      // ── the border round the whole sea, and the serpents outside it
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = Math.max(2, k * 0.7);
      g.strokeRect(px(-4), px(-4), SEA * k + 8 * k, SEA * k + 8 * k);
      g.lineWidth = Math.max(1, k * 0.25);
      g.strokeRect(px(-8), px(-8), SEA * k + 16 * k, SEA * k + 16 * k);
      const ss = (CHART_MARGIN * k) / 150;
      // Sea monsters out in the unknown, as far from the known sea as the chart goes.
      {
        const far: [number, number][] = [];
        for (let y = 4; y < n - 4; y += 6) for (let x = 4; x < n - 4; x += 6) if ((mask[y * n + x] ?? 1) < 0.02 && x * cell0 > k * CHART_MARGIN && y * cell0 > k * CHART_MARGIN && x * cell0 < V - k * CHART_MARGIN && y * cell0 < V - k * CHART_MARGIN) far.push([x, y]);
        const picks = far.filter((_, i) => rand(i, 'beast') < 0.04).slice(0, 4);
        picks.forEach(([x, y], i) => serpent(g, x * cell0, y * cell0, (CHART_MARGIN * k) / 260, i % 2 === 1));
      }
      // Halfway down the sides, away from the corners where the interface sits.
      g.save();
      g.translate(px(-CHART_MARGIN * 0.5), px(SEA * 0.42));
      g.rotate(-Math.PI / 2);
      serpent(g, 0, 0, ss, false);
      g.restore();
      g.save();
      g.translate(px(SEA + CHART_MARGIN * 0.5), px(SEA * 0.6));
      g.rotate(Math.PI / 2);
      serpent(g, 0, 0, ss, true);
      g.restore();
      // The outermost texels stay bare (the chart is read clamped beyond its edge).
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (!window) {
        g.clearRect(0, 0, size, 2);
        g.clearRect(0, size - 2, size, 2);
        g.clearRect(0, 0, 2, size);
        g.clearRect(size - 2, 0, 2, size);
      }
      paintNames(chart, land);
    },
  };
}
