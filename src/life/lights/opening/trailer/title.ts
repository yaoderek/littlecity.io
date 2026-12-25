// The film's title, brushed: two words as the strokes of one brush, laid down in the order a hand would. Owner: Slice.
// (A name, not a sentence: the same in every language, as on the box.)

type P = readonly [number, number];
/** Each letter: its width, and its strokes as points the brush goes through (y up from the line; a small letter 1 high). */
const LETTERS: Record<string, { w: number; s: readonly (readonly P[])[] }> = {
  L: { w: 1.22, s: [[[0.12, 1.72], [0.32, 2.02], [0.56, 2.08], [0.44, 1.25], [0.3, 0.3], [0.24, 0.05], [0.5, 0.02], [0.92, 0.05], [1.3, 0.26]]] },
  i: { w: 0.5, s: [[[0.2, 1], [0.17, 0.5], [0.2, 0.08], [0.38, 0.04], [0.56, 0.24]], [[0.27, 1.42], [0.31, 1.5]]] },
  t: { w: 0.62, s: [[[0.34, 1.68], [0.25, 0.8], [0.24, 0.14], [0.38, 0.02], [0.62, 0.2]], [[-0.02, 1.0], [0.3, 1.07], [0.68, 1.09]]] },
  l: { w: 0.5, s: [[[0.33, 2.1], [0.23, 1.1], [0.2, 0.2], [0.32, 0.02], [0.54, 0.2]]] },
  e: { w: 0.86, s: [[[0.12, 0.5], [0.5, 0.58], [0.74, 0.8], [0.56, 1.02], [0.25, 0.9], [0.1, 0.48], [0.26, 0.08], [0.56, 0.02], [0.9, 0.3]]] },
  E: { w: 1.24, s: [[[1.12, 1.8], [0.8, 2.08], [0.38, 1.9], [0.36, 1.36], [0.8, 1.12], [0.42, 1.02], [0.12, 0.58], [0.3, 0.1], [0.76, 0.02], [1.22, 0.38]]] },
  m: { w: 1.32, s: [[[0.12, 1], [0.16, 0.5], [0.1, 0.02]], [[0.14, 0.56], [0.36, 0.98], [0.56, 0.88], [0.56, 0.4], [0.52, 0.02]], [[0.55, 0.56], [0.8, 0.98], [1.0, 0.86], [0.99, 0.35], [1.06, 0.06], [1.34, 0.22]]] },
  p: { w: 0.94, s: [[[0.22, 1.02], [0.15, 0.2], [0.04, -0.86]], [[0.17, 0.66], [0.45, 1.02], [0.77, 0.8], [0.7, 0.28], [0.42, 0.02], [0.17, 0.18]]] },
  r: { w: 0.62, s: [[[0.12, 1], [0.16, 0.5], [0.12, 0.02]], [[0.15, 0.56], [0.36, 0.96], [0.66, 0.9]]] },
  ' ': { w: 0.62, s: [] },
};
const WORDS = 'Little Empire';

interface Dab { x: number; y: number; r: number; at: number }
let dabs: Dab[] | null = null;
let long = 0;
/** Every touch of the brush, in order; `at` 0 to 1 through the writing. */
function laid(): Dab[] {
  if (dabs) return dabs;
  const out: Dab[] = [];
  let x = 0, ink = 0;
  for (const c of WORDS) {
    const l = LETTERS[c]!;
    for (const s of l.s) {
      const n = (s.length - 1) * 26;
      for (let i = 0; i <= n; i++) {
        const f = (i / n) * (s.length - 1), j = Math.min(s.length - 2, Math.floor(f)), k = f - j, a = s[Math.max(0, j - 1)]!, b = s[j]!, d = s[j + 1]!, e = s[Math.min(s.length - 1, j + 2)]!;
        const q = (m: 0 | 1): number => 0.5 * (2 * b[m] + (d[m] - a[m]) * k + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * k * k + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * k * k * k);
        const u = i / n, px = q(0), py = q(1), was = out.at(-1);
        // (Heavy on the way down, light on the way up; a pointed end.)
        const down = i > 0 && was ? Math.max(-1, Math.min(1, ((was.y - py) / (Math.hypot(was.x - x - px, was.y - py) || 1)))) : 0.5;
        const r = (0.075 + 0.05 * down) * Math.min(1, 0.35 + u * 5) * Math.min(1, 0.12 + (1 - u) * 3.2);
        ink += 1;
        out.push({ x: x + px, y: py, r, at: ink });
      }
      ink += 6;
    }
    x += l.w;
  }
  long = x;
  for (const d of out) d.at /= ink;
  return (dabs = out);
}

/** Writes it: `k` 0 to 1 how far the hand has come; the middle of it at (x, y), `wide` across. */
export function writeTitle(g: CanvasRenderingContext2D, k: number, x: number, y: number, wide: number, colour: string): void {
  const d = laid(), s = wide / long;
  g.save();
  g.translate(x - wide / 2, y + s * 0.6);
  g.transform(1, -0.02, -0.1, 1, 0, 0);
  g.fillStyle = colour;
  for (const p of d) {
    if (p.at > k) break;
    g.beginPath();
    g.ellipse(p.x * s, -p.y * s, p.r * s * 1.12, p.r * s * 0.86, -0.7, 0, 6.2832);
    g.fill();
  }
  g.restore();
}
