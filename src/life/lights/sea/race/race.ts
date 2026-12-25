// The races of the Stacks as they are sailed (Sea 44): the board at the racers' dock, the start, the race and how it ended, and the
// captains' boats at their moorings between races. The shell steps it with her boat (../start.ts); the act that opens the board is
// ../acts/race.act.ts; ./race.show.ts draws the boats, the gates and the rocks from `raceOf`, ./dock.show.ts the dock. Owner: Sea.

import type { Empire } from '@/empire/lights-api';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullOf, type Afloat, type Boat, type HullBox, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { LifeStage } from '@/life/api';
import { soundAt } from '@/life/lights/sound/hooks';
import longGun from '../../fighting/guns/long-gun/long-gun.rules';
import { RaceCard, type Finisher } from './board';
import type { P2 } from './course';
import { BOARD, courseOf, grid, type Captain, type Course, type RaceId, type Rival } from './courses';
import { boxAt, DOCK, HARBOUR, JETTY_HULL, JETTY_ROUNDS, mayEnter, MOORED } from './dock';
import { clock } from './clock';
import lines from './race.lines';
import rules, { type Races } from './race.rules';
import { pilot, pilotAt, type Pilot } from './pilot';
import { isLong, LONG_RUN, startLong, type LongRun, type LongTick } from './long.run';
import { LONG, type LongCourse } from './long.course';
import { DASH, paceOf } from './dash';
import { boxOfFall, boxOfRival, RACE, startRace, type RaceRun, type RaceTick } from './run';
import './race.css';

export { clock };

/** A captain's boat as it is drawn now, racing or not. */
export interface Drawn {
  who: Captain;
  kind: CraftKind;
  dye: number;
  boat: Boat;
}
/** What is drawn. */
export interface RaceShown {
  /** The course laid out: the one raced, or none. */
  course: Course | null;
  run: RaceRun | null;
  boats: Drawn[];
  /** Hulls that push a buoy aside. */
  her: HullBox | null;
  /** What came of the last tick, till it is drawn. */
  ticks: RaceTick[];
  /** She came home (counts up), and her place then. */
  home: { n: number; place: number };
}
const shown = new WeakMap<LifeStage, RaceShown>();
export const raceOf = (stage: LifeStage): RaceShown | null => shown.get(stage) ?? null;
let inUse: RaceShown | null = null;
/** The run on the page, for pictures and scripted sails. */
export const runNow = (): RaceRun | null => inUse?.run ?? null;
/** The race on the page (one game to a page), for the helm's chart, which has no stage at hand: the way yet to go, the next gate, the rivals. */
export function raceNow(): { pts: readonly P2[]; next: P2 | null; rivals: readonly P2[] } | null {
  const r = inUse?.run;
  if (!r || r.over) return null;
  // (This lap's way and no more, so the chart is not a knot of three.)
  const at = Math.floor(r.at), lap = r.marks.filter((m) => m.at > at)[Math.min(r.course.way[0]!.length - 1, r.marks.length - r.done - 1)];
  return { pts: r.course.line.slice(at, (lap?.at ?? at) + 1), next: r.next, rivals: r.rivals.filter((q) => q.sunk === null).map((q) => q.boat) };
}

const boards = new WeakMap<object, () => boolean>();
/** The act's: opens the board (false: a race is on). */
export const openBoard = (empire: object): boolean => boards.get(empire)?.() ?? false;
const starts = new WeakMap<object, (id: RaceId) => boolean>();
/** Begins a race (the board's, and the prepared scenes'). */
export const beginRace = (empire: object, id: RaceId): boolean => starts.get(empire)?.(id) ?? false;
/** (The same for whoever has only the page: the prepared scenes.) */
export const beginHere = (id: RaceId): boolean => !!latest && beginRace(latest, id);
let latest: object | null = null;
/** One is being sailed now. */
export const racing = (empire: object): boolean => on.has(empire);
const on = new WeakSet<object>();

