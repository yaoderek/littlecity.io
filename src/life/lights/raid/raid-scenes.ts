// Where the raid scenes (raid.scene.ts, raid-big.scene.ts; Fighting 03b) put things. Owner: Fighting. Shell
// code's helper: it works on the throwaway empire's Stage (src/app/lights-ready.ts).

// eslint-disable-next-line no-restricted-imports -- a scene is shell code; the Stage is a type only
import type { Stage } from '@/app/lights-ready';
import { keyX, keyZ } from '@/core/grid';
import { planRaid } from '@/life/raid/site';
import { resolveDressing } from '@/resolve/index';
import { inPlanBox, ownShore, treasuryOf } from './raid.system';
import { walksOf } from '@/resolve/walks';

type At = { x: number; z: number };

/** Her trader's deals done when she lands, every load carried aboard (the first deal brings the first raid), and played on until it is due within a minute. */
export function dealsDone(st: Stage): void {
  // WRITTEN: gold for her deals (what the town earns while she sails in).
  st.grant({ gold: 600 });
  for (let i = 0; i < 4 * 30 && !st.e.traderHere(); i++) st.tick(0.25);
  const here = st.e.traderHere();
  here?.deals.forEach((_d, i) => {
    const r = st.e.deal(here.town, i);
    if (r.ok && r.gathering) r.gathering.stops.forEach((_c, k) => st.e.carried(r.gathering!.id, k));
  });
  // Played on, touched as a player touches, until the raid the first deal brought is due within a minute (the
  // scene then holds it for midday: raidAtMidday).
  for (let i = 0; i < 4 * 900; i++) {
    const d = st.e.raidDue;
    if (d !== null && d <= 60) break;
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
  }
  st.e.touched(st.play);
  st.look();
}

/**
 * The beach a raid on this town lands on, asked exactly as the raid asks (raid.system.ts): planned in its box about the
 * treasury, on her own shore. (Fighting 26b: the shore was looked for on the whole map, so the scene opened on another
 * island in her light, 70 columns from the raid.) Null: none.
 */
export function beachOf(st: Stage): At | null {
  const { shape } = st.look();
  const nav = walksOf(resolveDressing(shape));
  const t = treasuryOf(st.e, shape);
  const at = t === null ? null : { x: keyX(t) + 0.5, z: keyZ(t) + 0.5 };
  const landOk = ownShore((x, z) => st.field.clear(x, z));
  const site = inPlanBox(at ?? st.fire, () => {
    const ask = { kind: 'landing', reachable: true, landOk } as const;
    return planRaid(shape, nav, st.seed, { ...ask, near: at }) ?? planRaid(shape, nav, st.seed, ask);
  });
  const l = site?.landings[0];
  return l ? { x: l.x, z: l.z } : null;
}
