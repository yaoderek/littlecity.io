// Command passes (Fighting 19, Derek 2026-12-16: "If your ship gets sunk, you should transfer command to the next ship,
// and once your entire fleet is gone, then you get reverted back to your start"). The rule is the duel's
// (../duel/duel.rules.ts: her ship at the helm going down with ships of hers in the fight, the nearest takes command,
// `pass`); here the shell does it: (Home 34) after a beat on her as she goes down, she is at the helm of that ship where it lies (the voyage's
// `takeHelm(ship, at)`: the helm, the gun, the fleet that follows, her target, the chart and the cards all go by
// the craft at the helm, so they follow her there), and one line over her says so: "The Gull sinks. You take the
// Tern's helm"; the first times, plainly: "Your ship is out of the fight. You have the next one". The one she left settles and goes down where she was, as a ship of her fleet does.
//
// The view's move to the new ship is the helm camera's own (Sea 27 owns its glide); nothing here moves the camera.

import { SEA_Y } from '@/core/grid';
import type { ShipKind } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { sayKept } from '@/life/lights/sea/acts/gun.show';
import { seaOf } from '@/life/lights/sea/show';
import { nameOf } from '@/life/lights/ships/launch-plate';
import duel from '../duel/duel.rules';
import fleet from '../fleet/fleet.rules';
import lessonLines from '../fleet-lesson/fleet-lesson.lines';
import lesson from '../fleet-lesson/fleet-lesson.rules';
import lines from './command.lines';

/** Seconds the line stays; seconds the view stays on the ship going down before the helm passes (under DUEL.passWait). */
export const COMMAND = { say: 5, beat: 1.3 } as const;

interface State {
  stage: LifeStage;
  back: (() => void)[];
  /** The ship going down, and how long she has been. */
  from: string | null;
  since: number;
}

/** A craft key (`first`, `cog-3`) as the helm takes it: true her first boat, else the ship's id. */
export function helmOf(key: string): true | number {
  return key === 'first' ? true : Number(key.slice(key.lastIndexOf('-') + 1));
}

/** A ship's name by its key (null: her first boat, which has none). */
function nameOfKey(key: string): string | null {
  if (key === 'first' || key === 'dinghy') return null;
  const i = key.lastIndexOf('-');
  return nameOf(key.slice(0, i) as ShipKind, Number(key.slice(i + 1)));
}

/** The line for command passed from `from` to `to`. */
export function passLine(from: string, to: string): string {
  const a = nameOfKey(from), b = nameOfKey(to);
  if (a === null) return lines.line('command.from-first', { to: b ?? '' });
  if (b === null) return lines.line('command.to-first', { from: a });
  return lines.line('command.ships', { from: a, to: b });
}

export default defineSystem<State>({
  id: 'lights.fighting.command',
  // (Before the fleet's drawing and the duel's: the new ship is hers the frame it is told.)
  order: 40,
  create: (ctx) => ({ stage: ctx.stage, back: [], from: null, since: 0 }),
  update(st, dt) {
    const e = empireOf(st.stage);
    const d = e ? contentOf(e, duel) : null;
    const p = d?.pass;
    const v = seaOf(st.stage)?.voyage;
    if (!d || !p || !v) return void (st.from = null);
    if (st.from !== p.from) Object.assign(st, { from: p.from, since: 0 });
    st.since += dt;
    const now = v.craft.kind === 'first' || v.craft.kind === 'dinghy' ? v.craft.kind : `${v.craft.kind}-${v.craft.ship ?? 0}`;
    // She let go of the helm, or is at another already: nothing to take.
    if (!v.helm || now !== p.from) return void d.passDone();
    if (st.since < COMMAND.beat || d.goingShare(p.to) !== null) return;
    const s = e ? contentOf(e, fleet)?.ships().find((x) => x.key === p.to) : undefined;
    const at = s && Number.isFinite(s.x) && Number.isFinite(s.z) ? { x: s.x, z: s.z, heading: s.heading } : undefined;
    if (!v.takeHelm(helmOf(p.to), at)) return;
    d.passDone();
    // (Sea 56) Taken by the Harpooners: they say it (../harpooners).
    if (p.taken) return;
    const b = v.boat;
    sayKept(st.back, st.stage, { ui: 'fighting-command', text: e && contentOf(e, lesson)?.passing() ? lessonLines.line('fleet-lesson.passed') : passLine(p.from, p.to), x: b.x, y: SEA_Y + 3.4, z: b.z, life: COMMAND.say, follow: () => ({ x: v.boat.x, y: SEA_Y + 3.4, z: v.boat.z }) });
  },
  dispose(st) {
    for (const b of st.back.splice(0)) b();
  },
});
