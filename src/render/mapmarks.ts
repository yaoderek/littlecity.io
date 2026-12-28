// The map's marks (art-2 fix 1): small drawings in ink and wash, one per kind, sized in screen pixels, each
// find's name beside it in small ink lettering, the boat where she is and turned to her heading. Drawn over
// the map (./worldmap-pass.ts) as quads from an atlas painted once with the 2D canvas; tapped through
// `view.markAt` (src/ui/nav.ts hands a tap on a find to its card).
//
//   home        a little house                     a find     a wreck's heeled hull, a broken column, a
//   a light     a stone tower with a warm lamp                dark tower (a dead beacon), the same tower lit,
//   the goal    a warm four-point star                        a fir (good timber); a picked-clean one faint
//   the boat    her hull and striped sail, turned to her heading
//
// Finds closer than MERGE pixels on the screen are one mark with a count (no name). The layout is pure
// (layMarks, markAt: tested in Node); the drawing needs a document and is made on first use.
//
// (World 16; Derek, 2026-12-20: "The red sails indicators show even when you haven't even discovered them yet.") The
// map marks only what she has found (`marksOfMask`): home and her own lights; a find once the rules say it was found;
// a town, a fort, a raid's longship, an assault's sail and the far goal only once the ground under them was explored
// (the mist's own record, the mask's bytes; ./maplabels.ts `seenNear`). A nation heard of and not met has no smudge:
// heard of is not found. Every mark with a name has it written beside it, home's too ("Home", handed by the
// interface: `nameHome`), laid with the other writers' names so that none covers another or a mark (./maplabels.ts).

import * as THREE from 'three';
import { besideMark, RANK, resolveLabels, seenNear, type Box, type LabelAsk } from './maplabels';
import { stillScene } from './still-scene';

/** What a mark is drawn as. */
// (Nations, Stage 5a: 'fort' a nation's fort once explored, 'fort-taken' one the player took; 'sails' an assault's
// red sail under way, seen from above and turned to its heading as the boat's. Neighbours 06: 'smudge' a nation
// heard of and not yet met, a soft wash of her red on her side of the mist.)
export type MarkArt = 'home' | 'light' | 'goal' | 'boat' | 'wreck' | 'ruin' | 'beacon' | 'beacon-lit' | 'timber' | 'town' | 'smoke' | 'raiders' | 'fort' | 'fort-taken' | 'sails' | 'smudge' | 'runway';
const ARTS: readonly MarkArt[] = ['home', 'light', 'goal', 'boat', 'wreck', 'ruin', 'beacon', 'beacon-lit', 'timber', 'town', 'smoke', 'raiders', 'fort', 'fort-taken', 'sails', 'smudge', 'runway'];
/** Pixels: a nation's smudge across (a wash, under every mark). */
export const SMUDGE_PX = 120;
/** Marks that can be tapped (the finds', and Stage 3's survivor towns and their smoke; Stage 5a's forts). */
const TAPPABLE = new Set<MarkArt>(['wreck', 'ruin', 'beacon', 'beacon-lit', 'timber', 'town', 'smoke', 'fort', 'fort-taken']);
/** Tappable marks that never merge with the finds (a town is always itself, a fort too). */
const ALONE = new Set<MarkArt>(['town', 'smoke', 'fort', 'fort-taken']);

export interface MapMark {
  id: string;
  /** Columns (the mark stands on this point of the map). */
  x: number;
  z: number;
  art: MarkArt;
  /** Written beside it (a find once found). */
  name?: string;
  /** Drawn at half strength (a wreck picked clean). */
  faint?: boolean;
  /** Degrees, as the boat's (0 north, growing to the west): the boat's mark is turned to it. */
  heading?: number;
}

/** A mark as laid on the screen this frame. */
export interface LaidMark {
  id: string;
  art: MarkArt;
  /** CSS pixels: where its point is. */
  x: number;
  y: number;
  /** Finds merged into it (1: itself). */
  count: number;
  /** The ids merged into it, the first drawn. */
  ids: string[];
  name?: string;
  faint: boolean;
  heading: number;
  tappable: boolean;
}

/** Pixels: finds closer than this on the screen merge into one mark with a count. */
export const MERGE = 20;
/** Pixels: the size marks are drawn at (the boat a little smaller, the star smaller still). */
export const MARK_PX = 30;
/** Pixels from a mark's point that a tap reaches it (a target 40 pixels across: a finger's). */
export const HIT_PX = 20;

/**
 * Lays the marks on the screen: those on it (with a margin), finds merged where they crowd, the boat and
 * home never merged. `toScreen` gives CSS pixels for a point in columns.
 */
