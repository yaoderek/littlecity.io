// What stands on the picture while she flies (Fighting 48): the missile's own clock, the bombs she has left under it, and the pin
// home: over the runway, or at the picture's edge toward it. On a phone the bombs are a button. Owner: Fighting.
import { FLYING } from './fly';
import type { Aloft } from './pilot';
import { lessonAt, STEPS, type Step } from './lesson';
import lines from './sky.lines';
import { alongStrip, onStrip, STRIP } from './strip';
import '../sea/missile/missile.css';
import './sky.css';

const BOMB = '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M8 3h8l-1.5 7h-5z" fill="#e9b95a" stroke="#3a2a33" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="21" r="9.5" fill="#6a6472" stroke="#3a2a33" stroke-width="2.2"/><path d="M5 14.500a9.5 9.5 0 0 1 14 0" fill="none" stroke="#d2553f" stroke-width="3.4"/><path d="M7.5 21.500a4.8 4.8 0 0 1 3-3.9" fill="none" stroke="#fff4dc" stroke-width="1.8" stroke-linecap="round"/></svg>';
const SOCK = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M8 5v26" stroke="#3a2a33" stroke-width="3" stroke-linecap="round"/><path d="M9 6l20 4v5L9 18z" fill="#fff4dc" stroke="#3a2a33" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 6l6 1.200v9.600L9 18z M21 8.400l4 .8v6.700l-4 .7z" fill="#d2553f"/></svg>';
const CLOUD = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M8 25c-4.500 0-6-6-1.800-7.600C5.400 11 13 8.500 15.800 12.600c4-4 11-1 10 4.700 5 .7 4.700 7.700 0 7.700z" fill="#fff" stroke="#3a2a33" stroke-width="2.200" stroke-linejoin="round"/><path d="M7.500 23.800h19" stroke="#f0b94a" stroke-width="2.600" stroke-linecap="round"/></svg>';
const RAFT = '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="11" fill="#fff4dc" stroke="#3a2a33" stroke-width="2.200"/><circle cx="17" cy="17" r="7.200" fill="#d2553f"/><circle cx="17" cy="17" r="3.200" fill="#fff4dc"/></svg>';
/** Under this many seconds the clock is red. */
export const LAST = 10;

