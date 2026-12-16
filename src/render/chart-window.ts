// (Sea 26) The helm's small chart: the world map's own painting (./worldmap-pass.ts: its land in the map's colours,
// the same mist, the warm haze over the water she has explored) seen straight down, north up, over a small square
// round a point. Drawn into a small picture of its own (a few hundred pixels a side, no depth) only when asked, at
// most once a frame, and read back without waiting on the graphics card (three's readRenderTargetPixelsAsync), for
// the sea's layer to lay on the page (src/life/lights/sea/chart/). Nothing is drawn while nobody asks; no full-screen
// target. The map pass's own uniforms are set for it and put back at once, so the page's map is as it was.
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

/** A finished picture: what it was asked for and its pixels (RGBA, rows top first, north up; reused: copy at once). */
export interface ChartPicture extends ChartAsk {
  data: Uint8ClampedArray<ArrayBuffer>;
}

export interface ChartWindow {
  /** The latest ask wins; `done` is called once with its picture (never while the map's painting is not there yet). */
  ask(a: ChartAsk, done: (p: ChartPicture) => void): void;
  /** Once a frame where the map pass is stepped: draws what was asked, if anything was and the painting is there. */
  step(renderer: THREE.WebGLRenderer, pass: WorldMapPass): void;
  dispose(): void;
}

/** The picture's pixels a side at most (a 2x screen's 200 CSS pixels and a margin). */
const MOST = 512;

export function createChartWindow(): ChartWindow {
  let rt: THREE.WebGLRenderTarget | null = null;
  let want: { a: ChartAsk; done: (p: ChartPicture) => void } | null = null;
  let reading = false;
  let buf: Uint8Array<ArrayBuffer> | null = null;
  const keep = { eye: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), forward: new THREE.Vector3() };
  return {
    ask(a, done) {
      want = { a, done };
    },
    step(renderer, pass) {
      if (!want || reading) return;
      const u = pass.uniforms;
      if (!u.tMap?.value) return;
      const { a, done } = want;
      want = null;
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
      u.uAlpha!.value = 1;
      u.uCss!.value = a.css;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.clear(true, false, false);
      renderer.render(pass.scene, pass.camera);
      renderer.setRenderTarget(was);
      eye.copy(keep.eye);
      right.copy(keep.right);
      up.copy(keep.up);
      fwd.copy(keep.forward);
      u.uAlpha!.value = alpha;
      u.uCss!.value = css;
      const target = rt, out = buf!;
      reading = true;
      renderer
        .readRenderTargetPixelsAsync(target, 0, 0, px, px, out)
        .then(() => {
          reading = false;
          if (rt !== target) return;
          done({ ...a, px, data: new Uint8ClampedArray(out.buffer, out.byteOffset, out.byteLength) });
        })
        .catch(() => {
          reading = false;
        });
    },
    dispose() {
      rt?.dispose();
      rt = null;
      want = null;
    },
  };
}