export function layMarks(marks: readonly MapMark[], toScreen: (x: number, z: number) => [number, number], width: number, height: number): LaidMark[] {
  const out: LaidMark[] = [];
  const finds: LaidMark[] = [];
  for (const m of marks) {
    const [x, y] = toScreen(m.x, m.z);
    if (x < -60 || y < -60 || x > width + 60 || y > height + 60) continue;
    const laid: LaidMark = { id: m.id, art: m.art, x, y, count: 1, ids: [m.id], name: m.name, faint: !!m.faint, heading: m.heading ?? 0, tappable: TAPPABLE.has(m.art) };
    if (!laid.tappable || ALONE.has(m.art)) {
      out.push(laid);
      continue;
    }
    const near = finds.find((f) => Math.hypot(f.x - x, f.y - y) < MERGE);
    if (near) {
      near.count++;
      near.ids.push(m.id);
      near.name = undefined;
      // (The merged mark stands between them.)
      near.x += (x - near.x) / near.count;
      near.y += (y - near.y) / near.count;
      continue;
    }
    finds.push(laid);
  }
  // (Fighting 48) Her runway lies by her home: from far off the house stands for both.
  const house = out.find((m) => m.art === 'home');
  if (house) for (let i = out.length - 1; i >= 0; i--) if (out[i]!.art === 'runway' && Math.hypot(out[i]!.x - house.x, out[i]!.y - house.y) < MERGE) out.splice(i, 1);
  // Drawn in this order: the goal and the lights under the finds, home and the boat on top.
  const order: Record<MarkArt, number> = { smudge: -1, runway: 1, goal: 0, smoke: 0, light: 1, wreck: 2, ruin: 2, beacon: 2, 'beacon-lit': 2, timber: 2, town: 2, fort: 2, 'fort-taken': 2, home: 3, raiders: 4, sails: 4, boat: 4 };
  return [...out, ...finds].sort((a, b) => order[a.art] - order[b.art]);
}

