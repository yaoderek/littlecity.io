// The card that comes with a beaten giant's item as she takes it out of the water (Fighting 33): its picture, its name, what it does in a
// line, and "Fit it" there and then, onto the ship she steers. She sails on under it. E fits it; X or Escape, "Later", keeps it in her
// store, where any ship's card at a dock has it. Aboard a ship too small for it the card says so, and that it is in the store. Owner: Fighting.
import type { ItemId } from '@/empire/lights/sea/items';
import { seaLayer } from '@/life/page';
import lines from './gifts.lines';
import { itemName, itemWhat } from '@/life/lights/sea/treasure/items.lines';
import { itemPicture } from './pictures';
import { ask, unask } from '../../ask/ask';
import './drop-card.css';

type EscapeFrame = { escapeFirst: (() => boolean) | null };
const frameNow = (): EscapeFrame | undefined => (globalThis as { __lc?: { jobs?: { frame?: EscapeFrame } } }).__lc?.jobs?.frame;
export class DropCard {
  private el: HTMLElement | null = null;
  private fit: (() => void) | null = null;
  private escape: (() => boolean) | null = null;
  private had: (() => boolean) | null = null;

  get open(): boolean {
    return this.el !== null;
  }

  /** `fits`: puts it on the ship she steers; null: that ship cannot carry it. */
  show(item: ItemId, fits: (() => void) | null): void {
    // (Sea 45: in a film the page's own layers are put by; the card is the film's.)
    const film = document.documentElement.classList.contains('lc-filming'), layer = film ? document.body : seaLayer();
    if (!layer) return;
    this.close();
    const el = document.createElement('div');
    el.className = `lc-card lc-drop${film ? ' lc-drop-film' : ''}`;
    if (film) el.style.fontFamily = getComputedStyle(document.querySelector('.lc-ui') ?? document.body).fontFamily;
    el.dataset.ui = 'item-drop';
    el.dataset.item = item;
    el.setAttribute('role', 'dialog');
    el.innerHTML = itemPicture(item);
    const name = document.createElement('strong'), what = document.createElement('p');
    name.textContent = itemName(item);
    what.textContent = itemWhat(item);
    if (!fits) {
      // (What an item does has no stop of its own: it gets the one this line ends with.)
      const small = lines.line('gift.too-small');
      what.textContent += small.endsWith('。') ? `。${small}` : `. ${small}`;
    }
    el.append(name, what);
    if (fits) ask('item-drop', { words: lines.line('gift.fit'), act: () => this.act() }, { key: 'X', words: lines.line('gift.later'), act: () => this.close() });
    else ask('item-drop', { words: lines.line('gift.to-store'), act: () => this.close() });
    layer.appendChild(el);
    this.el = el;
    isOpen = () => this.el !== null;
    this.fit = fits;
    const f = frameNow();
    if (f) {
      this.had = f.escapeFirst;
      f.escapeFirst = this.escape = () => (this.close(), true);
    }
  }

  private act(): void {
    const fit = this.fit;
    this.close();
    fit?.();
  }

  close(): void {
    const el = this.el;
    if (!el) return;
    this.el = this.fit = null;
    unask('item-drop');
    const f = frameNow();
    if (f && f.escapeFirst === this.escape) f.escapeFirst = this.had;
    el.classList.add('lc-shut');
    setTimeout(() => el.remove(), 240);
  }
}

/** (Sea 45) The card is up (the treasure is held over its chest till it is answered). */
export const dropOpen = (): boolean => isOpen();
let isOpen = (): boolean => false;
