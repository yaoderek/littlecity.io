// The Missions (Home 42), one card in town and at the helm. Derek, 2026-12-27: "have a currently selected mission… it should
// have more directive… make it obvious what the reward of such a mission is". Every mission leads with its reward. The one
// she has picked stands large: what to do now in one line, and where (the pin's own place); the rest fold under it. Nothing
// picked: the list, and nothing points. It only draws: what the missions are is ./missions.ts. Owner: Home.

import { paint } from './places';
import './frame.css';

export type Reward = { gold: number } | { rate: number } | { blocks: number } | { item: string; name: string } | { surprise: true };
export interface MissionView {
  id: string;
  /** Its picture (markup): the place, or the thing. */
  picture: string;
  name: string;
  reward: readonly Reward[];
  /** The picked one: what to do now, where that is, how far, and which step of how many. */
  now?: string;
  where?: string;
  far?: string;
  step?: readonly [at: number, of: number];
}
export interface MissionWords {
  title: string;
  /** Beside the title while none is picked. */
  choose: string;
  letGo: string;
  more(n: number): string;
  gold(n: number): string;
  rate(n: number): string;
  blocks(n: number): string;
  surprise: string;
  step(at: number, of: number): string;
}
export interface MissionCard {
  readonly el: HTMLElement;
  draw(rows: readonly MissionView[], picked: string | null): void;
  rowOf(id: string): HTMLElement | null;
}

const make = (tag: string, cls: string, text?: string): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

export function createMissionCard(w: MissionWords, o: { pick(id: string | null): void; look(id: string): void }): MissionCard {
  const el = make('div', 'lc-card lc-missions lc-mission-card');
  el.dataset.ui = 'missions';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', w.title);
  const h3 = make('h3', ''), choose = make('span', 'lc-mission-choose', w.choose), list = make('div', 'lc-mission-list');
  h3.append(make('span', '', w.title), choose);
  el.append(h3, list);
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'click', 'wheel'] as const) el.addEventListener(ev, (e) => e.stopPropagation());
  /** The rest unfolded under the picked one. */
  let open = false, drawn = '';
  let last: [readonly MissionView[], string | null] = [[], null];

  const reward = (r: readonly Reward[]): HTMLElement => {
    const out = make('span', 'lc-mission-reward');
    for (const q of r) {
      const [pic, text] = 'gold' in q ? [paint('coin'), w.gold(q.gold)] : 'rate' in q ? [paint('coin'), w.rate(q.rate)] : 'blocks' in q ? [paint('blocks'), w.blocks(q.blocks)] : 'item' in q ? [q.item, q.name] : ['<i class="lc-mission-ask">?</i>', w.surprise];
      const one = make('span', 'lc-mission-pay');
      one.innerHTML = pic;
      one.append(make('b', '', text));
      out.append(one);
    }
    return out;
  };
  const head = (m: MissionView): HTMLElement[] => {
    const pic = make('span', 'lc-mission-pic'), words = make('span', 'lc-mission-words');
    pic.innerHTML = m.picture;
    words.append(reward(m.reward), make('span', 'lc-mission-name', m.name));
    return [pic, words];
  };
  const row = (m: MissionView): HTMLElement => {
    const b = make('button', 'lc-mission-row') as HTMLButtonElement;
    b.type = 'button';
    b.dataset.todo = m.id;
    b.append(...head(m));
    b.addEventListener('click', () => {
      open = false;
      o.pick(m.id);
    });
    return b;
  };
  const chosen = (m: MissionView): HTMLElement => {
    const box = make('div', 'lc-mission-now');
    box.dataset.todo = m.id;
    const top = make('div', 'lc-mission-top');
    const off = make('button', 'lc-mission-off', '×') as HTMLButtonElement;
    off.type = 'button';
    off.title = w.letGo;
    off.setAttribute('aria-label', w.letGo);
    off.addEventListener('click', () => o.pick(null));
    top.append(...head(m), off);
    const go = make('button', 'lc-mission-go') as HTMLButtonElement;
    go.type = 'button';
    go.innerHTML = '<svg viewBox="-10 -21.5 20 23" width="17" height="20" aria-hidden="true"><path d="M0 0C-1.6 -4.6 -6.4 -7.4 -6.4 -12.6A6.4 6.4 0 0 1 6.4 -12.6C6.4 -7.4 1.6 -4.6 0 0Z" fill="#f0b83c" stroke="#3a2f2a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="0" cy="-12.6" r="2.3" fill="#3a2f2a"/></svg>';
    const words = make('span', 'lc-mission-words');
    words.append(make('b', 'lc-mission-do', m.now ?? m.name));
    const at = [m.where, m.far].filter(Boolean).join(' · ');
    if (at || m.step) {
      const line = make('span', 'lc-mission-where', at);
      if (m.step) line.append(make('i', '', w.step(m.step[0], m.step[1])));
      words.append(line);
    }
    go.append(words);
    go.addEventListener('click', () => o.look(m.id));
    box.append(top, go);
    return box;
  };
  const draw = (rows: readonly MissionView[], picked: string | null): void => {
    last = [rows, picked];
    const one = rows.find((r) => r.id === picked) ?? null, rest = rows.filter((r) => r !== one);
    const key = JSON.stringify([rows, picked, open]);
    if (key === drawn) return;
    drawn = key;
    if (el.hidden !== (rows.length === 0)) el.hidden = rows.length === 0;
    choose.hidden = !!one;
    const parts: HTMLElement[] = [];
    if (one) parts.push(chosen(one));
    if (one && rest.length) {
      const more = make('button', 'lc-mission-more', w.more(rest.length)) as HTMLButtonElement;
      more.type = 'button';
      more.setAttribute('aria-expanded', String(open));
      more.addEventListener('click', () => {
        open = !open;
        draw(...last);
      });
      parts.push(more);
    }
    if (!one || open) parts.push(...rest.map(row));
    list.replaceChildren(...parts);
  };
  return { el, draw, rowOf: (id) => list.querySelector<HTMLElement>(`[data-todo="${CSS.escape(id)}"]`) };
}
