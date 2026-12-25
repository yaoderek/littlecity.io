// The map in her hands (Sea 42): the parchment that unrolls over the sea, and the small rolled map beside the helm's chart
// that brings it out again. Owner: Sea.
//
//   found      it unrolls by itself, stays long enough to be looked at, and rolls itself up into its place by the chart
//   N          (Home 31: M is the world map's; or a tap on the rolled map) brings it out and puts it away; Escape puts it away too
//   under it   what the maps gave her: a number key, or a click, puts a thing on her ship or away
//
// It never stops her: she sails on under it, W and the rest go to the helm as ever. Drawn once each time it opens.

import { seaLayer } from '@/life/page';
import { rand } from '@/core/rand';
import type { Cloth, Keepsake } from './maps';
import { drawParchment, PAPER, WORN_ART, type MapPicture } from './parchment';
import lines from './treasure.lines';
import './treasure.css';

const TAG_ART = '<svg viewBox="0 0 24 24"><path d="M5 5.500l14-1.500v14L5 19.500z" fill="#f0dfae"/><path d="M7.500 9.500q3-2 4.500 1t4 1" stroke="#6e3a24" stroke-dasharray="2 1.700"/><path d="M14.800 12.800l3 3M17.800 12.800l-3 3" stroke="#c8362f" stroke-width="1.900"/><path d="M5 5.500q-2 .4-1.600 2 .5 1.200 1.600.6M19 18q2-.4 1.600-2-.5-1.200-1.600-.6"/></svg>'.replace(/(\.\d)00/g, '$1');

export interface CardAsk {
  title: string;
  /** What is drawn, and of the great map how many quarters (null: a map of its own). */
  picture: MapPicture | null;
  quarters?: number | null;
  /** The things she has, worn or not. */
  worn: readonly { k: Keepsake | Cloth; on: boolean }[];
  /** Seconds until it rolls itself up (left out: it stays). */
  life?: number;
}

export interface CardHost {
  /** Puts a thing on or away; the card asks afresh with `again`. */
  wear(k: Keepsake, on: boolean): void;
  /** N, or the rolled map tapped: what is shown now, or null: nothing to show. */
  ask(): CardAsk | null;
  /** The job's frame: Escape's first asking. */
  frame(): { escapeFirst: (() => boolean) | null } | undefined;
  sound(open: boolean): void;
}

const CLOSE = 0.28;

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

  /** The rolled map beside the chart: there while she has a map or anything from one, at the helm. */
  tagShown(on: boolean): void {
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
    this.wornRow(ask);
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
    this.left = ask.life ?? Infinity;
    this.shut = 0;
    this.host.sound(true);
  }

  private wornRow(ask: CardAsk): void {
    const el = this.el!;
    el.querySelector('.lc-treasure-worn')?.remove();
    if (!ask.worn.length) return;
    const row = document.createElement('div');
    row.className = 'lc-treasure-worn';
    ask.worn.forEach(({ k, on }, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', lines.line(`treasure.${k}`));
      b.title = lines.line(`treasure.${k}`);
      b.innerHTML = `<svg viewBox="0 0 24 24">${WORN_ART[k]}</svg><i>${i + 1}</i>`;
      b.addEventListener('click', () => this.turn(i));
      row.append(b);
    });
    el.append(row);
  }

  private turn(i: number): boolean {
    const w = this.now?.worn[i];
    if (!w) return false;
    this.host.wear(w.k, !w.on);
    const next = this.host.ask();
    if (!next || !this.now) return true;
    this.now = { ...this.now, worn: next.worn };
    // (She is choosing: it stays until she puts it away.)
    this.left = Infinity;
    this.wornRow(this.now);
    return true;
  }

  close(): void {
    if (!this.now) return;
    this.now = null;
    const f = this.host.frame();
    if (f && f.escapeFirst === this.escape) f.escapeFirst = this.hadEscape;
    this.el?.classList.replace('lc-open', 'lc-shut');
    this.shut = CLOSE;
    this.host.sound(false);
  }

  /** A key at the helm: taken, or not hers. */
  key(e: KeyboardEvent): boolean {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return false;
    if (e.code === 'KeyN') return this.toggle();
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    return !!n && this.open && this.turn(Number(n[1]) - 1);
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
