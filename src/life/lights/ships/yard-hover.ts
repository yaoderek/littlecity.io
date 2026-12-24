// (Sea 34) Pointing at the shipyard, and clicking it. Owner: Sea.
//
// Derek, 2026-12-19: "restructure the boat buying menus and like the clicking on shipyard mechanic to be more intuitive
// and just better." Before, the yard was a sphere round its slip's middle that a click with a piece in hand never
// reached (the piece went down on the yard), and nothing showed it could be clicked.
//
//   which      the yard's own pieces as boxes in the world (each Dock of the slip and the quay, the small house, the tall
//              house; over the slip, room for the hull on it): a ray that meets one of them is on the yard. Nothing else
//              is: a piece put down beside the yard goes down as before.
//   the click  opens the yard's card with an empty hand (the town's taps, ../taps.ts `card`). (Home 30) With a Dock or a
//              House in hand it builds onto the yard (src/ui/lights/onto-yard.ts), on a pale square the whole part.
//   the look   in the builder's view, the whole yard glows as a ship of hers does under the pointer (the same warm
//              light, ../fighting/fleet/pier-helm.css), the pointer is a hand, and a small "Shipyard" tag stands over it.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Boatyard, Yard } from '@/empire/lights-api';
import { HOUSE_LEVEL, houseColumns } from '@/empire/lights/sea/boatyard';
import { PART_OF, type PieceKind } from '@/empire/lights/sea/yard';
import { t } from '@/i18n';
import type { V3 } from '../taps';
import { outline, type Pt } from '../sea/tag-spots';
import '../fighting/fleet/pier-helm.css';
import './yard-hover.css';

/** A box in the world: its smallest and largest corners. */
export interface Box3 {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
}

/** Over the slip, the room a hull on it takes (world units above the deck): her ribs, planks and mast. */
export const SLIP_ROOM = 2.2;
/** A house's roof above its last storey (world units). */
const ROOF = 0.75;

/** (Home 30: Houses built on in a shape of her own stand on the land, so do they.) */
const isHouse = (p: { kind: PieceKind; y: number }): boolean => (p.kind === 'more' ? p.y > 0 : PART_OF[p.kind].piece === 'house');
/** (Sea 43) What is pointed at of a yard: a shipyard's pieces; of a Boatyard its house too. */
export type Pointed = Pick<Yard, 'pieces'> & Partial<Pick<Boatyard, 'house' | 'rot'>>;
/** The Boatyard's house above its floor: its walls and roof, low at the paint shop's end (world units). */
const BOATHOUSE = 1.8, PAINT_SHOP = 0.95;
function houseBoxes(y: Pointed): Box3[] {
  if (y.house === undefined || y.rot === undefined) return [];
  const y0 = HOUSE_LEVEL * CELL_H;
  return houseColumns({ house: y.house, rot: y.rot }).map((c, i) => ({ x0: c.x, y0, z0: c.z, x1: c.x + 1, y1: y0 + (i % 3 === 2 ? PAINT_SHOP : BOATHOUSE), z1: c.z + 1 }));
}

/** The yard's pieces as boxes in the world (empty: a yard drawn as the base game's, not of pieces). */
export function yardBoxes(y: Pointed): Box3[] {
  const out: Box3[] = houseBoxes(y);
  for (const p of y.pieces ?? []) {
    const house = isHouse(p);
    const y0 = house ? p.y * CELL_H : 0;
    const y1 = house ? (p.y + (p.kind === 'more' ? p.n : PART_OF[p.kind].storeys)) * CELL_H + ROOF : p.kind === 'slip' ? SEA_Y + SLIP_ROOM : CELL_H;
    p.cols.forEach((c, i) => out.push({ x0: c.x, y0, z0: c.z, x1: c.x + 1, y1: house && p.tops ? p.tops[i]! * CELL_H + ROOF : y1, z1: c.z + 1 }));
  }
  return out;
}

/** How far along a ray (o, unit d) a box is first met, or null (the slab test). */
export function rayBox(o: V3, d: V3, b: Box3): number | null {
  let t0 = 0, t1 = Infinity;
  for (const [oo, dd, lo, hi] of [
    [o.x, d.x, b.x0, b.x1],
    [o.y, d.y, b.y0, b.y1],
    [o.z, d.z, b.z0, b.z1],
  ] as const) {
    if (Math.abs(dd) < 1e-9) {
      if (oo < lo || oo > hi) return null;
      continue;
    }
    let a = (lo - oo) / dd, c = (hi - oo) / dd;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return null;
  }
  return t0;
}

/** Whether a ray (o, unit d) lands on a pale square of the yard's next part (where its pieces go: a click builds it). */
export function onNextPart(y: Pick<Yard, 'grow'>, o: V3, d: V3): boolean {
  const g = y.grow;
  if (!g || !g.cols.length || !(d.y < -1e-6)) return false;
  const top = PART_OF[g.part].piece === 'house' ? g.y * CELL_H : SEA_Y;
  const k = (top - o.y) / d.y;
  if (!(k > 0)) return false;
  const x = o.x + d.x * k, z = o.z + d.z * k;
  return g.cols.some((c) => x >= c.x && x < c.x + 1 && z >= c.z && z < c.z + 1);
}

