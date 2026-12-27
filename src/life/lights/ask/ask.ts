// The answer to whatever waits for her (Home 41; Derek, 2026-12-27: "add visual indicator e thats like when interacting with a popup
// in ship pov should sya e to to continue or something"). Owner: Interface.
//
//      ┌──────────────┐ ┌─────────────┐
//      │ [E] Fit it   │ │ [X] Later   │     at the foot of the screen, in the middle: always there, always this look
//      └──────────────┘ └─────────────┘
//
// Every talk, card, map or menu at the helm that waits for the player says here what E does, and E does it: `ask(id, { words, act })`.
// A second answer has its own key (`ask(id, e, { key: 'X', words, act })`). `ask` with the same id again changes it; what it returns puts it
// away (so does `unask(id)`). The last one asked is the one shown and answered; those under it wait. While one is up E and Enter are
// its alone: the helm's own E (moor, take, talk) waits, and its tags step back (./ask.css). A click on it does the same; under a finger it
// is the button without its key.

import { t } from '@/i18n';
import './ask.css';

export interface Answer {
  words: string;
  act(): void;
}
export interface OtherAnswer extends Answer {
  key: 'X' | 'R';
}
interface Asked {
  id: string;
  e: Answer;
  other: OtherAnswer | null;
  /** Enter is not E here (it has its own use in what is open). */
  enter: boolean;
}
interface AskingFrame {
  askFirst: ((e: KeyboardEvent) => boolean) | null;
}
const frameNow = (): AskingFrame | undefined => (globalThis as { __lc?: { jobs?: { frame?: AskingFrame } } }).__lc?.jobs?.frame;

const asked: Asked[] = [];
let root: HTMLElement | null = null, drawn = '';
const top = (): Asked | null => asked[asked.length - 1] ?? null;

/** Something waits for her answer now. */
export const asking = (): boolean => asked.length > 0;

/** A key while something waits: true, it was the answer's (a held key is taken and does nothing). */
function key(e: KeyboardEvent): boolean {
  const q = top();
  if (!q || e.metaKey || e.ctrlKey || e.altKey) return false;
  const a = e.code === 'KeyE' || (e.code === 'Enter' && q.enter) ? q.e : q.other && e.code === `Key${q.other.key}` ? q.other : null;
  if (!a) return false;
  if (!e.repeat) a.act();
  return true;
}
/** Where no job has the keys (the town's view): the page's own. */
const onPage = (e: KeyboardEvent): void => {
  const at = e.target as HTMLElement | null;
  if (at && (at.tagName === 'INPUT' || at.tagName === 'TEXTAREA' || at.isContentEditable)) return;
  if (!key(e)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
};

/** The key itself, drawn (also in a line that says E by itself: a film's skip, a launched ship's). */
export function keyCap(cap: string): HTMLElement {
  const k = document.createElement('kbd');
  k.className = 'lc-key-cap';
  k.textContent = cap;
  return k;
}

function button(cap: string, a: Answer, first: boolean): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `lc-text-btn${first ? ' lc-primary' : ''}`;
  b.dataset.ask = cap;
  b.append(keyCap(cap), a.words);
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    b.blur();
    const q = top();
    (cap === 'E' ? q?.e : q?.other)?.act();
  });
  return b;
}

function draw(): void {
  if (typeof document === 'undefined') return;
  const q = top(), k = q ? `${q.id}|${q.e.words}|${q.other?.key ?? ''}|${q.other?.words ?? ''}` : '';
  const f = frameNow();
  if (f) f.askFirst = q ? key : null;
  if (k === drawn) return;
  drawn = k;
  document.documentElement.classList.toggle('lc-asking', !!q);
  if (!q) {
    window.removeEventListener('keydown', onPage, true);
    root?.remove();
    return;
  }
  if (!root) {
    root = document.createElement('div');
    root.className = 'lc-ask';
    root.dataset.ui = 'ask';
    root.setAttribute('role', 'group');
  }
  root.dataset.of = q.id;
  root.replaceChildren(button('E', q.e, true), ...(q.other ? [button(q.other.key, q.other, false)] : []));
  if (!root.isConnected) {
    document.body.appendChild(root);
    window.addEventListener('keydown', onPage, true);
  }
}

/** Puts an answer away. */
export function unask(id: string): void {
  const i = asked.findIndex((q) => q.id === id);
  if (i < 0) return;
  asked.splice(i, 1);
  draw();
}

/** What E does while this waits for her, and a second answer with its own key. Returned: puts it away. */
export function ask(id: string, e: Answer, other: OtherAnswer | null = null, o: { enter?: boolean } = {}): () => void {
  const now: Asked = { id, e, other, enter: o.enter ?? true }, i = asked.findIndex((q) => q.id === id);
  if (i < 0) asked.push(now);
  else asked[i] = now;
  draw();
  return () => unask(id);
}

/** "E Close": a card or a map with nothing to answer. */
export const askClose = (id: string, close: () => void, o: { enter?: boolean } = {}): (() => void) => ask(id, { words: t('Close'), act: close }, null, o);
