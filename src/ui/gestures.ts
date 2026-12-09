// Reading the pointer (design section 7, "Actions"). Owner: Interface.
//
//   Action          Mouse / trackpad                 Touch
//   use the tool    click (within 5 px)              tap (within 10 px, 250 ms)
//   erase           right click                      long press 450 ms
//   orbit           left drag                        one-finger drag
//   pan             right drag                       two-finger drag
//   zoom            scroll or pinch                  pinch
//   paint a run     Shift + drag                     (not in v1)
//   shape the land  drag (Raise, Dig, Level held)    one-finger drag (Raise, Dig, Level held)
//   pick up, throw  press on it, drag, let go (Hand)  the same, one finger (Hand)
//
// While a land tool is held (sink.dragPaints), a plain drag that starts on
// the land paints a stroke instead of turning the camera: the drag shapes
// the ground, as the tool promises. A drag that starts on the sea or beside
// the island still orbits; Shift-drag paints from anywhere; right drag pans;
// two fingers pan and zoom. A click or tap is still a click.
//
// Empire reads the pointer as a map (sink.scheme() 'map', asked at each press; Free build never answers
// it, and its table above is untouched):
//
//   Action          Mouse / trackpad                 Touch
//   use the tool    click (within 5 px)              tap (within 10 px, 250 ms)
//   erase           (the Erase tool, or X + click)   (the Erase tool)
//   pan             left drag, middle drag; glides   one-finger drag; glides on when let go
//                   on when let go
//   turn and tilt   right drag                       two fingers twisted; two fingers dragged up or down
//   zoom            scroll or pinch                  pinch
//
// A drag is never a click: once the pointer has gone past the slop the press is a pan, wherever it
// started (on a building too), and nothing is placed or erased when it lifts. A right click and a long
// press do nothing. Land tools, Shift + drag and the Hand keep their drags as in Free build.
//
// createGestures() is the recogniser: it is fed plain pointer samples and
// calls a sink with what they mean. It knows nothing about the DOM or the
// town, so it is tested with made-up samples and a made-up clock.
// attachPointer() (./pointer.ts) feeds it from real pointer events.

import { INPUT } from '@/style/input';

export interface PointerSample {
  /** Pointer id: one per finger; the mouse always has the same one. */
  id: number;
  type: 'mouse' | 'touch';
  /** CSS pixels from the canvas's top-left. */
  x: number;
  y: number;
  /** Which button went down or up: 0 left, 1 middle, 2 right. Ignored for touch. */
  button: number;
  shift: boolean;
  /** Milliseconds, from any steady clock (event.timeStamp). */
  t: number;
}

/** What the gestures mean. Positions are CSS pixels from the canvas's top-left. */
export interface GestureSink {
  /** A click or a tap: use the selected tool here. */
  use(x: number, y: number): void;
  /** A right click or a long press: erase here. */
  erase(x: number, y: number): void;
  /** Dragged by this many pixels: turn the camera. */
  orbit(dx: number, dy: number): void;
  /** Dragged by this many pixels: slide the picture. */
  pan(dx: number, dy: number): void;
  /** Zoom by a factor about a point. */
  zoom(factor: number, x: number, y: number): void;
  /**
   * A plain scroll (no Ctrl or ⌘, not a pinch) of `dy` pixels here; `notch`
   * when the wheel reported lines or pages. Return true to take it (it then
   * does not zoom): held length uses it (design section 7).
   */
  scroll?(dy: number, notch: boolean, x: number, y: number): boolean;
  /** The mouse rests here with no button down (never called for touch). */
  hover(x: number, y: number): void;
  /** The mouse left, or started doing something else. */
  hoverEnd(): void;
  /** Shift + press with the mouse. Return false to decline; the drag then orbits as usual. */
  runStart(x: number, y: number): boolean;
  /**
   * True while a plain drag (no Shift; one finger on touch) should paint a run: the land tools. The
   * run starts once the pointer has moved past the click slop, from where it went down.
   */
  dragPaints?(x: number, y: number): boolean;
  runMove(x: number, y: number): void;
  runEnd(): void;
  /** A drag (orbit or pan) began or ended; for the cursor. */
  dragging?(on: boolean): void;
  /**
   * Added by Empire: how the pointer is read, asked at each press. 'map': a left drag pans, a right drag
   * turns and tilts, nothing erases, two fingers pinch, twist and tilt. Absent or 'build': as ever.
   */
  scheme?(): 'build' | 'map';
  /** Map scheme: two fingers turned by this many degrees (clockwise on screen) about (x, y). */
  twist?(degrees: number, x: number, y: number): void;
  /** Map scheme: a right click (no drag), which erases nothing here: the interface may say how erasing goes. */
  rightClick?(x: number, y: number): void;
  /** Map scheme: a pan let go while moving, at this speed (CSS pixels a second): it may glide on. */
  fling?(vx: number, vy: number): void;
  /**
   * A press (left button, or one finger) here: return true to take it at once as a run (the Mischief
   * drawer's Hand picks up what is under it). The run then follows the pointer until it lifts (runMove,
   * runEnd), even with no movement. Declined, the press is read as usual.
   */
  grab?(x: number, y: number): boolean;
}

