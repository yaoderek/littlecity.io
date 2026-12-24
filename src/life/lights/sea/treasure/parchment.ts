// The treasure map itself (Sea 42): a torn piece of old chart, drawn once from the real world round its route, that unrolls
// over the sea when it is found and again whenever she asks for it. Owner: Sea.
//
//   the paper    parchment with a torn edge, foxed and creased; the land of the world itself in a darker wash with an inked
//                shore and the old engravers' fine water lines round it; hills and firs where the land is high or low
//   the ink      the dashed route from where she was, a little ship at its start, what it goes by ringed, the red X, and
//                beside the X a small drawing that hints at it (a palm, a watchtower, red sails, a tentacle, a moon …)
//   the great    four quarters: those she has lie together, the rest is missing, torn away
//   under it     what the maps gave her, each a small paper button: worn, or put away. By the number keys or a click
//
// Drawn on one small canvas as it opens, never again while it is open. It says only what it is.

import type { Hint, Keepsake, P } from './maps';
import { inkCross, inkRoute } from './ink';
import { INK, PARCHMENT } from './inks';
import { ROUTE } from './route';
import { rand } from '@/core/rand';

export const PAPER = { w: 520, h: 360, pad: 34 } as const;

export interface MapPicture {
  /** The route's line, and its X. */
  pts: readonly P[];
  x: P;
  by: readonly P[];
  hint: Hint;
  /** The lookouts on this piece of the world: a little tower each, so she knows it is guarded. */
  watched: readonly P[];
  /** Land's height at a column, 0 at sea. */
  ground(x: number, z: number): number;
  seed: number;
}

/** The piece of the world shown: its corner, and pixels a column. */
export function frameOf(pts: readonly P[], x: P, w: number, h: number, pad: number): { x: number; z: number; k: number } {
  let x0 = x.x, x1 = x.x, z0 = x.z, z1 = x.z;
  for (const p of pts) [x0, x1, z0, z1] = [Math.min(x0, p.x), Math.max(x1, p.x), Math.min(z0, p.z), Math.max(z1, p.z)];
  const k = Math.min((w - 2 * pad) / Math.max(56, x1 - x0), (h - 2 * pad) / Math.max(38, z1 - z0));
  return { x: (x0 + x1) / 2 - w / 2 / k, z: (z0 + z1) / 2 - h / 2 / k, k };
}

