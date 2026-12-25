// She learns to lead her fleet (Home 34): what is said and pointed at. Derek, 2026-12-24: "a tutorial for the fleet. How do you
// add something to your fleet? How do you target? How do you select between different ships? What happens when your main ship
// sinks?" The fight itself is src/life/lights/fighting/fleet-lesson.
//
//   join      her first ship is in the water: she glows, "Add her to your fleet" over her with the hand on it. Nothing else
//   the row   "Learn to lead your fleet" in the Missions; clicked, the view goes to the ship whose helm she takes, the hand on her
//   T         "A longship is robbing a fishing boat" as the eye is drawn to them, then the hand on the longship and the key
//   R         once her fleet is in the fight, the hand on the other ship and the key (a phone: on the button)
//   out       her ship is out of it: one line, and the helm is the next one's
//   won       the fishers call their thanks
//
// One line at a time, the next only when she has done it; "I know this" (X at the helm) ends it for good. Owner: Home.

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import lines from '@/life/lights/fighting/fleet-lesson/fleet-lesson.lines';
import { LESSON_SHOW, lessonOf, lessonWaits } from '@/life/lights/fighting/fleet-lesson/fleet-lesson.show';
import { hullBoxOf } from '@/life/lights/fighting/duel/duel.rules';
import fleet, { type FleetShip, type FleetShipView } from '@/life/lights/fighting/fleet/fleet.rules';
import '@/life/lights/fighting/fleet/pier-helm.css';
import { fleetOf as shipsDrawn } from '@/life/lights/ships/fleet.system';
import { launchesOf } from '@/life/lights/ships/yard.system';
import { outline, type Pt } from '@/life/lights/sea/tag-spots';
import { seaOf } from '@/life/lights/sea/show';
import { actTag } from '@/life/lights/tag/tag';
import { addTodos } from '@/life/lights/todo';
import { inJob } from '@/life/lights/view';
import { directionOf } from '@/empire/voyage/sailing';
import { contentOf } from '@/empire/lights/shared/content';
import { el } from '../dom';
import { icon } from '../icons';
import type { Empire } from './api';
import './guide/guide.css';
import './fleet-lesson.css';

/** Seconds: the join stands at the most while she can see it; the "out of the fight" line; the fishers' thanks. */
const T = { join: 60, passed: 5, thanks: 6 } as const;
const NS = 'http://www.w3.org/2000/svg';
const KEY = '\u0001';

export interface FleetLessonUi {
  readonly el: HTMLElement;
  frame(map: boolean): void;
  /** Its row in the Missions was clicked. */
  begin(): boolean;
  /** Her new ship waits to be added: no other word about her is said. */
  readonly joining: boolean;
  dispose(): void;
}

