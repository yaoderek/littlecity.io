// The callers under her guns, as they are seen (./callers.rules.ts): each frame the harbour's ships, the tall ships passing
// and the barges are told to the rules, and what a hit does is given back to the harbour as any blast's is
// (src/life/mischief/shipwreck.system.ts): half her hits and a mast goes over the side, the last and she sinks. Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { shootShip } from '@/life/mischief/shipwreck.system';
import { Barge } from '@/life/ships/barge';
import { harbourOf } from '@/life/ships/visit';
import callers, { type Caller } from './callers.rules';

/** Hits that sink a barge, a cog or a galley, a tall ship. */
const HITS = { barge: 2, small: 4, tall: 6 } as const;
/** A tall ship passing: her hull (src/life/ships/visit.ts `strike`). */
const PASSER = { stern: -2.85, bow: 3.55, halfBeam: 0.75 } as const;

interface State {
  stage: LifeStage;
  /** What each is called, by the thing she is drawn with (another on her next visit). */
  names: WeakMap<object, string>;
  n: number;
  /** Hits already answered. */
  answered: Map<string, number>;
}

export default defineSystem<State>({
  id: 'lights.fighting.callers',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, names: new WeakMap(), n: 0, answered: new Map() }),
  update(st) {
    const e = empireOf(st.stage), r = e ? contentOf(e, callers) : null, h = harbourOf(st.stage);
    if (!r || !h) return;
    const list: Caller[] = [], at = new Map<string, [number, number]>();
    const add = (thing: object, x: number, z: number, yaw: number, hull: { stern: number; bow: number; halfBeam: number }, hits: number): void => {
      let id = st.names.get(thing);
      if (!id) st.names.set(thing, (id = `caller-${++st.n}`));
      const mid = (hull.stern + hull.bow) / 2;
      at.set(id, [x, z]);
      list.push({ id, x: x + Math.sin(yaw) * mid, z: z + Math.cos(yaw) * mid, heading: (((yaw * 180) / Math.PI + 180) % 360 + 360) % 360, long: hull.bow - hull.stern, beam: 2 * hull.halfBeam, hits });
    };
    for (const s of h.ships) if (s.body && s.phase !== 'idle' && s.phase !== 'sinking') add(s.body, s.pose.x, s.pose.z, s.pose.yaw, s.hull, s.kind === 'galleon' || s.kind === 'freighter' ? HITS.tall : HITS.small);
    for (const p of h.passers) if (p.body && p.phase === 'crossing') add(p.body, p.m[12]!, p.m[14]!, Math.atan2(p.to[0] - p.from[0], p.to[1] - p.from[1]), PASSER, HITS.tall);
    for (const b of h.barges) if (!b.gone && b.hurt < 3) add(b, b.x, b.z, b.yaw, Barge.hull, HITS.barge);
    for (const c of list) {
      const n = r.struck(c.id), had = st.answered.get(c.id) ?? 0;
      if (n <= had) continue;
      st.answered.set(c.id, n);
      const [x, z] = at.get(c.id)!;
      if (n >= c.hits) shootShip(st.stage, x, z, 3);
      else if (n >= c.hits / 2 && had < c.hits / 2) shootShip(st.stage, x, z, 2);
    }
    for (const id of st.answered.keys()) if (!at.has(id)) st.answered.delete(id);
    r.tell(list.filter((c) => (st.answered.get(c.id) ?? 0) < c.hits));
  },
});
