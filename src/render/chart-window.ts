// (Sea 26) The helm's small chart: the world map's own painting (./worldmap-pass.ts: its land in the map's colours,
// the same mist, the warm haze over the water she has explored) seen straight down, north up, over a small square
// round a point. Drawn into a small picture of its own (a few hundred pixels a side, no depth) only when asked, at
// most once a frame, and read back without waiting on the graphics card (three's readRenderTargetPixelsAsync), for
// the sea's layer to lay on the page (src/life/lights/sea/chart/). Nothing is drawn while nobody asks; no full-screen
// target. The map pass's own uniforms are set for it and put back at once, so the page's map is as it was.
//
// (Platform 28) Never read back. The picture was read into the page's memory (three's readRenderTargetPixelsAsync) and
// the page waited on the card for it, though the card was done: 1 to 140 ms each time, four times a second at the helm,
// a stutter in time with the chart's painting. Now it is drawn into a corner of the page's own drawing buffer before
// the frame (whose picture covers all of it after) and taken from there as an ImageBitmap, a copy made on the card;
// the chart shows that bitmap as it is (its rows bottom first: `flipped`, the chart turns it over). Only where that
// cannot be done (the map showing, a screen smaller than the picture, no createImageBitmap) is it read back as before,
// and then only at the start of a frame once the card is done with all before it.
//
// The picture comes back top row first as north: the pass's `up` points south, and a render target's first row is
// its bottom (ndc −1), so the rows need no turning over.

import * as THREE from 'three';
import { SEA_Y } from '@/core/grid';
import type { WorldMapPass } from './worldmap-pass';

/** What the chart is asked for: the middle (columns), how many columns across, its pixels a side, CSS pixels a column. */
export interface ChartAsk {
  x: number;
  z: number;
  span: number;
  px: number;
  css: number;
}

/**
 * A finished picture: what it was asked for, and its bitmap: rows top first, north up, or (`flipped`) bottom first,
 * north down (to be shown turned over, top to bottom).
 */
export interface ChartPicture extends ChartAsk {
  bitmap: ImageBitmap;
  flipped: boolean;
}

export interface ChartWindow {
  /** The latest ask wins; `done` is called once with its picture (never while the map's painting is not there yet). */
  ask(a: ChartAsk, done: (p: ChartPicture) => void): void;
  /**
   * Once a frame where the map pass is stepped: draws what was asked, if anything was and the painting is there.
   * `screen`: this frame's picture will cover the whole page (the 3D view drawn, no map showing), so a corner of the
   * page's drawing buffer may be borrowed before it.
   */
  step(renderer: THREE.WebGLRenderer, pass: WorldMapPass, screen?: boolean): void;
  /** At the very start of every frame, before anything is drawn: a picture read back once the card is done with it. */
  begin(renderer: THREE.WebGLRenderer): void;
  dispose(): void;
}

/** The picture's pixels a side at most: the small chart's (a 2x screen's 200 CSS pixels and a margin) well under it, (Home 31) the world map's at the helm. */
const MOST = 1024;

