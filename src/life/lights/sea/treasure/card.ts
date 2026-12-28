// The map in her hands (Sea 42, 45). Owner: Sea.
//
//   found      it unrolls large by itself, stays a moment to be looked at, then rolls up into a small tag beside the helm's chart
//   the hunt   N, or a click on the tag, brings it out large again
//   large      N, a click, Escape or its time up puts it by
//
// It never stops her: she sails on under it, W and the rest go to the helm as ever. The large one is drawn once each time it opens.

import { seaLayer } from '@/life/page';
import { askClose, unask } from '@/life/lights/ask/ask';
import { rand } from '@/core/rand';
import { drawParchment, PAPER, type MapPicture } from './parchment';
import { TAG_ART } from './tag-art';
import lines from './treasure.lines';
import './treasure.css';

export interface CardAsk {
  title: string;
  /** What is drawn, and of the great map how many quarters (null: a map of its own). */
  picture: MapPicture | null;
  quarters?: number | null;
  /** Seconds until it rolls itself up (left out: it stays). */
  life?: number;
}

export interface CardHost {
  /** N, or the rolled map tapped: what is shown now, or null: nothing to show. */
  ask(): CardAsk | null;
  /** The job's frame: Escape's first asking. */
  frame(): { escapeFirst: (() => boolean) | null } | undefined;
  sound(open: boolean): void;
}

const CLOSE = 0.42;

export class MapCard {
  private el: HTMLElement | null = null;
  private tag: HTMLButtonElement | null = null;
  private left = Infinity;
  private shut = 0;
  private now: CardAsk | null = null;
  private hadEscape: (() => boolean) | null = null;
  private escape: (() => boolean) | null = null;
  constructor(private host: CardHost, private touch: boolean) {}

  get open(): boolean {
    return this.now !== null;
  }

  /** The rolled map beside the chart, while she has one or pieces of the great one. */
  tagShown(at: boolean): void {
    const on = at && !this.now && this.shut <= 0;
    if (!on) {
      if (this.tag && !this.tag.hidden) this.tag.hidden = true;
      return;
    }
    const layer = seaLayer();
    if (!layer) return;
    if (!this.tag) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `lc-treasure-tag${this.touch ? ' lc-treasure-touch' : ''}`;
      b.dataset.ui = 'treasure-tag';
      b.setAttribute('aria-label', lines.line('treasure.case'));
      b.innerHTML = `${TAG_ART}<i>N</i>`;
      b.addEventListener('click', () => this.toggle());
      this.tag = b;
    }
    if (this.tag.parentElement !== layer) layer.appendChild(this.tag);
    if (this.tag.hidden) this.tag.hidden = false;
  }

  toggle(): boolean {
    if (this.now) {
      this.close();
      return true;
    }
    const ask = this.host.ask();
    if (!ask) return false;
    this.show(ask);
    return true;
  }

  show(ask: CardAsk): void {
    const layer = seaLayer();
    if (!layer || typeof document === 'undefined') return;
    this.el?.remove();
    const el = document.createElement('div');
    el.className = `lc-treasure lc-open${this.touch ? ' lc-treasure-touch' : ''}`;
    el.dataset.ui = 'treasure-map';
    if (ask.picture) {
      const roll = document.createElement('div');
      roll.className = 'lc-treasure-roll';
      const canvas = document.createElement('canvas');
      drawParchment(canvas, ask.picture, Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1)), ask.quarters ?? null);
      roll.append(canvas);
      for (const right of [false, true]) {
        const rod = document.createElement('div');
        rod.className = `lc-treasure-rod${right ? ' lc-right' : ''}`;
        roll.append(rod);
      }
      roll.addEventListener('click', () => this.close());
      el.append(roll);
    }
    const title = document.createElement('strong');
    title.textContent = ask.title;
    el.append(title);
    this.el = el;
    layer.appendChild(el);
    if (!this.now) {
      const f = this.host.frame();
      if (f) {
        this.hadEscape = f.escapeFirst;
        this.escape = () => {
          this.close();
          return true;
        };
        f.escapeFirst = this.escape;
      }
    }
    this.now = ask;
    askClose('treasure-map', () => this.close());
    this.left = ask.life ?? Infinity;
    this.shut = 0;
    this.host.sound(true);
  }

  close(): void {
    if (!this.now) return;
    this.now = null;
    unask('treasure-map');
    const f = this.host.frame();
    if (f && f.escapeFirst === this.escape) f.escapeFirst = this.hadEscape;
    // It goes where its tag will lie.
    const el = this.el, a = el?.getBoundingClientRect(), b = this.tagBox();
    if (el && a && b) {
      el.style.setProperty('--dx', `${(b.x + b.width / 2 - a.x - a.width / 2).toFixed(0)}px`);
      el.style.setProperty('--dy', `${(b.y + b.height / 2 - a.y - a.height / 2).toFixed(0)}px`);
      el.style.setProperty('--ds', (b.width / Math.max(1, a.width)).toFixed(3));
    }
    el?.classList.replace('lc-open', 'lc-shut');
    this.shut = CLOSE;
    this.host.sound(false);
  }

  /** Where the tag lies on the page (laid out even while it is not drawn). */
  private tagBox(): DOMRect | null {
    const t = this.tag;
    if (!t?.isConnected) return null;
    const was = t.hidden;
    t.hidden = false;
    const b = t.getBoundingClientRect();
    t.hidden = was;
    return b;
  }

  /** A key at the helm: taken, or not hers. */
  key(e: KeyboardEvent): boolean {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return false;
    return e.code === 'KeyN' && this.toggle();
  }

  step(dt: number, atHelm: boolean): void {
    if (this.now && (!atHelm || (this.left -= dt) <= 0)) this.close();
    if (this.shut > 0 && (this.shut -= dt) <= 0) {
      this.el?.remove();
      this.el = null;
    }
  }

  dispose(): void {
    this.close();
    this.el?.remove();
    this.tag?.remove();
  }
}

/** A map's own torn edge and foxing, the same every time it is opened. */
export const seedOf = (id: string): number => Math.floor(rand(1, id, 'parchment') * 1e6);
export { PAPER };

let keys: ((e: KeyboardEvent) => boolean) | null = null;
/** The hunt of the town on the page takes the helm's keys (null: no more). */
export const useTreasureKeys = (fn: ((e: KeyboardEvent) => boolean) | null): void => void (keys = fn);
/** The helm's keys, asked first by ../start.ts: N, and the numbers while the map is open. */
export const treasureKey = (e: KeyboardEvent): boolean => keys?.(e) ?? false;
