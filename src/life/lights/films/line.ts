// A line laid point by point, and read by the way along it (Slice 06): what a film's long beast lies along. Nothing is made
// after it is. Pure. Owner: Slice.

export class Line {
  private readonly p: Float64Array;
  private readonly far: Float64Array;
  private n = 0;
  constructor(most: number) {
    this.p = new Float64Array(most * 3);
    this.far = new Float64Array(most);
  }
  clear(): void {
    this.n = 0;
  }
  add(x: number, y: number, z: number): void {
    const { p, far, n } = this, a = n * 3;
    if (n >= far.length) return;
    p[a] = x;
    p[a + 1] = y;
    p[a + 2] = z;
    far[n] = n === 0 ? 0 : far[n - 1]! + Math.hypot(x - p[a - 3]!, y - p[a - 2]!, z - p[a - 1]!);
    this.n = n + 1;
  }
  get long(): number {
    return this.n ? this.far[this.n - 1]! : 0;
  }
  /** The point `s` along it into `out`; before its start and past its end, straight on down under the sea. */
  at(s: number, out: Float64Array): void {
    const { p, far, n } = this;
    const over = s < 0 ? -s : Math.max(0, s - far[n - 1]!), w = Math.max(0, Math.min(far[n - 1]!, s));
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (far[mid]! <= w) lo = mid;
      else hi = mid;
    }
    const u = (w - far[lo]!) / Math.max(1e-6, far[hi]! - far[lo]!);
    for (let i = 0; i < 3; i++) out[i] = p[lo * 3 + i]! + (p[hi * 3 + i]! - p[lo * 3 + i]!) * u;
    out[1] = out[1]! - over;
  }
}
