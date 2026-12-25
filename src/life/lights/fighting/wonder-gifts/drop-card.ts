// The card that comes with a beaten giant's item as she takes it out of the water (Fighting 33): its picture, its name, what it does in a
// line, and "Fit it" there and then, onto the ship she steers. She sails on under it. E fits it; Escape, or "Later", keeps it in her
// store, where any ship's card at a dock has it. Aboard a ship too small for it the card says so, and that it is in the store. Owner: Fighting.
import type { ItemId } from '@/empire/lights/sea/items';
import { seaLayer } from '@/life/page';
import lines from './gifts.lines';
import { itemPicture } from './pictures';
import './drop-card.css';

type EscapeFrame = { escapeFirst: (() => boolean) | null };
const frameNow = (): EscapeFrame | undefined => (globalThis as { __lc?: { jobs?: { frame?: EscapeFrame } } }).__lc?.jobs?.frame;
const button = (cls: string, act: string, words: string, click: () => void): HTMLButtonElement => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.dataset.act = act;
  b.append(words);
  b.addEventListener('click', click);
  return b;
};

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
    const layer = seaLayer();
    if (!layer) return;
    this.close();
    const el = document.createElement('div');
    el.className = 'lc-card lc-drop';
    el.dataset.ui = 'item-drop';
    el.dataset.item = item;
    el.setAttribute('role', 'dialog');
    el.innerHTML = itemPicture(item);
    const name = document.createElement('strong'), what = document.createElement('p'), acts = document.createElement('div');
    name.textContent = lines.line(`gift.${item}`);
    what.textContent = lines.line(`gift.${item}-what`);
    acts.className = 'lc-drop-acts';
    if (fits) {
      const b = button('lc-text-btn lc-primary', 'fit', lines.line('gift.fit'), () => this.act());
      const key = document.createElement('kbd');
      key.textContent = 'E';
      b.prepend(key);
      acts.append(b, button('lc-text-btn', 'later', lines.line('gift.later'), () => this.close()));
    } else {
      what.textContent += ` ${lines.line('gift.too-small')}`;
      acts.append(button('lc-text-btn lc-primary', 'later', lines.line('gift.to-store'), () => this.close()));
    }
    el.append(name, what, acts);
    layer.appendChild(el);
    this.el = el;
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
    const f = frameNow();
    if (f && f.escapeFirst === this.escape) f.escapeFirst = this.had;
    el.classList.add('lc-shut');
    setTimeout(() => el.remove(), 240);
  }

  key(e: KeyboardEvent): boolean {
    if (!this.el || e.code !== 'KeyE' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return false;
    this.act();
    return true;
  }
}

let keys: ((e: KeyboardEvent) => boolean) | null = null;
export const useDropKeys = (fn: ((e: KeyboardEvent) => boolean) | null): void => void (keys = fn);
/** The helm's keys, asked first by src/life/lights/sea/start.ts: E while the card is open. */
export const dropKey = (e: KeyboardEvent): boolean => keys?.(e) ?? false;
