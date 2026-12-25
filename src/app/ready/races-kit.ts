// What the races' prepared scenes share (Sea 44): a boat of hers (a sloop, or one with guns) by the racers' dock, the mist off the Stacks and the water lit.
import type { SceneKit } from './scene';
import { helmAt, layBoatyard, writtenBoats } from './boatyard-kit';
import type { Course } from '@/life/lights/sea/race/courses';
import { COURSES } from '@/life/lights/sea/race/courses';
import { DOCK } from '@/life/lights/sea/race/dock';
import { beginHere } from '@/life/lights/sea/race/race';

export function atRaces(kit: SceneKit, at: { x: number; z: number; heading: number }, kind: 'sloop' | 'steamer' = 'sloop'): SceneKit['look'] | { x: number; z: number; zoom: number; on: 'boat' } {
  const { st, state, look } = kit;
  if (!layBoatyard(st, st.fire.x, st.fire.z, 1)) return look;
  const [id] = writtenBoats(st, [kind]);
  if (id === undefined) return look;
  st.field.look(DOCK.x, DOCK.z, 70);
  for (const c of COURSES) for (let i = 0; i < c.line.length; i += 6) st.field.look(Math.floor(c.line[i]!.x), Math.floor(c.line[i]!.z), 26);
  helmAt(kit, id, at);
  // (No wonder near takes the helm's eye for its first look round.)
  state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  st.look();
  return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
}

/** Takes the helm and, once it is hers, sets the race off. */
export function setOff(lc: { sea?: { takeHelm(): unknown } | null }, id: Course['id']): void {
  lc.sea?.takeHelm();
  const go = (n: number): void => {
    if (!beginHere(id) && n > 0) setTimeout(() => go(n - 1), 250);
  };
  setTimeout(() => go(80), 900);
}