/** The find under a tap at (x, y) CSS pixels, nearest first; null if none within HIT_PX. */
export function markAt(laid: readonly LaidMark[], x: number, y: number, reach = HIT_PX): string | null {
  let best: LaidMark | null = null, bestD = reach;
  for (const m of laid) {
    if (!m.tappable) continue;
    // (The drawing stands a little above its point: the middle of it is what is aimed at.)
    const d = Math.min(Math.hypot(m.x - x, m.y - y), Math.hypot(m.x - x, m.y - MARK_PX * 0.35 - y));
    if (d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best ? best.ids[0]! : null;
}

/** The size a kind is drawn at (CSS pixels). */
export const sizeOf = (art: MarkArt): number => (art === 'goal' ? 20 : art === 'boat' ? 28 : art === 'sails' ? 24 : art === 'smudge' ? SMUDGE_PX : MARK_PX);

/** Where a kind's ink lies in its box (fractions): the box's empty edge left out; a banner's or a flag's reaches its right. */
const inkOf = (art: MarkArt): { l: number; r: number; t: number; b: number } =>
  art === 'town' || art === 'fort' || art === 'fort-taken' ? { l: 0.14, r: 0.02, t: 0.08, b: 0.14 } : { l: 0.14, r: 0.14, t: 0.14, b: 0.14 };

/** A kind's drawing drawn `size` across with its point at (x, y), as a box (its ink only). (The helm's chart lays its names with it.) */
export function artBox(art: MarkArt, x: number, y: number, size: number = sizeOf(art)): Box {
  const [fx, fy] = anchorOf(art), k = inkOf(art);
  return { x: x - size * fx + size * k.l, y: y - size * fy + size * k.t, w: size * (1 - k.l - k.r), h: size * (1 - k.t - k.b) };
}

/** A laid mark's drawing as a box on the screen (its ink: the 32 box's empty edge left out). None for a wash. */
export function markBox(m: Pick<LaidMark, 'art' | 'x' | 'y'>): Box | null {
  return m.art === 'smudge' ? null : artBox(m.art, m.x, m.y);
}

/** A name's rank on the map, by its mark's kind and id (a lighthouse or a wonder's is a find's id `beacon…`/`wonder-…`). */
export function rankOf(m: Pick<LaidMark, 'art' | 'id'>): number {
  if (m.art === 'home') return RANK.home;
  if (m.art === 'beacon' || m.art === 'beacon-lit' || m.art === 'light') return RANK.wonder;
  if (m.art === 'town') return RANK.town;
  if (m.art === 'fort' || m.art === 'fort-taken') return RANK.foe;
  return RANK.find;
}

/** Pixels: a name's box on the map (the lettering's own height, without its paper edge). */
export const NAME_H = 14;

/**
 * The names of the laid marks to lay (./maplabels.ts): each mark alone with a name; `width` the name's width in
 * pixels. And every mark's box, which no name may cover.
 */
export function labelAsks(laid: readonly LaidMark[], width: (name: string) => number): { asks: LabelAsk[]; boxes: Box[] } {
  const asks: LabelAsk[] = [], boxes: Box[] = [];
  for (const m of laid) {
    const b = markBox(m);
    if (!b) continue;
    boxes.push(b);
    if (m.count > 1 || !m.name) continue;
    asks.push({ id: `mark:${m.id}`, rank: rankOf(m), at: besideMark(b, width(m.name), NAME_H) });
  }
  return { asks, boxes };
}

// ── the drawing ─────────────────────────────────────────────────────────────

const INK = '#3a2f2a';
const PAPER = '#fbf7ee';
/** Atlas pixels a CSS pixel (crisp on a 2x screen). */
const AS = 2;
const CELL = 32 * AS;
const ATLAS = 1024;
const LABEL_H = 22 * AS;
const LABEL_TOP = CELL * 2;

/**
 * One kind's drawing, in a 32 × 32 box (its point at 16, 22: the foot of the drawing). (Sea 26: the helm's small chart
 * draws its marks with it, src/life/lights/sea/chart/.)
 */
export function drawArt(g: CanvasRenderingContext2D, art: MarkArt): void {
  const line = (w = 1.5): void => {
    g.lineWidth = w;
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    g.lineCap = 'round';
  };
  const poly = (pts: number[][], fill: string, w = 1.5): void => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!)));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    line(w);
    g.stroke();
  };
  const halo = (x: number, y: number, r: number, col: string): void => {
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, col);
    grd.addColorStop(1, 'rgba(255, 210, 120, 0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const tower = (stone: string): void => {
    poly([[11.5, 23], [13, 11], [19, 11], [20.5, 23]], stone);
    g.beginPath();
    g.moveTo(12.6, 17);
    g.lineTo(19.4, 17);
    line(1);
    g.stroke();
    poly([[12, 11], [20, 11], [20, 9.5], [12, 9.5]], stone, 1.2);
  };
  switch (art) {
    case 'home':
      poly([[9, 14], [23, 14], [23, 23], [9, 23]], '#f6dcae');
      poly([[7, 15], [16, 6.5], [25, 15]], '#d9694f');
      poly([[14.5, 23], [14.5, 18], [17.5, 18], [17.5, 23]], '#8a5a3c', 1.2);
      break;
    case 'runway':
      // (Fighting 48) A windsock on its pole over the end of a paved strip.
      poly([[7, 23], [11, 18.5], [25, 18.5], [23, 23]], '#b3a89f');
      g.beginPath();
      g.moveTo(12.5, 20.8);
      g.lineTo(21.5, 20.8);
      g.setLineDash([2.4, 2]);
      g.lineWidth = 1.4;
      g.strokeStyle = '#fff8ea';
      g.stroke();
      g.setLineDash([]);
      poly([[12, 6], [12, 20]], INK, 1.8);
      poly([[12, 6.2], [24, 8.4], [24, 11.4], [12, 13.4]], '#fff4dc', 1.3);
      poly([[12, 6.2], [15.6, 6.9], [15.6, 12.8], [12, 13.4]], '#d2553f', 1.1);
      poly([[19, 7.5], [21.8, 8], [21.8, 11.8], [19, 12.2]], '#d2553f', 1.1);
      break;
    case 'light':
    case 'beacon-lit':
      halo(16, 7, 10, 'rgba(255, 214, 120, 0.85)');
      tower(art === 'light' ? '#ece4d4' : '#5a4f45');
      // the cage and the lamp, four short rays
      poly([[13, 9.5], [19, 9.5], [19, 4.5], [13, 4.5]], '#ffd96e', 1.2);
      g.beginPath();
      for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7]] as const) {
        g.moveTo(16 + dx * 6.5, 7 + dy * 6.5);
        g.lineTo(16 + dx * 9, 7 + dy * 9);
      }
      g.strokeStyle = '#e08a2b';
      g.lineWidth = 1.4;
      g.stroke();
      poly([[12.5, 4.5], [16, 2], [19.5, 4.5]], '#3d3a3f', 1.1);
      break;
    case 'beacon':
      tower('#4a413d');
      poly([[13, 9.5], [19, 9.5], [19, 5], [13, 5]], '#2f2b2e', 1.2);
      poly([[12.5, 5], [16, 2.5], [19.5, 5]], '#3d3a3f', 1.1);
      break;
    case 'wreck':
      // a heeled hull, a mast stump, the water along her
      poly([[4, 17], [26, 13.5], [24, 20], [8, 22]], '#a2805e');
      g.beginPath();
      g.moveTo(14, 16);
      g.lineTo(16.5, 6);
      g.moveTo(16.5, 6);
      g.lineTo(18, 7.5);
      line(1.6);
      g.stroke();
      g.beginPath();
      g.moveTo(9, 19.5);
      g.lineTo(22, 17);
      line(0.9);
      g.stroke();
      g.beginPath();
      g.moveTo(2, 24);
      g.quadraticCurveTo(6, 22, 10, 24);
      g.quadraticCurveTo(14, 26, 18, 24);
      g.quadraticCurveTo(22, 22, 28, 24);
      g.strokeStyle = '#6fa6d6';
      g.lineWidth = 1.4;
      g.stroke();
      break;
    case 'ruin':
      // a broken fluted column on its step, a fallen drum beside it
      poly([[7, 21], [25, 21], [25, 24], [7, 24]], '#d8d2c4', 1.3);
      poly([[11, 21], [11, 9], [13, 7.5], [14.5, 9.5], [16.5, 6.5], [17, 21]], '#ece7dc');
      g.beginPath();
      g.moveTo(13, 11);
      g.lineTo(13, 20);
      g.moveTo(15, 11);
      g.lineTo(15, 20);
      line(0.8);
      g.stroke();
      g.beginPath();
      g.ellipse(21.5, 18.5, 3, 2.3, 0, 0, Math.PI * 2);
      g.fillStyle = '#ece7dc';
      g.fill();
      line(1.2);
      g.stroke();
      g.fillStyle = '#6f9e55';
      g.beginPath();
      g.arc(10.5, 15, 1.6, 0, Math.PI * 2);
      g.fill();
      break;
    case 'timber':
      poly([[16, 3], [10, 12], [12.5, 12], [8, 19], [24, 19], [19.5, 12], [22, 12]], '#3d6b48');
      g.beginPath();
      g.moveTo(16, 19);
      g.lineTo(16, 24);
      line(2);
      g.stroke();
      break;
    case 'goal': {
      // the warm four-point star (art-2: #c98a2b, 16 pixels)
      g.beginPath();
      const c = [16, 16];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 2.4 : 8;
        g[i ? 'lineTo' : 'moveTo'](c[0]! + Math.cos(a) * r, c[1]! + Math.sin(a) * r);
      }
      g.closePath();
      g.fillStyle = '#c98a2b';
      g.fill();
      g.strokeStyle = '#8a5a1c';
      g.lineWidth = 1;
      g.stroke();
      break;
    }
    case 'town': {
      // Stage 3: a survivor town met: its banner on a pole, swallow-tailed, flying over two roofs
      poly([[6, 23], [6, 17], [10, 13.5], [14, 17], [14, 23]], '#d9b48a');
      poly([[13, 23], [13, 18], [17, 14.5], [21, 18], [21, 23]], '#c99a7a');
      g.beginPath();
      g.moveTo(23, 23);
      g.lineTo(23, 3.5);
      line(1.6);
      g.stroke();
      poly([[23.5, 4], [30, 4], [27.8, 7], [30, 10], [23.5, 10]], '#f2ead8', 1.3);
      break;
    }
    case 'smoke': {
      // Stage 3: a town not yet met: a thin wisp of woodsmoke rising and leaning off (a wash, no ink)
      g.fillStyle = 'rgba(90, 82, 76, 0.42)';
      for (const [x, y, r] of [[15, 21, 3.2], [16.5, 16.5, 3.8], [19, 12, 4.4], [22.5, 7.5, 4.8]] as const) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'smudge': {
      // Neighbours 06: a nation heard of, not yet met: a soft red wash, three lobes fading to nothing (no ink, no edge)
      for (const [x, y, r, a] of [[16, 16, 13, 0.3], [11.5, 18, 9, 0.18], [20.5, 13, 9, 0.18]] as const) {
        const w = g.createRadialGradient(x, y, 0, x, y, r);
        w.addColorStop(0, `rgba(178, 66, 48, ${a})`);
        w.addColorStop(0.55, `rgba(178, 66, 48, ${a * 0.55})`);
        w.addColorStop(1, 'rgba(178, 66, 48, 0)');
        g.fillStyle = w;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }
    case 'raiders':
      // Stage 3: a raid under way, where the sails came from: a longship's hull and her red-striped sail, side on
      poly([[4, 20], [28, 20], [25, 25], [7, 25]], '#7a5a3c');
      g.beginPath();
      g.moveTo(16, 20);
      g.lineTo(16, 5);
      line(1.5);
      g.stroke();
      poly([[9, 7], [23, 7], [22, 17], [10, 17]], '#f3ead8', 1.3);
      g.fillStyle = '#b8402e';
      g.fillRect(9.8, 10, 12.6, 2);
      g.fillRect(10, 13.5, 12.2, 2);
      break;
    case 'fort':
    case 'fort-taken': {
      // Stage 5a: a palisade of pointed stakes round a dark beacon (lit once taken), their striped banner over it
      // (the player's gold one once taken)
      if (art === 'fort-taken') halo(16, 8, 7, 'rgba(255, 196, 96, 0.75)');
      poly([[13.5, 20], [14.5, 8.5], [17.5, 8.5], [18.5, 20]], art === 'fort-taken' ? '#e6dcc4' : '#8f8a80', 1.2);
      poly([[13.2, 8.6], [18.8, 8.6], [18.2, 6.4], [13.8, 6.4]], art === 'fort-taken' ? '#e6dcc4' : '#8f8a80', 1.1);
      if (art === 'fort-taken') {
        g.fillStyle = '#ffb347';
        g.beginPath();
        g.arc(16, 5.2, 1.8, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 8; i++) {
        const x = 4 + i * 3.1;
        poly([[x, 25], [x, 18.5], [x + 1.4, 16.5], [x + 2.8, 18.5], [x + 2.8, 25]], i % 2 ? '#b78a5e' : '#a07650', 1.1);
      }
      g.beginPath();
      g.moveTo(26.5, 17);
      g.lineTo(26.5, 3);
      line(1.4);
      g.stroke();
      if (art === 'fort-taken') poly([[27, 3.5], [31.5, 3.5], [30, 5.8], [31.5, 8], [27, 8]], '#f0bd3c', 1.2);
      else {
        poly([[27, 3.5], [31.5, 3.5], [31.5, 9], [27, 9]], '#f3ead6', 1.2);
        g.fillStyle = '#c8362f';
        g.fillRect(27.2, 3.7, 4.1, 1.6);
        g.fillRect(27.2, 6.8, 4.1, 1.6);
      }
      break;
    }
    case 'sails':
      // Stage 5a: an assault under way, seen from above, bow up: a long narrow hull and her red-striped sail across it
      poly([[16, 3], [19, 10], [19, 23], [16, 28], [13, 23], [13, 10]], '#6e4c34');
      g.save();
      g.beginPath();
      g.rect(8.5, 12, 15, 5.5);
      g.clip();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? '#f3ead6' : '#c8362f';
        g.fillRect(8.5 + i * 3, 12, 3, 5.5);
      }
      g.restore();
      g.beginPath();
      g.rect(8.5, 12, 15, 5.5);
      line(1.3);
      g.stroke();
      break;
    case 'boat':
      // seen from above, bow up: her hull, the yard and her striped sail across it
      poly([[16, 4], [20.5, 12], [20, 25], [12, 25], [11.5, 12]], '#a2744f');
      g.save();
      g.beginPath();
      g.rect(9, 12.5, 14, 6);
      g.clip();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? '#f4efe2' : '#d9574a';
        g.fillRect(9 + i * 2.8, 12.5, 2.8, 6);
      }
      g.restore();
      g.beginPath();
      g.rect(9, 12.5, 14, 6);
      line(1.3);
      g.stroke();
      break;
  }
}

