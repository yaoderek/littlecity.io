// (Platform 33) What is on the page, asked every frame. Owner: Render.
//
// `document.querySelector` walks the whole page (three thousand elements with the interface open) until it finds the
// thing, and to its end for a thing that is not there: fifteen such walks a frame were a third of a millisecond. A thing
// there is one of is kept once found; whether anything of a class is there, the browser itself keeps count.

const kept = new Map<string, HTMLElement>();

/**
 * The one element of `selector`, as document.querySelector has it, looked for again only once the one found has left the
 * page or no longer answers to it. For a thing there is one of (`[data-ui="sea"]`), never "the first of several".
 */
export function theOne(selector: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const had = kept.get(selector);
  if (had && had.isConnected && had.ownerDocument === document && had.matches(selector)) return had;
  const found = document.querySelector<HTMLElement>(selector);
  if (found) kept.set(selector, found);
  else kept.delete(selector);
  return found;
}

/** The layer the sea's bubbles, bars and pins stand on (./lights/sea/start.ts). */
export const seaLayer = (): HTMLElement | null => theOne('[data-ui="sea"]');

/** Whether anything of this class is on the page now. */
export const onPage = (cls: string): boolean => typeof document !== 'undefined' && document.getElementsByClassName(cls).length > 0;
