// Her first raid teaches the tools (Fighting 37). Derek, 2026-12-24: "on the first raid, have a tutorial that introduces the
// player to tools. The one-use lightning, bomb and nuke". What a power does to a ship: src/life/lights/fighting/tools.
//
//   the gift    as the raid's film is back (a landing: as its sails are in sight), one of each flies to the bar: "New: Lightning"
//   the lesson  the pointing hand on Tools, on Lightning, on their lead ship: "Strike their ship"; then the bomb: "Drop it
//               on the next one"; the Big One is only named. In any order, or not at all: the hand goes as she acts, and
//               nothing waits. Once in a game
//   the aim     in every raid: the ship the tool in hand would strike glows; the bomb's fall is marked on the water
//   after       "Guard your harbour" in the Missions till a Cannon or an armed ship of hers stands guard
//
// Owner: Fighting.

import { SEA_Y } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { filmHolds, filmShown } from '@/life/lights/films/hold';
import { filmsSeen } from '@/life/lights/films/films.show';
import { directionOf } from '@/empire/voyage/sailing';
import type { Foe } from '@/empire/lights/fighting/foes';
import { TOOLS } from '@/life/lights/fighting/tools/tools.rules';
import { aimNow, setLearning, toolsOf } from '@/life/lights/fighting/tools/tools.show';
import type { AimTool } from '@/life/lights/fighting/tools/aim';
import lines from '@/life/lights/fighting/tools/tools.lines';
import { outline, type Pt } from '@/life/lights/sea/tag-spots';
import { addTodos } from '@/life/lights/todo';
import { inJob } from '@/life/lights/view';
import '@/life/lights/fighting/fleet/pier-helm.css';
import { el } from '../dom';
import { icon } from '../icons';
import type { ItemId } from '../pieces';
import type { Empire } from './api';
import { shownInRow } from './phone/tray-row';
import { attackOf } from './works/attack-alert';
import './guide/guide.css';
import './raid-tools.css';

/** Seconds: the view's glide to their ship; a landing is in sight before the gift; their pace is halved for this long; the lesson at the most; the last line stands. */
const T = { glide: 1.4, landing: 4, slow: 20, most: 75, last: 6 } as const;
/** The film begins only with this many seconds of their coming left (src/life/lights/films/raid). */
const FILM_LEFT = 5;
const NS = 'http://www.w3.org/2000/svg';

type Beat = 'strike' | 'next' | 'save';

export interface RaidToolsUi {
  readonly el: HTMLElement;
  /** The pointer over the canvas (null: gone). */
  hover(x: number | null, y?: number): void;
  frame(map: boolean): void;
  /** She is being shown: no other word about the tools is said. */
  readonly teaching: boolean;
  dispose(): void;
}

