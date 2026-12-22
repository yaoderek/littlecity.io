// The player's first gesture, for whoever makes sound: a browser lets a page sound only from one. Owner: Interface.
//
// Free build hears a press and a key on the window, as it always did. In Empire that was not enough (Look 05,
// "there's no music for the game"): at a helm the frame of the job (src/empire/jobs/frame.ts) stops every key on
// the window before anyone else hears it, and the opening film (src/life/lights/opening/film.ts) every tap and
// key. So an Empire address opens one early ear of its own (`hearGesturesEarly`, called first thing by the app):
// on the window, capturing, before either of them, hearing also what counts where a press alone does not (a
// finger's lifting; in Safari a click). It only listens: nothing is stopped or changed.

const EARLY = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;

/** Those told of a gesture by the early ear; null: it is not open (Free build). */
let early: Set<() => void> | null = null;
/** A gesture came before anyone asked to be told (the page was still loading). */
let had = false;

/** Opens the early ear. Call it before anything else listens on the window. Returns what closes it. */
export function hearGesturesEarly(): () => void {
  const told = (early = new Set<() => void>());
  const hear = (): void => {
    had = true;
    for (const fn of [...told]) fn();
  };
  for (const k of EARLY) window.addEventListener(k, hear, { capture: true, passive: true });
  return () => {
    for (const k of EARLY) window.removeEventListener(k, hear, { capture: true });
    if (early === told) early = null;
    had = false;
  };
}

/** Tells `fn` of every gesture of the player's from now on (and of one already made, in Empire). Returns what stops it. */
export function onGesture(fn: () => void): () => void {
  const told = early;
  if (told) {
    told.add(fn);
    if (had) queueMicrotask(() => told.has(fn) && fn());
    return () => void told.delete(fn);
  }
  window.addEventListener('pointerdown', fn);
  window.addEventListener('keydown', fn);
  return () => {
    window.removeEventListener('pointerdown', fn);
    window.removeEventListener('keydown', fn);
  };
}