export function skyHud(layer: HTMLElement, does: { drop(): void; skip(): void; touch: boolean }, screen: (p: readonly [number, number, number]) => { x: number; y: number; behind: boolean; w: number; h: number } | null): { step(on: Aloft | null): void; remove(): void } {
  const make = (cls: string): HTMLElement => {
    const e = document.createElement('div');
    e.className = cls;
    e.hidden = true;
    layer.appendChild(e);
    return e;
  };
  const clock = make('lc-fuse lc-sky-clock'), bombs = make('lc-sky-bombs'), home = make('lc-sky-home'), hull = make('lc-own-row lc-sky-hull');
  const whole = document.createElement('b'), bar = document.createElement('s'), gave = document.createElement('i');
  clock.append(whole, bar, gave);
  // Her hull (2026-12-28: "should have an hp bar on planes"): the ship's own bar, where the ship's is; a piece for each hit she stands.
  const track = document.createElement('span');
  track.className = 'lc-bar-track';
  hull.append(track);
  hull.dataset.ui = 'sky-hull';
  hull.setAttribute('aria-hidden', 'true');
  let hulled = -1, pieces = 0;
  if (does.touch) for (const e of [clock, bombs]) e.classList.add('lc-sky-touch');
  clock.setAttribute('aria-hidden', 'true');
  bombs.dataset.ui = 'sky-bombs';
  home.innerHTML = `<i></i><b>${SOCK}</b>`;
  const points = home.firstElementChild as HTMLElement;
  home.setAttribute('aria-hidden', 'true');
  // (A finger on the bombs lets one go; it steers nothing.)
  for (const e of ['pointerdown', 'pointerup', 'touchstart'] as const) bombs.addEventListener(e, (ev) => {
    ev.stopPropagation();
    if (ev.cancelable) ev.preventDefault();
    if (e === 'pointerdown') does.drop();
  }, { passive: false });
  // Her first flight's line: what to do, how far she is, and the way out of it.
  const learn = make('lc-sky-lesson'), dots = document.createElement('span'), words = document.createElement('span'), skip = document.createElement('button');
  learn.dataset.ui = 'sky-lesson';
  learn.setAttribute('role', 'status');
  dots.className = 'lc-sky-dots';
  skip.type = 'button';
  skip.dataset.ui = 'sky-skip';
  skip.innerHTML = does.touch ? '' : '<kbd>X</kbd>';
  skip.append(lines.line('sky.skip'));
  learn.append(dots, words, skip);
  for (const e of ['pointerdown', 'mousedown', 'touchstart'] as const) skip.addEventListener(e, (ev) => ev.stopPropagation());
  skip.addEventListener('click', (e) => {
    e.stopPropagation();
    does.skip();
    skip.blur();
  });
  let step: Step | '' = '', done = -1, pin = 'home';
  // (Fighting 49) A gun laid on her from where she does not look: a red point on the picture's edge toward it, swelling till it bursts.
  const fears = Array.from({ length: 4 }, () => {
    const e = make('lc-sky-fear');
    e.innerHTML = '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M30 3 57 35 Q30 25 3 35Z" fill="#ff3b22" stroke="#fff1cf" stroke-width="3.6" stroke-linejoin="round"/><path d="M30 3 57 35 Q30 25 3 35Z" fill="none" stroke="#3a2a33" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    e.setAttribute('aria-hidden', 'true');
    return e;
  });
  const fear = (on: Aloft | null): void => {
    let n = 0;
    if (on?.phase === 'flight') for (const r of on.flak.rounds) {
      if (r.i || n >= fears.length) continue;
      const q = screen([r.x, r.y, r.z]);
      if (!q || (!q.behind && q.x > 0 && q.x < q.w && q.y > 0 && q.y < q.h)) continue;
      let dx = q.x - q.w / 2, dy = q.y - q.h / 2;
      if (q.behind) [dx, dy] = [-dx, Math.abs(dy) + q.h * 0.4];
      // (On a phone smaller, and clear of the bombs' button at the right.)
      const low = q.h < 500, side = low && dx > 0 && dy > 0 ? 128 : 46, a = Math.atan2(dy, dx), k = Math.min((q.w / 2 - side) / Math.max(1e-3, Math.abs(Math.cos(a))), (q.h / 2 - (dy > 0 ? 88 : 46)) / Math.max(1e-3, Math.abs(Math.sin(a)))), near = r.t / r.bursts, e = fears[n++]!;
      e.hidden = false;
      e.style.opacity = Math.min(1, r.t * 8).toFixed(2);
      e.style.transform = `translate(${(q.w / 2 + Math.cos(a) * k - 30).toFixed(0)}px, ${(q.h / 2 + Math.sin(a) * k - 22).toFixed(0)}px) rotate(${((a * 180) / Math.PI + 90).toFixed(0)}deg) scale(${((low ? 0.6 : 1) * (0.7 + 0.75 * near + 0.12 * Math.sin(r.t * (14 + 22 * near)))).toFixed(2)})`;
    }
    for (; n < fears.length; n++) hide(fears[n]!, true);
  };
  let beside = 0;
  let said = -1, kind = '', left = -1, lifts = 0;
  const hide = (e: HTMLElement, on: boolean): void => void (e.hidden !== on && (e.hidden = on));
  return {
    step(on) {
      fear(on);
      const up = !!on && on.phase === 'flight', here = up || (!!on && on.phase === 'run');
      hide(clock, !here);
      hide(bombs, !here);
      hide(hull, !here);
      document.documentElement.classList.toggle('lc-sky-hull-up', here);
      if (!here) hide(home, true);
      const l = on?.lesson ?? null;
      hide(learn, !l || !on || on.phase === 'stand' || on.phase === 'fall' || on.phase === 'lost' || on.phase === 'down');
      if (l && (l.step !== step || l.done !== done)) {
        [step, done] = [l.step, l.done];
        const all = l.raft ? STEPS : STEPS.filter((q) => q !== 'bomb');
        dots.innerHTML = all.map((_, i) => `<i${i < l.done ? ' class="lc-on"' : ''}></i>`).join('');
        words.textContent = l.done >= STEPS.length ? lines.line('sky.learnt') : lines.line(`sky.learn-${l.step}`);
        skip.hidden = l.done >= STEPS.length;
        learn.classList.remove('lc-sky-did');
        void learn.offsetWidth;
        if (l.done) learn.classList.add('lc-sky-did');
      }
      if (!on || !here) return;
      const s = Math.ceil(on.p.left);
      if (s !== said) {
        said = s;
        whole.textContent = String(s);
        clock.classList.toggle('lc-fuse-last', s <= LAST);
      }
      if (on.whole !== hulled || pieces !== on.p.how.hits) {
        const hurt = on.whole < hulled && pieces === on.p.how.hits;
        if (pieces !== on.p.how.hits) track.innerHTML = '<span class="lc-bar-seg"><i class="lc-bar-fill"></i></span>'.repeat((pieces = on.p.how.hits));
        hulled = on.whole;
        [...track.children].forEach((e, i) => ((e.firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0, Math.min(1, hulled - i)).toFixed(3)})`));
        hull.classList.toggle('lc-own-low', hulled <= Math.max(1, pieces / 3));
        if (hurt) {
          hull.classList.remove('lc-sky-hit');
          void hull.offsetWidth;
          hull.classList.add('lc-sky-hit');
        }
      }
      bar.style.transform = `scaleX(${Math.min(1, on.p.left / FLYING[on.kind].time).toFixed(3)})`;
      // (A cloud's seconds, beside the clock as they come.)
      if (lifts !== on.lifts) {
        lifts = on.lifts;
        gave.className = '';
        if (lifts && on.gave > 0) {
          gave.textContent = `+${on.gave}`;
          void gave.offsetWidth;
          gave.className = 'lc-sky-gave';
        }
      }
      if (kind !== on.kind) {
        kind = on.kind;
        left = -1;
        bombs.innerHTML = does.touch ? `${BOMB}<b></b>` : BOMB.repeat(FLYING[on.kind].bombs);
      }
      if (left !== on.bombs) {
        left = on.bombs;
        // (A finger's: one bomb, and how many are left.)
        if (does.touch) bombs.lastElementChild!.textContent = String(left);
        else [...bombs.children].forEach((e, i) => e.classList.toggle('lc-sky-gone', i >= left));
        bombs.classList.toggle('lc-sky-none', left === 0);
      }
      // The pin, on the picture's edge toward the runway, or over it; while she learns, over what she is to fly to.
      const goal = l ? lessonAt(l, on.p, on.clouds) : null, what = goal?.what ?? 'home';
      if (what !== pin) {
        pin = what;
        (home.lastElementChild as HTMLElement).innerHTML = what === 'cloud' ? CLOUD : what === 'raft' ? RAFT : SOCK;
        home.classList.toggle('lc-sky-goal', what !== 'home');
      }
      const at = onStrip(on.strip, STRIP.long / 2), far = Math.hypot(at.x - on.p.x, at.z - on.p.z), q = up ? screen(goal ? [goal.x, goal.y, goal.z] : [at.x, on.strip.y + 2.6, at.z]) : null;
      hide(home, !q || (!goal && far < 9) || (!!l && !goal && l.step !== 'land') || (!goal && Math.abs(alongStrip(on.strip, on.p.x, on.p.z).side) + far < 9));
      if (!q) return;
      const cx = q.w / 2, cy = q.h / 2, edge = 44;
      let dx = q.x - cx, dy = q.y - cy;
      if (q.behind) [dx, dy] = [-dx, Math.abs(dy) + q.h];
      const k = Math.min(1, (cx - edge) / Math.max(1, Math.abs(dx)), (cy - edge - (dy < 0 ? 130 : 52)) / Math.max(1, Math.abs(dy)));
      // (Behind her, it stands to one side at the picture's foot: in the middle is she herself.)
      const foot = k < 1 && dy * k > cy * 0.3 ? Math.sign(dx || 1) * Math.max(0, 150 - Math.abs(dx * k)) : 0;
      beside += (foot - beside) * 0.14;
      // (Over it, a pin that stands on it; at the edge its point turns the way to fly.)
      // (Never over a phone's bombs, at the right of the foot.)
      const across = cx + dx * k + beside, most = does.touch && cy + dy * k > q.h * 0.5 ? q.w - 150 : q.w;
      home.style.transform = `translate(${(Math.min(across, most) - 23).toFixed(0)}px, ${(cy + dy * k - (k < 1 ? 23 : 56)).toFixed(0)}px)`;
      points.style.transform = `rotate(${(k < 1 ? (Math.atan2(dy, dx) * 180) / Math.PI - 90 : 0).toFixed(0)}deg)`;
    },
    remove: () => {
      document.documentElement.classList.remove('lc-sky-hull-up');
      [clock, bombs, home, hull, learn, ...fears].forEach((e) => e.remove());
    },
  };
}
