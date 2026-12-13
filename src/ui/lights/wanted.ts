// "Hands wanted" over each board the town puts up by a shut building (Round A, proposal 3; the Work owner's
// boards, src/life/lights/work/shut.system.ts `wantedOn`). Owner: Interface. Small ink lettering on the paper
// glow the passing lines use, standing on the board's top; not on the map, nor from so far off that the board
// is a speck. It never takes a click.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { wantedOn } from '@/life/lights/work/shut.system';
import { el } from '../dom';
import type { Empire, Wish } from './api';
import { goodPicture } from './goods';
import './wanted.css';

/** The lettering shows only close up (a column this many pixels across): at the town's usual zoom the painted board says it, and words over every board are clutter. */
export const WANTED_FROM_PX = 56;

export interface WantedWords {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  dispose(): void;
}

export function createWantedWords(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number]): WantedWords {
  const root = el('div', { class: 'lc-wanted', attrs: { 'data-ui': 'hands-wanted', 'aria-hidden': 'true' } });
  const tags = new Map<string, HTMLElement>();
  return {
    el: root,
    frame(map) {
      const boards = map ? [] : wantedOn(stage);
      const seen = new Set<string>();
      for (const b of boards) {
        const [x, y] = worldToScreen([b.x, b.y, b.z]);
        const [x1, y1] = worldToScreen([b.x + 1, b.y, b.z]);
        if (!Number.isFinite(x) || Math.hypot(x1 - x, y1 - y) < WANTED_FROM_PX) continue;
        seen.add(b.key);
        let tag = tags.get(b.key);
        if (!tag) {
          tag = el('span', { class: 'lc-wanted-tag', text: t('Hands wanted') });
          tags.set(b.key, tag);
          root.append(tag);
        }
        tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      }
      for (const [k, tag] of tags)
        if (!seen.has(k)) {
          tag.remove();
          tags.delete(k);
        }
    },
    dispose() {
      root.remove();
    },
  };
}

// ── (Home 06b) a wish over a door ──
//
// Why the town is unhappy is on the town: a home that lacks a good shows it as one small drawn picture over
// its door, the three worst at a time (the rules' `wishes()`, Home 03), at any size of town and from any
// distance but the map's. A tap opens the almanac at the building that would answer it. Answered, the picture
// turns once into a heart and is gone. No face and no number.

/** How many wishes show at once (the rules give the worst first). */
export const WISHES_SHOWN = 3;
/** The heart stays this long (ms; wanted.css `lc-wish-heart`). */
const HEART_MS = 1500;

/** What makes each good a home may lack: the almanac's entry for it where the rules name none. */
const MAKER: Readonly<Record<string, string>> = { apples: 'orchard', fish: 'pier', grain: 'wheat-field', flour: 'windmill', loaves: 'bakery', wool: 'paddock', herbs: 'herb-garden', honey: 'hives' };

/** The almanac's entry that would answer a wish: the rules' own, else the seller's kind, else the good's maker. */
export function wishEntry(w: Pick<Wish, 'good' | 'entry' | 'build' | 'why'>): string {
  // (A good made but sold too far from this home has no building to draw: a seller nearer is the answer, and
  // the Stall is a piece of the bar, not a drawing. The sheet opens plainly.)
  if (w.why === 'far') return '';
  return w.entry ?? w.build ?? MAKER[w.good] ?? '';
}

/** The wishes shown: the worst first, one to a home, WISHES_SHOWN at most. */
export function wishesShown<W extends Pick<Wish, 'home'>>(all: readonly W[]): W[] {
  const out: W[] = [];
  for (const w of all) {
    if (out.length >= WISHES_SHOWN) break;
    if (!out.some((x) => x.home === w.home)) out.push(w);
  }
  return out;
}

