// Platform 13: the clickable tag (./tag.ts), the passing line (./passing.ts) and the logbook's hook (../todo.ts).
// No page here: a few stand-in elements, enough for what the tag and the line touch.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { LifeStage } from '@/life/api';
import { addTodos, todosOf } from '../todo';
import { mountPassing, passLine, PASS_LIFE, PASS_SEEN, setPassing } from './passing';
import { actTag, CLICK_MARK, setHow, tagWords } from './tag';

type Fake = {
  tag: string;
  className: string;
  classList: { add(c: string): void; remove(c: string): void; toggle(c: string, on?: boolean): void; contains(c: string): boolean };
  dataset: Record<string, string>;
  style: Record<string, string>;
  attrs: Record<string, string>;
  children: Fake[];
  parent: Fake | null;
  hidden: boolean;
  type: string;
  textContent: string;
  innerHTML: string;
  offsetHeight: number;
  offsetWidth: number;
  on: Record<string, ((e: { stopPropagation(): void }) => void)[]>;
  appendChild(c: Fake): Fake;
  remove(): void;
  addEventListener(k: string, f: (e: { stopPropagation(): void }) => void): void;
  setAttribute(k: string, v: string): void;
  removeAttribute(k: string): void;
};

function el(tag: string): Fake {
  const cls = new Set<string>();
  let html = '';
  const e: Fake = {
    tag,
    get className() {
      return [...cls].join(' ');
    },
    set className(v: string) {
      cls.clear();
      for (const c of v.split(/\s+/).filter(Boolean)) cls.add(c);
    },
    classList: {
      add: (c) => void cls.add(c),
      remove: (c) => void cls.delete(c),
      toggle: (c, on) => void ((on ?? !cls.has(c)) ? cls.add(c) : cls.delete(c)),
      contains: (c) => cls.has(c),
    },
    dataset: {},
    style: {},
    attrs: {},
    children: [],
    parent: null,
    hidden: false,
    type: '',
    get textContent() {
      return e.children.length ? e.children.map((c) => c.textContent).join('') : html;
    },
    set textContent(v: string) {
      e.children = [];
      html = v;
    },
    get innerHTML() {
      return html + e.children.map((c) => `<${c.tag}>${c.innerHTML || c.textContent}</${c.tag}>`).join('');
    },
    set innerHTML(v: string) {
      for (const c of e.children) c.parent = null;
      e.children = [];
      html = v;
    },
    offsetHeight: 26,
    offsetWidth: 80,
    on: {},
    appendChild(c) {
      c.parent?.children.splice(c.parent.children.indexOf(c), 1);
      c.parent = e;
      e.children.push(c);
      return c;
    },
    remove() {
      if (e.parent) e.parent.children.splice(e.parent.children.indexOf(e), 1);
      e.parent = null;
    },
    addEventListener(k, f) {
      (e.on[k] ??= []).push(f);
    },
    setAttribute(k, v) {
      e.attrs[k] = v;
    },
    removeAttribute(k) {
      delete e.attrs[k];
    },
  };
  return e;
}

const press = (b: Fake, k: string): void => b.on[k]?.forEach((f) => f({ stopPropagation: () => {} }));
const fake = (b: unknown): Fake => b as Fake;
let hover = true;

beforeEach(() => {
  hover = true;
  vi.stubGlobal('document', { createElement: el });
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(hover: none)' ? !hover : false }));
});
afterEach(() => vi.unstubAllGlobals());

describe('the clickable tag', () => {
  test('a tag with words wears the click mark at its right end, after its picture and words; a click acts', () => {
    let acted = 0;
    const b = fake(actTag({ ui: 'trader', picture: '<svg></svg>', words: 'Trade', how: 'click', act: () => acted++ }));
    expect(b.className).toBe('lc-sea-bubble lc-act-tag');
    expect(b.dataset.ui).toBe('trader');
    expect(b.dataset.how).toBe('click');
    expect(b.hidden).toBe(true);
    expect(b.children.map((c) => c.tag)).toEqual(['b', 'span']);
    expect(b.children[0]!.textContent).toBe('Trade');
    expect(b.children[1]!.innerHTML).toBe(CLICK_MARK);
    expect(b.children[1]!.attrs['aria-hidden']).toBe('true');
    press(b, 'click');
    expect(acted).toBe(1);
  });

  test('a wordless picture tag wears no mark', () => {
    const b = fake(actTag({ ui: 'sea-wheel', picture: '<svg></svg>', how: 'click', act: () => {} }));
    expect(b.children).toHaveLength(0);
    expect(b.classList.contains('lc-act-wordless')).toBe(true);
    // Words given later: the mark comes with them, and stays when the words change.
    tagWords(b as unknown as HTMLElement, '<svg></svg>', 'Take the helm');
    expect(b.children.map((c) => c.tag)).toEqual(['b', 'span']);
    tagWords(b as unknown as HTMLElement, '<svg></svg>', 'Ans Steuer');
    expect(b.children.map((c) => c.tag)).toEqual(['b', 'span']);
    expect(b.classList.contains('lc-act-wordless')).toBe(false);
  });

  test("the helm's ringed word wears the E key cap; lacking, its words kept, the cap dimmed", () => {
    const b = fake(actTag({ ui: 'sea-word', words: 'Mend', how: 'e', act: () => {} }));
    const how = b.children[1]!;
    expect(how.innerHTML).toBe('<kbd>E</kbd>');
    expect(b.dataset.how).toBe('e');
    setHow(b as unknown as HTMLElement, 'e', false);
    expect(b.classList.contains('lc-sea-lacking')).toBe(true);
    expect(how.classList.contains('lc-act-dim')).toBe(true);
    expect(b.children[0]!.textContent).toBe('Mend');
    setHow(b as unknown as HTMLElement, 'e', true);
    expect(b.classList.contains('lc-sea-lacking')).toBe(false);
    expect(how.classList.contains('lc-act-dim')).toBe(false);
  });

  test('on a screen with no hover the E key cap is never shown: the click mark', () => {
    hover = false;
    const b = fake(actTag({ ui: 'sea-word', words: 'Mend', how: 'e', act: () => {} }));
    expect(b.dataset.how).toBe('click');
    expect(b.children[1]!.innerHTML).toBe(CLICK_MARK);
  });
});

