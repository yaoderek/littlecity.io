// The chart (design 8.1, 8.3): what the sheet of paper under the world turns out to be when the
// builder's view draws back past six regions. Painted once into a canvas the size of the whole sea
// (1 200 columns a side) whenever the chart or a coastline changes, and laid on the sea's surface by
// the water's shader (shaders/sea.ts, tChart), so the islands stand on it as small models.
//
//   inked sea      washed in watercolour blue, deeper toward the open sea, with the coast drawn in ink,
//                  a pale ring of shallows and a contour line offshore
//   islands        the land left as paper, their names lettered in italic beneath (the player's own
//                  underlined, with a little flag)
//   bare paper     everything not inked: a compass rose, a sea serpent or two, a neat border
//   routes         the player's ships' courses in dotted ink (the ships are marks: ./fleet.ts)

import { columnIndex, SIZE_X, SIZE_Z } from '@/core/grid';
import type { Terrain } from '@/core/world';
import { REGION, SEA, SEA_REGIONS, type ChartPicture, type RegionId } from '@/empire/api';
import { t } from '@/i18n';
import { rand } from '@/core/rand';
import { PALETTE } from '@/style/palette';

/** Pixels the chart is painted at, a side: sharp at the chart's own zoom on a desktop, lighter on a phone. */
export function chartSize(phone: boolean): number {
  return phone ? 2048 : 4096;
}

const rgba = (hex: string, a: number): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** A seeded island outline for a region whose ground the view has never been given (a blob of lobes). */
function blobColumns(seed: number): [number, number][] {
  const out: [number, number][] = [];
  const lobes = 3 + Math.floor(rand(seed, 'lobes') * 3);
  const centres = Array.from({ length: lobes }, (_, i) => [16 + rand(seed, 'x', i) * 16, 16 + rand(seed, 'z', i) * 16, 5 + rand(seed, 'r', i) * 7] as const);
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

/** A compass rose of eight points, inked, with a fleur-de-lis north. */
function compassRose(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = r * 0.012;
  for (const [rr, w] of [[r, 1], [r * 0.82, 0.6]] as const) {
    g.beginPath();
    g.arc(0, 0, rr, 0, Math.PI * 2);
    g.lineWidth = r * 0.012 * w;
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.beginPath();
    g.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.stroke();
  }
  const point = (a: number, len: number, w: number, dark: boolean, side: number): void => {
    const tip = [Math.sin(a) * len, -Math.cos(a) * len];
    const flank = [Math.sin(a + side * Math.PI / 2) * w, -Math.cos(a + side * Math.PI / 2) * w];
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(tip[0]!, tip[1]!);
    g.lineTo(flank[0]!, flank[1]!);
    g.closePath();
    g.fillStyle = dark ? PALETTE.ink : PALETTE.paper;
    g.fill();
    g.stroke();
  };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? r * 0.95 : r * 0.6;
    const w = i % 2 === 0 ? r * 0.13 : r * 0.09;
    point(a, len, w, true, 1);
    point(a, len, w, false, -1);
  }
  g.fillStyle = PALETTE.red;
  g.beginPath();
  g.arc(0, 0, r * 0.05, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.ink;
  g.font = `italic 600 ${Math.round(r * 0.26)}px Georgia, 'Times New Roman', serif`;
  g.textAlign = 'center';
  g.fillText(t('N'), 0, -r * 1.08);
  g.restore();
}

/** A sea serpent in ink: humps breaking the water, a crested head, a curling tail. */
function serpent(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, flip: boolean): void {
  g.save();
  g.translate(cx, cy);
  g.scale(flip ? -s : s, s);
  g.lineWidth = 2.2;
  g.strokeStyle = PALETTE.ink;
  g.fillStyle = rgba('#7fae8f', 0.85);
  // three humps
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
  // the neck and head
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
  // the crest
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    g.moveTo(80 - i * 5, -52 + i * 9);
    g.lineTo(72 - i * 6, -60 + i * 9);
  }
  g.stroke();
  // the tail
  g.beginPath();
  g.moveTo(-80, 0);
  g.bezierCurveTo(-92, -22, -110, -18, -104, -6);
  g.stroke();
  // the water round it: little arcs
  g.lineWidth = 1.4;
  for (const x of [-98, -40, 5, 50, 90]) {
    g.beginPath();
    g.moveTo(x - 10, 6);
    g.quadraticCurveTo(x, 1, x + 10, 6);
    g.stroke();
  }
  g.restore();
}

export interface ChartPainter {
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  /** Paints the chart; `terrains` are the grounds of the regions the view knows. True if painted. */
  paint(chart: ChartPicture, terrains: ReadonlyMap<RegionId, Terrain>, inked: ReadonlySet<RegionId> | null): void;
}

