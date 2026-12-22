// What the cards of her harbour share (Home 18): a thing in the world as a box seen on the screen, its outline to glow, and
// a card stood beside it, never over it, on the side with room. Owner: Home.

import type { Vec3 } from '@/core/mat4';
import type { Box3 } from '@/life/lights/ships/yard-hover';
import { outline, type Pt } from '@/life/lights/sea/tag-spots';
import { cardBandIn } from '../bounds';

/** A box's outline on the screen and its highest point, or null (behind the eye). */
export function boxOnScreen(b: Box3, at: (p: Vec3) => readonly [number, number]): { shapes: Pt[][]; tag: Pt } | null {
  const pts: Pt[] = [];
  for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) pts.push(at([x, y, z]) as Pt);
  if (pts.some((q) => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) return null;
  const s = outline(pts);
  return { shapes: [s], tag: s.reduce((a, q) => (q[1] < a[1] ? q : a), s[0]!) };
}

/** Stands a card beside these points: right of them if it fits there, else left. */
export function standBeside(root: HTMLElement, card: HTMLElement, pts: readonly Pt[]): void {
  if (!pts.length) return;
  card.classList.add('lc-trade-card-beside');
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), W = root.clientWidth || window.innerWidth, w = card.offsetWidth || 290, h = card.offsetHeight || 170;
  const { ceiling, floor } = cardBandIn(root);
  const left = x1 + 20 + w <= W - 10 ? x1 + 20 : Math.max(10, x0 - 20 - w);
  const top = Math.min(Math.max(ceiling, (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2), floor - h);
  const to = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  if (card.style.transform !== to) card.style.transform = to;
}

/** Plays the "no" shake on what a price could not pay. */
export function shake(n: Element | null): void {
  if (!n) return;
  n.classList.remove('lc-shake');
  void (n as HTMLElement).offsetWidth;
  n.classList.add('lc-shake');
}
