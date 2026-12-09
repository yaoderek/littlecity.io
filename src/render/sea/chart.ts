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

/** A compass rose of sixteen points, inked, with a red heart and a lettered north; and its rhumb lines across the sea. */
function compassRose(g: Ctx, cx: number, cy: number, r: number, reach: number): void {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = rgba(PALETTE.ink, 0.16);
  g.lineWidth = Math.max(1, r * 0.006);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.beginPath();
    g.moveTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
    g.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
    g.stroke();
  }
  g.strokeStyle = PALETTE.ink;
  for (const [rr, w] of [[r, 1], [r * 0.82, 0.6]] as const) {
    g.beginPath();
    g.arc(0, 0, rr, 0, Math.PI * 2);
    g.lineWidth = r * 0.012 * w;
    g.stroke();
  }
  g.lineWidth = r * 0.008;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    g.beginPath();
    g.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.stroke();
  }
  const point = (a: number, len: number, w: number, dark: boolean, side: number): void => {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.sin(a) * len, -Math.cos(a) * len);
    g.lineTo(Math.sin(a + (side * Math.PI) / 2) * w, -Math.cos(a + (side * Math.PI) / 2) * w);
    g.closePath();
    g.fillStyle = dark ? PALETTE.ink : PALETTE.paper;
    g.fill();
    g.lineWidth = r * 0.01;
    g.stroke();
  };
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 4 === 0 ? r * 0.98 : i % 2 === 0 ? r * 0.66 : r * 0.42;
    const w = i % 4 === 0 ? r * 0.12 : r * 0.07;
    point(a, len, w, true, 1);
    point(a, len, w, false, -1);
  }
  g.fillStyle = PALETTE.red;
  g.beginPath();
  g.arc(0, 0, r * 0.05, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.ink;
  g.font = `italic 600 ${Math.round(r * 0.24)}px Georgia, 'Times New Roman', serif`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText(t('N'), 0, -r * 1.06);
  g.restore();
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
  /** The names: r, g the near set's ink and halo, b, a the far set's (shaders/sea.ts tNames). */
  readonly names: HTMLCanvasElement | OffscreenCanvas;
  /** Paints the chart and its names. */
  paint(chart: ChartPicture, terrains: ReadonlyMap<RegionId, Terrain>, mask: Float32Array): void;
}

const canvasOf = (size: number): HTMLCanvasElement | OffscreenCanvas =>
  typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });

export function createChartPainter(phone: boolean): ChartPainter {
  const size = chartSize(phone);
  const canvas = canvasOf(size), names = canvasOf(size);
  const g = canvas.getContext('2d') as Ctx;
  const k = size / CHART_COLS;
  /** Chart pixels of a sea position (columns). */
  const px = (sea: number): number => (sea + CHART_MARGIN) * k;

  const paintNames = (chart: ChartPicture, land: Map<RegionId, [number, number][]>): void => {
    // Two sets in two channel pairs of one canvas: each drawn white on black alone, then packed.
    const one = (far: boolean): ImageData => {
      const c = canvasOf(size);
      const h = c.getContext('2d') as Ctx;
      h.fillStyle = '#000';
      h.fillRect(0, 0, size, size);
      h.textAlign = 'center';
      h.textBaseline = 'top';
      const font = Math.round(k * (far ? 15 : 4.6));
      const items: [string, number, number, boolean, number][] = [];
      for (const r of chart.regions) {
        if (!r.inked || !r.name || r.bounty === 'skerry' || (far && !namedFar(r))) continue;
        const gx = r.id % SEA_REGIONS, gz = Math.floor(r.id / SEA_REGIONS);
        const cols = land.get(r.id);
        let maxZ = 30, sx = 24;
        if (cols && cols.length) {
          maxZ = Math.max(...cols.map(([, z]) => z));
          sx = cols.reduce((a, [x]) => a + x, 0) / cols.length;
        }
        // Under the island, free to run over the channel into the next region.
        const rank = r.yours ? 0 : r.bounty !== 'island' ? 1 : 2;
        items.push([t(r.name), px(gx * REGION + sx), px(gz * REGION + maxZ + (far ? 3 : 2.4)), r.yours, rank]);
      }
      // Most important first; a name that would cross one already lettered is left out.
      items.sort((a, b) => a[4] - b[4]);
      const placed: [number, number, number, number][] = [];
      for (let i = 0; i < items.length; i++) {
        const [name, x, y, yours] = items[i]!;
        h.font = `italic ${yours ? 700 : 500} ${font}px Georgia, 'Times New Roman', serif`;
        const w = h.measureText(name).width + font * (yours ? 1.6 : 0.6);
        const box: [number, number, number, number] = [x - w / 2, y - font * 0.2, x + w / 2, y + font * 1.35];
        if (placed.some((p) => p[0] < box[2] && box[0] < p[2] && p[1] < box[3] && box[1] < p[3])) {
          items.splice(i--, 1);
          continue;
        }
        placed.push(box);
      }
      // The halo first (green), then the letters (red), so a name never loses a letter to its neighbour's halo.
      for (const pass of ['halo', 'ink'] as const) {
        for (const [name, x, y, yours] of items) {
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
    const near = one(false), far = one(true);
    const out = new ImageData(size, size);
    for (let i = 0; i < out.data.length; i += 4) {
      out.data[i] = near.data[i]!;
      out.data[i + 1] = Math.max(near.data[i]!, near.data[i + 1]!);
      out.data[i + 2] = far.data[i]!;
      out.data[i + 3] = Math.max(far.data[i]!, far.data[i + 1]!);
    }
    (names.getContext('2d') as Ctx).putImageData(out, 0, 0);
  };

  return {
    canvas,
    names,
    paint(chart, terrains, mask) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, size, size);
      const n = MASK_TEXELS;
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
      g.drawImage(wash, 0, 0, size, size);
      // Cloud along the edge in pencil: scallops on the paper side, where the wash runs out.
      g.strokeStyle = rgba(PALETTE.ink, 0.28);
      g.lineWidth = Math.max(1, k * 0.35);
      const cell = size / n;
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
      // ── the compass rose and its rhumb lines (in the sea, toward a corner)
      const rose: [number, number] = [px(SEA * 0.79), px(SEA * 0.8)];
      compassRose(g, rose[0], rose[1], REGION * k * 1.1, SEA * k * 0.9);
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
      fillDiscs(mixHex(PALETTE.grass, PALETTE.paper, 0.25), 0.62 * k);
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
      serpent(g, px(SEA * 0.22), px(-CHART_MARGIN * 0.42), ss, false);
      serpent(g, px(SEA * 0.7), px(SEA + CHART_MARGIN * 0.62), ss, true);
      // The outermost texels stay bare (the chart is read clamped beyond its edge).
      g.clearRect(0, 0, size, 2);
      g.clearRect(0, size - 2, size, 2);
      g.clearRect(0, 0, 2, size);
      g.clearRect(size - 2, 0, 2, size);
      paintNames(chart, land);
    },
  };
}