/** The torn outline: a rough rectangle, its edge bitten and frayed. */
function torn(g: CanvasRenderingContext2D, w: number, h: number, seed: number, cut = 7): void {
  g.beginPath();
  const side = (ax: number, ay: number, bx: number, by: number, s: number): void => {
    const n = Math.round(Math.hypot(bx - ax, by - ay) / 9);
    for (let i = 0; i < n; i++) {
      const t = i / n, bite = rand(seed, 'torn', s, i) ** 2 * cut + (rand(seed, 'bite', s, i >> 2) > 0.82 ? cut : 0);
      const nx = -(by - ay) / Math.hypot(bx - ax, by - ay), ny = (bx - ax) / Math.hypot(bx - ax, by - ay);
      const px = ax + (bx - ax) * t + nx * (2 + bite), py = ay + (by - ay) * t + ny * (2 + bite);
      if (s === 0 && i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
  };
  side(0, 0, w, 0, 0);
  side(w, 0, w, h, 1);
  side(w, h, 0, h, 2);
  side(0, h, 0, 0, 3);
  g.closePath();
}

/** The land and its shore, washed and inked a pixel at a time into `out` (w × h pixels of `k` a column). */
function chartInto(img: ImageData, f: { x: number; z: number; k: number }, scale: number, ground: MapPicture['ground']): void {
  const { width: w, height: h, data } = img;
  const k = f.k * scale;
  // How much land lies round each column (a soft count), so the shore is a drawn line and not steps.
  const nx = Math.ceil(w / k) + 6, nz = Math.ceil(h / k) + 6, ox = Math.floor(f.x) - 3, oz = Math.floor(f.z) - 3;
  let a = new Float32Array(nx * nz), b = new Float32Array(nx * nz);
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) a[x + z * nx] = ground(ox + x, oz + z) > 0 ? 1 : 0;
  const passes = Math.max(2, Math.min(9, Math.round(7 / f.k)));
  const soft: Float32Array[] = [];
  for (let p = 0; p < passes + 6; p++) {
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        const i = x + z * nx, l = x > 0 ? i - 1 : i, r = x + 1 < nx ? i + 1 : i, u = z > 0 ? i - nx : i, d = z + 1 < nz ? i + nx : i;
        b[i] = (a[i]! * 2 + a[l]! + a[r]! + a[u]! + a[d]!) / 6;
      }
    [a, b] = [b, a];
    if (p === Math.min(2, passes) - 1) soft.push(a.slice());
  }
  soft.push(a.slice());
  const at = (m: Float32Array, x: number, z: number): number => {
    const xi = Math.min(nx - 2, Math.floor(x)), zi = Math.min(nz - 2, Math.floor(z)), u = x - xi, v = z - zi, i = xi + zi * nx;
    return (m[i]! * (1 - u) + m[i + 1]! * u) * (1 - v) + (m[i + nx]! * (1 - u) + m[i + nx + 1]! * u) * v;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const cx = x / k + f.x - ox - 0.5, cz = y / k + f.z - oz - 0.5;
      if (cx < 0 || cz < 0) continue;
      const near = at(soft[0]!, cx, cz), wide = at(soft[1]!, cx, cz), i = (x + y * w) * 4;
      const gx = at(soft[0]!, cx + 0.7, cz) - near, gz = at(soft[0]!, cx, cz + 0.7) - near;
      // Pixels from the shore line.
      const off = Math.abs(near - 0.45) / Math.max(0.02, Math.hypot(gx, gz) / 0.7) * k;
      const line = Math.max(0, 1 - Math.max(0, off - 0.55 * scale) / scale) * (near > 0.02 && near < 0.98 ? 1 : 0);
      let ink = 0, wash = 0;
      if (near > 0.45) wash = 0.2 + 0.12 * Math.max(0, 1 - (near - 0.45) * 2.2);
      else {
        // The water lines: two fine ones, following the shore outward.
        for (const [v, s] of [[0.19, 0.5], [0.09, 0.32]] as const) {
          const wx = at(soft[1]!, cx + 0.7, cz) - wide, wz = at(soft[1]!, cx, cz + 0.7) - wide;
          const d = (Math.abs(wide - v) / Math.max(0.004, Math.hypot(wx, wz) / 0.7)) * k;
          ink = Math.max(ink, s * Math.max(0, 1 - Math.max(0, d - 0.1 * scale) / (0.9 * scale)));
        }
      }
      ink = Math.max(ink, line);
      const al = Math.max(ink * 0.92, wash);
      if (al <= 0.004) continue;
      const t = ink * 0.92 >= wash ? 1 : 0;
      data[i] = t ? 104 : 150;
      data[i + 1] = t ? 58 : 98;
      data[i + 2] = t ? 38 : 46;
      data[i + 3] = al * 255;
    }
}

