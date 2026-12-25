// The film's title, brushed: two words by the film's one hand (./hand.ts). Owner: Slice.
// (A name, not a sentence: the same in every language, as on the box.)

import { clamp, hash } from '../../films/ink/maths';
import { written } from './hand';

/** Writes it: `k` 0 to 1 how far the hand has come, `off` 0 to 1 how far it is washed away again; the middle of it at (x, y), `wide` across. */
export function writeTitle(g: CanvasRenderingContext2D, k: number, x: number, y: number, wide: number, colour: string, off = 0): void {
  const { dabs, long } = written('Little Empire', 26, 0.62), s = wide / long;
  g.save();
  g.translate(x - wide / 2, y + s * 0.6);
  g.transform(1, -0.02, -0.1, 1, 0, 0);
  g.fillStyle = colour;
  for (const p of dabs) {
    if (p.at > k) break;
    // (Each touch lifts, thins and runs, from the side the water comes from.)
    const go = off > 0 ? clamp(off * 2.1 - (p.x / long) * 0.75 - hash(Math.floor(p.x * 3), 1) * 0.35) : 0, r = p.r * (1 - go) * s;
    if (r < 0.1) continue;
    g.beginPath();
    g.ellipse((p.x + go * go * 1.6) * s, -(p.y + go * go * 0.6 * (hash(Math.floor(p.x * 5), 2) - 0.2)) * s, r * 1.12, r * 0.86, -0.7, 0, 6.2832);
    g.fill();
  }
  g.restore();
}
