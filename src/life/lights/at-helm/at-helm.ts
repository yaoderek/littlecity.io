// "Is she at a helm": the one answer the Empire's screens ask, and are told of (Platform 07). Owner: Platform.
//
// Set in one place only: the sea, as the helm's job is taken and left (src/life/lights/sea/start.ts, its
// frame, and cleared in its dispose). Setting it also keeps the page's class `lc-at-helm` as it always was
// (Sea's own CSS reads that class).
//
//   atHelm()          the member: true while she stands at a helm
//   onAtHelm(fn)      the event: fn(on) each time that changes; returns its off
//
// While it is true nothing but the sea's own ring, the lamp's number and "Leave" stands over the water: the
// guide (src/ui/lights/guide) says nothing and its clock stops, and a chapter's card waits until she is left.

type Listener = (on: boolean) => void;

let on = false;
const listeners = new Set<Listener>();

/** She stands at a helm now. */
export function atHelm(): boolean {
  return on;
}

/** Told each time she takes a helm (true) or is left (false). Returns its off. */
export function onAtHelm(fn: Listener): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** The sea's one call (src/life/lights/sea/start.ts): she took the helm, or left it. */
export function setAtHelm(v: boolean): void {
  if (v === on) return;
  on = v;
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('lc-at-helm') !== v) document.documentElement.classList.toggle('lc-at-helm', v);
  for (const fn of [...listeners]) {
    try {
      fn(v);
    } catch (error) {
      // A screen that fails here never stops the sea.
      console.error('lights: an at-helm listener failed', error);
    }
  }
}