/** Where each kind's drawing is in the atlas (pixels), and its point within the drawing (fractions). */
export const anchorOf = (art: MarkArt): [number, number] => (art === 'goal' || art === 'boat' || art === 'sails' || art === 'smudge' ? [0.5, 0.5] : [0.5, 23 / 32]);

export interface MapMarksDraw {
  readonly scene: THREE.Scene;
  readonly camera: THREE.OrthographicCamera;
  /** Lays this frame's marks (CSS pixels) and fills the quads; `alpha` the map's share of the picture. */
  update(marks: readonly MapMark[], toScreen: (x: number, z: number) => [number, number], width: number, height: number, alpha: number): void;
  /** The find under a tap (CSS pixels), or null; nothing while the map is not what shows. */
  at(x: number, y: number): string | null;
  /** The marks as laid last (tools). */
  laid(): readonly LaidMark[];
  dispose(): void;
}

const MAX_QUADS = 160;

/** Home's name on the map, in the player's language (handed by the interface; none: home unnamed). */
let homeName = '';
/** (World 16) Home's name, written beside its house on the map and the helm's chart. */
export function nameHome(name: string): void {
  homeName = name;
}
let large: ReadonlySet<string> = new Set();
/** (Sea 49) Names written large over their area on the map: a mark of the same name carries none beside it. */
export function writtenLarge(names: readonly string[]): void {
  large = new Set(names);
}
export const isLarge = (name: string): boolean => large.has(name);
/** Home's name as last handed. */
export const homeNameNow = (): string => homeName;

