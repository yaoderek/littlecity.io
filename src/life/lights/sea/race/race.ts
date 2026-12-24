// The races as they are sailed (Sea 43): lays the course by a Boatyard of hers, keeps the Heron lying at the start, sails it, and
// shows the count, the time and the way to the next buoy. The shell steps it with her boat (../start.ts); the act that begins one
// is ../acts/race.act.ts; the buoys and the Heron are drawn by ./race.show.ts from `raceOf`. Owner: Sea.

import type { Empire } from '@/empire/lights-api';
import { slipCells } from '@/empire/lights/sea/boatyard';
import { contentOf } from '@/empire/lights/shared/content';
import { keyX, keyZ } from '@/core/grid';
import { headingOf, hullOf, type Afloat, type Boat, type HullBox, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { layCourse, openBy, type P2 } from './course';
import lines from './race.lines';
import rules, { type Races } from './race.rules';
import { sailTo, startRace, type RaceRun } from './run';
import './race.css';

/** What is drawn. */
export interface RaceShown {
  readonly course: readonly P2[] | null;
  readonly rival: Readonly<Boat> | null;
  readonly run: RaceRun | null;
  /** Hulls that push a buoy aside. */
  readonly her: HullBox | null;
}
const shown = new WeakMap<LifeStage, RaceShown>();
export const raceOf = (stage: LifeStage): RaceShown | null => shown.get(stage) ?? null;

const begins = new WeakMap<object, () => boolean>();
/** The act's: begins a race (false: one is on, or there is no course). */
export const beginRace = (empire: object): boolean => begins.get(empire)?.() ?? false;
/** One is being sailed now. */
export const racing = (empire: object): boolean => on.has(empire);
const on = new WeakSet<object>();

export const clock = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

const RIVAL = 'race:heron';
/** Columns off the start buoy the Heron lies, waiting. */
const LIES = 4.2;

export interface RaceHost {
  layer: HTMLElement;
  stage: LifeStage;
  empire: Empire;
  /** What is land or built on now, and a mark that changes with it. */
  solid(): Solid;
  lit(x: number, z: number): boolean;
  wind(x: number, z: number): SeaWind;
  hulls(): readonly Afloat[];
  say(text: string): void;
  /** A point's place on the screen. */
  see(p: [number, number, number]): readonly [number, number];
}
export interface RaceShell {
  /** Each frame; `her`: the boat at the helm (null: nobody is). */
  step(dt: number, her: Readonly<Boat> | null, kind: string): void;
  /** Her pace's share: held at the line while it is counted down. */
  readonly hold: number;
  /** The Heron, for every other hull to keep off. */
  hull(): Afloat | null;
}

export function mountRace(host: RaceHost): RaceShell {
  const { layer, empire, stage } = host;
  let run: RaceRun | null = null, rival: Boat | null = null, herBox: HullBox | null = null, wait = 0, beat = 9, low = 0, idle = 0;
  const pill = document.createElement('div');
  pill.className = 'lc-race';
  pill.dataset.ui = 'race';
  pill.innerHTML = '<span class="lc-race-t"></span><span class="lc-race-n"></span><span class="lc-race-place"></span>';
  const [tEl, nEl, placeEl] = [...pill.children] as HTMLElement[];
  const count = document.createElement('div');
  count.className = 'lc-race-count';
  const next = document.createElement('div');
  next.className = 'lc-race-next';
  next.innerHTML = '<svg viewBox="-22 -22 44 44" aria-hidden="true"><path d="M20 0 L-4 -15 L-4 -6.5 L-17 -6.5 L-17 6.5 L-4 6.5 L-4 15 Z" fill="#f0b83c" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const arrow = next.firstElementChild as SVGElement;
  pill.hidden = count.hidden = next.hidden = true;
  layer.append(pill, count, next);

  const none: { solid: Solid | null; yards: string } = { solid: null, yards: '' };
  const record = (): Races | null => contentOf(empire, rules);
  const open = (lit: boolean) => openBy(host.solid(), lit ? (x, z) => host.lit(x, z) : undefined);
  /** Where the Heron waits: abreast of the start buoy, bow along the first leg. */
  const lie = (c: readonly P2[]): P2 & { heading: number } => {
    const a = c[0]!, b = c[1]!, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / d, uz = (b.z - a.z) / d;
    return { x: a.x - uz * LIES - ux, z: a.z + ux * LIES - uz, heading: headingOf(ux, uz) };
  };
  const boat = (at: P2 & { heading: number }): Boat => ({ x: at.x, z: at.z, heading: at.heading, speed: 0, throttle: 0 });
  /** The course kept to her Boatyards: laid by the first with water for one, taken up when its yard is gone or something stands on it. */
  const tend = (): void => {
    const r = record();
    if (!r) return;
    const yards = empire.boatyards(), any = open(false);
    if (r.course && yards.some((y) => y.key === r.yard) && r.course.every((p) => any(p.x, p.z, 1.6))) return;
    // (No water for one: not looked for again till something is built or gone.)
    const now = yards.map((y) => y.key).join();
    if (none.solid === host.solid() && none.yards === now) return;
    for (const y of yards) {
      const mouth = slipCells(y.house, y.rot).at(-1)!, from = { x: keyX(mouth) + 0.5, z: keyZ(mouth) + 0.5 };
      const c = layCourse(from, open(true)) ?? layCourse(from, any);
      if (c) return void r.lay(y.key, c);
    }
    none.solid = host.solid();
    none.yards = now;
    if (r.course) r.lay(null, null);
  };
  const end = (): void => {
    run = null;
    on.delete(empire);
    pill.hidden = next.hidden = count.hidden = true;
  };
  const cry = (word: string): void => {
    count.textContent = word;
    count.hidden = false;
    count.classList.remove('lc-race-beat');
    void count.offsetWidth;
    count.classList.add('lc-race-beat');
  };
  begins.set(empire, () => {
    const c = record()?.course;
    if (run || !c || !rival) return false;
    Object.assign(rival, boat(lie(c)));
    run = startRace(c, rival);
    beat = 9;
    on.add(empire);
    return true;
  });

  const showWay = (her: P2): void => {
    const to = run?.next;
    const W = layer.clientWidth, H = layer.clientHeight, m = 58;
    if (!to || W === 0) return void (next.hidden = true);
    next.hidden = false;
    const [sx, sy] = host.see([to.x, 3.4, to.z]);
    if (sx > m && sx < W - m && sy > 74 && sy < H - 60) {
      next.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy - 14 - Math.abs(Math.sin(run!.t * 3.6)) * 12)}px)`;
      arrow.style.transform = 'rotate(90deg)';
      return;
    }
    // (By the way it lies from her on the screen, so one behind the eye points right too.)
    const [hx, hy] = host.see([her.x, 1, her.z]), d = Math.hypot(to.x - her.x, to.z - her.z) || 1;
    const [qx, qy] = host.see([her.x + ((to.x - her.x) / d) * 3, 1, her.z + ((to.z - her.z) / d) * 3]);
    const vx = qx - hx, vy = qy - hy, l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l;
    const cx = Math.max(m, Math.min(W - m, hx)), cy = Math.max(110, Math.min(H - 130, hy));
    const k = Math.min(ux > 0 ? (W - m - cx) / ux : ux < 0 ? (m - cx) / ux : Infinity, uy > 0 ? (H - 130 - cy) / uy : uy < 0 ? (110 - cy) / uy : Infinity);
    next.style.transform = `translate(${Math.round(cx + ux * k)}px, ${Math.round(cy + uy * k)}px)`;
    arrow.style.transform = `rotate(${Math.round((Math.atan2(uy, ux) * 180) / Math.PI)}deg)`;
  };

  const seen: { course: readonly P2[] | null; rival: Boat | null; run: RaceRun | null; her: HullBox | null } = { course: null, rival: null, run: null, her: null };
  shown.set(stage, seen);
  const others = (): HullBox[] => [...host.hulls().filter((h) => h.what !== RIVAL), ...(herBox ? [herBox] : [])];

  return {
    get hold() {
      return run && run.t < 0 ? 0.02 : 1;
    },
    hull() {
      if (!rival) return null;
      const [long, beam] = hullOf('sloop');
      return { what: RIVAL, x: rival.x, z: rival.z, heading: rival.heading, long, beam };
    },
    step(dt, her, kind) {
      if ((wait -= dt) <= 0) {
        wait = 4;
        if (!run) tend();
      }
      const r = record(), course = r?.course ?? null;
      if (!r || !course) {
        rival = null;
        if (run) end();
      } else rival ??= boat(lie(course));
      herBox = null;
      if (her) {
        const [long, beam] = hullOf(kind as 'sloop');
        herBox = { x: her.x, z: her.z, heading: her.heading, long, beam };
      }
      if (run && rival) {
        if (!her) {
          host.say(lines.line('race.off'));
          end();
        } else {
          const was = run.done;
          run.step(dt, her, (b, to, t) => sailTo(b, 'sloop', r!.pace, to, host.wind(b.x, b.z), host.solid(), others(), t));
          const left = Math.ceil(-run.t);
          if (left !== beat && left >= 0) {
            beat = left;
            cry(left > 0 ? String(left) : lines.line('race.go'));
          }
          if (run.over) {
            const t = clock(run.t);
            if (run.over === 'won') host.say(lines.line(r!.win(run.t, her).best ? 'race.best' : 'race.won', { t }));
            else host.say(lines.line(run.over === 'lost' ? 'race.lost' : 'race.off', { t }));
            end();
          } else {
            pill.hidden = false;
            const time = clock(Math.max(0, run.t)), n = `${Math.min(run.done + 1, run.of)}/${run.of}`, place = lines.line(run.ahead ? 'race.first' : 'race.second');
            if (tEl!.textContent !== time) tEl!.textContent = time;
            if (nEl!.textContent !== n) nEl!.textContent = n;
            if (placeEl!.textContent !== place) placeEl!.textContent = place;
            pill.classList.toggle('lc-race-ahead', run.ahead);
            if (run.done !== was) again(pill);
            if ((low -= dt) <= 0) {
              low = 0.5;
              pill.classList.toggle('lc-race-low', !!layer.ownerDocument.querySelector('.lc-foe-bars:not([hidden])'));
            }
            showWay(her);
          }
        }
        idle = 0;
      } else if (rival && course) {
        // Home to the start, and there it waits.
        const l = lie(course), d = Math.hypot(l.x - rival.x, l.z - rival.z);
        if (d > 1.4) {
          idle += dt;
          // (Held up somewhere for a minute, or out of her sight: it is there.)
          if (idle > 60 || (her && Math.hypot(her.x - rival.x, her.z - rival.z) > 110)) Object.assign(rival, boat(l));
          else sailTo(rival, 'sloop', d < 7 ? 0.25 : 0.6, l, host.wind(rival.x, rival.z), host.solid(), others(), dt);
        } else {
          rival.speed = rival.throttle = 0;
          const off = ((l.heading - rival.heading + 540) % 360) - 180;
          rival.heading = (rival.heading + Math.max(-25 * dt, Math.min(25 * dt, off)) + 360) % 360;
        }
      }
      if (!run && !count.hidden) count.hidden = true;
      Object.assign(seen, { course, rival, run, her: herBox });
    },
  };
}

function again(el: HTMLElement): void {
  el.animate?.([{ scale: 1.12 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
}
