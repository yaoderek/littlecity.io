// The flagship's helm (design 11.4; CONTRACTS Stage 5a): sailing the fleet's flagship and fighting her guns, a
// Job for the shared frame (./frame.ts). Owner: Battle.
//
// She handles as the boat does, because it is the boat's helm (./helm.ts, the Voyage owner's job, run inside
// this one over her hull): W and S forward and back, A and D steer, a drag looks round her, the wheel zooms,
// Space the bow's eyes. Then her guns:
//
//   aim     the cursor on the water: a thin ring there shows where the guns will throw (pale when they do not
//           bear: the point lies ahead or astern of her, or out of reach); a small mark by the cursor fills as
//           the gun is loaded again (no bar across the screen); her gunners stoop to load and stand ready
//   fire    a click on the water fires the broadside that bears on it: port or starboard by where the point
//           lies (a cog's one gun swivels to either side). The ball falls about where it was laid after a
//           flight that grows with the reach: lead a moving ship
//   E       a ship that has struck, alongside: take her as a prize; at their beacon: Relight
//   called  "A hit!", "Sunk!", "She strikes!", and Short, Over, Wide for a near miss (the Defence owner's words)
//
// The fight itself is ./life/lights/battle/fight.ts (`SeaFight`); the target says which fight and which ship.
// Leave (or Escape) gives her back to herself: she sails on and fights by herself with the rest.

import { t } from '@/i18n';
import type { EyePose } from '@/render/api';
import { eyeRay } from '@/life/lights/sea/eye';
import { bearing, type FightEvent, type SeaFight } from '@/life/lights/battle/fight';
import type { Voyage } from '@/empire/voyage/voyage';
import { gunFiredBy } from '@/empire/lights/neighbours/guns';
import { helmJob, type HelmJob } from './helm';
import type { Job, JobContext, JobInput } from './types';
import { CELL_H } from '@/core/grid';

export interface FlagshipTarget {
  /** The fight she is in (the expedition's, or the home waters'), and her id in it now (she may change). */
  sea(): SeaFight | null;
  ship(): number | null;
  /** The player's steer and throttle while they have her (null when let go). */
  helm(input: { steer: number; throttle: number } | null): void;
  /** Where the guns will throw (the ring), or null. */
  aim(at: { x: number; z: number; ok: boolean } | null): void;
  /** The canvas (the cursor's place on it). */
  canvas: HTMLCanvasElement;
  /** The builder's view kept over her (where Leave glides back to). */
  follow(x: number, z: number): void;
  /** The land's height (terrain levels) at a column. */
  ground?(x: number, z: number): number;
  /** E, or a click on its pill: the thing in reach (take a prize; relight their beacon), and its name for the hint. */
  act?(): boolean;
  inReach?(): 'prize' | 'relight' | null;
  /** The line for this moment of the expedition (sailing, the gate, the beacon), or null. */
  line?(): string | null;
  /** What happened at sea (the shell passes on the drawing's events): the helm's words. */
  listen(fn: (e: FightEvent) => void): () => void;
  touch?: boolean;
}

export interface FlagshipJob extends Job<FlagshipTarget> {
  readonly helm: HelmJob;
  /** For tests and pictures: the point under the cursor now and whether the guns bear there. */
  debug(): { aim: { x: number; z: number; ok: boolean } | null; reload: number; fired: number };
  /** Fire at a world point as a click there would (tests and the dev handle). */
  fireAt(x: number, z: number): string;
}

/** The flagship's hull as the boat's helm sees a voyage: her boat, her helm, nothing to relight. */
function voyageOf(sea: () => SeaFight | null, ship: () => number | null): Voyage {
  let helm = false;
  const still = { x: 0, z: 0, heading: 0, speed: 0, throttle: 0 };
  const v = {
    get boat() {
      const s = sea(), id = ship();
      return (s && id !== null ? s.get(id)?.boat : null) ?? still;
    },
    repaired: true,
    get helm() {
      return helm;
    },
    berth: { x: 0, z: 0, heading: 0, how: 'berth' as const },
    held: 0,
    rough: 0,
    reached: null,
    relighting: null,
    mooring: null,
    launching: false,
    steer: 0,
    throttle: 0,
    course: null,
    setCourse: () => undefined,
    takeHelm: (on: boolean) => void (helm = on),
    landing: () => null,
    relight: () => 'far' as const,
    offersRelight: () => false,
    isLit: () => false,
    world: () => undefined,
    on: () => () => undefined,
    step: () => undefined,
    snapshot: () => ({ x: 0, z: 0, heading: 0 }),
    solid: () => false,
  };
  return v as unknown as Voyage;
}

