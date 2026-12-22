// The lights' prepared scenes' one helper (Lighthouses 10). What is already lit is WRITTEN into the save the scene
// starts from (`relit`), as is what she knows (`seen`); then the first boat lies off light `n`, afloat, within its reach,
// her bow to it, the sea she came over explored.

// eslint-disable-next-line no-restricted-imports -- a type only, as ../fighting/fleet/scenes.ts takes the Stage
import type { SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { fitted } from '@/life/lights/sea/scenes';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Columns from the light within which the boat lies off it. */
export const OFF = 6;

export interface LieOff {
  /** The light's number she lies off. */
  n: number;
  /** Numbers already lit (WRITTEN). */
  lit?: readonly number[];
}

/** WRITTEN: these lights lit, and their light in the field, as the shell gives it back at boot. */
export function writeLit({ st }: SceneKit, numbers: readonly number[], known: readonly number[] = []): void {
  const all = st.e.lighthouses();
  const at = (list: readonly number[]) => all.filter((l) => list.includes(l.n));
  const s = st.e.snapshot() as Record<string, unknown> & { seen: string[]; relit: { id: string; x: number; z: number }[] };
  for (const l of [...at(numbers), ...at(known)]) if (!s.seen.includes(l.id)) s.seen.push(l.id);
  for (const l of at(numbers)) if (!s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
  st.e = st.fresh(s);
  for (const l of at(numbers)) {
    const light = st.e.lights().find((x) => x.id === `beacon:${l.id}`);
    if (light && !st.great.some((g) => g.id === light.id)) st.great.push(light);
  }
  st.look();
}

/** Sets the save up for lying off number `o.n` and puts the boat there; returns where the camera looks. */
export function lieOff(kit: SceneKit, o: LieOff): SceneKit['look'] {
  const { st, state, look } = kit;
  fitted(st);
  writeLit(kit, o.lit ?? [], [o.n]);
  const me = st.e.lighthouses().find((l) => l.n === o.n);
  if (!me) return look;
  // A wonder's light lies in the water at its foot: her bow to the wonder itself.
  const wonder = (st.g.plan.wonders ?? []).find((w) => me.id === `wonder-${w.id}`);
  const to = wonder ? { x: wonder.x, z: wonder.z } : { x: me.x + 0.5, z: me.z + 0.5 };
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const fire = { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  // Open water nearest it, on the side toward home first.
  const toward = Math.atan2(fire.z - me.z, fire.x - me.x);
  let best: { x: number; z: number; heading: number } | null = null;
  for (let r = wonder ? 0 : 3.5; r <= OFF - 0.5 && !best; r += 0.5)
    for (let k = 0; k <= 24 && !best; k++)
      for (const side of [1, -1]) {
        const a = toward + (side * k * Math.PI) / 24;
        const x = me.x + 0.5 + Math.cos(a) * r, z = me.z + 0.5 + Math.sin(a) * r;
        const heading = headingOf(to.x - x, to.z - z);
        const turn = [0, 30, -30, 60, -60, 90, -90, 180].find((t) => hullFits(solid, x, z, (heading + t + 360) % 360));
        if (turn === undefined) continue;
        best = { x, z, heading: (heading + turn + 360) % 360 };
        break;
      }
  if (!best) return look;
  // What she saw on her way out (her own look, as she sails), and the light itself.
  if (!wonder) {
    const steps = Math.ceil(Math.hypot(best.x - fire.x, best.z - fire.z) / 4);
    for (let i = 0; i <= steps; i++) st.field.look(Math.round(fire.x + ((best.x - fire.x) * i) / steps), Math.round(fire.z + ((best.z - fire.z) * i) / steps));
  }
  st.field.look(Math.floor(best.x), Math.floor(best.z));
  st.field.look(me.x, me.z);
  st.look();
  state.voyage = best;
  // WRITTEN: every wonder already seen whole, so no first look round takes the helm's view (../sea/first-sight).
  state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  return { x: best.x, z: best.z, zoom: 2.6, on: 'boat' };
}