const HINTS: Record<Hint, (g: CanvasRenderingContext2D) => void> = {
  palm(g) {
    g.beginPath();
    g.moveTo(-2, 16);
    g.quadraticCurveTo(2, 4, 0, -6);
    g.stroke();
    for (const [x, y] of [[-14, -3], [-10, -14], [1, -18], [11, -13], [14, -2]] as const) {
      g.beginPath();
      g.moveTo(0, -6);
      g.quadraticCurveTo(x * 0.6, y - 7, x, y);
      g.stroke();
    }
  },
  tower(g) {
    g.beginPath();
    g.moveTo(-6, 16); g.lineTo(-4, -8); g.lineTo(4, -8); g.lineTo(6, 16);
    g.moveTo(-8, -8); g.lineTo(-8, -14); g.lineTo(8, -14); g.lineTo(8, -8); g.closePath();
    g.moveTo(0, -14); g.lineTo(0, -24);
    g.stroke();
    g.fillStyle = '#c8362f';
    g.beginPath();
    g.moveTo(0, -24); g.lineTo(11, -20.5); g.lineTo(0, -17);
    g.fill();
    g.stroke();
  },
  sails(g) {
    g.fillStyle = 'rgba(110, 58, 36, 0.16)';
    g.beginPath();
    g.moveTo(-15, 8); g.quadraticCurveTo(0, 19, 16, 7); g.lineTo(-15, 8);
    g.moveTo(-6, 6); g.lineTo(-6, -18); g.moveTo(6, 6); g.lineTo(6, -13);
    g.stroke();
    // Torn sails: the lost ship's.
    g.beginPath();
    g.moveTo(-13, -15); g.lineTo(1, -15); g.lineTo(0, -3); g.lineTo(-3, -6); g.lineTo(-6, -1); g.lineTo(-9, -5); g.lineTo(-13, -2); g.closePath();
    g.moveTo(2, -11); g.lineTo(13, -11); g.lineTo(13, 0); g.lineTo(9, -3); g.lineTo(6, 1); g.lineTo(3, -2); g.closePath();
    g.fill();
    g.stroke();
  },
  tentacle(g) {
    g.beginPath();
    g.moveTo(-8, 16); g.bezierCurveTo(-9, 0, 2, 2, 3, -8); g.bezierCurveTo(4, -18, -8, -18, -7, -10); g.bezierCurveTo(-6, -5, 0, -7, -1, -11);
    g.stroke();
  },
  rock(g) {
    g.beginPath();
    g.moveTo(-14, 14); g.lineTo(-9, -4); g.lineTo(-4, -1); g.lineTo(1, -20); g.lineTo(7, -5); g.lineTo(10, -8); g.lineTo(15, 14);
    g.moveTo(1, -20); g.lineTo(2, -4); g.lineTo(-1, 6);
    g.moveTo(7, -5); g.lineTo(7, 7);
    g.stroke();
  },
  moon(g) {
    g.beginPath();
    g.arc(0, -5, 9, 0.6, 4.6);
    g.quadraticCurveTo(0, -7, 7.4, 0.1);
    g.stroke();
    for (const y of [10, 15]) {
      g.beginPath();
      g.moveTo(-13 + (y - 10), y); g.quadraticCurveTo(-6, y - 4, 0, y); g.quadraticCurveTo(6, y + 4, 13 - (y - 10), y);
      g.stroke();
    }
  },
  whale(g) {
    g.scale(1.7, 1.7);
    g.fillStyle = 'rgba(110, 58, 36, 0.16)';
    g.beginPath();
    g.moveTo(-17, 6); g.bezierCurveTo(-17, -8, 2, -9, 10, 3); g.quadraticCurveTo(13, 5, 16, 0); g.lineTo(20, -5); g.moveTo(16, 0); g.lineTo(21, 1);
    g.moveTo(-17, 6); g.quadraticCurveTo(-4, 12, 11, 6);
    g.stroke();
    // A tree and a little light on its back.
    g.beginPath();
    g.moveTo(-6, -5); g.lineTo(-6, -12); g.moveTo(-9, -8); g.lineTo(-6, -15); g.lineTo(-3, -8); g.closePath();
    g.moveTo(1, -4.4); g.lineTo(1.6, -12); g.lineTo(4.4, -12); g.lineTo(5, -3);
    g.stroke();
    g.fillStyle = '#e0a63a';
    g.beginPath();
    g.arc(3, -14, 2.2, 0, 7);
    g.fill();
    g.stroke();
  },
};