export function flagshipJob(): FlagshipJob {
  const helm = helmJob();
  let ctx: JobContext | null = null;
  let target: FlagshipTarget | null = null;
  let voyage: Voyage | null = null;
  let eye: EyePose | null = null;
  let cursor: { x: number; y: number } | null = null;
  let aim: { x: number; z: number; ok: boolean } | null = null;
  let why: string = '';
  let off: (() => void) | null = null;
  let mark: HTMLDivElement | null = null;
  let arc: SVGCircleElement | null = null;
  let helmHint: string | null = null;
  let shown = '';
  const onMove = (e: PointerEvent): void => {
    const r = target?.canvas.getBoundingClientRect();
    if (!r) return;
    cursor = { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /** The water (or ground) under a point of the canvas, through the helm's eye. */
  const under = (x: number, y: number): { x: number; z: number } | null => {
    if (!eye || !target) return null;
    const c = target.canvas;
    const ray = eyeRay(eye, x, y, c.clientWidth, c.clientHeight);
    const o = ray.origin, d = ray.dir;
    if (d[1] > -1e-4) return null;
    // Down to the water's level, then along the ray to the first ground above it (a shore: the gate, the palisade).
    let k = (0.5 * CELL_H - o[1]) / d[1];
    const g = target.ground;
    if (g) {
      for (let s = 0; s < k; s += 0.5) {
        const px = o[0] + d[0] * s, pz = o[2] + d[2] * s, py = o[1] + d[1] * s;
        if (g(Math.floor(px), Math.floor(pz)) * CELL_H >= py) {
          k = s;
          break;
        }
      }
    }
    return { x: o[0] + d[0] * k, z: o[2] + d[2] * k };
  };

  const fire = (x: number, z: number): string => {
    const sea = target?.sea(), id = target?.ship();
    if (!sea || id === null || id === undefined) return 'no-guns';
    const r = sea.fire(id, x, z, true);
    const at = r === 'fired' ? sea.get(id)?.boat : null;
    if (at && ctx) gunFiredBy(ctx.empire, at.x, at.z); // (a town in reach of her broadside cools: Neighbours 02b)
    if (r === 'bears-not') say(t('Her guns do not bear there: turn her side to it'));
    else if (r === 'too-far') say(t('Out of reach: sail closer'));
    return r;
  };
  let said = 0;
  const say = (line: string): void => {
    shown = line;
    said = 2.2;
  };

  const heard = (e: FightEvent): void => {
    if (!ctx) return;
    const sea = target?.sea();
    if (e.type === 'hit' && e.byPlayer) ctx.show({ title: e.sunk ? t('Sunk!') : t('A hit!') }, e.sunk ? 2.2 : 1.3);
    else if (e.type === 'struck' && sea?.get(e.hull)?.side === 'theirs') ctx.show({ title: t('She strikes her colours!') }, 2.4);
    else if (e.type === 'splash' && e.byPlayer && sea) {
      // A near miss: which way, from her.
      const f = target?.ship() != null ? sea.get(target.ship()!) : null;
      let best: { x: number; z: number } | null = null, bd = 6;
      for (const h of sea.fighting('theirs')) {
        const d = Math.hypot(h.boat.x - e.x, h.boat.z - e.z);
        if (d < bd) [bd, best] = [d, h.boat];
      }
      if (f && best) {
        const ux = best.x - f.boat.x, uz = best.z - f.boat.z, l = Math.hypot(ux, uz) || 1;
        const along = ((e.x - best.x) * ux + (e.z - best.z) * uz) / l, across = ((e.x - best.x) * -uz + (e.z - best.z) * ux) / l;
        ctx.show({ title: Math.abs(across) > Math.abs(along) ? t('Wide') : along < 0 ? t('Short') : t('Over') }, 0.9);
      }
    } else if (e.type === 'taken' && e.hull === target?.ship()) ctx.show({ title: t('They have taken her!') }, 2.4);
    else if (e.type === 'over') ctx.show({ title: e.won ? t('The sea is yours!') : t('The fleet is beaten') }, 3);
  };

  const job: FlagshipJob = {
    id: 'flagship',
    freePointer: true,
    helm,
    start(c, tg) {
      const sea = tg.sea(), id = tg.ship();
      if (!sea || id === null || !sea.get(id)) return false;
      ctx = c;
      target = tg;
      voyage = voyageOf(tg.sea, tg.ship);
      aim = null;
      why = '';
      shown = '';
      said = 0;
      // The boat's helm, over her hull: its eye goes through here (the aim needs it), its hints under ours.
      const inner: JobContext = {
        empire: c.empire,
        eye: (pose) => {
          eye = pose;
          c.eye(pose);
        },
        hint: (text) => void (helmHint = text),
        show: (w, s) => c.show(w, s),
        leave: () => c.leave(),
      };
      const ok = helm.start(inner, {
        voyage,
        aspect: () => tg.canvas.clientWidth / Math.max(1, tg.canvas.clientHeight),
        follow: (x, z) => tg.follow(x, z),
        brail: () => undefined,
        ...(tg.ground ? { ground: tg.ground } : {}),
        ...(tg.touch !== undefined ? { touch: tg.touch } : {}),
        click: (x, y) => {
          // A pill of the interface's under the point (the prize's, the relight's): clicked; else the guns.
          const r = tg.canvas.getBoundingClientRect();
          for (const el of typeof document === 'undefined' ? [] : document.elementsFromPoint(r.left + x, r.top + y)) {
            if (el.closest('.lc-job')) continue;
            const b = el.closest('button');
            if (b) {
              b.click();
              return;
            }
            if (el === tg.canvas) break;
          }
          const p = under(x, y);
          if (p) fire(p.x, p.z);
        },
        act: () => void tg.act?.(),
        inReach: () => tg.inReach?.() ?? null,
      });
      if (!ok) {
        ctx = null;
        target = null;
        return false;
      }
      off = tg.listen(heard);
      if (typeof document === 'undefined') return true;
      window.addEventListener('pointermove', onMove);
      // The mark by the cursor: a small ring that fills as the gun loads.
      mark = document.createElement('div');
      mark.className = 'lc-flag-mark';
      mark.dataset.ui = 'flagship-mark';
      mark.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="#3a2f2a" stroke-opacity=".25" stroke-width="2.2"/><circle class="lc-flag-arc" cx="12" cy="12" r="8" fill="none" stroke="#3a2f2a" stroke-width="2.2" stroke-linecap="round" transform="rotate(-90 12 12)" stroke-dasharray="50.3" stroke-dashoffset="0"/></svg>';
      mark.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:30;opacity:0;transition:opacity .2s linear;';
      arc = mark.querySelector('.lc-flag-arc');
      document.body.appendChild(mark);
      return true;
    },
    step(dt: number, input: JobInput) {
      if (!ctx || !target) return;
      const sea = target.sea(), id = target.ship();
      const h = sea && id !== null ? sea.get(id) : null;
      if (!sea || !h) {
        ctx.leave();
        return;
      }
      helm.step(dt, input);
      // Her steer and throttle, as the boat's helm set them, go to the fight.
      target.helm(voyage ? { steer: voyage.steer, throttle: voyage.throttle } : null);
      // The ring where the guns will throw, and the mark by the cursor.
      const c = cursor;
      const p = c ? under(c.x, c.y) : null;
      if (p) {
        const b = bearing({ ...h.boat, kind: h.kind }, p.x, p.z);
        aim = { x: p.x, z: p.z, ok: !('why' in b) };
        why = 'why' in b ? b.why : '';
      } else aim = null;
      target.aim(sea.begun || target.line?.() ? aim : null);
      const side = aim && !why ? (h.kind === 'cog' ? 'port' : (bearing({ ...h.boat, kind: h.kind }, aim.x, aim.z) as { board: 'port' | 'starboard' }).board) : 'port';
      const load = h.reload[side];
      const full = h.kind === 'galleon' ? 4.6 : 3.6;
      if (mark && arc && c) {
        const r = target.canvas.getBoundingClientRect();
        mark.style.transform = `translate(${Math.round(r.left + c.x + 14)}px, ${Math.round(r.top + c.y + 12)}px)`;
        mark.style.opacity = sea.begun || target.line?.() ? (aim?.ok ? '1' : '0.45') : '0';
        arc.setAttribute('stroke-dashoffset', (50.3 * Math.min(1, load / full)).toFixed(1));
      }
      // One line at the bottom: what matters now (ours, else the helm's).
      said = Math.max(0, said - dt);
      const prize = target.inReach?.() === 'prize';
      const line = said > 0 ? shown
        : prize ? t('She has struck: press E to take her as a prize')
        : target.inReach?.() === 'relight' ? t('Relight their beacon: press E')
        : target.line?.() ?? (sea.begun && !sea.result && sea.time < 16 ? t('Click the water to fire the guns that bear. Lead a moving ship.') : null);
      ctx.hint(line ?? helmHint);
    },
    end() {
      helm.end();
      target?.helm(null);
      target?.aim(null);
      off?.();
      off = null;
      if (typeof window !== 'undefined') window.removeEventListener('pointermove', onMove);
      mark?.remove();
      mark = null;
      ctx?.hint(null);
      ctx = null;
      target = null;
      eye = null;
    },
    debug() {
      const sea = target?.sea(), id = target?.ship();
      const h = sea && id != null ? sea.get(id) : null;
      return { aim, reload: h ? Math.max(h.reload.port, h.reload.starboard) : 0, fired: h ? Math.min(h.fired.port, h.fired.starboard) : 99 };
    },
    fireAt: (x, z) => fire(x, z),
  };
  return job;
}
