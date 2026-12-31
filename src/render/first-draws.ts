// What is drawn once before it is needed (Platform 33). Owner: Render (Perf).
//
// A shader is built in two halves. Linking it can be done in the background, and is (three's compileAsync). The other
// half, the card's own program for one kind of target and one way of blending, the driver makes when the shader is first
// DRAWN so, and everything waits for it: on a Mac 60 to 400 ms for each of the page's big ones, on every visit, longer
// on the first after a publish. Linked ahead or not, taking the helm stood still for a second, and the map, the first
// piece in hand and a step of the sharpness for a third of one each.
//
// So each is drawn once behind the loader: a triangle of nothing, or the page under what the frame draws over it, into
// a target of the same kind. One a frame, as each is linked, so the loader goes on moving between them.

import type * as THREE from 'three';

export interface FirstDraw {
  /** What it is, for the tools. */
  name: string;
  scene: THREE.Object3D;
  camera: THREE.Camera;
  /** The kind of target it is drawn into (its size does not matter); null: the page. */
  target: THREE.WebGLRenderTarget | null;
  /** Drawn with the depth reversed (the eye's passes). */
  reversed?: boolean;
  /** (Platform 36) It can wait: the loader goes without it, and it is drawn in one of the frames after. */
  later?: boolean;
}

export interface FirstDraws {
  /** More to draw, once linked. */
  add(draws: readonly FirstDraw[]): void;
  /** Draws the next one that is linked. Call once a frame, before what the frame draws on the page. Whether all are drawn. */
  step(): boolean;
  /** Whether one that cannot wait is linked, to be drawn now. */
  ready(): boolean;
  /** How many are still to be drawn. */
  readonly left: number;
  /** Whether all are drawn; `needed`: all that cannot wait. */
  done(needed?: boolean): boolean;
}

type Drawer = Pick<THREE.WebGLRenderer, 'compileAsync' | 'getRenderTarget' | 'setRenderTarget' | 'render'> & { state: { buffers: { depth: { setReversed(on: boolean): void } } } };

/** `met`: whether what it is drawn with has been asked all three asks of a program it first draws with (index.ts: one a frame); not yet: it waits. */
export function createFirstDraws(renderer: Drawer, met: (scene: THREE.Object3D) => boolean = () => true): FirstDraws {
  const waiting: { draw: FirstDraw; linked: boolean }[] = [];
  return {
    add(draws) {
      const was = renderer.getRenderTarget();
      for (const draw of draws) {
        const w = { draw, linked: false };
        waiting.push(w);
        // (A program is made for the target bound when it is asked for.)
        renderer.setRenderTarget(draw.target);
        const done = (): void => void (w.linked = true);
        renderer.compileAsync(draw.scene, draw.camera).then(done, done);
      }
      renderer.setRenderTarget(was);
    },
    step() {
      const needed = waiting.findIndex((w) => w.linked && !w.draw.later), i = needed >= 0 ? needed : waiting.findIndex((w) => w.linked);
      if (i < 0) return waiting.length === 0;
      if (!met(waiting[i]!.draw.scene)) return false;
      const { draw } = waiting.splice(i, 1)[0]!;
      // (Told to the tools: the page waits for nothing here, the next pictures may.)
      performance.mark(`lc:first:${draw.name}`);
      const was = renderer.getRenderTarget(), depth = renderer.state.buffers.depth;
      renderer.setRenderTarget(draw.target);
      if (draw.reversed) depth.setReversed(true);
      renderer.render(draw.scene, draw.camera);
      if (draw.reversed) depth.setReversed(false);
      renderer.setRenderTarget(was);
      return waiting.length === 0;
    },
    get left() {
      return waiting.length;
    },
    ready: () => waiting.some((w) => w.linked && !w.draw.later),
    done: (needed = false) => (needed ? waiting.every((w) => w.draw.later) : waiting.length === 0),
  };
}