/** The little ship the route begins at. */
function ship(g: CanvasRenderingContext2D): void {
  g.beginPath();
  g.moveTo(-9, 3); g.lineTo(9, 3); g.quadraticCurveTo(6, 9, 0, 9); g.quadraticCurveTo(-6, 9, -9, 3);
  g.moveTo(0, 3); g.lineTo(0, -12);
  g.moveTo(1.5, -10); g.quadraticCurveTo(9, -5, 8, 1); g.lineTo(1.5, 1); g.closePath();
  g.stroke();
}

function rose(g: CanvasRenderingContext2D, r: number): void {
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * 0.2 : i % 4 ? r * 0.55 : r;
    if (i) g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  g.closePath();
  g.stroke();
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(0, -r); g.lineTo(r * 0.2 * 0.7, -r * 0.2 * 0.7); g.lineTo(0, 0); g.closePath();
  g.fill();
  g.beginPath();
  g.arc(0, 0, r * 0.72, 0, 7);
  g.globalAlpha *= 0.5;
  g.stroke();
}

/** The whole piece, drawn on a canvas `w` × `h` CSS pixels, `scale` device pixels each. */
export function drawParchment(canvas: HTMLCanvasElement, m: MapPicture | null, scale: number, quarters: number | null = null): void {
  const { w, h } = PAPER;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const g = canvas.getContext('2d');
  if (!g) return;
  const seed = m?.seed ?? 11;
  /** (Pieces of the great map: the land and the hint, its route not drawn before it is whole.) */
  const pieces = quarters !== null && quarters < 4;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.save();
  torn(g, w, h, seed);
  g.fillStyle = PARCHMENT;
  g.fill();
  g.clip();
  // Foxing, and the sheet darkened toward its edge.
  for (let i = 0; i < 26; i++) {
    const x = rand(seed, 'fox', i, 'x') * w, y = rand(seed, 'fox', i, 'y') * h, r = 8 + 46 * rand(seed, 'fox', i, 'r') ** 2;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(176, 124, 62, 0.13)');
    s.addColorStop(1, 'rgba(176, 124, 62, 0)');
    g.fillStyle = s;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const edge = g.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.6);
  edge.addColorStop(0, 'rgba(150, 96, 44, 0)');
  edge.addColorStop(1, 'rgba(150, 96, 44, 0.34)');
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.lineCap = g.lineJoin = 'round';
  if (m) {
    const f = frameOf(m.pts, m.x, w, h, PAPER.pad + 14);
    const pic = document.createElement('canvas');
    pic.width = canvas.width;
    pic.height = canvas.height;
    const pg = pic.getContext('2d');
    if (pg) {
      const img = pg.createImageData(pic.width, pic.height);
      chartInto(img, f, scale, m.ground);
      pg.putImageData(img, 0, 0);
      g.drawImage(pic, 0, 0, w, h);
    }
    const to = (x: number, z: number, out: [number, number]): void => {
      out[0] = (x - f.x) * f.k;
      out[1] = (z - f.z) * f.k;
    };
    const spot = (p: P): [number, number] => {
      const o: [number, number] = [0, 0];
      to(p.x, p.z, o);
      return o;
    };
    const line = m.pts.filter((_, i) => i % 6 === 0).map(spot);
    const [xx, xy] = spot(m.x);
    /** Clear of the route and the X. */
    const clear = (x: number, y: number, r: number): boolean => x > 26 && y > 26 && x < w - 26 && y < h - 26 && Math.hypot(x - xx, y - xy) > r + 12 && line.every((q) => Math.hypot(x - q[0], y - q[1]) > r);
    const taken: [number, number][] = [];
    for (const p of m.watched) {
      const [x, y] = spot(p);
      if (x < 22 || y < 30 || x > w - 22 || y > h - 22) continue;
      taken.push([x, y]);
      g.save();
      g.translate(x, y - 6);
      g.scale(0.72, 0.72);
      g.lineWidth = 1.8;
      HINTS.tower(g);
      g.restore();
    }
    // Hills where the land stands high, firs where it lies low, a few of each.
    let put = 0;
    for (let i = 0; i < 420 && put < 26; i++) {
      const x = 20 + rand(seed, 'glyph', i, 'x') * (w - 40), y = 20 + rand(seed, 'glyph', i, 'y') * (h - 40), up = m.ground(Math.floor(f.x + x / f.k), Math.floor(f.z + y / f.k));
      if (!up || !clear(x, y, 14) || taken.some((q) => Math.hypot(x - q[0], y - q[1]) < 21)) continue;
      taken.push([x, y]);
      put++;
      g.save();
      g.translate(x, y);
      g.globalAlpha = 0.8;
      g.lineWidth = 1.2;
      g.beginPath();
      if (up > 5) {
        g.moveTo(-8, 5); g.lineTo(-1, -7); g.lineTo(7, 5);
        g.moveTo(-1, -7); g.lineTo(1, -1); g.lineTo(0, 3);
      } else {
        g.moveTo(0, 5); g.lineTo(0, 1); g.moveTo(-3.6, 1.6); g.lineTo(0, -6); g.lineTo(3.6, 1.6); g.closePath();
      }
      g.stroke();
      g.restore();
    }
    // The compass in the corner with the most water and least ink.
    const corners: [number, number][] = [[62, h - 60], [w - 62, h - 60], [62, 60], [w - 62, 60]];
    const free = corners.map((c) => ({ c, d: Math.min(...line.map((q) => Math.hypot(c[0] - q[0], c[1] - q[1])), Math.hypot(c[0] - xx, c[1] - xy) - 10) })).sort((p, q) => q.d - p.d)[0]!;
    g.save();
    g.translate(free.c[0], free.c[1]);
    g.lineWidth = 1.2;
    g.globalAlpha = 0.85;
    rose(g, 27);
    g.restore();
    // What it goes by, ringed; then the route, the ship it starts from and the X.
    for (const p of pieces ? [] : m.by) {
      const [x, y] = spot(p);
      g.beginPath();
      g.ellipse(x, y, 13, 11, 0.3, 0.2, Math.PI * 2 + 0.05);
      g.globalAlpha = 0.55;
      g.stroke();
      g.globalAlpha = 1;
    }
    if (!pieces) {
      inkRoute(g, m.pts, 0, to, 2.7, ROUTE.pitch * f.k, 2);
      const s0 = spot(m.pts[0]!);
      g.save();
      g.translate(s0[0], s0[1] - 15);
      ship(g);
      g.restore();
      inkCross(g, xx, xy, 13);
    }
    // The hint stands beside the X on the side with more room.
    const at = ([[34, -8], [-34, -8], [0, -36], [0, 40], [30, 28], [-30, 28]] as const).map(([dx, dy]) => ({ x: xx + dx * (m.hint === 'whale' ? 1.6 : 1), y: xy + dy * (m.hint === 'whale' ? 1.4 : 1) })).map((q) => ({ ...q, d: Math.min(...line.slice(0, -1).map((l) => Math.hypot(q.x - l[0], q.y - l[1])), q.x - 24, w - 24 - q.x, q.y - 24, h - 24 - q.y) })).sort((p, q) => q.d - p.d)[0]!;
    g.save();
    g.translate(at.x, at.y);
    g.lineWidth = 1.7;
    HINTS[m.hint](g);
    g.restore();
  }
  // Two soft creases where it was folded.
  for (const [x0, y0, x1, y1] of [[w * 0.5, 0, w * 0.5, h], [0, h * 0.5, w, h * 0.5]] as const) {
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(120, 76, 36, 0.2)';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = 'rgba(255, 250, 232, 0.5)';
    g.beginPath(); g.moveTo(x0 + 1.4, y0 + 1.4); g.lineTo(x1 + 1.4, y1 + 1.4); g.stroke();
  }
  g.restore();
  if (pieces) {
    // The great map's missing quarters: torn away along ragged seams, only the ones she has are left.
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (let q = quarters; q < 4; q++) {
      const x = q % 2 ? w / 2 : 0, y = q > 1 ? h / 2 : 0;
      g.save();
      g.translate(x - 6, y - 6);
      torn(g, w / 2 + 12, h / 2 + 12, seed + q, 5);
      g.fill();
      // (And the sheet's own frayed edge beyond it.)
      g.fillRect(x ? 12 : -20, y ? h / 2 - 8 : -20, w / 2 - 6, 40);
      g.fillRect(x ? w / 2 - 8 : -20, y ? 12 : -20, 40, h / 2 - 6);
      g.restore();
    }
    g.restore();
  }
  // The torn edge's own pen line.
  if (quarters === null || quarters >= 4) {
    torn(g, w, h, seed);
    g.strokeStyle = 'rgba(110, 58, 36, 0.75)';
    g.lineWidth = 1.4;
    g.stroke();
  }
}