export function createFleetLessonUi(o: {
  empire(): Empire;
  stage: LifeStage;
  root(): HTMLElement | null;
  screen(p: [number, number, number]): readonly [number, number];
  /** The view goes to a place on the water. */
  look(x: number, z: number): void;
}): FleetLessonUi {
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const finger = el('div', { class: 'lc-tutor-hand lc-guide-hand', attrs: { 'data-ui': 'fleet-lesson-hand', 'aria-hidden': 'true', hidden: '' }, html: icon('point') });
  const words = el('span', { class: 'lc-tutor-text' });
  const skip = el('button', { class: 'lc-tutor-next', attrs: { type: 'button', 'data-ui': 'fleet-lesson-skip' }, on: { click: () => lessonOf(o.stage)?.skip() } });
  const note = el('div', { class: 'lc-card lc-tutor-note', attrs: { 'data-ui': 'fleet-lesson-note', role: 'status', hidden: '' } }, [words, skip]);
  const add = actTag({ ui: 'fleet-lesson-add', words: lines.line('fleet-lesson.add'), how: 'click', act: () => lessonOf(o.stage)?.join() });
  add.classList.add('lc-fleet-lesson-add');
  const said = el('div', { class: 'lc-fleet-lesson-said', attrs: { 'data-ui': 'fleet-lesson-thanks', hidden: '' } }, [lines.line('fleet-lesson.thanks')]);
  const glow = document.createElementNS(NS, 'svg');
  glow.setAttribute('class', 'lc-ship-glow');
  glow.innerHTML = '<g><path class="lc-ship-glow-hull"/></g>';
  const glowPath = glow.querySelector('path')!;
  const root = el('div', { class: 'lc-fleet-lesson', attrs: { 'data-ui': 'fleet-lesson', 'data-ui-keep': '' } });
  root.append(glow, said, add, finger, note);

  const now = (): number => performance.now() / 1000;
  let seenFor = 0, last = now(), sightAt: number | null = null, phase: string | null = null, limp: string | null = null, passedAt = -Infinity, wonAt = -Infinity, drawn = '';
  const off = addTodos(o.stage, () => {
    const l = lessonOf(o.stage);
    if (!l) return [];
    const row = { id: 'fleet-lesson', text: lines.line('fleet-lesson.row'), picture: 'town-harbour', isDone: () => lessonOf(o.stage)?.state === 'done' };
    // (Under way it stays, so it is ticked as she wins.)
    return (l.phase !== null && l.phase !== 'won') || (l.ready && !lessonWaits(o.stage)) ? [row] : [];
  });

  /** A line, its key drawn as a cap; null: none. */
  const say = (key: Parameters<typeof lines.line>[0] | null, cap = '', mayskip = true): void => {
    const helm = inJob() && !touch, k = `${key}|${cap}|${mayskip}|${helm}`;
    if (k === drawn) return;
    drawn = k;
    note.hidden = key === null;
    note.classList.toggle('lc-tutor-in', key !== null);
    if (key === null) return;
    const parts = lines.line(key, { key: KEY }).split(KEY);
    words.replaceChildren(...parts.flatMap((p, i) => (i ? [el('kbd', { text: cap }), document.createTextNode(p)] : [document.createTextNode(p)])));
    skip.hidden = !mayskip;
    // (At the helm the mouse is the view's: a key does it.)
    skip.replaceChildren(...(helm ? [el('kbd', { text: 'X' })] : []), document.createTextNode(lines.line('fleet-lesson.skip')));
  };
  const hideHand = (): void => {
    root.classList.remove('lc-fleet-lesson-over');
    if (!finger.hidden) finger.hidden = true;
  };
  const size = { w: 0, h: 0 };
  const onView = ([x, y]: readonly [number, number]): boolean => x > 24 && y > 56 && x < size.w - 24 && y < size.h - 60;
  /** The hand's fingertip at a point of the page, from above. */
  const handTo = (x: number, y: number): void => {
    finger.hidden = false;
    const s = finger.offsetWidth || 56;
    finger.style.transform = `translate(${Math.round(x - s * 0.475)}px, ${Math.round(y - s * 0.95)}px)`;
  };
  const handAt = (x: number, y: number, z: number): void => {
    root.classList.remove('lc-fleet-lesson-over');
    const p = o.screen([x, y, z]);
    if (onView(p)) handTo(p[0], p[1]);
    else hideHand();
  };
  /** On a button of the page, over whatever card it is in. */
  const handOver = (b: HTMLElement): void => {
    root.classList.add('lc-fleet-lesson-over');
    const r = b.getBoundingClientRect(), q = root.getBoundingClientRect();
    handTo(r.left - q.left + r.width / 2, r.top - q.top + 2);
  };
  /** A soft light on a hull (none: no glow). */
  const light = (s: { x: number; z: number; heading: number; kind: string } | null): void => {
    glow.classList.toggle('lc-ship-glow-on', !!s);
    if (!s) return;
    const [ux, uz] = directionOf(s.heading), [long, beam] = hullBoxOf(s), half = long / 2, wide = beam / 2, pts: Pt[] = [];
    for (const [k, w, y] of [[1, 0, 0.1], [1, 0, 0.8], [0.5, 1, 0], [0.5, -1, 0], [-1, 1, 0], [-1, -1, 0], [-1, 1, 0.9], [-1, -1, 0.9], [0.15, 0, 3], [-0.4, 0, 2.5]] as const)
      pts.push([...o.screen([s.x + ux * half * k - uz * wide * w, SEA_Y + y, s.z + uz * half * k + ux * wide * w])] as unknown as Pt);
    glowPath.setAttribute('d', `M${outline(pts).map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`);
  };
  /** A ship of hers where she is drawn. */
  const whereIs = (ship: FleetShip): { x: number; z: number; heading: number; kind: string } | null => {
    const e = o.empire(), f = contentOf(e, fleet), v: FleetShipView | undefined = f?.ships().find((s) => s.ship === ship);
    if (!f || !v) return null;
    const sea = seaOf(o.stage)?.voyage;
    if (ship === 'first') {
      const at = v.out ? v : (sea?.first ?? v);
      return { x: at.x, z: at.z, heading: at.heading, kind: 'first' };
    }
    const d = shipsDrawn(o.stage).find((s) => s.id === ship);
    return d ? { x: d.x, z: d.z, heading: (d.yaw * 180) / Math.PI - 180, kind: v.kind } : Number.isFinite(v.x) ? v : null;
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.code !== 'KeyX' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || note.hidden || skip.hidden || !inJob()) return;
    const t = e.target as HTMLElement | null;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    e.stopPropagation();
    lessonOf(o.stage)?.skip();
  };
  window.addEventListener('keydown', onKey, true);

  const quiet = (): void => {
    say(null);
    hideHand();
    light(null);
  };
  const joining = (): boolean => (lessonOf(o.stage)?.joining ?? null) !== null;

  /** Step 1: her new ship at her berth. */
  const joinFrame = (map: boolean, dt: number): void => {
    const l = lessonOf(o.stage)!, id = l.joining!;
    // (Down the ways and to her berth first: a tag is not chased.)
    const at = map || inJob() || lessonWaits(o.stage) || launchesOf(o.stage).some((x) => x.ship === id) || !shipsDrawn(o.stage).some((x) => x.id === id && x.doing !== 'plying') ? null : whereIs(id);
    const p = at ? o.screen([at.x, SEA_Y + 3.4, at.z]) : null, on = !!p && onView(p);
    add.hidden = !on;
    light(on ? at : null);
    if (!on) return hideHand();
    seenFor += dt;
    add.style.transform = `translate(${Math.round(p![0])}px, ${Math.round(p![1])}px)`;
    const r = add.getBoundingClientRect(), b = root.getBoundingClientRect();
    handTo(r.left - b.left + r.width / 2, r.top - b.top + 2);
    // (Left alone, it goes: the mission casts her off when that is clicked.)
    if (seenFor > T.join) l.joinLater();
  };

  return {
    el: root,
    begin() {
      const l = lessonOf(o.stage);
      if (!l) return false;
      const v = l.phase === 'helm' ? { ship: l.lead! } : l.start();
      const at = v ? whereIs(v.ship) : null;
      if (at) o.look(at.x, at.z);
      return !!v;
    },
    frame(map) {
      const l = lessonOf(o.stage), t = now(), dt = Math.min(0.1, t - last);
      last = t;
      if (!l) return;
      const idle = l.phase === null && phase === null;
      const join = joining();
      o.root()?.classList.toggle('lc-fleet-joining', join && !add.hidden);
      if (idle && !join && wonAt + T.thanks < t) {
        if (!add.hidden) add.hidden = true;
        if (!said.hidden) said.hidden = true;
        if (drawn !== '' || !finger.hidden) quiet();
        drawn = '';
        return;
      }
      size.w = root.clientWidth;
      size.h = root.clientHeight;
      if (join) return joinFrame(map, dt);
      add.hidden = true;
      if (l.phase !== phase) {
        if (l.phase === 'target' && phase !== 'fight') sightAt = t;
        if (l.phase === 'won') wonAt = t;
        phase = l.phase;
      }
      if (l.limping !== limp) {
        limp = l.limping;
        if (limp && l.phase === 'fight') passedAt = t;
      }
      const b = l.robbed, thanks = b && t - wonAt < T.thanks && !map;
      if (thanks) {
        const [x, y] = o.screen([b.x, SEA_Y + 4, b.z]);
        said.hidden = !onView([x, y]);
        said.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      } else if (!said.hidden) said.hidden = true;
      if (map || l.phase === null || l.phase === 'won') return quiet();
      const helm = seaOf(o.stage)?.voyage.helm ?? false;
      if (l.phase === 'helm') {
        if (helm || inJob() || lessonWaits(o.stage)) return quiet();
        const at = l.lead !== null ? whereIs(l.lead) : null;
        // (A finger opens her card first: then the hand is on its button, which says it.)
        const take = document.querySelector<HTMLElement>('[data-ui="dock-helm"]');
        if (take && take.getClientRects().length) {
          say(null);
          light(null);
          return handOver(take);
        }
        say('fleet-lesson.helm');
        light(at);
        if (at) handAt(at.x, SEA_Y + 3.2, at.z);
        else hideHand();
        return;
      }
      light(null);
      const foe = l.foe;
      if (l.phase === 'target' && foe) {
        if (sightAt !== null && t - sightAt < LESSON_SHOW.sight) {
          hideHand();
          return say('fleet-lesson.robbed');
        }
        say('fleet-lesson.target', 'T');
        return handAt(foe.x, SEA_Y + 3.2, foe.z);
      }
      if (t - passedAt < T.passed) {
        hideHand();
        return say('fleet-lesson.passed', '', false);
      }
      const to = l.swapTo;
      if (!to) return quiet();
      say('fleet-lesson.swap', 'R');
      light(to);
      const button = touch ? document.querySelector<HTMLElement>('[data-ui="helm-next"]') : null;
      if (button && button.getClientRects().length) {
        handOver(button);
      } else handAt(to.x, SEA_Y + 3.4, to.z);
    },
    get joining() {
      return joining();
    },
    dispose() {
      off();
      window.removeEventListener('keydown', onKey, true);
      o.root()?.classList.remove('lc-fleet-joining');
      root.remove();
    },
  };
}
