// (Platform 33) The canvas's size, kept. Owner: Platform. Empire.
//
// `canvas.clientWidth` lays the page out there and then if anything of the interface was written since the last time, and
// something always was. Some thirty places ask for it (a tag, a mark, a bar's place on the screen), a dozen of them every
// frame. The canvas fills the window: its size changes only with the window, or when the page gives it another box, and of
// both the browser tells.

type Sized = Pick<HTMLElement, 'clientWidth' | 'clientHeight'>;

/** From now on `el` says its size as it was last seen to change. Returns how to look at it again now. */
export function keepSize(el: HTMLElement): () => void {
  const now: { -readonly [K in keyof Sized]: number } = { clientWidth: 0, clientHeight: 0 };
  const ask = { clientWidth: getter('clientWidth'), clientHeight: getter('clientHeight') };
  const look = (): void => {
    now.clientWidth = ask.clientWidth?.call(el) ?? 0;
    now.clientHeight = ask.clientHeight?.call(el) ?? 0;
  };
  if (!ask.clientWidth || !ask.clientHeight) return () => {};
  look();
  for (const k of ['clientWidth', 'clientHeight'] as const) Object.defineProperty(el, k, { configurable: true, get: () => now[k] });
  // (Before anybody else hears of it: they ask.)
  window.addEventListener('resize', look, { capture: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(look).observe(el);
  return look;
}

function getter(k: keyof Sized): (() => number) | undefined {
  return typeof Element === 'undefined' ? undefined : Object.getOwnPropertyDescriptor(Element.prototype, k)?.get;
}