/** Each thing's small picture on its button (24 box). */
export const WORN_ART: Readonly<Record<Keepsake, string>> = {
  colours: '<path d="M5 3v18"/><path d="M5 4h14l-4 4 4 4H5z" fill="#4a74c9"/><circle cx="10" cy="8" r="2" fill="#f2c04a"/>',
  fireflies: '<path d="M8 6h8v2l1.5 2v8.5q0 2.5-2.5 2.5H9q-2.5 0-2.5-2.5V10L8 8z" fill="#e6f7a8"/><path d="M8.5 3.5h7V6h-7z" fill="#6f6a63"/><path d="M10 12h.1M13.5 14.5h.1M10.5 17h.1" stroke="#cf8f32" stroke-width="2.6"/>',
  stripes: '<path d="M5 4h14v14q-7-4-14 0z" fill="#fbf1dc"/><path d="M8.5 4v12.5M12 4v12M15.5 4v12.5" stroke="#1f9e97" stroke-width="2.2"/><path d="M4 4h16"/>',
  parrot: '<path d="M9 21q-1-6 0-10 1-6 6-6 3.5 0 4 4l-3 1q1 6-4 8z" fill="#dd4436"/><path d="M9.5 12q4 1 3.5 6" stroke="#2f6fc9" stroke-width="2.4"/><path d="M15 8h.1" stroke-width="2.2"/>',
  goldgun: '<path d="M4 13.5l12-6 2.5 4.5-12 6z" fill="#f2c04a"/><circle cx="8" cy="18.5" r="2.5" fill="#b43f35"/><circle cx="14" cy="16.5" r="2.2" fill="#b43f35"/>',
  ghost: '<path d="M5 4h14v13l-3-2-2 3-3-3-3 3-3-2z" fill="#d3f3e6"/><path d="M4 4h16"/><path d="M10 9h.1M14 9h.1" stroke-width="2.2"/>',
  goldhead: '<path d="M4 20q1-13 10-14 5 0 6.5 4-4-1-6 1Q9 14 9 20z" fill="#f2c04a"/><path d="M10 8q-1-3-4-3 .5 3 2 5z" fill="#cf8f32"/><path d="M16 8.5h.1" stroke-width="2"/>',
  fishbowl: '<path d="M8 5h8q4 3 4 7.5 0 5-4.5 7.5h-7Q4 17.5 4 12.5 4 8 8 5z" fill="#dff0f7"/><path d="M5 9.5q7 2 14 0Q18 6.5 16 5H8Q6 6.5 5 9.5z" fill="#6fb9e6"/><path d="M8 14q3 3 6 0l2.5 1.8v-3.6L14 14q-3-3-6 0z" fill="#ff8a2b"/>',
  kite: '<path d="M12 2l2.4 5.5 6 .5-4.6 3.8L17.3 18 12 14.6 6.7 18l1.5-6.2L3.6 8l6-.5z" fill="#ffd045"/><path d="M12 14.6q-3 3 0 4.4t0 3.4" stroke="#ee5f4e"/>',
};