/** Timers, so a test can own the clock. */
export interface Scheduler {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const realTimers: Scheduler = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface Gestures {
  down(p: PointerSample): void;
  move(p: PointerSample): void;
  up(p: PointerSample): void;
  /** The system took the pointer away (a call came in, the page scrolled): nothing is used or erased. */
  cancel(p: PointerSample): void;
  /** The mouse left the canvas. */
  leave(): void;
  /** Lets go of everything (the window lost focus). */
  reset(): void;
}

type MouseMode = 'idle' | 'press' | 'orbit' | 'pan' | 'run';
type TouchMode = 'idle' | 'press' | 'orbit' | 'two' | 'spent' | 'run' | 'pan';
/** Map scheme, two fingers: not yet told apart, tilting (both dragged up or down together), or pinching, twisting and panning. */
type TwoMode = 'wait' | 'tilt' | 'free';

/** Map scheme: two fingers have moved this far (pixels, or degrees of twist) before their gesture is told apart. */
const TWO_DECIDE_PX = 10;
const TWO_DECIDE_DEG = 15;
/** Map scheme: two fingers twist the view only once they have turned this far together (pinching alone turns nothing). */
const TWIST_FROM_DEG = 12;
/** Map scheme: a pan let go no later than this after its last move, faster than FLING_MIN px/s, glides on. */
const FLING_FRESH_MS = 60;
const FLING_MIN = 120;
/** Map scheme: the last this many ms of a pan give its speed when let go. */
const FLING_WINDOW_MS = 90;
/** Map scheme: a still touch shorter than this is a tap (no long press to tell it from). */
const MAP_TAP_MS = 500;

interface Finger {
  x: number;
  y: number;
}

export function createGestures(sink: GestureSink, scheduler: Scheduler = realTimers): Gestures {
  // ── mouse ──
  let mouse: MouseMode = 'idle';
  let mouseButton = 0;
  let startX = 0, startY = 0, lastX = 0, lastY = 0;

  // ── touch ──
  let touch: TouchMode = 'idle';
  const fingers = new Map<number, Finger>();
  let pressT = 0;
  let pressTimer: unknown = null;
  let lastCx = 0, lastCy = 0, lastSpread = 0;

  // ── map scheme (Empire) ──
  let mapMouse = false;
  let downT = 0;
  let mapTouch = false;
  let two: TwoMode = 'wait';
  let lastAngle = 0, twisting = false;
  /** Where the two fingers were when the second went down. */
  let twoFrom = { cx: 0, cy: 0, spread: 0, angle: 0, at: new Map<number, Finger>() };
  /** Recent positions of the pan under way, for its speed when let go. */
  let trail: { t: number; x: number; y: number }[] = [];
  const track = (t: number, x: number, y: number): void => {
    trail.push({ t, x, y });
    while (trail.length > 2 && t - trail[0]!.t > FLING_WINDOW_MS) trail.shift();
  };
  const flingAt = (t: number): void => {
    const a = trail[0], b = trail.at(-1);
    trail = [];
    if (!a || !b || b.t - a.t < 8 || t - b.t > FLING_FRESH_MS) return;
    const vx = ((b.x - a.x) * 1000) / (b.t - a.t), vy = ((b.y - a.y) * 1000) / (b.t - a.t);
    if (Math.hypot(vx, vy) >= FLING_MIN) sink.fling?.(vx, vy);
  };
  const angleOf = (): number => {
    const [a, b] = [...fingers.values()] as [Finger, Finger];
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  };
  /** Degrees from one angle to the next, the short way. */
  const turn = (from: number, to: number): number => ((((to - from + 180) % 360) + 360) % 360) - 180;

  const setDragging = (on: boolean): void => sink.dragging?.(on);

  const cancelPress = (): void => {
    if (pressTimer !== null) scheduler.clear(pressTimer);
    pressTimer = null;
  };

  const twoFingers = (): { cx: number; cy: number; spread: number } => {
    const [a, b] = [...fingers.values()] as [Finger, Finger];
    return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  const touchDown = (p: PointerSample): void => {
    fingers.set(p.id, { x: p.x, y: p.y });
    if (fingers.size === 1 && touch === 'idle') mapTouch = sink.scheme?.() === 'map';
    if (fingers.size === 1 && touch === 'idle' && sink.grab?.(p.x, p.y)) {
      startX = lastX = p.x;
      startY = lastY = p.y;
      touch = 'run';
      return;
    }
    if (fingers.size === 1 && touch === 'idle') {
      touch = 'press';
      startX = lastX = p.x;
      startY = lastY = p.y;
      pressT = p.t;
      cancelPress();
      // A map erases nothing by a long press.
      if (mapTouch) return;
      pressTimer = scheduler.set(() => {
        pressTimer = null;
        if (touch !== 'press') return;
        // Held still long enough: erase, and the lift that follows does nothing.
        touch = 'spent';
        sink.erase(startX, startY);
      }, INPUT.longPressMs);
      return;
    }
    cancelPress();
    if (touch === 'run') sink.runEnd();
    if (fingers.size === 2 && (touch !== 'spent' || mapTouch)) {
      if (touch === 'orbit' || touch === 'pan') setDragging(false);
      touch = 'two';
      const g = twoFingers();
      lastCx = g.cx;
      lastCy = g.cy;
      lastSpread = g.spread;
      two = 'wait';
      lastAngle = angleOf();
      twoFrom = { cx: g.cx, cy: g.cy, spread: g.spread, angle: lastAngle, at: new Map([...fingers].map(([id, f]) => [id, { ...f }])) };
      twisting = false;
      trail = [];
      setDragging(true);
      return;
    }
    // A third finger, or a finger added after the gesture was used up: wait for all of them to lift.
    if (touch === 'two' || touch === 'orbit' || touch === 'pan') setDragging(false);
    touch = 'spent';
  };

  const touchMove = (p: PointerSample): void => {
    const finger = fingers.get(p.id);
    if (!finger) return;
    finger.x = p.x;
    finger.y = p.y;
    if (touch === 'run') {
      sink.runMove(p.x, p.y);
      return;
    }
    if (touch === 'press') {
      if (Math.hypot(p.x - startX, p.y - startY) <= INPUT.tapSlop) return;
      cancelPress();
      if (sink.dragPaints?.(startX, startY) && sink.runStart(startX, startY)) {
        touch = 'run';
        sink.runMove(p.x, p.y);
        return;
      }
      touch = mapTouch ? 'pan' : 'orbit';
      setDragging(true);
      if (mapTouch) {
        // The ground under the finger follows it from where it went down: no jump of the slop.
        sink.pan(p.x - startX, p.y - startY);
        trail = [];
        track(p.t, p.x, p.y);
      }
      lastX = p.x;
      lastY = p.y;
      return;
    }
    if (touch === 'orbit') {
      sink.orbit(p.x - lastX, p.y - lastY);
      lastX = p.x;
      lastY = p.y;
      return;
    }
    if (touch === 'pan') {
      sink.pan(p.x - lastX, p.y - lastY);
      track(p.t, p.x, p.y);
      lastX = p.x;
      lastY = p.y;
      return;
    }
    if (touch === 'two' && fingers.size === 2 && mapTouch) {
      const g = twoFingers();
      const angle = angleOf();
      if (two === 'wait') {
        const dx = g.cx - twoFrom.cx, dy = g.cy - twoFrom.cy, dSpread = g.spread - twoFrom.spread, dTurn = turn(twoFrom.angle, angle);
        if (Math.hypot(dx, dy) + Math.abs(dSpread) < TWO_DECIDE_PX && Math.abs(dTurn) < TWO_DECIDE_DEG) return;
        // Both fingers dragged up or down together, not pinched: a tilt. Anything else pans, pinches and twists.
        const upright = [...fingers].every(([id, f]) => {
          const from = twoFrom.at.get(id);
          return !!from && Math.sign(f.y - from.y) === Math.sign(dy) && Math.abs(f.y - from.y) >= 2 * Math.abs(f.x - from.x);
        });
        two = upright && Math.abs(dTurn) < TWO_DECIDE_DEG && Math.abs(dSpread) < TWO_DECIDE_PX / 2 && Math.abs(dy) > 2 * Math.abs(dx) ? 'tilt' : 'free';
        // What moved while it was being told apart is not lost.
        lastCx = twoFrom.cx;
        lastCy = twoFrom.cy;
        lastSpread = twoFrom.spread;
        lastAngle = twoFrom.angle;
      }
      const dx = g.cx - lastCx, dy = g.cy - lastCy;
      if (two === 'tilt') sink.orbit(0, dy);
      else {
        if (dx !== 0 || dy !== 0) sink.pan(dx, dy);
        if (lastSpread > 0 && g.spread > 0 && g.spread !== lastSpread) sink.zoom(g.spread / lastSpread, g.cx, g.cy);
        // Pinching alone turns nothing: the twist starts once the fingers have turned far enough together.
        const turned = turn(twoFrom.angle, angle);
        if (!twisting && Math.abs(turned) >= TWIST_FROM_DEG) {
          twisting = true;
          sink.twist?.(turned, g.cx, g.cy);
        } else if (twisting && angle !== lastAngle) sink.twist?.(turn(lastAngle, angle), g.cx, g.cy);
      }
      lastCx = g.cx;
      lastCy = g.cy;
      lastSpread = g.spread;
      lastAngle = angle;
      return;
    }
    if (touch === 'two' && fingers.size === 2) {
      const g = twoFingers();
      if (g.cx !== lastCx || g.cy !== lastCy) sink.pan(g.cx - lastCx, g.cy - lastCy);
      if (lastSpread > 0 && g.spread > 0 && g.spread !== lastSpread) sink.zoom(g.spread / lastSpread, g.cx, g.cy);
      lastCx = g.cx;
      lastCy = g.cy;
      lastSpread = g.spread;
    }
  };

  const touchUp = (p: PointerSample, cancelled: boolean): void => {
    if (!fingers.delete(p.id)) return;
    cancelPress();
    if (touch === 'press') {
      touch = 'idle';
      // (On a map a long press means nothing, so a slower tap is still a tap.)
      const quick = p.t - pressT <= (mapTouch ? MAP_TAP_MS : INPUT.tapMs);
      const still = Math.hypot(p.x - startX, p.y - startY) <= INPUT.tapSlop;
      if (!cancelled && quick && still) sink.use(startX, startY);
      return;
    }
    if (touch === 'pan') {
      setDragging(false);
      touch = 'idle';
      if (!cancelled) flingAt(p.t);
      return;
    }
    if (touch === 'two' && mapTouch && fingers.size === 1) {
      // On a map the finger that stays down goes on panning, from where it is.
      const [rest] = [...fingers.values()] as [Finger];
      touch = 'pan';
      lastX = rest.x;
      lastY = rest.y;
      trail = [];
      return;
    }
    if (touch === 'run') sink.runEnd();
    if (touch === 'orbit' || touch === 'two') setDragging(false);
    // After a two-finger gesture the finger that stays down does nothing: no sudden orbit.
    touch = fingers.size === 0 ? 'idle' : 'spent';
  };

  const mouseEnd = (): void => {
    trail = [];
    if (mouse === 'orbit' || mouse === 'pan') setDragging(false);
    if (mouse === 'run') sink.runEnd();
    mouse = 'idle';
  };

  return {
    down(p) {
      if (p.type === 'touch') return touchDown(p);
      if (mouse !== 'idle') return; // a second button during a drag changes nothing
      sink.hoverEnd();
      mouseButton = p.button;
      mapMouse = sink.scheme?.() === 'map';
      downT = p.t;
      startX = lastX = p.x;
      startY = lastY = p.y;
      mouse = p.button === 0 && ((p.shift && sink.runStart(p.x, p.y)) || (!p.shift && sink.grab?.(p.x, p.y))) ? 'run' : 'press';
    },

    move(p) {
      if (p.type === 'touch') return touchMove(p);
      if (mouse === 'idle') return sink.hover(p.x, p.y);
      if (mouse === 'run') return sink.runMove(p.x, p.y);
      if (mouse === 'press') {
        if (Math.hypot(p.x - startX, p.y - startY) <= INPUT.clickSlop) return;
        if (mouseButton === 0 && sink.dragPaints?.(startX, startY) && sink.runStart(startX, startY)) {
          mouse = 'run';
          sink.runMove(p.x, p.y);
          return;
        }
        // A map: the left and middle buttons pan, the right turns and tilts.
        mouse = mapMouse ? (mouseButton === 2 ? 'orbit' : 'pan') : mouseButton === 0 ? 'orbit' : 'pan';
        setDragging(true);
        // The ground under the pointer follows it from where it went down: no jump of the slop.
        if (mapMouse && mouse === 'pan') {
          lastX = startX;
          lastY = startY;
          track(downT, startX, startY);
        }
      }
      const dx = p.x - lastX, dy = p.y - lastY;
      lastX = p.x;
      lastY = p.y;
      if (mouse === 'orbit') sink.orbit(dx, dy);
      else {
        sink.pan(dx, dy);
        if (mapMouse) track(p.t, p.x, p.y);
      }
    },

    up(p) {
      if (p.type === 'touch') return touchUp(p, false);
      if (mouse === 'idle' || p.button !== mouseButton) return;
      const clicked = mouse === 'press';
      const panned = mapMouse && mouse === 'pan';
      if (panned) flingAt(p.t);
      mouseEnd();
      if (clicked) {
        if (mouseButton === 0) sink.use(startX, startY);
        // A map erases nothing by a right click (the Erase tool, or X + click).
        else if (mouseButton === 2 && !mapMouse) sink.erase(startX, startY);
        else if (mouseButton === 2) sink.rightClick?.(startX, startY);
      }
      sink.hover(p.x, p.y);
    },

    cancel(p) {
      if (p.type === 'touch') return touchUp(p, true);
      mouseEnd();
    },

    leave() {
      if (mouse === 'idle') sink.hoverEnd();
    },

    reset() {
      cancelPress();
      if (touch === 'run') sink.runEnd();
      if (touch === 'orbit' || touch === 'two' || touch === 'pan') setDragging(false);
      trail = [];
      fingers.clear();
      touch = 'idle';
      mouseEnd();
      sink.hoverEnd();
    },
  };
}
