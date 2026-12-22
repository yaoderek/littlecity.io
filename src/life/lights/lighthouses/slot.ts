// What stands beside a light (Lighthouses 05, 10): a lighthouse's own things, drawn with its tower.
//
// ./towers.show.ts draws every light's tower. A lighthouse's `<name>.show.ts` may draw what stands beside it (the
// keeper's hut at Firstlight, the wreckers' false light at their rock), and, while it is dark, the tower itself in some
// state of its own (the Fallen Tower, in its pieces):
//
//   const off = drawLighthouse({ n: 4, show(seen, stage) { … } });   // in its system's `create`
//   off();                                                          // in its `dispose`
//
// Its `show` is told each time anything of it changes: its state or the side it is seen from (and once when it first
// comes in sight; `null` when it is out of sight or the game is put away). Two drawings for one number throw.
import type { LifeStage } from '@/life/api';

/** A lighthouse as its drawing is told it. */
export interface LighthouseSeen {
  n: number;
  id: string;
  state: 'dead' | 'contested' | 'lit';
  /** Its tower's foot, and the yaw from there toward its landing (the side she lies off). */
  foot: { x: number; y: number; z: number };
  front: number;
}

export interface LighthouseDrawing {
  /** The light it draws. */
  n: number;
  /** While it is dark it draws the tower itself: ./towers.show.ts draws none till it is lit. */
  dark?: boolean;
  /** Draw it so (when it first comes in sight and each time its state or its side changes); null: take it away. */
  show(seen: LighthouseSeen | null, stage: LifeStage): void;
}

const drawings = new Map<number, LighthouseDrawing>();

/** Speak for a light's drawing. Returned: gives it back. */
export function drawLighthouse(d: LighthouseDrawing): () => void {
  if (drawings.has(d.n)) throw new Error(`drawLighthouse: number ${d.n} is already drawn by another show`);
  drawings.set(d.n, d);
  return () => {
    if (drawings.get(d.n) === d) drawings.delete(d.n);
  };
}

/** The drawing that speaks for this light, or null. */
export function drawingOf(n: number): LighthouseDrawing | null {
  return drawings.get(n) ?? null;
}

/** One light told to its own drawing, when anything of it has changed since it was last told (`told`: what each was last told as). */
export function tell(told: Map<number, string>, n: number, seen: LighthouseSeen | null, stage: LifeStage): void {
  const drawing = drawingOf(n);
  if (!drawing) return;
  const key = seen ? `${seen.state}|${seen.front.toFixed(2)}` : 'unseen';
  if (told.get(n) === key) return;
  told.set(n, key);
  drawing.show(seen, stage);
}
