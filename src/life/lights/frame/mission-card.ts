// The Missions (Home 42), one card in town and at the helm. Derek, 2026-12-27: "have a currently selected mission… it should
// have more directive… make it obvious what the reward of such a mission is". Every mission leads with its reward. The one
// she has picked stands large: what to do now in one line, and where (the pin's own place); the rest fold under it. Nothing
// picked: the list, and nothing points. It only draws: what the missions are is src/ui/lights/missions. Owner: Home.

import { blocksFine } from './numbers';
import { paint } from './places';
import './frame.css';

export type Reward = { gold: number } | { rate: number } | { blocks: number } | { makes: number } | { item: string; name: string } | { surprise: true };
export interface MissionView {
  id: string;
  /** Its picture (markup): the place, or the thing. */
  picture: string;
  name: string;
  reward: readonly Reward[];
  /** The picked one: what to do now, where that is, how far, and which step of how many. */
  now?: string;
  /** What to do names it already: its name is not said over it. */
  solo?: true;
  where?: string;
  far?: string;
  step?: readonly [at: number, of: number];
  /** (Home 44) No one place: no pin beside what to do. */
  anywhere?: true;
}
export interface MissionWords {
  title: string;
  done: string;
  /** Beside the title while none is picked. */
  choose: string;
  /** The same where a number picks. */
  chooseKeys(from: number, to: number): string;
  letGo: string;
  more(n: number): string;
  gold(n: number): string;
  rate(n: number): string;
  blocks(n: number): string;
  surprise: string;
  step(at: number, of: number): string;
}
export interface MissionsNow {
  /** The one that stands large, and the one she has picked (under it while another is large). */
  big: string | null;
  picked: string | null;
  /** Rows before "2 more". */
  few: number;
  danger: { name: string; how: string } | null;
  /** (Home 43) At the helm: the first row's number (those before it use what is fitted to her ship). Null: a click picks. */
  first: number | null;
  /** At the title's end while one is picked. */
  aside: string | null;
}
export interface MissionCard {
  readonly el: HTMLElement;
  draw(rows: readonly MissionView[], now: MissionsNow): void;
  /** It is over: struck through and its reward flies to the count, or (`why`) a few words; then it is gone. */
  leave(m: MissionView, why: string | null): void;
  rowOf(id: string): HTMLElement | null;
  /** (Home 43) A key at the helm: a row's number picks it (the picked one's own, or 0, lets it go), Tab puts the list away and brings it back whole; one that stands large stays, and Tab opens the rest under it. */
  key(code: string): boolean;
  /** (A phone) The whole card, or its one line. True: it changed. */
  open(on: boolean): boolean;
}

/** How long one that is over is still there (ms). */
const LEAVES = 2600;
/** (Home 43) A number means the row it stood on for this long after the rows change (ms). */
const STOOD = 1000;
/** The counts a reward flies to, in town and at the helm. */
const COUNTS = '[data-ui="helm-count"], [data-ui="count"]';

