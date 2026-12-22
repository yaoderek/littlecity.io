// (Platform 33) A big world's pieces drawn off the page's thread. The view asks for the pieces it is about to need (the
// chunks coming in, far wonders, districts just worked out) and puts each in its pool once it is back, already packed:
// a copy of its vertices, where drawing one was up to 20 ms of a frame. What the player builds is drawn here and now, as ever.
// Made by the shell (src/app/town-worker.ts), which knows the districts the pieces stand in.

import type { Mat4Like } from '@/core/mat4';
import type { Structure } from '@/resolve/plan';
import type { Packed } from './pool';

export interface BuiltPiece {
  /** The hash of the structure it draws. */
  hash: number;
  packed: Packed;
  anchors: Record<string, Mat4Like>;
  /** Milliseconds it took to draw. */
  ms: number;
}

export interface PieceMaker {
  /**
   * Whether a piece as it is now is here ('here': `take` it), being drawn or about to be ('waits': asked for by this,
   * ask again next frame), or cannot be drawn off the page ('no': draw it yourself).
   */
  ask(s: Structure): 'here' | 'waits' | 'no';
  /** The piece, handed over (null: it is not here). */
  take(s: Structure): BuiltPiece | null;
  /** Once a frame, after the asking: opens what came back and sends out what was asked for. */
  step(): void;
}
