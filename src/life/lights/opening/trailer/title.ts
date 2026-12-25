// The film's title, brushed: two words by the film's one hand (./hand.ts). Owner: Slice.
// (A name, not a sentence: the same in every language, as on the box.)

import { written } from './hand';

/** Writes it: `k` 0 to 1 how far the hand has come; the middle of it at (x, y), `wide` across. */
export function writeTitle(g: CanvasRenderingContext2D, k: number, x: number, y: number, wide: number, colour: string): void {
  const { dabs, long } = written('Little Empire', 26, 0.62), s = wide / long;
  g.save();
  g.translate(x - wide / 2, y + s * 0.6);
  g.transform(1, -0.02, -0.1, 1, 0, 0);
  g.fillStyle = colour;
  for (const p of dabs) {
    if (p.at > k) break;
    g.beginPath();
    g.ellipse(p.x * s, -p.y * s, p.r * s * 1.12, p.r * s * 0.86, -0.7, 0, 6.2832);
    g.fill();
  }
  g.restore();
}
