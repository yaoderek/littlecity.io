// Where the raid scenes (raid.scene.ts, raid-big.scene.ts; Fighting 03b) put things. Owner: Fighting. Shell
// code's helper: it works on the throwaway empire's Stage (src/app/lights-ready.ts).

// eslint-disable-next-line no-restricted-imports -- a scene is shell code; the Stage is a type only
import type { Stage } from '@/app/lights-ready';
import { keyX, keyZ } from '@/core/grid';
import { landingsOf, raidField } from '@/life/raid/site';
import { resolveDressing } from '@/resolve/index';
import { treasuryOf } from './raid.system';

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
 * The beach a raid on this town lands on: of her own shore's landings (within three columns of land her light
 * clears), the one nearest the treasury, as the raid's summon asks (raid.system.ts). Null: none.
 */
export function beachOf(st: Stage): At | null {
  const { shape } = st.look();
  const nav = resolveDressing(shape).nav;
  const own = (x: number, z: number): boolean => {
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (st.field.clear(Math.floor(x) + dx, Math.floor(z) + dz)) return true;
    return false;
  };
  const t = treasuryOf(st.e, shape);
  const to = t === null ? { x: st.fire.x + 0.5, z: st.fire.z + 0.5 } : { x: keyX(t) + 0.5, z: keyZ(t) + 0.5 };
  let best: { at: At; d: number } | null = null;
  for (const l of landingsOf(shape, nav, raidField(shape), true, own)) {
    const d = Math.hypot(l.x - to.x, l.z - to.z) + (l.sand ? 0 : 6);
    if (!best || d < best.d) best = { at: { x: l.x, z: l.z }, d };
  }
  return best?.at ?? null;
}