describe('the passing line', () => {
  const stage = {} as LifeStage;
  const make = (): HTMLElement => el('div') as unknown as HTMLElement;

  test('no sink: nothing is said; a sink: it is said there, and its takeback is returned', () => {
    expect(() => passLine(stage, { key: 'a', text: 'A' })()).not.toThrow();
    const said: string[] = [];
    let back = 0;
    setPassing(stage, (l) => {
      said.push(l.text);
      return () => back++;
    });
    passLine(stage, { key: 'a', text: 'A' })();
    expect(said).toEqual(['A']);
    expect(back).toBe(1);
    setPassing(stage, null);
    passLine(stage, { key: 'b', text: 'B' });
    expect(said).toEqual(['A']);
  });

  test('one line a key: the same key again replaces its words and starts its time again', () => {
    const parent = el('div');
    const p = mountPassing(parent as unknown as HTMLElement, make);
    p.say({ key: 'guard', text: 'Their longships guard the gate' });
    p.step(PASS_LIFE - 0.5, 16);
    p.say({ key: 'guard', text: 'Sink their longships' });
    expect(p.shown()).toEqual([{ key: 'guard', text: 'Sink their longships' }]);
    expect(parent.children).toHaveLength(1);
    p.step(1, 16);
    expect(p.shown()).toHaveLength(1);
    p.step(PASS_LIFE, 16);
    expect(p.shown()).toHaveLength(0);
    expect(parent.children).toHaveLength(0);
  });

  test('(Fighting 15) one at a time: a line coming while another is fresh waits its turn; after PASS_SEEN it takes the place', () => {
    const parent = el('div');
    const p = mountPassing(parent as unknown as HTMLElement, make, 6);
    p.say({ key: 'a', text: 'A' });
    p.say({ key: 'b', text: 'B' });
    p.step(0.5, 16);
    expect(p.shown().map((l) => l.key)).toEqual(['a']);
    expect(parent.children).toHaveLength(1);
    expect((parent.children[0] as unknown as HTMLElement).style.bottom).toBe('16px');
    p.step(PASS_SEEN, 16);
    expect(p.shown().map((l) => l.key)).toEqual(['b']);
    // Waiting ones are few: the oldest waiting is dropped.
    for (const k of ['c', 'd', 'e']) p.say({ key: k, text: k });
    p.step(PASS_SEEN + 0.1, 16);
    expect(p.shown().map((l) => l.key)).toEqual(['d']);
    // Past PASS_SEEN a new line takes the place at once.
    p.step(PASS_SEEN + 0.1, 16);
    expect(p.shown().map((l) => l.key)).toEqual(['e']);
    p.step(PASS_SEEN + 0.1, 16);
    p.say({ key: 'f', text: 'F' });
    expect(p.shown().map((l) => l.key)).toEqual(['f']);
    expect(parent.children).toHaveLength(1);
  });

  test('its own life, and its takeback only while it still says the same', () => {
    const parent = el('div');
    const p = mountPassing(parent as unknown as HTMLElement, make);
    p.say({ key: 'a', text: 'A', life: 1 });
    p.step(1.1, 16);
    expect(p.shown()).toHaveLength(0);
    const back = p.say({ key: 'b', text: 'B' });
    p.say({ key: 'b', text: 'B again' });
    back();
    expect(p.shown()).toEqual([{ key: 'b', text: 'B again' }]);
    p.say({ key: 'b', text: 'B again' })();
    expect(p.shown()).toHaveLength(0);
  });
});

describe("the logbook's hook", () => {
  test("a show's rows are read afresh each time, while its source gives them; a source that throws gives none", () => {
    const stage = {} as LifeStage;
    let holds = true;
    const off = addTodos(stage, () => (holds ? [{ id: 'mend', text: 'Mend her at her pier', picture: 'hammer', at: { x: 3, z: 4 } }] : []));
    const offBad = addTodos(stage, () => {
      throw new Error('no');
    });
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(todosOf(stage).map((r) => r.id)).toEqual(['mend']);
    expect(todosOf().map((r) => r.id)).toEqual(['mend']);
    holds = false;
    expect(todosOf(stage)).toEqual([]);
    holds = true;
    off();
    offBad();
    expect(todosOf(stage)).toEqual([]);
    err.mockRestore();
  });
});
