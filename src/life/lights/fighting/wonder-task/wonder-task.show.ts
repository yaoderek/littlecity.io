// What to do at a wonder, and where, as she sees it (Wonders 02), from ./wonder-task.rules.ts. Owner: Wonders.
//
//   the row    the Missions' first while she is in its waters, before all else: "Destroy its 7 guns", "Light The World Tree", or what she
//              lacks; under it what its light gives (its power, `rewardOf`), and how
//   the marks  one small gold arrow over each thing still to be shot, or over its light when that is what is left: all the
//              time she is in its waters at the helm, near or far, and through what stands before it; it lifts away as
//              its target falls. Not over the map, a film, a look round
//
// The Iron City's row is its own (../iron-city); its targets wear the same mark. Nothing here is saved.

import type { EyePose } from '@/render/api';
import { powerOfLight } from '@/empire/lights/lighthouses/powers';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { lighthouseName } from '@/life/lights/lighthouses/chain';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import { powerSvg } from '@/life/lights/lighthouses/powers.art';
import powerLines from '@/life/lights/lighthouses/powers.lines';
import { lampOf } from '@/life/lights/lighthouses/towers.show';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { seaOf } from '@/life/lights/sea/show';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { appView, mapK } from '@/life/lights/view';
import { seaLayer } from '@/life/page';
import { slotOf } from '@/world/big/chart';
import ironCity from '../iron-city/iron-city.rules';
import { lookingFrom } from '../sight';
import type { Mark } from '../wonder-fights/fights';
import gunLines from '../wonder-guns/wonder-guns.lines';
import lines from './wonder-task.lines';
import wonderTask, { TASK, type Task } from './wonder-task.rules';
import './wonder-task.css';

const ART = '<svg viewBox="-11 -16 22 18" aria-hidden="true"><path d="M0 0L-8 -9.5Q-9.4 -12.6 -6 -12.6H6Q9.4 -12.6 8 -9.5Z" fill="none" stroke="#fbf7ee" stroke-width="4.6" stroke-linejoin="round"/><path d="M0 0L-8 -9.5Q-9.4 -12.6 -6 -12.6H6Q9.4 -12.6 8 -9.5Z" fill="#f0b83c" stroke="#3a2f2a" stroke-width="1.5" stroke-linejoin="round"/></svg>';
/** World units from a target's top to its mark's tip; how long one lifts away (ms). */
const OVER = 0.5, GONE = 450;
/** A mark's whole arrow is in the view from here down (CSS px). */
const TOP = 28;
/** So many past the top of the view are pointed up to. */
const UPS = 3;

/** What lighting this light gives, for a row (`gives`): its few words beside its small picture. */
export function rewardOf(light: string): TodoLine['gives'] {
  const p = powerOfLight(light)?.power;
  return p && { text: powerLines.line(`power.${p}`), svg: powerSvg(p, 22) };
}

const words = (e: Empire, t: Task): string => {
  const done = { n: t.n, of: t.of };
  // (Named: from its far waters it is not always in the view, and other lights are listed under it.)
  if (t.kind === 'light') return chainLines.line('chain.goal', { name: lighthouseName(e, t.light) ?? '' });
  if (t.kind === 'guns') return lines.line(t.n ? 'wonder-task.guns-left' : 'wonder-task.guns', done);
  // (Fighting 52: the last battle's count from its first.)
  if (t.kind === 'fight') return t.n || (t.of && t.slot === 'great-lighthouse') ? lines.line('wonder-task.count', { what: t.says ?? '', ...done }) : (t.says ?? '');
  return lines.line(`wonder-task.${t.kind}`, done);
};

/** The nearest of its targets to (x, z), or its own middle. */
function whereOf(t: Task, marks: readonly Mark[], b: { x: number; z: number }): { x: number; z: number } {
  const s = slotOf(t.slot)!;
  let best: { x: number; z: number } = { x: s.x, z: s.z }, bd = Infinity;
  for (const m of marks) {
    const d = Math.hypot(m.x - b.x, m.z - b.z);
    if (d < bd) [best, bd] = [m, d];
  }
  return { x: best.x, z: best.z };
}

/** What to mark now: its targets, or its lamp when only the light is left. */
function marksOf(stage: LifeStage, e: Empire, t: Task): readonly Mark[] {
  if (t.slot === TASK.own) return contentOf(e, ironCity)?.targets() ?? t.marks;
  if (t.kind !== 'light') return t.marks;
  const lamp = lampOf(stage, t.light);
  return lamp ? [{ id: `lamp-${t.light}`, x: lamp.x, y: lamp.y + 1.2, z: lamp.z }] : [];
}