export function createChartWindow(): ChartWindow {
  let rt: THREE.WebGLRenderTarget | null = null;
  let want: { a: ChartAsk; done: (p: ChartPicture) => void } | null = null;
  let buf: Uint8Array<ArrayBuffer> | null = null;
  /** The picture being read: its pixel buffer on the card, the fence after its read, and the one after the frame it was drawn in. */
  let reading: { a: ChartAsk; done: (p: ChartPicture) => void; px: number; target: THREE.WebGLRenderTarget; read: WebGLSync | null; frame: WebGLSync | null } | null = null;
  let pbo: WebGLBuffer | null = null;
  /** A bitmap being taken off the page's drawing buffer. */
  let taking = false;
  let pboBytes = 0;
  let gl: WebGL2RenderingContext | null = null;
  const keep = { eye: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), forward: new THREE.Vector3(), persp: 0 };
  const viewWas = new THREE.Vector4();
  /** The map pass's own uniforms as they were before the picture (the page's map is as it was). */
  const putBack = (u: Record<string, THREE.IUniform>, alpha: number, css: number): void => {
    (u.uEye!.value as THREE.Vector3).copy(keep.eye);
    (u.uRight!.value as THREE.Vector3).copy(keep.right);
    (u.uUp!.value as THREE.Vector3).copy(keep.up);
    (u.uForward!.value as THREE.Vector3).copy(keep.forward);
    u.uPersp!.value = keep.persp;
    u.uAlpha!.value = alpha;
    u.uCss!.value = css;
  };
  const drop = (): void => {
    if (reading && gl) {
      if (reading.read) gl.deleteSync(reading.read);
      if (reading.frame) gl.deleteSync(reading.frame);
    }
    reading = null;
  };
  const passed = (s: WebGLSync): boolean | null => {
    const r = gl!.clientWaitSync(s, 0, 0);
    return r === gl!.WAIT_FAILED ? null : r !== gl!.TIMEOUT_EXPIRED;
  };
  return {
    ask(a, done) {
      want = { a, done };
    },
    begin(renderer) {
      if (!reading) return;
      gl ??= renderer.getContext() as WebGL2RenderingContext;
      // The frame the picture was drawn in has gone up whole by now: a fence after it.
      if (!reading.frame) {
        reading.frame = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        return;
      }
      const a = passed(reading.read!), b = passed(reading.frame);
      if (a === null || b === null) return drop();
      if (!a || !b) return;
      const r = reading;
      drop();
      if (rt !== r.target || !buf || !pbo) return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buf, 0, r.px * r.px * 4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      // (Rows bottom first as the target has them, which is the picture's north-up order: see the header.)
      const data = new ImageData(new Uint8ClampedArray(buf.buffer, buf.byteOffset, r.px * r.px * 4).slice(), r.px, r.px);
      if (typeof createImageBitmap !== 'function') return;
      void createImageBitmap(data).then((bitmap) => r.done({ ...r.a, px: r.px, bitmap, flipped: false }), () => undefined);
    },
    step(renderer, pass, screen = false) {
      if (!want || reading || taking) return;
      const u = pass.uniforms;
      // (Tiles T4) Its tiles wanted (at the picture's own pixels a column), whether or not there is anything to show yet.
      const half0 = want.a.span / 2;
      pass.look({ x0: want.a.x - half0, z0: want.a.z - half0, x1: want.a.x + half0, z1: want.a.z + half0, css: Math.max(want.a.css, want.a.px / Math.max(1, want.a.span)) });
      if (!pass.shows()) return;
      const { a, done } = want;
      want = null;
      gl ??= renderer.getContext() as WebGL2RenderingContext;
      const px = Math.max(16, Math.min(MOST, Math.round(a.px)));
      if (!rt || rt.width !== px) {
        rt?.dispose();
        rt = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
        buf = new Uint8Array(px * px * 4);
      }
      const eye = u.uEye!.value as THREE.Vector3, right = u.uRight!.value as THREE.Vector3, up = u.uUp!.value as THREE.Vector3, fwd = u.uForward!.value as THREE.Vector3;
      keep.eye.copy(eye);
      keep.right.copy(right);
      keep.up.copy(up);
      keep.forward.copy(fwd);
      const alpha = u.uAlpha!.value as number, css = u.uCss!.value as number;
      const half = a.span / 2;
      eye.set(a.x, SEA_Y + 40, a.z);
      right.set(half, 0, 0);
      up.set(0, 0, half);
      fwd.set(0, -1, 0);
      keep.persp = u.uPersp!.value as number;
      u.uPersp!.value = 0;
      u.uAlpha!.value = 1;
      u.uCss!.value = a.css;
      const was = renderer.getRenderTarget();
      const canvas = renderer.domElement;
      if (screen && typeof createImageBitmap === 'function' && canvas.width >= px && canvas.height >= px) {
        // Drawn in the drawing buffer's bottom-left corner with the target's very pixels (its viewport from 0, 0: the
        // same rows and columns, so the paper's tooth lies alike), taken as a bitmap there, and covered by the frame.
        const pr = renderer.getPixelRatio();
        renderer.getViewport(viewWas);
        renderer.setRenderTarget(null);
        renderer.setViewport(0, 0, px / pr, px / pr);
        renderer.render(pass.scene, pass.camera);
        renderer.setViewport(viewWas);
        renderer.setRenderTarget(was);
        taking = true;
        void createImageBitmap(canvas, 0, canvas.height - px, px, px).then(
          (bitmap) => {
            taking = false;
            done({ ...a, px, bitmap, flipped: true });
          },
          () => {
            taking = false;
          },
        );
        putBack(u, alpha, css);
        return;
      }
      renderer.setRenderTarget(rt);
      renderer.clear(true, false, false);
      renderer.render(pass.scene, pass.camera);
      // Into a buffer on the card while the picture's target is bound (no wait here).
      const bytes = px * px * 4;
      pbo ??= gl.createBuffer();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
      if (pboBytes !== bytes) {
        gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ);
        pboBytes = bytes;
      }
      gl.readPixels(0, 0, px, px, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      reading = { a, done, px, target: rt, read: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), frame: null };
      renderer.setRenderTarget(was);
      putBack(u, alpha, css);
    },
    dispose() {
      drop();
      if (pbo && gl) gl.deleteBuffer(pbo);
      pbo = null;
      pboBytes = 0;
      rt?.dispose();
      rt = null;
      want = null;
    },
  };
}