export function createMapMarks(): MapMarksDraw {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS;
  const g = canvas.getContext('2d')!;
  g.scale(AS, AS);
  ARTS.forEach((art, i) => {
    g.save();
    g.translate((i % 16) * 32, Math.floor(i / 16) * 32);
    drawArt(g, art);
    g.restore();
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  /** The names written so far: text → its strip in the atlas (pixels: y, width). */
  const labels = new Map<string, { y: number; w: number }>();
  const font = (): string => {
    const f = typeof getComputedStyle === 'function' ? getComputedStyle(document.documentElement).getPropertyValue('--lc-font').trim() : '';
    return `600 ${12 * AS}px ${f || 'ui-rounded, system-ui, sans-serif'}`;
  };
  const label = (text: string): { y: number; w: number } | null => {
    let got = labels.get(text);
    if (got) return got;
    const y = LABEL_TOP + labels.size * LABEL_H;
    if (y + LABEL_H > ATLAS) return null;
    g.font = font();
    const w = Math.min(ATLAS - 4, Math.ceil(g.measureText(text).width) + 8 * AS);
    g.clearRect(0, y, ATLAS, LABEL_H);
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 3.2 * AS;
    g.strokeStyle = PAPER;
    g.strokeText(text, 4 * AS, y + LABEL_H / 2);
    g.fillStyle = INK;
    g.fillText(text, 4 * AS, y + LABEL_H / 2);
    labels.set(text, (got = { y, w }));
    tex.needsUpdate = true;
    return got;
  };
  /** A count's badge (2 to 9, then 9+), in the atlas's second row of cells. */
  const badge = (n: number): number => {
    const k = Math.min(9, n);
    const key = `#${k}`;
    if (!labels.has(key)) {
      const x = (k - 2) * CELL, y = CELL;
      g.clearRect(x, y, CELL, CELL);
      g.beginPath();
      g.arc(x + CELL / 2, y + CELL / 2, 7 * AS, 0, Math.PI * 2);
      g.fillStyle = INK;
      g.fill();
      g.fillStyle = PAPER;
      g.font = font().replace(`${12 * AS}px`, `${10 * AS}px`);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(n > 9 ? '9+' : String(k), x + CELL / 2, y + CELL / 2 + AS * 0.5);
      g.textAlign = 'start';
      labels.set(key, { y, w: x });
      tex.needsUpdate = true;
    }
    return (k - 2) * CELL;
  };

  const pos = new Float32Array(MAX_QUADS * 4 * 2), uv = new Float32Array(MAX_QUADS * 4 * 2), alp = new Float32Array(MAX_QUADS * 4);
  const idx = new Uint16Array(MAX_QUADS * 6);
  for (let q = 0; q < MAX_QUADS; q++) idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 2));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alp, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  // (Positions are two numbers, in pixels: three's own bounding sphere would read a third.)
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { tAtlas: { value: tex }, uView: { value: new THREE.Vector2(1, 1) } },
    vertexShader: /* glsl */ `
      in vec2 position;
      in vec2 uv;
      in float alpha;
      uniform vec2 uView;
      out vec2 vUv;
      out float vA;
      void main(){
        vUv = uv;
        vA = alpha;
        gl_Position = vec4(position.x / uView.x * 2.0 - 1.0, 1.0 - position.y / uView.y * 2.0, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv;
      in float vA;
      uniform sampler2D tAtlas;
      out vec4 oColor;
      void main(){
        vec4 c = texture(tAtlas, vUv);
        oColor = vec4(c.rgb, c.a * vA);
      }`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: false,
    // (Laid in pixels with y down the screen, the quads wind the other way round: both sides are drawn.)
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  const scene = stillScene().add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let laidNow: LaidMark[] = [];
  let shownAlpha = 0;
  let n = 0;
  /** A quad: its four corners (CSS pixels), the atlas rectangle (pixels), its alpha. */
  const quad = (c: [number, number][], ax: number, ay: number, aw: number, ah: number, a: number): void => {
    if (n >= MAX_QUADS) return;
    const u0 = ax / ATLAS, v0 = 1 - ay / ATLAS, u1 = (ax + aw) / ATLAS, v1 = 1 - (ay + ah) / ATLAS;
    const uvs: [number, number][] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (let k = 0; k < 4; k++) {
      pos[(n * 4 + k) * 2] = c[k]![0];
      pos[(n * 4 + k) * 2 + 1] = c[k]![1];
      uv[(n * 4 + k) * 2] = uvs[k]![0];
      uv[(n * 4 + k) * 2 + 1] = uvs[k]![1];
      alp[n * 4 + k] = a;
    }
    n++;
  };
  const rect = (x: number, y: number, w: number, h: number): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return {
    scene,
    camera,
    update(marks, toScreen, width, height, alpha) {
      laidNow = layMarks(marks, toScreen, width, height);
      for (const m of laidNow) if (m.art === 'home' && !m.name && homeName) m.name = homeName;
      for (const m of laidNow) if (m.name && large.has(m.name)) m.name = undefined;
      shownAlpha = alpha;
      n = 0;
      (material.uniforms.uView!.value as THREE.Vector2).set(width, height);
      // (World 16) The names laid with the other writers' (./maplabels.ts): none over another or over a mark.
      const { asks, boxes } = labelAsks(laidNow, (name) => {
        const l = label(name);
        return l ? l.w / AS - 8 : name.length * 7;
      });
      const placed = resolveLabels(asks, boxes, { w: width, h: height });
      const askOf = new Map(asks.map((a) => [a.id, a]));
      for (const m of laidNow) {
        const i = ARTS.indexOf(m.art);
        const size = sizeOf(m.art);
        const [fx, fy] = anchorOf(m.art);
        const a = alpha * (m.faint ? 0.5 : 1);
        const ax = (i % 16) * CELL, ay = Math.floor(i / 16) * CELL;
        if (m.art === 'boat' || m.art === 'sails') {
          // Turned to her heading: bow up is north; the heading grows to the west (anticlockwise).
          const r = (-m.heading * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r), h = size / 2;
          const corner = (dx: number, dy: number): [number, number] => [m.x + dx * cs - dy * sn, m.y + dx * sn + dy * cs];
          quad([corner(-h, -h), corner(h, -h), corner(h, h), corner(-h, h)], ax, ay, CELL, CELL, a);
        } else quad(rect(m.x - size * fx, m.y - size * fy, size, size), ax, ay, CELL, CELL, a);
        if (m.count > 1) quad(rect(m.x + 4, m.y - size * fy - 6, 16, 16), badge(m.count), CELL, CELL, CELL, a);
        else if (m.name) {
          const l = label(m.name), ask = askOf.get(`mark:${m.id}`), k = placed.get(`mark:${m.id}`);
          const at = ask && k !== undefined ? ask.at[k] : null;
          // (The strip has 4 pixels of paper before the lettering, and stands LABEL_H tall about its middle.)
          if (l && at) quad(rect(at.x - 4, at.y + at.h / 2 - LABEL_H / AS / 2, l.w / AS, LABEL_H / AS), 0, l.y, l.w, LABEL_H, a);
        }
      }
      for (let k = n * 4; k < MAX_QUADS * 4; k++) alp[k] = 0;
      geo.setDrawRange(0, n * 6);
      (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.uv as THREE.BufferAttribute).needsUpdate = true;
      (geo.attributes.alpha as THREE.BufferAttribute).needsUpdate = true;
    },
    at(x, y) {
      return shownAlpha > 0.5 ? markAt(laidNow, x, y) : null;
    },
    laid: () => laidNow,
    dispose() {
      tex.dispose();
      material.dispose();
      geo.dispose();
    },
  };
}

