// The board of the races at the racers' dock, and the card a race ends with (Sea 44): each race with its course drawn small, its
// length, danger and prize, her best time and medal, and the times the medals ask for. Its number starts it (the helm holds the
// cursor), or a click or a finger. Owner: Sea.

import { num } from '@/i18n';
import { COIN_PICTURE } from '@/life/lights/sea/touch/pictures';
import { DYED } from '@/parts/actors/ships/empire/canvas';
import { clockTenth } from './clock';
import { MEDALS, SHARE, timeFor, type Captain, type Course, type Medal, type RaceId } from './courses';
import lines from './race.lines';
import type { Place } from './run';
import type { RacePaid, Races } from './race.rules';

const METAL: Record<Medal, string> = { bronze: '#cf8a55', silver: '#c9d2d8', gold: '#f2c14e' };
/** A medal on its ribbon; hollow while it is not hers. */
export const medalArt = (m: Medal, hers = true): string =>
  `<svg class="lc-medal" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l2 7H9.5zM17 2h-4l-2 7h3.5z" fill="${hers ? '#d9523f' : 'none'}" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="15.5" r="6.2" fill="${METAL[m]}" fill-opacity="${hers ? 1 : 0.4}" stroke="currentColor" stroke-width="${hers ? 1.6 : 1.1}"/>${hers ? '<path d="M9.3 13.8a3.2 3.2 0 0 1 2.5-1.7" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>' : ''}</svg>`;

/** The course from above: its first lap, or all of it where the laps differ, and its start. */
function mapOf(c: Course): string {
  const xs = c.line.map((p) => p.x), zs = c.line.map((p) => p.z), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0, k = 74 / Math.max(w, h * 1.45);
  const at = (p: { x: number; z: number }): [number, number] => [44 + (p.x - x0 - w / 2) * k, 31 + (p.z - z0 - h / 2) * k];
  const d = c.line.map((p, i) => `${i ? 'L' : 'M'}${at(p).map((v) => v.toFixed(1)).join(' ')}`).join('');
  const g = c.gates[0]!, [gx, gy] = at(g);
  return `<svg class="lc-race-map" viewBox="0 0 88 62" aria-hidden="true"><path d="${d}" fill="none" stroke="#fbf7ee" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#d9523f" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="4" fill="#f0b83c" stroke="#3a2f2a" stroke-width="1.5"/></svg>`;
}
const danger = (n: number): string => `<span class="lc-race-danger" role="img" aria-label="${lines.line('race.danger', { n })}">${Array.from({ length: 5 }, (_, i) => `<i${i < n ? ' data-on' : ''}></i>`).join('')}</span>`;
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export interface Finisher {
  who: Captain;
  dye: number;
  time: number | null;
  /** She was sunk (a race with guns). */
  sunk: boolean;
}
export interface Result {
  course: Course;
  t: number;
  place: Place;
  paid: RacePaid;
  had: number | null;
  field: readonly Finisher[];
}

export class RaceCard {
  private el: HTMLElement | null = null;
  private table: HTMLElement | null = null;
  private ids: RaceId[] = [];
  private may = false;
  private last: Result | null = null;
  private drawn = '';
  showing: 'board' | 'result' | null = null;
  constructor(private o: { layer: HTMLElement; touch: boolean; start(id: RaceId): void; again(): void; closed(): void }) {}

  close(): void {
    if (!this.showing) return;
    this.showing = null;
    this.el?.remove();
    this.el = this.table = null;
    this.o.closed();
  }

  key(code: string): boolean {
    if (this.showing === 'result') {
      if (code !== 'Enter' && code !== 'KeyE') return false;
      this.close();
      return true;
    }
    const n = code === 'Enter' ? 0 : /^Digit[1-9]$/.test(code) ? Number(code.slice(5)) - 1 : -1;
    if (code === 'KeyE') {
      this.close();
      return true;
    }
    if (!this.ids[n] || !this.may) return false;
    this.o.start(this.ids[n]!);
    return true;
  }

  private open(kind: 'board' | 'result', html: string): HTMLElement {
    this.el?.remove();
    const el = document.createElement('div');
    el.className = `lc-card lc-race-card lc-race-${kind}`;
    el.dataset.ui = `race-${kind}`;
    el.innerHTML = html;
    // (A click on the card is not a shot at what lies behind it.)
    for (const t of ['pointerdown', 'pointerup', 'click'] as const) el.addEventListener(t, (e) => e.stopPropagation());
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'lc-race-x';
    x.setAttribute('aria-label', lines.line('race.close'));
    x.innerHTML = this.o.touch ? '<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' : '<kbd>Esc</kbd>';
    x.addEventListener('click', () => this.close());
    el.append(x);
    this.o.layer.append(el);
    this.el = el;
    this.showing = kind;
    return el;
  }