const PIN = '<svg viewBox="-10 -21.5 20 23" width="17" height="20" aria-hidden="true"><path d="M0 0C-1.6 -4.6 -6.4 -7.4 -6.4 -12.6A6.4 6.4 0 0 1 6.4 -12.6C6.4 -7.4 1.6 -4.6 0 0Z" fill="#f0b83c" stroke="#3a2f2a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="0" cy="-12.6" r="2.3" fill="#3a2f2a"/></svg>';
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
  const tab = make('kbd', 'lc-mission-key', 'Tab');
  h3.append(tab);
  const over = make('div', 'lc-mission-over');
  el.append(h3, over, list);
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'click', 'wheel'] as const) el.addEventListener(ev, (e) => e.stopPropagation());
  /** The rest unfolded under the picked one. */
  let unfolded = false, drawn = '';
  /** (Home 44) Put away at the helm (Tab): its title alone, while none stands large. */
  let away = false;
  let last: [readonly MissionView[], MissionsNow] | null = null;
  /** The rows by their numbers, as they stand and as they stood before the last change; the order while the list is open. */
  let slots: string[] = [], stood: string[] = [], since = -Infinity, held: string[] | null = null;
  const cap = (text: string): HTMLElement => make('kbd', 'lc-mission-key', text);
  const unfold = (on: boolean): void => {
    unfolded = on;
    held = on && last ? last[0].map((r) => r.id) : null;
  };
  const shut = (on: boolean): boolean => {
    const was = el.classList.contains('lc-mission-shut');
    el.classList.toggle('lc-mission-shut', on);
    return was !== on;
  };
  const touch = (): boolean => el.classList.contains('lc-mission-touch');
  // (A phone's one line: a tap anywhere on it opens the card, and does nothing else; one on the title puts it back.)
  el.addEventListener('click', (e) => {
    if (!touch()) return;
    if (el.classList.contains('lc-mission-shut')) {
      shut(false);
      e.stopImmediatePropagation();
      e.preventDefault();
    } else if (h3.contains(e.target as Node)) shut(true);
  }, true);

  const reward = (r: readonly Reward[]): HTMLElement => {
    const out = make('span', 'lc-mission-reward');
    for (const q of r) {
      const [pic, text] = 'gold' in q ? [paint('coin'), w.gold(q.gold)] : 'rate' in q ? [paint('coin'), w.rate(q.rate)] : 'blocks' in q ? [paint('blocks'), w.blocks(q.blocks)] : 'makes' in q ? [paint('blocks'), blocksFine(q.makes)] : 'item' in q ? [q.item, q.name] : ['<i class="lc-mission-ask">?</i>', w.surprise];
      const one = make('span', 'lc-mission-pay');
      one.innerHTML = pic;
      one.append(make('b', '', text));
      out.append(one);
    }
    return out;
  };
  const head = (m: MissionView, name = true): HTMLElement[] => {
    const pic = make('span', 'lc-mission-pic'), words = make('span', 'lc-mission-words');
    pic.innerHTML = m.picture;
    words.append(reward(m.reward));
    if (name) words.append(make('span', 'lc-mission-name', m.name));
    return [pic, words];
  };
  const choosing = (id: string | null): void => {
    unfold(false);
    shut(true);
    o.pick(id);
  };
  const row = (m: MissionView): HTMLElement => {
    const b = make('button', 'lc-mission-row') as HTMLButtonElement;
    b.type = 'button';
    b.dataset.todo = m.id;
    b.append(...head(m));
    b.addEventListener('click', () => choosing(m.id));
    return b;
  };
  const chosen = (m: MissionView, hers: boolean): HTMLElement => {
    const box = make('div', 'lc-mission-now');
    box.dataset.todo = m.id;
    const top = make('div', 'lc-mission-top');
    // (Its name is said once: in what to do, where there is nothing more to say of how.)
    top.append(...head(m, !!m.now && !m.solo));
    if (hers) {
      const off = make('button', 'lc-mission-off', '×') as HTMLButtonElement;
      off.type = 'button';
      off.title = w.letGo;
      off.setAttribute('aria-label', w.letGo);
      off.addEventListener('click', () => o.pick(null));
      top.append(off);
    }
    const go = make('button', 'lc-mission-go') as HTMLButtonElement;
    go.type = 'button';
    go.innerHTML = m.anywhere ? '' : PIN;
    go.classList.toggle('lc-mission-any', !!m.anywhere);
    const words = make('span', 'lc-mission-words'), line = make('span', 'lc-mission-where');
    line.append(make('span', 'lc-mission-at'), make('i', '', m.step ? w.step(m.step[0], m.step[1]) : ''));
    words.append(make('b', 'lc-mission-do'), line);
    go.append(words);
    go.addEventListener('click', () => {
      shut(true);
      o.look(m.id);
    });
    box.append(top, go);
    said(box, m);
    return box;
  };
  /** What changes as she sails, written in place: a click on it is never lost to a new drawing. */
  const said = (box: HTMLElement, m: MissionView): void => {
    const doing = box.querySelector('.lc-mission-do')!, at = box.querySelector<HTMLElement>('.lc-mission-at')!, place = [m.where, m.far].filter(Boolean).join(' · ');
    const what = m.now ?? m.name;
    if (doing.textContent !== what) doing.textContent = what;
    if (at.textContent !== place) at.textContent = place;
    at.parentElement!.hidden = !place && !m.step;
  };
  const draw = (rows: readonly MissionView[], now: MissionsNow): void => {
    last = [rows, now];
    const one = rows.find((r) => r.id === now.big) ?? null, hers = rows.find((r) => r.id === now.picked && r !== one) ?? null, rest = rows.filter((r) => r !== one && r !== hers);
    const put = away && now.first !== null && !one && !hers;
    // (Open under the picked one, the rows keep their order: what is new comes last.)
    if (held && one) {
      const at = (r: MissionView): number => (held!.indexOf(r.id) + 1 || 99);
      rest.sort((p, q) => at(p) - at(q));
    }
    const few = one ? 0 : now.few, folded = !put && rest.length > few;
    if (!folded && !put) unfold(false);
    const seen = put ? [] : [...(one ? [one] : []), ...(hers ? [hers] : []), ...(folded && !unfolded ? rest.slice(0, few) : rest)], next: string[] = [];
    if (now.first !== null) for (const [i, r] of seen.entries()) if (now.first + i <= 9) next[now.first + i] = r.id;
    if (String(next) !== String(slots)) {
      if (performance.now() - since > STOOD) stood = slots;
      [slots, since] = [next, performance.now()];
    }
    const none = rows.length === 0 && !now.danger && !over.childElementCount;
    if (el.hidden !== none) el.hidden = none;
    tab.hidden = now.first === null || !!one || !!hers;
    const aside = put ? '' : one ? (now.aside ?? '') : now.first !== null && slots.length ? w.chooseKeys(now.first, slots.length - 1) : w.choose;
    if (choose.textContent !== aside) choose.textContent = aside;
    el.classList.toggle('lc-mission-none', !one);
    const key = JSON.stringify([rows.map((r) => [r.id, r.picture, r.reward, r.step, r === one ? [!!r.now, r.solo, r.anywhere, r.now && !r.solo ? r.name : ''] : r.name]), now.big, now.picked, now.danger, unfolded, put, slots]);
    if (key === drawn) return void (one && said(list.querySelector<HTMLElement>('.lc-mission-now')!, one));
    drawn = key;
    const parts: HTMLElement[] = [];
    if (now.danger) {
      const d = make('div', 'lc-mission-danger');
      d.append(make('b', '', now.danger.name), make('span', '', now.danger.how));
      parts.push(d);
    }
    if (one) parts.push(chosen(one, one.id === now.picked));
    if (hers) {
      const r = row(hers);
      r.classList.add('lc-mission-hers');
      parts.push(r);
    }
    if (!put) parts.push(...rest.slice(0, folded ? few : undefined).map(row));
    if (folded) {
      const more = make('button', 'lc-mission-more', unfolded ? '' : w.more(rest.length - few)) as HTMLButtonElement;
      more.type = 'button';
      more.setAttribute('aria-expanded', String(unfolded));
      more.setAttribute('aria-label', w.more(rest.length - few));
      more.addEventListener('click', () => {
        unfold(!unfolded);
        draw(...last!);
      });
      if (unfolded) parts.push(...rest.slice(few).map(row));
      if (now.first !== null && tab.hidden) more.append(cap('Tab'));
      parts.push(more);
    }
    // (Each row's number stands on it, as the places' letters do.)
    slots.forEach((id, n) => {
      const p = parts.find((q) => q.dataset.todo === id);
      (p?.querySelector('.lc-mission-top') ?? p)?.append(cap(String(n)));
    });
    list.replaceChildren(...parts);
  };
  const leave = (m: MissionView, why: string | null): void => {
    if (over.querySelector(`[data-over="${CSS.escape(m.id)}"]`)) return;
    const box = make('div', `lc-mission-row lc-mission-left${why ? '' : ' lc-mission-done'}`);
    box.dataset.over = m.id;
    const [pic, words] = head(m) as [HTMLElement, HTMLElement];
    box.append(pic, words, make('span', 'lc-mission-said', why ?? w.done));
    over.append(box);
    el.hidden = false;
    setTimeout(() => {
      box.remove();
      if (last) draw(...last);
    }, LEAVES);
    if (why || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // (Home 43) A thing it gave flies to what she has. Gold and Blocks fly from where they were earned (../gold.system.ts).
    if (!m.reward.some((q) => 'item' in q)) return;
    requestAnimationFrame(() => {
      const from = words.querySelector<HTMLElement>('.lc-mission-reward')!, to = [...document.querySelectorAll<HTMLElement>(COUNTS)].find((n) => n.getClientRects().length > 0), a = from.getBoundingClientRect(), b = to?.getBoundingClientRect();
      if (!b || !a.width) return;
      const fly = from.cloneNode(true) as HTMLElement;
      m.reward.forEach((q, i) => 'item' in q || ((fly.children[i] as HTMLElement).style.visibility = 'hidden'));
      fly.className += ' lc-mission-flies';
      fly.style.cssText = `left:${a.left}px;top:${a.top}px`;
      document.body.append(fly);
      const away = fly.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(6px) scale(1.12)', opacity: 1, offset: 0.25 }, { transform: `translate(${b.left + 20 - a.left}px, ${b.top + 4 - a.top}px) scale(0.6)`, opacity: 0.2 }], { duration: 850, delay: 350, easing: 'ease-in', fill: 'both' });
      away.onfinish = away.oncancel = () => fly.remove();
    });
  };
  const key = (code: string): boolean => {
    if (!last || last[1].first === null) return false;
    const [rows, now] = last;
    if (code === 'Tab') {
      // (None stands large: away, or back with every row.)
      if (!tab.hidden) unfold(!(away = !away));
      else if (list.querySelector('.lc-mission-more')) unfold(!unfolded);
      draw(...last);
      return true;
    }
    const n = Number(/^(?:Digit|Numpad)(\d)$/.exec(code)?.[1] ?? NaN);
    if (n === 0) {
      if (now.picked !== null) choosing(null);
      return now.picked !== null;
    }
    const id = (performance.now() - since < STOOD ? stood[n] : undefined) ?? slots[n];
    if (id === undefined) return false;
    // (The row it stood on is gone: nothing else is picked in its place.)
    if (rows.some((r) => r.id === id)) choosing(id === now.picked ? null : id);
    return true;
  };
  shut(true);
  return { el, draw, key, leave, rowOf: (id) => list.querySelector<HTMLElement>(`[data-todo="${CSS.escape(id)}"]`), open: (on) => shut(!on) };
}
