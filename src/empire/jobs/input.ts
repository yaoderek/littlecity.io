// A job's hands (design 9.6): keys, the mouse and fingers, turned into the same few inputs once a
// frame (JobInput, ./types.ts). Pure: src/empire/jobs/frame.ts feeds it the browser's events.
//
//   the main button   Space, the mouse's left button, or a finger anywhere but the stick: held, and
//                     whether it went down or came up since the last frame (a tap that is down and up
//                     between two frames is both pressed and released, never lost)
//   look or aim       the mouse's movement (captured on a desktop), or the main finger's drag
//   walk or steer     W A S D or the arrows, or the stick a thumb holds low on the left (fly mode's,
//                     src/fly/thumbs.ts)

import { addLook, newLook } from '@/fly/look';
import { createThumbs, type Thumbs } from '@/fly/thumbs';
import type { JobInput } from './types';

/** JobInput as this frame makes it: plus whether the hands are fingers (a job may read a drag differently). */
export interface FrameInput extends JobInput {
  /** The last input came from a touch screen. */
  touch: boolean;
}

/** Keys a job takes (KeyboardEvent.code). */
export const JOB_KEYS: ReadonlySet<string> = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'Enter', 'KeyQ', 'KeyT', 'ShiftLeft', 'ShiftRight']);

export interface InputGather {
  key(code: string, down: boolean): void;
  /** The mouse's left button. */
  button(down: boolean): void;
  /** Mouse movement in CSS pixels (a jump no hand could make is dropped). */
  mouse(dx: number, dy: number): void;
  /** A finger came down at (x, y) on a picture w × h: 'stick', 'main', or null (one finger too many). */
  fingerDown(id: number, x: number, y: number, w: number, h: number): 'stick' | 'main' | null;
  fingerMove(id: number, x: number, y: number): void;
  fingerUp(id: number): void;
  /** Everything let go (the page lost focus, the job ended). */
  reset(): void;
  /** This frame's input; empties what was gathered since the last. */
  take(): FrameInput;
  readonly thumbs: Thumbs;
}

export function createInputGather(): InputGather {
  const keys = new Set<string>();
  /** Keys that went down since the last frame: one pressed and let go between two frames still counts once (a quick tap of W set no sail). */
  const tapped = new Set<string>();
  const thumbs = createThumbs();
  const look = newLook();
  let mouseDown = false;
  let clicked = false;
  let mainFinger: number | null = null;
  let held = false;
  let wentDown = false;
  let cameUp = false;
  // A touch screen's words from the first frame (before any finger is down): "Hold to…", not "Hold the mouse button…".
  let touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const main = (): boolean => keys.has('Space') || mouseDown || mainFinger !== null;
  const update = (): void => {
    const now = main();
    if (now && !held) wentDown = true;
    if (!now && held) cameUp = true;
    held = now;
  };
  return {
    thumbs,
    key(code, down) {
      if (!JOB_KEYS.has(code)) return;
      if (down) {
        keys.add(code);
        tapped.add(code);
      } else keys.delete(code);
      touch = false;
      update();
    },
    button(down) {
      if (down && !mouseDown) clicked = true;
      mouseDown = down;
      touch = false;
      update();
    },
    mouse(dx, dy) {
      addLook(look, dx, dy);
    },
    fingerDown(id, x, y, w, h) {
      touch = true;
      const what = thumbs.down(id, x, y, w, h);
      if (what === 'stick') return 'stick';
      if (what === 'look') {
        mainFinger = id;
        update();
        return 'main';
      }
      return null;
    },
    fingerMove(id, x, y) {
      const by = thumbs.move(id, x, y);
      if (by && id === mainFinger) {
        look.dx += by.dx;
        look.dy += by.dy;
      }
    },
    fingerUp(id) {
      thumbs.up(id);
      if (id === mainFinger) {
        mainFinger = null;
        update();
      }
    },
    reset() {
      keys.clear();
      tapped.clear();
      thumbs.reset();
      mouseDown = false;
      mainFinger = null;
      look.dx = look.dy = 0;
      update();
    },
    take() {
      const k = (c: string): number => (keys.has(c) || tapped.has(c) ? 1 : 0);
      const clamp = (v: number): number => Math.max(-1, Math.min(1, v));
      const out: FrameInput = {
        held,
        pressed: wentDown,
        released: cameUp,
        dx: look.dx,
        dy: look.dy,
        moveX: clamp(k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + thumbs.stick.x),
        moveY: clamp(k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') + thumbs.stick.y),
        touch,
        // Voyage (Stage 2, marked): Space by itself, for the helm's eyes.
        space: tapped.has('Space'),
        act: tapped.has('KeyE') || tapped.has('Enter'),
        look: tapped.has('KeyQ'),
        target: tapped.has('KeyT'),
        boost: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space'),
        button: clicked,
        fire: mouseDown || mainFinger !== null,
        push: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      };
      wentDown = cameUp = clicked = false;
      tapped.clear();
      look.dx = look.dy = 0;
      return out;
    },
  };
}

/** An input with nothing in it (tests, and a frame with no hands). */
export const NO_INPUT: Readonly<FrameInput> = Object.freeze({ held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0, touch: false });

/** (Sea 31) Switching away loses the keys about when it lets a held cursor go (in either order): within this many ms, it was that. */
export const AWAY_MS = 400;
/** (Sea 31) The browser takes this long at least to say the window lost the keys after it let the cursor go (ms). */
export const SETTLE_MS = 30;

/**
 * (Sea 31) A held cursor let go at the helm, told apart: the player switched away ('away': the helm goes on, its view
 * holds), pressed Escape ('escape': the browser took the key itself to let the cursor go, so the helm is left), or it
 * cannot be told yet ('wait'). `lostAt` and `awayAt` (when the page last lost the keys) and `now` are performance.now().
 */
export function lockLoss(o: { now: number; lostAt: number; awayAt: number; hidden: boolean; focused: boolean }): 'away' | 'escape' | 'wait' {
  if (o.hidden || !o.focused || Math.abs(o.awayAt - o.lostAt) < AWAY_MS) return 'away';
  return o.now - o.lostAt < SETTLE_MS ? 'wait' : 'escape';
}