/** (Fighting 48) What stands of hers that the mist's record knows nothing of: her runways. Told by who draws them. */
let own: readonly MapMark[] = [];
export const setOwnMarks = (list: readonly MapMark[]): void => void (own = list);
export const ownMarks = (): readonly MapMark[] => own;

/** The lamp a boat carries, as the view is told of it (setLamp): where she is and her heading. */
export interface Lamp {
  x: number;
  z: number;
  heading?: number;
}

/** Columns round a mark's point within which explored ground finds it: a town's island, a fort's walls, a raid's beach. */
export const FOUND_NEAR = { town: 10, fort: 8, raid: 6, sail: 2, goal: 6 } as const;

/** The mask's explored ground: a column seen (1) or lit (2). Without bytes nothing is. */
export function exploredOf(mask: { size?: number; bytes?: Uint8Array }): (x: number, z: number) => boolean {
  const { size, bytes } = mask;
  if (!bytes || !size) return () => false;
  return (x, z) => x >= 0 && z >= 0 && x < size && z < size && bytes[z * size + x]! > 0;
}

/**
 * The marks the mask asks for, only what she has found (World 16): home (the landing's fire) and each other great
 * light of hers not standing on a find (a relit beacon is its find's mark); each find the rules say was found (its
 * name beside it); a town (met, or its island explored: its banner and its name), a fort, a raid's longship, an
 * assault's sail and the far goal only where the ground under them was explored. A nation heard of has no smudge.
 */