/** (Home 06b2) The thought a wish is drawn in: a cloud-edged shape, three small dots trailing down to the door (wanted.css). */
const CLOUD =
  '<svg class="lc-wish-cloud" viewBox="0 0 44 52" aria-hidden="true" focusable="false"><path d="M10 28a7 7 0 0 1-3-13 8 8 0 0 1 11-8 9 9 0 0 1 16 1 7.5 7.5 0 0 1 5 13 7 7 0 0 1-7 8 8 8 0 0 1-12 1 7 7 0 0 1-10-2z"/><circle cx="24.5" cy="38.5" r="3"/><circle cx="22.8" cy="45" r="2"/><circle cx="22" cy="50" r="1.2"/></svg>';

const HEART =
  '<svg class="lc-wish-art" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.2C7.6 16.6 4.3 13.7 4.2 9.9 4.1 7.2 6 5.3 8.3 5.4c1.6.1 2.9 1 3.7 2.5.9-1.6 2.3-2.5 4-2.5 2.3.1 4 2 3.8 4.7-.3 3.7-3.5 6.5-7.8 10.1Z" fill="#e8756a" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

export interface Wishes {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  /** A wish was answered (the rules' `wishAnswered`): its picture turns once into a heart and is gone. */
  answered(w: { home: number; good: string }): void;
  dispose(): void;
}

export function createWishes(o: {
  empire(): Empire;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A picture was tapped: the almanac opens at this entry. */
  open(entry: string, w: Wish): void;
  /** Said to a reader of the screen for each picture ("This home wants apples"). */
  label(w: Wish): string;
}): Wishes {
  const root = el('div', { class: 'lc-wanted lc-wishes', attrs: { 'data-ui': 'wishes' } });
  const tags = new Map<string, { tag: HTMLElement; at: Vec3; gone: number | null }>();
  const over = (at: CellKey): Vec3 => [keyX(at) + 0.5, keyY(at) * CELL_H + 1.35, keyZ(at) + 0.5];
  let every = 0;
  let shown: Wish[] = [];
  // (Home 06b3) From her first bakery, not her first loaf: a bakery nobody works is what a wish for loaves tells.
  const bakes = (e: Empire): boolean => {
    try {
      return e.producers().some((p) => p.kind === 'bakery');
    } catch {
      return false;
    }
  };
  return {
    el: root,
    frame(map) {
      const e = o.empire();
      // (Read twice a second: the rules' list is short, and a door does not move.)
      if (every++ % 30 === 0) {
        const on = !map && !!(e as Partial<Empire>).wishes && (e.chapter > 2 || e.knows('chain') || e.knows('flag') || bakes(e));
        shown = on ? wishesShown(e.wishes()) : [];
      }
      const want = new Set<string>();
      for (const w of map ? [] : shown) {
        const k = `${w.home}:${w.good}`;
        want.add(k);
        if (tags.has(k)) continue;
        const tag = el('button', { class: 'lc-wish', attrs: { type: 'button', 'data-ui': 'wish', 'data-good': w.good, 'aria-label': o.label(w), title: o.label(w) }, html: CLOUD + goodPicture(w.good, 'lc-wish-art') });
        tag.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        tag.addEventListener('click', (ev) => {
          ev.stopPropagation();
          o.open(wishEntry(w), w);
        });
        tags.set(k, { tag, at: over(w.at), gone: null });
        root.append(tag);
      }
      const t0 = performance.now();
      for (const [k, q] of tags) {
        if (q.gone === null ? !want.has(k) : t0 >= q.gone) {
          q.tag.remove();
          tags.delete(k);
          continue;
        }
        const [x, y] = o.worldToScreen(q.at);
        // (Placed by its corner; the picture's own little movements are the stylesheet's, about its tail.)
        q.tag.style.left = `${Number.isFinite(x) ? Math.round(x) : -999}px`;
        q.tag.style.top = `${Number.isFinite(y) ? Math.round(y) : -999}px`;
      }
    },
    answered(w) {
      const q = tags.get(`${w.home}:${w.good}`);
      if (!q || q.gone !== null) return;
      q.gone = performance.now() + HEART_MS;
      q.tag.innerHTML = CLOUD + HEART;
      q.tag.classList.add('lc-wish-heart');
      q.tag.setAttribute('data-ui', 'wish-heart');
      (q.tag as HTMLButtonElement).disabled = true;
    },
    dispose() {
      root.remove();
    },
  };
}
