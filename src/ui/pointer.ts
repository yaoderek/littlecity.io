// Real pointer events → the gesture recogniser (./gestures.ts). Owner: Interface.
//
// One adapter for the app's canvas and the gallery's. Pointer Events cover
// the mouse, the trackpad and fingers alike; the wheel covers scrolling and
// the trackpad pinch (which browsers report as a wheel with ctrlKey);
// Safari's own gesture events cover its trackpad pinch.

import { INPUT } from '@/style/input';
import { createGestures, type GestureSink, type PointerSample } from './gestures';

interface SafariGestureEvent extends Event {
  scale: number;
  clientX: number;
  clientY: number;
}

export function attachPointer(canvas: HTMLElement, sink: GestureSink): () => void {
  const gestures = createGestures(sink);
  const off: (() => void)[] = [];
  const on = <T extends Event>(target: EventTarget, type: string, fn: (e: T) => void, opts?: AddEventListenerOptions): void => {
    target.addEventListener(type, fn as EventListener, opts);
    off.push(() => target.removeEventListener(type, fn as EventListener, opts));
  };

  const sample = (e: PointerEvent): PointerSample => {
    const r = canvas.getBoundingClientRect();
    return {
      id: e.pointerId,
      type: e.pointerType === 'mouse' ? 'mouse' : 'touch', // a pen behaves like a finger
      x: e.clientX - r.left,
      y: e.clientY - r.top,
      // Control-click is the Mac's other right click.
      button: e.button === 0 && e.ctrlKey && e.pointerType === 'mouse' ? 2 : e.button,
      shift: e.shiftKey,
      t: e.timeStamp,
    };
  };

  // A map (Empire): a press that became a drag, or had another finger beside it, ends here. Nothing else
  // listening on the canvas (the chart's cards, a tap on the ship) hears its lift as a tap.
  const presses = new Map<number, { x: number; y: number; map: boolean; far: number }>();
  let others = false;
  on<PointerEvent>(canvas, 'pointerdown', (e) => {
    presses.set(e.pointerId, { x: e.clientX, y: e.clientY, map: sink.scheme?.() === 'map', far: 0 });
    if (presses.size > 1) others = true;
    if (e.pointerType === 'mouse') e.preventDefault(); // no text selection, no middle-click scroll
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone; the gesture just ends early.
    }
    gestures.down(sample(e));
  });
  on<PointerEvent>(canvas, 'pointermove', (e) => {
    const press = presses.get(e.pointerId);
    if (press) press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y));
    gestures.move(sample(e));
  });
  on<PointerEvent>(canvas, 'pointerup', (e) => {
    gestures.up(sample(e));
    const press = presses.get(e.pointerId);
    presses.delete(e.pointerId);
    const crowded = others;
    if (presses.size === 0) others = false;
    if (!press?.map) return;
    const slop = e.pointerType === 'mouse' ? INPUT.clickSlop : INPUT.tapSlop;
    if (crowded || Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y)) > slop) e.stopImmediatePropagation();
  });
  on<PointerEvent>(canvas, 'pointercancel', (e) => {
    presses.delete(e.pointerId);
    if (presses.size === 0) others = false;
    gestures.cancel(sample(e));
  });
  on<PointerEvent>(canvas, 'pointerleave', (e) => {
    if (e.pointerType === 'mouse') gestures.leave();
  });
  on(canvas, 'contextmenu', (e) => e.preventDefault());
  on(window, 'blur', () => gestures.reset());

  on<WheelEvent>(
    canvas,
    'wheel',
    (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const pixels = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * r.height : e.deltaY;
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (sink.scheme?.() === 'map') return mapWheel(e, pixels, x, y);
      // A pinch (ctrlKey) and Ctrl or ⌘ + scroll always zoom; a plain scroll may set a held piece's length.
      if (!e.ctrlKey && !e.metaKey && sink.scroll?.(pixels, e.deltaMode !== 0, x, y)) return;
      const rate = e.ctrlKey ? INPUT.pinchZoom : INPUT.wheelZoom;
      sink.zoom(Math.exp(-pixels * rate), x, y);
    },
    { passive: false },
  );

  /**
   * Empire (a map): the wheel and the pinch only ever zoom, by equal steps (a wheel's notch, or so many
   * pixels of a trackpad's scroll), about the pointer. Shift + scroll sets a held piece's size and never
   * zooms (a Mac turns Shift + wheel into a sideways scroll: that counts too).
   */
  const mapWheel = (e: WheelEvent, pixels: number, x: number, y: number): void => {
    if (e.shiftKey && !e.ctrlKey) {
      // (Never a zoom: with nothing sizeable held, or nowhere to put it, Shift + scroll does nothing.)
      const side = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaMode === 2 ? e.deltaX * canvas.getBoundingClientRect().width : e.deltaX;
      sink.scroll?.(pixels !== 0 ? pixels : side, e.deltaMode !== 0, x, y);
      return;
    }
    if (pixels === 0) return;
    // Lines or pages: one notch each. Pixels: a mouse's notch is about 100, a trackpad's scroll a few at a time.
    const factor = e.ctrlKey ? Math.exp(-pixels * INPUT.pinchZoom) : e.deltaMode !== 0 ? (pixels < 0 ? 1 + INPUT.mapNotch : 1 / (1 + INPUT.mapNotch)) : Math.exp((-pixels * Math.log(1 + INPUT.mapNotch)) / 100);
    sink.zoom(factor, x, y);
  };

  // Safari on the Mac reports a trackpad pinch as gesture events, not as a wheel.
  let lastScale = 1;
  on<SafariGestureEvent>(canvas, 'gesturestart', (e) => {
    e.preventDefault();
    lastScale = e.scale;
  });
  on<SafariGestureEvent>(canvas, 'gesturechange', (e) => {
    e.preventDefault();
    if (!(e.scale > 0) || !(lastScale > 0)) return;
    const r = canvas.getBoundingClientRect();
    // On a phone the two fingers already arrive as pointers; this path is for the trackpad only.
    if (!('ontouchstart' in window)) sink.zoom(e.scale / lastScale, e.clientX - r.left, e.clientY - r.top);
    lastScale = e.scale;
  });
  on<SafariGestureEvent>(canvas, 'gestureend', (e) => e.preventDefault());

  return () => {
    gestures.reset();
    for (const fn of off) fn();
  };
}