export function createRaidToolsUi(o: {
  empire(): Empire;
  stage: LifeStage;
  root(): HTMLElement | null;
  tray(): { el: HTMLElement; item: ItemId | null } | null;
  screen(p: [number, number, number]): readonly [number, number];
  ray?(x: number, y: number): { origin: readonly number[]; dir: readonly number[] };
  /** Their pictures fly to the bar, each with its words. */
  show(kinds: readonly string[], say: (name: string) => string): void;
  /** They fly still, or the last one's name stands over the bar: the hand waits. */
  telling(): boolean;
  /** The view glides to a place on the water. */
  look(x: number, z: number): void;
}): RaidToolsUi {
  const finger = el('div', { class: 'lc-tutor-hand lc-guide-hand', attrs: { 'data-ui': 'raid-tools-hand', 'aria-hidden': 'true', hidden: '' }, html: icon('point') });
  const words = el('span', { class: 'lc-tutor-text' });
  const note = el('div', { class: 'lc-card lc-tutor-note', attrs: { 'data-ui': 'raid-tools-note', role: 'status', hidden: '' } }, [words]);
  const glow = document.createElementNS(NS, 'svg'), mark = document.createElementNS(NS, 'svg');
  glow.setAttribute('class', 'lc-ship-glow');
  glow.innerHTML = '<g><path class="lc-ship-glow-hull"/></g>';
  mark.setAttribute('class', 'lc-raid-tools-mark');
  mark.innerHTML = '<path/>';
  mark.style.display = 'none';
  const glowPath = glow.querySelector('path')!, markPath = mark.querySelector('path')!;
  const root = el('div', { class: 'lc-raid-tools', attrs: { 'data-ui': 'raid-tools', 'data-ui-keep': '' } });
  root.append(glow, mark, finger, note);

  let pointer: { x: number; y: number } | null = null;
  let had = { bolt: 0, bomb: 0 };
  let beat: Beat | null = null, began = 0, saidAt = 0, seenAt: number | null = null, looked: number | null = null, slowed = false, wanted = false, raided = false;
  const now = (): number => performance.now() / 1000;
  const off = addTodos(o.stage, () => (toolsOf(o.stage)?.guard === 'wanted' ? [{ id: 'guard-harbour', text: lines.line('raid-tools.guard'), picture: 'cannon', hint: lines.line('raid-tools.guard-hint'), isDone: () => toolsOf(o.stage)?.guard === 'done' }] : []));

  const say = (text: string | null): void => {
    if (text !== null && words.textContent !== text) words.textContent = text;
    if (note.hidden !== (text === null)) note.hidden = text === null;
    note.classList.toggle('lc-tutor-in', text !== null);
  };
  let lifts = false;
  const hideHand = (): void => {
    if (!finger.hidden) finger.hidden = true;
  };
  /** The hand's fingertip at a point of the page, from above (./guide/index.ts `handAt`). */
  const handTo = (x: number, y: number): void => {
    lifts = false;
    finger.hidden = false;
    const size = finger.offsetWidth || 56;
    finger.style.transform = `translate(${Math.round(x - size * 0.475)}px, ${Math.round(y - size * 0.95)}px)`;
  };
  const handOn = (n: HTMLElement): void => {
    const r = n.getBoundingClientRect(), b = root.getBoundingClientRect();
    handTo(r.left - b.left + r.width / 2, r.top - b.top + 2);
    // (Pointing down at the bar, under the note: the note steps up out of its way.)
    lifts = !!n.closest('.lc-tray');
  };
  const shown = (n: HTMLElement | null | undefined): n is HTMLElement => !!n && n.getClientRects().length > 0;

  /** Hers now, once: the raid under way is in sight, its film over, and her hands are free. */
  const gives = (map: boolean): boolean => {
    const api = toolsOf(o.stage);
    if (!api || api.given || map || filmHolds() || filmShown() > 0 || inJob()) return false;
    const a = attackOf(o.empire())?.now ?? null;
    if (!api.raiders().length || a?.kind === 'chase' || (!a && o.empire().raiding === null)) {
      seenAt = null;
      return false;
    }
    seenAt ??= now();
    // (Its film may be about to begin: it waits for their water a few seconds.)
    if (a) return filmsSeen(o.stage).some((f) => f.id === 'raid') || a.lead - a.t < FILM_LEFT || a.ships.some((s) => s.mode !== 'waits');
    return now() - seenAt > T.landing;
  };
  const end = (): void => {
    beat = null;
    wanted = true;
    setLearning(o.stage, false);
    toolsOf(o.stage)?.teach();
    say(null);
    hideHand();
    o.root()?.classList.remove('lc-tools-lesson');
  };

  /** The raid is over before she threw anything (her Cannon beat it): silent now, and the next raid shows her. */
  const later = (): void => {
    beat = null;
    slowed = false;
    setLearning(o.stage, false);
    say(null);
    hideHand();
    o.root()?.classList.remove('lc-tools-lesson');
  };

  /** The hand: the Tools tab, the tool, then their ship. */
  const lead = (item: ItemId, foes: readonly Foe[]): void => {
    const tray = o.tray();
    if (!tray) return hideHand();
    if (tray.item !== item) {
      const button = tray.el.querySelector<HTMLElement>(`.lc-item[data-item="${item}"]`);
      if (shown(button)) return shownInRow(button) ? handOn(button) : hideHand();
      const tab = tray.el.querySelector<HTMLElement>('[role="tab"][data-drawer="tools"]');
      return shown(tab) ? handOn(tab) : hideHand();
    }
    const b = root.getBoundingClientRect();
    const seen = (q: Foe): boolean => {
      const [x, y] = o.screen([q.x, SEA_Y + 1.6, q.z]);
      return x > 20 && y > 50 && x < b.width - 20 && y < b.height - 150;
    };
    const f = foes.find(seen) ?? foes[0];
    if (!f) return hideHand();
    if (seen(f)) {
      const [x, y] = o.screen([f.x, SEA_Y + 1.6, f.z]);
      // (Over the ship, not on the ship: her click goes through; near it with the pointer, the glow says it.)
      if (pointer && Math.hypot(pointer.x - x, pointer.y - y) < 70) return hideHand();
      return handTo(x, y);
    }
    // None in the view as she takes the tool: it glides to their lead ship, once. After that the view is hers.
    if (looked === null) {
      looked = now();
      o.look(f.x, f.z);
    }
    if (now() - looked < T.glide) return hideHand();
    // Out of the view: the red marker at the screen's edge takes her there.
    const edge = o.root()?.querySelector<HTMLElement>('[data-ui="raid-mark"]');
    if (shown(edge)) handOn(edge);
    else hideHand();
  };

  const teach = (): void => {
    const api = toolsOf(o.stage)!;
    const foes = [...api.raiders()].sort((a, b) => a.taken / a.hits - b.taken / b.hits);
    const bolt = api.held('lightning') >= had.bolt && had.bolt > 0, bomb = api.held('bomb') >= had.bomb && had.bomb > 0, big = api.held('big-one') > 0, t = now();
    if (!bolt && slowed) {
      slowed = false;
      attackOf(o.empire())?.slowly(0);
    }
    const next: Beat | null = foes.length && t - began < T.most ? (bolt ? 'strike' : bomb ? 'next' : big ? 'save' : null) : beat !== 'save' && big && !bolt ? 'save' : null;
    if (beat === 'save' ? t - saidAt > T.last || !big : next === null) return end();
    if (beat !== 'save' && next !== beat) [beat, saidAt] = [next, t];
    if (beat === 'save') {
      say(lines.line('raid-tools.save'));
      const button = o.tray()?.el.querySelector<HTMLElement>('.lc-item[data-item="nuke"]');
      if (shown(button) && shownInRow(button)) handOn(button);
      else hideHand();
      return;
    }
    say(lines.line(beat === 'strike' ? 'raid-tools.strike' : 'raid-tools.next'));
    lead(beat === 'strike' ? 'torch' : 'bomb', foes);
  };

  /** The ship it would strike glows, and the bomb's fall is marked. */
  const aims = (map: boolean): void => {
    const item = o.tray()?.item ?? null, api = toolsOf(o.stage);
    const tool: AimTool | null = !map && !filmHolds() && (item === 'torch' || item === 'bomb') ? item : null;
    const foes = tool && api ? api.raiders() : [];
    const at = tool && foes.length && pointer ? aimNow(o.stage, tool, pointer.x, pointer.y) : null;
    // (No pointer to follow, a finger: while she is shown, the ship the hand is on.)
    const on = at?.foe ?? (tool && beat && !pointer ? [...foes].sort((a, b) => a.taken / a.hits - b.taken / b.hits)[0] : undefined);
    glow.classList.toggle('lc-ship-glow-on', !!on);
    if (on) {
      const [ux, uz] = directionOf(on.heading ?? 0), half = (on.long ?? 3) / 2, wide = (on.beam ?? 1) / 2, pts: Pt[] = [];
      for (const [k, w, y] of [[1, 0, 0.1], [1, 0, 0.8], [0.5, 1, 0], [0.5, -1, 0], [-1, 1, 0], [-1, -1, 0], [-1, 1, 0.9], [-1, -1, 0.9], [0.15, 0, 2.6], [-0.4, 0, 2.3]] as const) pts.push([...o.screen([on.x + ux * half * k - uz * wide * w, SEA_Y + y, on.z + uz * half * k + ux * wide * w])] as unknown as Pt);
      glowPath.setAttribute('d', `M${outline(pts).map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`);
    }
    let fall: { x: number; z: number } | null = null;
    if (tool === 'bomb' && foes.length) {
      if (at) fall = { x: at.at[0], z: at.at[2] };
      else if (pointer && o.ray) {
        const r = o.ray(pointer.x, pointer.y), k = (SEA_Y - r.origin[1]!) / (r.dir[1]! || -1);
        if (k > 0) fall = { x: r.origin[0]! + r.dir[0]! * k, z: r.origin[2]! + r.dir[2]! * k };
      } else if (on) fall = { x: on.x, z: on.z };
    }
    mark.style.display = fall ? '' : 'none';
    if (fall) {
      const r = TOOLS.reach.bomb, ring = Array.from({ length: 28 }, (_, i) => o.screen([fall.x + Math.cos((i / 14) * Math.PI) * r, SEA_Y + 0.05, fall.z + Math.sin((i / 14) * Math.PI) * r]));
      markPath.setAttribute('d', `M${ring.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`);
    }
  };

  return {
    el: root,
    hover(x, y) {
      pointer = x === null || y === undefined ? null : { x, y };
    },
    frame(map) {
      const api = toolsOf(o.stage), e = o.empire();
      if (!api) return;
      if (gives(map) && api.gift()) {
        o.show(['torch', 'bomb', 'nuke'], (name) => lines.line('raid-tools.new', { name }));
        attackOf(e)?.slowly(T.slow);
        slowed = true;
        began = 0;
      }
      // (A save made in her first raid: given, not yet shown. The next raid shows it.)
      const under = api.raiders().length > 0 && attackOf(e)?.now?.kind !== 'chase';
      if (under) raided = true;
      if (api.given && !api.taught) {
        // (A landing's boats rowing home, beaten, are still afloat: the raid itself is over.)
        const on = under && (e.raiding !== null || (attackOf(e)?.now ?? null) !== null);
        if (beat === 'strike' && !on && api.held('lightning') >= had.bolt) later();
        if (beat === null && on && !o.telling() && !map && !inJob() && !filmHolds() && filmShown() === 0) {
          [began, beat, looked] = [now(), 'strike', null];
          had = { bolt: api.held('lightning'), bomb: api.held('bomb') };
          setLearning(o.stage, true);
        }
        if (beat !== null) {
          o.root()?.classList.toggle('lc-tools-lesson', !map && !inJob());
          if (map || inJob()) {
            say(null);
            hideHand();
          } else teach();
        }
      }
      note.classList.toggle('lc-raid-tools-up', lifts && !finger.hidden);
      aims(map);
      // After it, won or robbed: the lasting answer, once.
      if (wanted && raided && !under && e.raiding === null) {
        wanted = false;
        if (api.guard === 'no') api.setGuard(api.guarded() ? 'done' : 'wanted');
      } else if (api.guard === 'wanted' && api.guarded()) api.setGuard('done');
    },
    get teaching() {
      return beat !== null || (toolsOf(o.stage)?.given === true && toolsOf(o.stage)?.taught === false);
    },
    dispose() {
      off();
      setLearning(o.stage, false);
      o.root()?.classList.remove('lc-tools-lesson');
      root.remove();
    },
  };
}
