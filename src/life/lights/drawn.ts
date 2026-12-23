// (Platform 33) A drawing laid over the picture, drawn again only when it would come out another. Owner: Render.
//
// The glows, the far stacks, the chart's marks and the map's wash are drawn on canvases over the picture. Each was wiped
// whole and drawn afresh every frame, also when nothing on it had moved; a browser then paints that whole screen again,
// sixty times a second (in Safari on a phone the interface's own full-screen layer with it). So each says first what it
// is to be drawn from, and wipes only the part it drew on.

/** Moves smaller than this many CSS pixels are not drawn. */
export const STEP = 0.25;

export class Drawn {
  private was: number | null = null;
  private now = 0;
  private x0 = Infinity;
  private y0 = Infinity;
  private x1 = -Infinity;
  private y1 = -Infinity;

  /** What it is to be drawn from follows (`of`). */
  begin(): this {
    this.now = 0x811c9dc5 | 0;
    return this;
  }

  /** One more thing it is drawn from: `v` in steps of `step` (left out: a whole number). */
  of(v: number, step = 1): this {
    const h = Math.imul(this.now ^ Math.round(v / step), 0x01000193);
    this.now = h ^ (h >>> 15);
    return this;
  }

  /** True if that is what it was drawn from last: it stays as it is. Else it counts as drawn from it from here on. */
  same(): boolean {
    if (this.was === this.now) return true;
    this.was = this.now;
    return false;
  }

  /** The next one is drawn whatever it is drawn from. */
  forget(): void {
    this.was = null;
  }

  /** It was drawn on from (x0, y0) to (x1, y1), CSS pixels. */
  covers(x0: number, y0: number, x1: number, y1: number): void {
    this.x0 = Math.min(this.x0, x0);
    this.y0 = Math.min(this.y0, y0);
    this.x1 = Math.max(this.x1, x1);
    this.y1 = Math.max(this.y1, y1);
  }

  /** What was drawn is wiped, and no more than that (a pixel round it for its soft edge). `g` in CSS pixels. */
  wipe(g: Pick<CanvasRenderingContext2D, 'clearRect'>): void {
    if (this.x1 > this.x0 && this.y1 > this.y0) {
      const x = Math.floor(this.x0) - 1, y = Math.floor(this.y0) - 1;
      g.clearRect(x, y, Math.ceil(this.x1) + 1 - x, Math.ceil(this.y1) + 1 - y);
    }
    this.x0 = this.y0 = Infinity;
    this.x1 = this.y1 = -Infinity;
  }
}
