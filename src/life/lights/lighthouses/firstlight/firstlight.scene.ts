// Firstlight's prepared scene: `?empire=new&ready=firstlight`. The voyage's scene (chapter 3), the first boat
// fitted out and lying off number 1 with 1,000 gold, the helm not taken, so the relight offer shows at once:
// "Relight Firstlight · 900 gold".
//
// `lieOff` is the three first lighthouses' scenes' one helper (dry-lamp and fallen-tower import it): what is
// already lit, carried up or aboard is WRITTEN into the save the scene starts from (`relit`, `chain.given`,
// `chain.aboard`, `chain.begun`), never paid for, so the scene holds whatever the prices become; a lighthouse
// lit that way has not given its gift. Then the boat lies within 6 columns of number `n`, afloat.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import type { Carried } from '@/empire/lights-api';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { fitted } from '@/life/lights/sea/scenes';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { N } from './firstlight.rules';

/** Columns from the lighthouse within which the boat lies off it. */
export const OFF = 6;

export interface LieOff {
  /** The chain's number she lies off. */
  n: number;
  /** Her gold once fitted out (WRITTEN). */
  gold: number;
  /** Numbers already lit (WRITTEN: relit, no gift). */
  lit?: readonly number[];
  /** Already carried up to number n (WRITTEN: set down, contested). */
  given?: Partial<Record<Carried, number>>;
  /** Aboard the first boat, on the way to it (WRITTEN). */
  aboard?: Partial<Record<Carried, number>>;
}

/** Sets the save up for lying off number `o.n` and puts the boat there; returns where the camera looks. */
export function lieOff({ st, state, look }: SceneKit, o: LieOff): SceneKit['look'] {
  fitted(st);
  const chain = st.e.lighthouses();
  const at = (n: number) => chain.find((l) => l.n === n) ?? null;
  const me = at(o.n);
  if (!me) return look;
  // WRITTEN: the save the scene starts from.
  const s = st.e.snapshot() as Record<string, unknown> & { gold: number; seen: string[]; relit: { id: string; x: number; z: number }[]; sea: { nextSunk?: number } };
  s.gold = o.gold;
  const lit = (o.lit ?? []).map(at).filter((l): l is NonNullable<typeof l> => !!l);
  for (const l of [...lit, me]) if (!s.seen.includes(l.id)) s.seen.push(l.id);
  for (const l of lit) if (!s.relit.some((r) => r.id === l.id)) s.relit.push({ id: l.id, x: l.x, z: l.z });
  const given = Object.fromEntries(Object.entries(o.given ?? {}).filter(([, n]) => (n ?? 0) > 0));
  const aboard = { oil: o.aboard?.oil ?? 0, blocks: o.aboard?.blocks ?? 0 };
  s.chain = {
    begun: Object.keys(given).length ? [me.id] : [],
    given: Object.keys(given).length ? { [me.id]: given } : {},
    aboard: { ...aboard, craft: 'first', since: s.sea?.nextSunk ?? 0, sunk: null },
  };
  st.e = st.fresh(s);
  // Their lights in the field, as the shell gives them back at boot (lights()).
  for (const l of lit) {
    const light = st.e.lights().find((x) => x.id === `beacon:${l.id}`);
    if (light && !st.great.some((g) => g.id === light.id)) st.great.push(light);
  }
  st.look();
  // Where she lies: open water nearest it within OFF columns, her bow to it if her hull fits so.
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const cx = me.x + 0.5, cz = me.z + 0.5;
  let best: { x: number; z: number; heading: number; d: number } | null = null;
  for (let r = 2; r <= OFF - 0.5 && !best; r += 0.5)
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const to = headingOf(cx - x, cz - z);
      for (const turn of [0, 30, -30, 60, -60, 90, -90, 180]) {
        const heading = (to + turn + 360) % 360;
        if (!hullFits(solid, x, z, heading)) continue;
        if (!best || r < best.d) best = { x, z, heading, d: r };
        break;
      }
    }
  if (!best) return look;
  // What she saw on her way out (her own look, as she sails), and the lighthouse itself.
  const fx = st.fire.x + 0.5, fz = st.fire.z + 0.5;
  const steps = Math.ceil(Math.hypot(best.x - fx, best.z - fz) / 4);
  for (let i = 0; i <= steps; i++) st.field.look(Math.round(fx + ((best.x - fx) * i) / steps), Math.round(fz + ((best.z - fz) * i) / steps));
  st.field.look(me.x, me.z);
  st.look();
  state.voyage = { x: best.x, z: best.z, heading: best.heading };
  return { x: best.x, z: best.z, zoom: 2.6, on: 'boat' };
}

export default defineScene({
  id: 'firstlight',
  name: 'Firstlight',
  sees: 'The fitted first boat lying off Firstlight (number 1) with 1,000 gold, the helm not taken: the pill "Relight Firstlight · 900 gold". Tap it: lit, and the keeper\'s store, 24 blocks, comes home.',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: N, gold: 1000 }),
});