  board(courses: readonly Course[], r: Races, may: boolean): void {
    this.ids = courses.map((c) => c.id);
    this.may = may;
    const el = this.open('board', `<h2>${esc(lines.line('race.board'))}</h2>${may ? '' : `<p class="lc-race-no">${esc(lines.line('race.too-slow'))}</p>`}<div class="lc-race-rows"></div>`);
    const rows = el.querySelector('.lc-race-rows')!;
    courses.forEach((c, i) => {
      const k = r.of(c.id), b = document.createElement('button');
      b.type = 'button';
      b.className = 'lc-race-row';
      b.dataset.race = c.id;
      b.disabled = !may;
      const had = k.medal ? MEDALS.indexOf(k.medal) : -1;
      b.innerHTML =
        `${mapOf(c)}<span class="lc-race-what"><b>${this.o.touch ? '' : `<kbd>${i + 1}</kbd>`}${esc(lines.line(`race.${c.id}`))}</b><small>${esc(lines.line(`race.${c.id}-is`))}</small>` +
        `<span class="lc-race-facts"><span>${esc(lines.line(c.laps === 1 ? 'race.one-run' : 'race.laps', { n: c.laps, t: clockTenth(Math.round(c.good / SHARE.silver / 5) * 5).slice(0, -2) }))}</span>${danger(c.danger)}<span class="lc-race-prize"><i class="lc-race-coin">${COIN_PICTURE}</i>${num(r.prize(c.id))}</span></span></span>` +
        `<span class="lc-race-medals">${MEDALS.map((m, n) => `<span${n <= had ? ' data-hers' : ''}>${medalArt(m, n <= had)}<i>${clockTenth(timeFor(c, m))}</i></span>`).join('')}${k.best === null ? '' : `<em>${esc(lines.line('race.your-best', { t: clockTenth(k.best) }))}</em>`}</span>`;
      b.addEventListener('click', () => this.o.start(c.id));
      rows.append(b);
    });
  }

  result(x: Result): void {
    this.last = x;
    const m = x.paid.medal, el = this.open('result',
      `<h2>${m ? medalArt(m) : ''}<span>${esc(lines.line(`race.place-${x.place}`, { of: x.field.length + 1 }))}</span><b>${clockTenth(x.t)}</b></h2>` +
      `<p>${esc(x.paid.best && x.had !== null ? lines.line('race.best-now', { t: clockTenth(x.had) }) : m === 'gold' ? lines.line('race.gold-is') : lines.line('race.next-medal', { t: clockTenth(timeFor(x.course, m === 'silver' ? 'gold' : m === 'bronze' ? 'silver' : 'bronze')) }))}</p>` +
      `<ol></ol><footer>${x.paid.gold ? `<span class="lc-race-prize"><i class="lc-race-coin">${COIN_PICTURE}</i>+${num(x.paid.gold)}</span>` : '<span></span>'}</footer>`);
    this.table = el.querySelector('ol');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-race-go';
    b.innerHTML = `${this.o.touch ? '' : '<kbd>R</kbd>'}${esc(lines.line('race.again'))}`;
    b.addEventListener('click', () => this.o.again());
    el.querySelector('footer')!.append(b);
    this.drawn = '';
    this.field(x.field);
  }

  /** The field as it comes home. */
  field(f: readonly Finisher[]): void {
    const x = this.last;
    if (!this.table || !x || this.showing !== 'result') return;
    const key = f.map((q) => q.time ?? (q.sunk ? 's' : '')).join();
    if (key === this.drawn) return;
    this.drawn = key;
    const rows = [{ name: lines.line('race.you'), cloth: '', time: x.t as number | null, you: true, sunk: false }, ...f.map((q) => ({ name: lines.line(`race.${q.who}`), cloth: q.dye ? DYED[q.dye - 1]!.cloth : '#8a8f98', time: q.time, you: false, sunk: q.sunk }))];
    rows.sort((a, b) => (a.time ?? (a.sunk ? 2e6 : 1e6)) - (b.time ?? (b.sunk ? 2e6 : 1e6)));
    this.table.innerHTML = rows.map((q) => `<li${q.you ? ' data-you' : ''}><i style="background:${q.cloth || '#fffdf6'}"></i><span>${esc(q.name)}</span><b>${q.time === null ? (q.sunk ? esc(lines.line('race.sunk')) : '…') : clockTenth(q.time)}</b></li>`).join('');
  }
}