function taskNow(stage: LifeStage): { e: Empire; t: Task; b: { x: number; z: number } } | null {
  const e = empireOf(stage) as unknown as Empire | null, b = lookingFrom(stage), t = e && b ? contentOf(e, wonderTask)?.at(b.x, b.z) : null;
  return e && b && t ? { e, t, b } : null;
}

function row(stage: LifeStage): TodoLine[] {
  const now = taskNow(stage);
  if (!now || now.t.slot === TASK.own) return [];
  const { e, t, b } = now;
  const n = e.lighthouses().find((l) => l.id === t.light)?.n, gives = rewardOf(t.light);
  const hint = t.kind === 'light' ? lines.line('wonder-task.light-hint') : t.kind === 'guns' ? gunLines.line('wonder-guns.hint') : t.kind === 'fight' ? t.hint : undefined;
  return [{
    id: `wonder-task-${t.slot}`, text: words(e, t), picture: t.kind === 'light' || t.kind === 'asleep' ? 'lighthouse' : 'cannon', at: whereOf(t, marksOf(stage, e, t), b), first: true, lead: true,
    instead: `next-light-${n}`, isDone: () => e.lighthouses().some((l) => l.id === t.light && l.state === 'lit'),
    ...(gives ? { gives } : {}), ...(hint ? { hint } : {}),
  }];
}

interface Drawn {
  el: HTMLElement;
  at: Mark;
  /** When it began to lift away (performance.now()); null: it stands. */
  gone: number | null;
}

interface State {
  stage: LifeStage;
  untodo: () => void;
  marks: Map<string, Drawn>;
}

function clear(st: State): void {
  for (const d of st.marks.values()) d.el.remove();
  st.marks.clear();
}

export default defineSystem<State>({
  id: 'lights.fighting.wonder-task',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, untodo: addTodos(ctx.stage, () => row(ctx.stage)), marks: new Map() }),
  update(st) {
    if (typeof document === 'undefined') return;
    const helm = seaOf(st.stage)?.voyage.helm, view = appView(), layer = seaLayer();
    const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
    if (!helm || !view?.canvas || !eye || !layer || mapK() > 0.05) return st.marks.size ? clear(st) : undefined;
    const now = taskNow(st.stage), list = now ? marksOf(st.stage, now.e, now.t) : [];
    if (!list.length && !st.marks.size) return;
    const seen = new Set<string>(), time = performance.now();
    for (const m of list) {
      seen.add(m.id);
      const d = st.marks.get(m.id);
      if (d?.el.isConnected && d.gone === null) d.at = m;
      else {
        d?.el.remove();
        const el = document.createElement('div');
        el.className = 'lc-task-mark';
        el.dataset.ui = 'wonder-mark';
        el.innerHTML = ART;
        layer.prepend(el);
        st.marks.set(m.id, { el, at: m, gone: null });
      }
    }
    // (Of those over the top of the view only the nearest few are pointed up to: fifteen of a fortress would fill its edge.)
    const b = now?.b, far = (m: Mark): number => (b ? Math.hypot(m.x - b.x, m.z - b.z) : 0);
    const near = list.map(far).sort((p, q) => p - q)[Math.min(UPS, list.length) - 1] ?? 0;
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    for (const [id, d] of st.marks) {
      if (!seen.has(id) && d.gone === null) {
        d.gone = time;
        d.el.classList.add('lc-task-mark-gone');
      }
      if (d.gone !== null && time - d.gone > GONE) {
        d.el.remove();
        st.marks.delete(id);
        continue;
      }
      const p = eyeToScreen(eye, [d.at.x, d.at.y + OVER, d.at.z], w, h), on = !!p && p[0] >= 0 && p[0] <= w && p[1] <= h;
      const up = on && p[1] < TOP, shown = on && (!up || far(d.at) <= near);
      d.el.hidden = !shown;
      if (!shown) continue;
      // (Over the top of the view, as the Colossus's ankles are from the helm: it waits at the edge, turned up.)
      d.el.classList.toggle('lc-task-mark-up', up);
      d.el.style.transform = `translate(${p[0].toFixed(1)}px, ${Math.max(p[1], TOP).toFixed(1)}px)`;
    }
  },
  dispose(st) {
    st.untodo();
    clear(st);
  },
});
