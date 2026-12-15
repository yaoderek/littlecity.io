// (Lighthouses 08c) E lands every squad: from `red-fort-landing` (seeds 7, 1, 12, 23), one cog carrying a squad laid
// far off (FAR columns from the beach), her at her galleon's helm lying to off the beach. E (the land act's `landAt`
// at the beach) and a wait: both squads ashore, and no two of her hulls overlapping as drawn on the way. Then played
// on, nothing picked: ashore, they storm the gate by themselves and win it, losing a few men (the plain play).
import { beforeAll, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, headingOf, hullGap, type HullBox } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import gun from '../../sea/acts/gun.rules';
import fleet from '../../fighting/fleet/fleet.rules';
import ground from '../../fighting/squads/ground.rules';
import redFort, { GARRISON, MEN, NATION } from './red-fort.rules';
import landing from './red-fort-landing.scene';

const NOW = 1_700_000_000_000;
/** How far from the beach the far cog lies (columns): further than a landing's run in, within the 40 E reaches. */
const FAR = 30;

beforeAll(async () => {
  await loadContentRules();
});

for (const seed of [7, 1, 12, 23])
  test(`seed ${seed}: E lands the squads on every ship of hers, the far one closing on the beach; no two hulls overlap`, { timeout: 120_000 }, () => {
    const r = readyScene(landing.from, seed, NOW, [], landing);
    const e = createEmpire(seed, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW, foundRules());
    const height = new Stage(seed).g.terrain.height;
    const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    e.setWater(wet);
    const { plan } = r.boot;
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    e.setNations((plan.nations ?? []).map((n) => ({ id: n.id, x: n.x, z: n.z })));
    const f = contentOf(e, fleet)!, g = contentOf(e, gun)!;
    const v = r.boot.state.voyage as { craft: number; ships: Record<string, { x: number; z: number; heading: number }> };
    const her = v.ships[String(v.craft)]!;
    const craft = { kind: 'galleon' as const, ship: v.craft };
    const nation = r.boot.plan.nations!.find((n) => n.id === NATION)!;
    const beach = f.beach(nation.gate.x + 0.5, nation.gate.z + 0.5)!;
    expect(beach).not.toBeNull();
    let t = (e.snapshot() as { played?: number }).played ?? 0;
    const step = (dt: number): void => {
      t = Math.round((t + dt) * 1000) / 1000;
      g.her({ x: her.x, z: her.z, heading: her.heading, craft });
      e.tick(NOW + Math.round(t * 1000), t);
    };
    step(0.1);
    // One of her cogs with a squad aboard laid far off, on open water out from the beach, past her.
    const withSquads = f.ships().filter((s) => s.squads > 0 && !s.helm);
    expect(withSquads.length).toBeGreaterThanOrEqual(2);
    const far = withSquads[withSquads.length - 1]!;
    let ux = her.x - beach.x, uz = her.z - beach.z;
    const ul = Math.hypot(ux, uz) || 1;
    [ux, uz] = [ux / ul, uz / ul];
    let laid = false;
    for (let d = FAR; d >= 20 && !laid; d--)
      for (const side of [0, 4, -4, 8, -8]) {
        const x = Math.floor(beach.x + ux * d - uz * side) + 0.5, z = Math.floor(beach.z + uz * d + ux * side) + 0.5;
        let open = true;
        for (let dz = -2; dz <= 2 && open; dz++) for (let dx = -2; dx <= 2 && open; dx++) open = wet(Math.floor(x) + dx, Math.floor(z) + dz);
        if (!open) continue;
        laid = f.lay(far.ship as number, x, z, headingOf(beach.x - x, beach.z - z));
        break;
      }
    expect(laid).toBe(true);
    const squads = (): number => withSquads.reduce((n, s) => n + s.squads, 0);
    const want = squads();
    const t0 = t;
    // E at the beach.
    expect(f.landAt(beach.x, beach.z)).toBeGreaterThanOrEqual(withSquads.length);
    let least = Infinity, worst = '';
    const ashore = new Set<string>();
    for (let i = 0; i < 900 && ashore.size < want; i++) {
      step(0.1);
      for (const k of Object.keys(f.ashore)) ashore.add(k);
      const boxes: { id: string; b: HullBox }[] = f.ships().filter((s) => s.out || s.helm).map((s) => {
        const [long, beam] = drawnHullOf(s.kind as CraftKind);
        const p = s.helm ? her : s;
        return { id: s.key, b: { x: p.x, z: p.z, heading: p.heading, long, beam } };
      });
      for (let a = 0; a < boxes.length; a++)
        for (let b = a + 1; b < boxes.length; b++) {
          const gap = hullGap(boxes[a]!.b, boxes[b]!.b);
          if (gap < least) [least, worst] = [gap, `${boxes[a]!.id} and ${boxes[b]!.id} at ${(t - t0).toFixed(1)} s (${[boxes[a]!.b, boxes[b]!.b].map((q) => `${q.x.toFixed(1)},${q.z.toFixed(1)} h${q.heading.toFixed(0)}`).join(' / ')})`];
        }
    }
    console.log(`seed ${seed}: ${ashore.size} of ${want} squads ashore by ${(t - t0).toFixed(1)} s; least water between hulls ${least.toFixed(2)} (${worst})`);
    expect(ashore.size).toBe(want);
    expect(least, worst).toBeGreaterThan(0);
    // On, nothing picked, until the gate is won (and the Red Sails beaten: their five sunk before).
    const gr = contentOf(e, ground)!;
    const men = (): number => gr.troops().reduce((n, x) => n + x.men, 0);
    const gar = (): { men: number; beaten: boolean } => gr.garrisons().find((x) => x.id === GARRISON)!;
    expect(gar().men).toBe(MEN);
    const had = men(), t1 = t;
    while (!gar().beaten && t - t1 < 240) step(0.25);
    console.log(`seed ${seed}: the gate won ${gar().beaten} in ${(t - t1).toFixed(0)} s of landing; ${had - men()} of ${had} men lost`);
    expect(gar().beaten).toBe(true);
    expect(had - men()).toBeLessThan(had / 2);
    step(0.25);
    expect(contentOf(e, redFort)!.beaten()).toBe(true);
  });