export interface RaceHost {
  layer: HTMLElement;
  stage: LifeStage;
  empire: Empire;
  touch: boolean;
  solid(): Solid;
  wind(x: number, z: number): SeaWind;
  hulls(): readonly Afloat[];
  say(text: string): void;
  /** A point's place on the screen. */
  see(p: [number, number, number]): readonly [number, number];
  /** Her boat at a place at once, lying still (the voyage's `travel`). */
  travel(at: { x: number; z: number; heading: number }): boolean;
  /** Takes the mist off round a place. */
  look(x: number, z: number, radius: number): void;
  way(a: P2, b: P2): P2[] | null;
  /** Hits on her hull now, and how many she takes; one more on it. */
  hits(): { hits: number; of: number };
  wound(n: number): void;
  mend(n: number): void;
  /** Moors her other ships out of the way (true), or casts off again those it moored. */
  fleet(away: boolean, at: readonly { x: number; z: number; heading: number }[]): void;
  frame(): { escapeFirst: (() => boolean) | null } | undefined;
  /** The helm's keys now, and her boat put where the long race's own step has her. */
  helm(): { steer: number; throttle: number };
  drive(at: { x: number; z: number; heading: number; speed: number; throttle: number }): void;
}
export interface RaceShell {
  /** Each frame; `her`: the boat at the helm (null: nobody is). */
  step(dt: number, her: Readonly<Boat> | null, kind: string): void;
  /** Her pace's share now. */
  readonly hold: number;
  /** In the long race: her pace, 1 her best without a gust (null: no such race on). */
  readonly chase: number | null;
  /** The arch the eye must go under with her (see `HelmTarget.roof`). */
  roof(ex: number, ez: number, x: number, z: number): { y: number; k: number; near: number } | null;
  /** The captains' boats, the jetty and the fallen rocks, for every other hull to keep off. */
  hulls(): Afloat[];
  /** A key at the helm: true, it was the races'. */
  key(e: KeyboardEvent): boolean;
}

/** An armed rival's gun: her own long gun's reach, slower to lay and to load, on a swivel at the bow. */
const ARMS = { reach: longGun.reach, lay: 2.4, wait: 5, reload: 5, round: true } as const;
/** Seconds after a race in which a ball may yet come down. */
const CALM = 1.6;
/** Hulls and dock are nobody's business further off than this. */
const NEAR = 150;

interface Idle extends Drawn {
  /** Sailing home to its mooring: the way there. */
  home: { line: P2[]; pilot: Pilot; t: number } | null;
}