export function marksOfMask(mask: {
  size?: number;
  bytes?: Uint8Array;
  lights?: readonly { x: number; z: number; great?: boolean; id?: string }[];
  goal?: { x: number; z: number };
  marks?: readonly { id: string; x: number; z: number; kind: string; name?: string; done?: boolean }[];
  towns?: readonly { id: string; x: number; z: number; name: string; met: boolean }[];
  raid?: { x: number; z: number } | null;
  forts?: readonly { id: string; x: number; z: number; name: string; beaten: boolean }[];
  sails?: readonly { x: number; z: number; heading: number }[];
  smudges?: readonly { id: string; x: number; z: number }[];
}): MapMark[] {
  const out: MapMark[] = [];
  const finds = mask.marks ?? [];
  const explored = exploredOf(mask);
  const found = (x: number, z: number, r: number): boolean => seenNear(explored, x, z, r);
  for (const l of mask.lights ?? []) {
    if (l.id === 'boat') continue;
    // (Towns, Stage 3: a survivor town's own light is theirs, not a lamp of the player's: its banner is its mark.)
    if (l.id?.startsWith('town:')) continue;
    if (l.id === 'fire') out.push({ id: 'home', x: l.x + 0.5, z: l.z + 0.5, art: 'home' });
    else if (l.great && !finds.some((f) => Math.hypot(f.x - l.x, f.z - l.z) < 2.5)) out.push({ id: l.id ?? `light@${l.x},${l.z}`, x: l.x + 0.5, z: l.z + 0.5, art: 'light' });
  }
  for (const f of finds) {
    const art = (ARTS as readonly string[]).includes(f.kind) ? (f.kind as MarkArt) : null;
    if (!art || !TAPPABLE.has(art)) continue;
    out.push({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, art, ...(f.name ? { name: f.name } : {}), faint: f.kind === 'wreck' && !!f.done });
  }
  // Stage 3: a town as its banner, its name beside it, once met or its island explored (tapped: `town:<id>` opens a met
  // one's card, `smoke:<id>` says an unmet one's line). Smoke seen over the mist from afar is not a find on the map.
  for (const t of mask.towns ?? []) {
    if (!t.met && !found(t.x, t.z, FOUND_NEAR.town)) continue;
    out.push({ id: `${t.met ? 'town' : 'smoke'}:${t.id}`, x: t.x + 0.5, z: t.z + 0.5, art: 'town', name: t.name });
  }
  if (mask.raid && found(mask.raid.x, mask.raid.z, FOUND_NEAR.raid)) out.push({ id: 'raiders', x: mask.raid.x + 0.5, z: mask.raid.z + 0.5, art: 'raiders' });
  // Stage 5a (Nations): a fort once its ground is explored, its name beside it (tapped: `fort:<id>`); an assault's sail
  // under way where she has explored (out in the mist it is not seen).
  for (const f of mask.forts ?? []) if (f.beaten || found(f.x, f.z, FOUND_NEAR.fort)) out.push({ id: `fort:${f.id}`, x: f.x + 0.5, z: f.z + 0.5, art: f.beaten ? 'fort-taken' : 'fort', name: f.name });
  (mask.sails ?? []).forEach((s, i) => {
    if (found(s.x, s.z, FOUND_NEAR.sail)) out.push({ id: `sails:${i}`, x: s.x + 0.5, z: s.z + 0.5, art: 'sails', heading: s.heading });
  });
  if (mask.goal && found(mask.goal.x, mask.goal.z, FOUND_NEAR.goal)) out.push({ id: 'goal', x: mask.goal.x + 0.5, z: mask.goal.z + 0.5, art: 'goal' });
  return out;
}