export function createChartPainter(phone: boolean): ChartPainter {
  const size = chartSize(phone);
  const canvas: HTMLCanvasElement | OffscreenCanvas =
    typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const k = size / SEA;
  return {
    canvas,
    paint(chart, terrains, inkedIds) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, size, size);
      // Bare paper everywhere (alpha 0: the shader's own paper), the inked sea laid on it.
      const inked = chart.regions.filter((r) => r.inked);
      const inkedSet = new Set([...inked.map((r) => r.id), ...(inkedIds ?? [])]);
      // Every region of the sea the player has seen, inked or not, is listed only if it has an island;
      // the water of an inked region is the region's whole square. The inked set also comes from setInked.
      g.save();
      g.filter = `blur(${Math.round(k * 6)}px)`;
      g.fillStyle = rgba(PALETTE.sea, 0.75);
      for (const id of inkedSet) {
        const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
        g.fillRect(gx * REGION * k, gz * REGION * k, REGION * k, REGION * k);
      }
      g.restore();
      // A deeper wash in the middle of each inked region's open water, wandering, like a second pass of the brush.
      g.save();
      g.filter = `blur(${Math.round(k * 10)}px)`;
      for (const id of inkedSet) {
        const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
        g.fillStyle = rgba(PALETTE.seaDeep, 0.35 + 0.2 * rand(id, 'wash'));
        g.beginPath();
        g.ellipse((gx + 0.5) * REGION * k, (gz + 0.5) * REGION * k, REGION * k * 0.55, REGION * k * 0.45, rand(id, 'tilt') * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      // Islands: shallows, coast in ink, land as paper.
      const land = new Map<RegionId, [number, number][]>();
      for (const r of chart.regions) if (r.inked && r.bounty !== 'skerry') land.set(r.id, landOf(terrains.get(r.id), r.id * 7919 + 17));
      // One path per island and layer (a path of every column of the sea at once is more than a canvas draws).
      const fillDiscs = (style: string, r: number): void => {
        g.fillStyle = style;
        for (const [id, cols] of land) {
          const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
          g.beginPath();
          for (const [x, z] of cols) {
            const px = (gx * REGION + x + 0.5) * k, py = (gz * REGION + z + 0.5) * k;
            g.moveTo(px + r, py);
            g.arc(px, py, r, 0, Math.PI * 2);
          }
          g.fill();
        }
      };
      fillDiscs(rgba(PALETTE.ink, 0.4), 3.2 * k);
      fillDiscs(rgba(PALETTE.shallow, 1), 3.0 * k);
      fillDiscs(rgba(PALETTE.foam, 0.8), 1.9 * k);
      fillDiscs(PALETTE.ink, 1.2 * k);
      fillDiscs('#efe3c4', 0.85 * k);
      // Names, beneath each island; the player's own underlined, with a flag.
      g.textAlign = 'center';
      g.textBaseline = 'top';
      const font = Math.round(k * 6.5);
      for (const r of chart.regions) {
        if (!r.inked || !r.name) continue;
        const gx = r.id % SEA_REGIONS, gz = Math.floor(r.id / SEA_REGIONS);
        const cols = land.get(r.id);
        let maxZ = 30, sx = 24;
        if (cols && cols.length) {
          maxZ = Math.max(...cols.map(([, z]) => z));
          sx = cols.reduce((a, [x]) => a + x, 0) / cols.length;
        }
        const x = (gx * REGION + Math.min(40, Math.max(8, sx))) * k, y = (gz * REGION + Math.min(43, maxZ + 2)) * k;
        const name = t(r.name);
        g.font = `italic ${r.yours ? 700 : 500} ${font}px Georgia, 'Times New Roman', serif`;
        g.lineWidth = font * 0.28;
        g.strokeStyle = rgba(PALETTE.paper, 0.85);
        g.strokeText(name, x, y);
        g.fillStyle = PALETTE.ink;
        g.fillText(name, x, y);
        if (r.yours) {
          const w = g.measureText(name).width;
          g.lineWidth = Math.max(1.5, k * 0.35);
          g.strokeStyle = PALETTE.red;
          g.beginPath();
          g.moveTo(x - w / 2, y + font * 1.12);
          g.lineTo(x + w / 2, y + font * 1.12);
          g.stroke();
          // a little flag before the name
          const fx = x - w / 2 - font * 0.8, fy = y + font * 1.05;
          g.strokeStyle = PALETTE.ink;
          g.lineWidth = Math.max(1, k * 0.25);
          g.beginPath();
          g.moveTo(fx, fy);
          g.lineTo(fx, fy - font * 1.1);
          g.stroke();
          g.fillStyle = PALETTE.red;
          g.beginPath();
          g.moveTo(fx, fy - font * 1.1);
          g.lineTo(fx + font * 0.6, fy - font * 0.9);
          g.lineTo(fx, fy - font * 0.7);
          g.fill();
        }
      }
      // Routes: dotted ink along the player's ships' courses.
      g.save();
      g.strokeStyle = rgba(PALETTE.ink, 0.8);
      g.lineWidth = Math.max(1.5, k * 0.45);
      g.setLineDash([k * 1.6, k * 1.6]);
      g.lineCap = 'round';
      for (const route of chart.routes) {
        g.beginPath();
        route.forEach(([x, z], i) => {
          const px = (x - chart.origin[0]) * k, py = (z - chart.origin[1]) * k;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        });
        g.stroke();
      }
      g.restore();
      // On the bare paper: a compass rose, a serpent or two, a border. Placed where the paper is bare.
      const bare = (gx: number, gz: number): boolean => !inkedSet.has(gx + gz * SEA_REGIONS);
      const spot = (want: [number, number][]): [number, number] | null => want.find(([x, z]) => bare(x, z) && bare(x + 1, z) && bare(x, z + 1) && bare(x + 1, z + 1)) ?? null;
      const rose = spot([[19, 19], [20, 3], [3, 19], [3, 3], [18, 1], [1, 18]]);
      if (rose) compassRose(g, (rose[0] + 1) * REGION * k, (rose[1] + 1) * REGION * k, REGION * k * 0.85);
      const beasts = [spot([[2, 8], [4, 15], [16, 21], [21, 8]]), spot([[20, 14], [8, 2], [9, 21], [1, 12]])];
      beasts.forEach((b, i) => b && serpent(g, (b[0] + 1) * REGION * k, (b[1] + 1.1) * REGION * k, k * 0.55, i === 1));
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = Math.max(2, k * 0.6);
      g.strokeRect(k * 4, k * 4, size - k * 8, size - k * 8);
      g.lineWidth = Math.max(1, k * 0.25);
      g.strokeRect(k * 7, k * 7, size - k * 14, size - k * 14);
    },
  };
}
