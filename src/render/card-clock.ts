// (Platform 33) The card's own time for a frame now and then, asked without waiting for it: what the pacer (./pacer.ts)
// goes by. Chrome's timer queries; a browser without them (Safari, Firefox) tells nothing. Owner: Render.

/** One frame in so many is timed. */
const TIMED_EVERY = 6;

export interface CardClock {
  /** Before a frame's drawing: whether this one is timed (`end` after it, then). */
  begin(): boolean;
  end(): void;
  /** Hands over the times found since last asked (ms). */
  take(told: (ms: number) => void): void;
}

export function createCardClock(gl: WebGL2RenderingContext): CardClock | null {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  if (!ext) return null;
  const waiting: WebGLQuery[] = [], spare: WebGLQuery[] = [];
  let frames = 0;
  return {
    begin() {
      if (frames++ % TIMED_EVERY || waiting.length > 3) return false;
      const q = spare.pop() ?? gl.createQuery();
      if (!q) return false;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      waiting.push(q);
      return true;
    },
    end() {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
    },
    take(told) {
      while (waiting.length && gl.getQueryParameter(waiting[0]!, gl.QUERY_RESULT_AVAILABLE)) {
        const q = waiting.shift()!;
        const ms = (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6;
        // (Disjoint: the card changed its clock or went away in between; the time means nothing.)
        if (ms > 0 && ms < 1000 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) told(ms);
        spare.push(q);
      }
    },
  };
}