/** How far along a ray the yard is met (its nearest box), or null: missed, or on a pale square of its next part. */
export function yardHit(y: Pointed & Pick<Yard, 'grow'>, o: V3, d: V3): number | null {
  if (onNextPart(y, o, d)) return null;
  let best: number | null = null;
  for (const b of yardBoxes(y)) {
    const k = rayBox(o, d, b);
    if (k !== null && (best === null || k < best)) best = k;
  }
  return best;
}

/** A box's eight corners. */
const corners = (b: Box3): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) out.push([x, y, z]);
  return out;
};

/** What the hover draws a yard with: each piece's outline on the screen (the slip's without the hull's room), and the tag's foot. */
export function yardOnScreen(y: Pointed, toScreen: (p: [number, number, number]) => readonly [number, number]): { shapes: Pt[][]; tag: Pt } | null {
  const pieces = y.pieces ?? [], boathouse = houseBoxes(y);
  if (!pieces.length && !boathouse.length) return null;
  const shapes: Pt[][] = [];
  let top: Pt | null = null;
  if (boathouse.length) {
    const pts = boathouse.flatMap((b) => corners(b).map((c) => toScreen(c) as Pt));
    if (pts.every((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]))) {
      shapes.push(outline(pts));
      top = pts.reduce((a, q) => (q[1] < a[1] ? q : a), pts[0]!);
    }
  }
  for (const p of pieces) {
    const house = isHouse(p);
    // (The glow lies on what stands: the Docks' decks and the houses whole, not the air over the slip.)
    const boxes = yardBoxes({ pieces: [p] }).map((b) => (p.kind === 'slip' ? { ...b, y1: CELL_H } : b));
    const pts: Pt[] = [];
    for (const b of boxes) for (const c of corners(b)) pts.push(toScreen(c) as Pt);
    if (pts.some((q) => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) continue;
    // Each house is one shape; the Docks of a slip or a quay one shape each (a run of Docks is a convex strip).
    shapes.push(outline(pts));
    const hi = house ? pts.reduce((a, q) => (q[1] < a[1] ? q : a), pts[0]!) : null;
    if (hi && (!top || hi[1] < top[1])) top = hi;
  }
  if (!shapes.length) return null;
  if (!top) {
    // No house yet: over the middle of the slip's deck.
    const all = shapes.flat();
    const minY = Math.min(...all.map((q) => q[1]));
    top = [all.reduce((a, q) => a + q[0], 0) / all.length, minY];
  }
  return { shapes, tag: top };
}

/** The glow and the tag over the yard under the pointer, in a layer over the town. */
export class YardHover {
  private svg: SVGSVGElement | null = null;
  private g: SVGGElement | null = null;
  private tag: HTMLElement | null = null;
  private drawn = '';
  /** Which yard glows now ('' none). */
  on = '';

  constructor(private readonly parent: HTMLElement) {}

  /** Each frame: the yard under the pointer and its outline on the screen, or null. */
  paint(key: string | null, shape: { shapes: Pt[][]; tag: Pt } | null, word = t('Shipyard')): void {
    if (!this.svg) {
      const NS = 'http://www.w3.org/2000/svg';
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('class', 'lc-ship-glow lc-yard-glow');
      this.svg.dataset.ui = 'yard-glow';
      this.g = document.createElementNS(NS, 'g');
      this.svg.appendChild(this.g);
      this.tag = document.createElement('div');
      this.tag.className = 'lc-yard-tag';
      this.tag.dataset.ui = 'yard-tag';
      this.tag.hidden = true;
      this.parent.prepend(this.svg, this.tag);
    }
    const show = !!key && !!shape;
    // (Platform 31: asked every frame, the page written only when it changes.)
    if (show !== (this.on !== '')) {
      this.svg.classList.toggle('lc-ship-glow-on', show);
      this.tag!.hidden = !show;
    }
    this.on = show ? key! : '';
    if (!show) return;
    const d = shape!.shapes.map((s) => `M${s.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`).join('');
    if (d !== this.drawn) {
      this.drawn = d;
      this.g!.innerHTML = `<path class="lc-ship-glow-hull" d="${d}"/>`;
    }
    if (this.tag!.textContent !== word) this.tag!.textContent = word;
    if (this.tag!.hidden !== !word) this.tag!.hidden = !word;
    const at = `translate(${shape!.tag[0].toFixed(0)}px, ${shape!.tag[1].toFixed(0)}px)`;
    if (this.tag!.style.transform !== at) this.tag!.style.transform = at;
  }

  dispose(): void {
    this.svg?.remove();
    this.tag?.remove();
    this.svg = null;
    this.tag = null;
  }
}