export function mountRace(host: RaceHost): RaceShell {
  const { layer, empire, stage } = host;
  let run: RaceRun | null = null, beat = 9, low = 0, hadHits = 0, near = false, since = 0, calm = 0;
  /** The rivals as foes, made again each step (a race with guns). */
  let lastHits = 0;
  let foes: readonly FoeClaim[] = [];
  let herAt: P2 | null = null, herKind: CraftKind = 'first';
  const idle: Idle[] = MOORED.map((m) => ({ who: m.who, kind: m.kind, dye: m.dye, boat: { x: m.x, z: m.z, heading: m.heading, speed: 0, throttle: 0 }, home: null }));
  const see: RaceShown = { course: null, run: null, boats: idle, her: null, ticks: [], home: { n: 0, place: 0 } };
  shown.set(stage, (inUse = see));

  const div = (cls: string, html = ''): HTMLElement => {
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = html;
    return d;
  };
  const pill = div('lc-race', '<span class="lc-race-t"></span><span class="lc-race-n"></span><span class="lc-race-place"></span>');
  pill.dataset.ui = 'race';
  const [tEl, nEl, placeEl] = [...pill.children] as HTMLElement[];
  const button = (key: string, icon: string, word: string, act: () => void): void => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', word);
    b.innerHTML = host.touch ? icon : `<kbd>${key}</kbd>`;
    if (!host.touch) b.append(word);
    b.addEventListener('click', act);
    pill.append(b);
  };
  button('R', '<svg viewBox="0 0 24 24"><path d="M18.5 9A7.5 7.5 0 1 0 19.5 13.5M19 4.5V9.5H14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>', lines.line('race.again'), () => again());
  button('Esc', '<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>', lines.line('race.give-up'), () => giveUp());
  const count = div('lc-race-count');
  const next = div('lc-race-next', '<svg viewBox="-22 -22 44 44" aria-hidden="true"><path d="M20 0 L-4 -15 L-4 -6.5 L-17 -6.5 L-17 6.5 L-4 6.5 L-4 15 Z" fill="#f0b83c" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>');
  const arrow = next.firstElementChild as SVGElement;
  // (And the gate after it, smaller and paler, so a turn is read before it is come to.)
  const then = next.cloneNode(true) as HTMLElement, arrow2 = then.firstElementChild as SVGElement;
  then.classList.add('lc-race-then');
  pill.hidden = count.hidden = next.hidden = then.hidden = true;
  layer.append(pill, count, then, next);

  const record = (): Races | null => contentOf(empire, rules);
  /** Escape's first asking while a card is up or a race is on. */
  let was: (() => boolean) | null = null, mine: (() => boolean) | null = null;
  const holdEscape = (fn: (() => boolean) | null): void => {
    const f = host.frame();
    if (!f) return;
    if (mine && f.escapeFirst === mine) f.escapeFirst = was;
    mine = null;
    if (fn) {
      was = f.escapeFirst;
      f.escapeFirst = mine = fn;
    }
  };
  const card = new RaceCard({
    layer, touch: host.touch,
    start: (id) => void begin(id),
    again: () => void again(),
    closed: () => {
      holdEscape(null);
      if (run?.over) finish();
    },
  });
  const escCard = (): boolean => {
    card.close();
    return true;
  };

  let cried = 0;
  const cry = (word: string): void => {
    cried = 0;
    count.textContent = word;
    count.hidden = false;
    count.classList.remove('lc-race-beat');
    void count.offsetWidth;
    count.classList.add('lc-race-beat');
  };
  /** (What the course did to her hull is mended at the dock: a race never costs her the ship.) */
  const heal = (): void => {
    const now = host.hits().hits;
    if (now > hadHits) host.mend(now - hadHits);
  };
  const guard = (c: Course | null): void =>
    record()?.arm(c ? { foes: () => foes, struck: (id) => {
      const s = run?.rivals.find((q) => `race-${q.rival.who}` === id);
      if (s) run!.shoot(s);
    } } : null);
  const fieldOf = (r: RaceRun): Finisher[] => r.rivals.map((s) => ({ who: s.rival.who, dye: s.rival.dye, time: s.time, sunk: s.sunk !== null }));
  /** The race is put away: the captains sail home, or lie there already where it is out of sight. */
  const finish = (): void => {
    const r = run;
    if (!r) return;
    run = see.run = null;
    see.course = null;
    on.delete(empire);
    layer.ownerDocument.documentElement.classList.remove('lc-racing');
    pill.hidden = next.hidden = then.hidden = count.hidden = true;
    foes = [];
    holdEscape(null);
    host.fleet(false, HARBOUR);
    heal();
    calm = CALM;
    for (const s of r.rivals) {
      const i = idle.find((q) => q.who === s.rival.who)!, m = MOORED.find((q) => q.who === i.who)!;
      const line = s.sunk === null && Math.hypot(s.boat.x - m.x, s.boat.z - m.z) < 70 ? host.way(s.boat, m) : null;
      if (line && line.length > 1) {
        Object.assign(i.boat, s.boat);
        i.home = { line, pilot: pilotAt(line, 0), t: 0 };
      } else Object.assign(i.boat, { x: m.x, z: m.z, heading: m.heading, speed: 0, throttle: 0 });
    }
    see.boats = idle;
  };
  const giveUp = (): boolean => {
    if (!run) return false;
    if (!run.over) host.say(lines.line('race.off'));
    card.close();
    finish();
    return true;
  };
  const begin = (id: RaceId): boolean => {
    const c = courseOf(id);
    if (!c || !mayEnter(herKind)) return false;
    card.close();
    if (run || calm > 0) heal();
    if (!run) {
      // (A ball of the last race's may still be in the air: her hull as it was before that one.)
      if (calm <= 0) hadHits = host.hits().hits;
      host.fleet(true, HARBOUR);
    }
    // (All of it in sight: a course is raced, not looked for.)
    for (let i = 0; i < c.line.length; i += 4) host.look(c.line[i]!.x, c.line[i]!.z, c.id === LONG.id ? 44 : 24);
    const slot = grid(c, c.rivals.length + 1)[c.rivals.length]!;
    run = see.run = c.id === LONG.id ? startLong(c as LongCourse, host.solid(), herKind, [...JETTY_ROUNDS, ...idle.filter((q) => !c.rivals.some((r) => r.who === q.who)).map((q) => ({ x: q.boat.x, z: q.boat.z, r: 1.1 }))]) : startRace(c);
    see.course = c;
    calm = 0;
    foes = [];
    guard(c);
    see.ticks.length = 0;
    see.boats = [...run.rivals.map((s) => ({ who: s.rival.who, kind: s.rival.kind, dye: (s.rival as Rival).dye, boat: s.boat })), ...idle.filter((q) => !c.rivals.some((r) => r.who === q.who))];
    for (const q of idle) q.home = null;
    host.travel({ x: slot.x, z: slot.z, heading: headingOf(...slot.heading) });
    beat = 9;
    on.add(empire);
    layer.ownerDocument.documentElement.classList.add('lc-racing');
    holdEscape(giveUp);
    return true;
  };
  const again = (): boolean => (run ? begin(run.course.id) : false);
  latest = empire;
  starts.set(empire, begin);
  boards.set(empire, () => {
    const r = record();
    if (run || !r) return false;
    r.see();
    card.board(BOARD, r, mayEnter(herKind));
    holdEscape(escCard);
    return true;
  });

  /** (The long race: a gate still far round the rocks is not pointed at through them, but the way on to it.) */
  const onWay = (r: LongRun, k: number): P2 | null => {
    const m = r.marks[r.done + k], { line, i } = r.path(), on = Math.min(line.length - 1, Math.round(i + 7 + k * 5));
    return !m ? null : m.at - r.at > 9 + k * 5 ? line[on]! : m;
  };
  const showWay = (her: P2): void => {
    if (isLong(run) && !run.over) {
      const a = point(next, arrow, her, onWay(run, 0), false), b = point(then, arrow2, her, onWay(run, 1), true);
      if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 54) then.hidden = true;
      return;
    }
    const a = point(next, arrow, her, run?.over ? null : (run?.next ?? null), false);
    const b = point(then, arrow2, her, run && !run.over ? (run.marks[run.done + 1] ?? null) : null, true);
    // (Two at one edge of the screen are one arrow too many.)
    if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 54) then.hidden = true;
  };
  const point = (next: HTMLElement, arrow: SVGElement, her: P2, to: P2 | null, second: boolean): [number, number] | null => {
    const W = layer.clientWidth, H = layer.clientHeight, m = 58;
    if (!to || W === 0) {
      next.hidden = true;
      return null;
    }
    next.hidden = false;
    const [sx, sy] = host.see([to.x, 2.2, to.z]);
    if (sx > m && sx < W - m && sy > 74 && sy < H - 60) {
      next.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy - 14 - (second ? 0 : Math.abs(Math.sin(run!.t * 3.6)) * 12))}px)`;
      arrow.style.transform = 'rotate(90deg)';
      return [sx, sy];
    }
    // (By the way it lies from her on the screen, so one behind the eye points right too.)
    const [hx, hy] = host.see([her.x, 1, her.z]), d = Math.hypot(to.x - her.x, to.z - her.z) || 1;
    const [qx, qy] = host.see([her.x + ((to.x - her.x) / d) * 3, 1, her.z + ((to.z - her.z) / d) * 3]);
    const vx = qx - hx, vy = qy - hy, l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l;
    const cx = Math.max(m, Math.min(W - m, hx)), cy = Math.max(110, Math.min(H - 130, hy));
    const k = Math.min(ux > 0 ? (W - m - cx) / ux : ux < 0 ? (m - cx) / ux : Infinity, uy > 0 ? (H - 130 - cy) / uy : uy < 0 ? (110 - cy) / uy : Infinity);
    next.style.transform = `translate(${Math.round(cx + ux * k)}px, ${Math.round(cy + uy * k)}px)`;
    arrow.style.transform = `rotate(${Math.round((Math.atan2(uy, ux) * 180) / Math.PI)}deg)`;
    return [cx + ux * k, cy + uy * k];
  };

  /** The long race has her boat: she is where its own step puts her (kept there after it too, till she is home and slow). */
  const sailLong = (r: LongRun, k: LongTick): void => {
    const d = r.hers;
    host.drive({ x: d.x, z: d.z, heading: ((((d.h * 180) / Math.PI) % 360) + 360) % 360, speed: Math.max(0, -d.vx * Math.sin(d.h) - d.vz * Math.cos(d.h)), throttle: 0 });
    if (k.missed) cry(lines.line('race.missed', { n: LONG_RUN.missed }));
    for (const q of k.touched) if (q.who === 'her' && q.by.hard > 0.8) soundAt(stage, q.by.what === 'boat' ? 'hit-wood' : 'hit-stone', { x: q.by.x, z: q.by.z }, { gain: Math.min(0.8, 0.2 + q.by.hard * 0.09), rate: q.by.what === 'boat' ? 1.25 : 1.1 });
  };
  const seaHulls = (): Afloat[] => host.hulls().filter((h) => !h.what.startsWith('race:') && !h.what.startsWith('ship:') && h.what !== 'first');
  /** The captains going home, and lying there. */
  const tend = (dt: number, her: HullBox | null): void => {
    for (const q of see.boats as Idle[]) {
      if (run && run.rivals.some((s) => s.boat === q.boat)) continue;
      const m = MOORED.find((p) => p.who === q.who)!, b = q.boat, h = q.home;
      if (!h) continue;
      h.t += dt;
      const d = Math.hypot(m.x - b.x, m.z - b.z);
      if (h.t > 45 || (her && Math.hypot(her.x - m.x, her.z - m.z) > 90)) {
        Object.assign(b, { x: m.x, z: m.z, heading: m.heading, speed: 0, throttle: 0 });
        q.home = null;
      } else if (d > 5.5) {
        const others = [JETTY_HULL, ...see.boats.filter((o) => o !== q).map((o) => boxAt({ ...o.boat, kind: o.kind })), ...(her ? [her] : [])];
        pilot(b, h.pilot, { kind: q.kind, pace: 0.62, look: 7 }, h.line, host.wind(b.x, b.z), host.solid(), [], others, null, dt);
      } else {
        // Warped in: eased onto its lines.
        const k = Math.min(1, dt * 0.9), off = ((m.heading - b.heading + 540) % 360) - 180;
        b.x += (m.x - b.x) * k;
        b.z += (m.z - b.z) * k;
        b.heading = (b.heading + off * k + 360) % 360;
        b.speed *= 1 - k;
        if (d < 0.05 && Math.abs(off) < 1) {
          Object.assign(b, { x: m.x, z: m.z, heading: m.heading, speed: 0, throttle: 0 });
          q.home = null;
        }
      }
    }
  };

  return {
    get chase() {
      return isLong(run) && !run.over ? paceOf(run.hers) / DASH.top : null;
    },
    roof(ex, ez, x, z) {
      if (!isLong(run)) return null;
      const far = Math.hypot(x - ex, z - ez) || 1, ux = (x - ex) / far, uz = (z - ez) / far;
      let best: { y: number; k: number; near: number } | null = null;
      for (const a of run.course.arches) {
        const dx = (a.a.x + a.b.x) / 2 - ex, dz = (a.a.z + a.b.z) / 2 - ez, on = dx * ux + dz * uz, off = Math.abs(dx * -uz + dz * ux);
        if (off > Math.hypot(a.b.x - a.a.x, a.b.z - a.a.z) / 2) continue;
        const k = Math.max(0, Math.min(1, on < 0 ? 1 + (on + 2) / 4 : 1 - (on - far + 1) / 7));
        if (k > (best?.k ?? 0)) best = { y: a.high - a.thick - 1.7, k, near: 1 };
      }
      // (So low, the eye keeps to the water: no farther back than the first rock behind her.)
      if (best) for (let d = 3; d < far + 1.5; d += 0.5) if (run.shore.off(x - ux * d, z - uz * d) < 0.9) {
        best.near = Math.max(4.5, d - 1.5) / far;
        break;
      }
      return best;
    },
    get hold() {
      return card.showing === 'board' ? 0.02 : (run?.pace ?? 1);
    },
    hulls() {
      if (!near) return [];
      const out: Afloat[] = [JETTY_HULL];
      for (const q of see.boats) if (!run?.rivals.some((s) => s.boat === q.boat && s.sunk !== null && run!.t - s.sunk > RACE.sinks * 0.6)) out.push({ what: `race:${q.who}`, ...boxAt({ ...q.boat, kind: q.kind }) });
      for (const r of run?.rocks ?? []) if (r.down && r.gone === 0) out.push({ what: 'race:rock', ...boxOfFall(r.fall) });
      for (const q of isLong(run) ? run.solid : []) out.push({ what: 'race:rock', x: q.x, z: q.z, heading: 0, long: q.r * 1.8, beam: q.r * 1.8 });
      for (const h of run?.maw?.hulls() ?? []) out.push({ what: 'race:arm', ...h });
      return out;
    },
    key(e) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return false;
      if (card.showing && card.key(e.code)) return true;
      if (run && e.code === 'KeyR') return again();
      // (Nothing of the board's row reaches the belt while it is up.)
      return card.showing === 'board' && /^(Digit|Enter|Key[ER])/.test(e.code);
    },
    step(dt, her, kind) {
      const r = record();
      herAt = her ? { x: her.x, z: her.z } : herAt;
      herKind = kind as CraftKind;
      near = !!run || (!!herAt && Math.hypot(herAt.x - DOCK.x, herAt.z - DOCK.z) < NEAR);
      if (calm > 0 && !run && (calm -= dt) <= 0) {
        heal();
        guard(null);
      }
      if (!r || !near) return;
      see.her = null;
      if (her) {
        const [long, beam] = hullOf(herKind);
        see.her = { x: her.x, z: her.z, heading: her.heading, long, beam };
        if (!r.seen && Math.hypot(her.x - DOCK.x, her.z - DOCK.z) < DOCK.sight) r.see();
      }
      if (card.showing === 'board' && (!her || Math.hypot(her.x - DOCK.x, her.z - DOCK.z) > DOCK.reach + 8)) card.close();
      if (!run) {
        tend(dt, see.her);
        return;
      }
      if (!her) {
        giveUp();
        return;
      }
      const [long, beam] = hullOf(herKind), over = run.over, others = seaHulls(), guns = run.course.guns;
      if (guns) {
        const h = host.hits().hits;
        if (h > lastHits) run.holed();
        lastHits = h;
      }
      const tick = isLong(run) ? run.go(dt, host.helm()) : run.step(dt, Object.assign(Object.create(null) as object, her, { long, beam }) as Boat & { long: number; beam: number }, { wind: host.wind, solid: host.solid(), hulls: [JETTY_HULL, ...idle.filter((q) => !run!.rivals.some((s) => s.rival.who === q.who)).map((q) => boxAt({ ...q.boat, kind: q.kind })), ...others], torn: guns ? (s) => r.torn(`race-${s.rival.who}`) : undefined });
      if (isLong(run)) sailLong(run, tick as LongTick);
      if (guns) foes = run.over || run.t < 0 ? [] : run.rivals.filter((s) => s.sunk === null && s.time === null).map((s): FoeClaim => ({ id: `race-${s.rival.who}`, ...boxOfRival(s), hits: guns, taken: s.taken, afloat: true, moves: 'drift', ...(run!.aims(s, her, host.solid()) ? { armed: ARMS } : {}) }));
      if (isLong(run) || tick.told.length || tick.down.length || tick.gate || tick.struck.length) see.ticks.push(tick);
      if (tick.struck.includes('her') && !isLong(run)) {
        const h = host.hits();
        if (h.hits < h.of - 1) host.wound(1);
      }
      const left = Math.ceil(-run.t);
      if (left !== beat && left >= 0) {
        beat = left;
        cry(left > 0 ? String(left) : lines.line('race.go'));
        soundAt(stage, left > 0 ? 'ready' : 'cannon', { x: her.x, z: her.z }, { gain: left > 0 ? 0.7 : 0.8 });
      }
      if ((cried += dt) > 1.2 && !count.hidden) count.hidden = true;
      if (run.over === 'off') {
        host.say(lines.line('race.off'));
        finish();
        return;
      }
      if (run.over && !over) {
        const t = run.t, place = run.place, had = r.of(run.course.id).best, paid = r.home(run.course.id, t, place, her);
        see.home = { n: see.home.n + 1, place };
        since = 0;
        soundAt(stage, 'bell', null, { gain: 0.8 });
        pill.hidden = next.hidden = then.hidden = true;
        card.result({ course: run.course, t, place, paid, had, field: fieldOf(run) });
        holdEscape(escCard);
      } else if (run.over) {
        // (The rest of the field as it comes home; put away by itself once she has sailed on a while.)
        card.field(fieldOf(run));
        if ((since += dt) > 25) escCard();
      } else {
        pill.hidden = false;
        const time = clock(Math.max(0, run.t + (isLong(run) ? run.fined : 0))), n = isLong(run) ? lines.line('race.way', { n: Math.round((run.at / run.marks[run.marks.length - 1]!.at) * 100) }) : lines.line('race.lap', { n: run.lap, of: run.course.laps }), place = lines.line(`race.place-${run.place}`, { of: run.rivals.length + 1 });
        if (tEl!.textContent !== time) tEl!.textContent = time;
        if (nEl!.textContent !== n) nEl!.textContent = n;
        if (placeEl!.textContent !== place) {
          placeEl!.textContent = place;
          if (run.t > 0) pop(placeEl!);
        }
        pill.classList.toggle('lc-race-ahead', run.place === 1);
        if (tick.gate) {
          pop(tEl!);
          soundAt(stage, 'coin', null, { gain: 0.35, rate: 1.25 });
        }
        if ((low -= dt) <= 0) {
          low = 0.5;
          pill.classList.toggle('lc-race-low', !!layer.ownerDocument.querySelector('.lc-foe-bars:not([hidden])'));
        }
        showWay(her);
      }
      tend(dt, see.her);
    },
  };
}

function pop(el: HTMLElement): void {
  el.animate?.([{ scale: 1.18 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
}
export { boxOfRival };
