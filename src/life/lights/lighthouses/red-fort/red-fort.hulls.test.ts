// (Lighthouses 08b) The five longships at the Red Fort's jetty lie apart: clear water between their hulls as drawn
// (BERTH.apart at rest), their hulls and oars on open water (off the jetty's planks), at rest and once they wake and
// come out to a ship of hers. Seeds 7, 1, 12, 23, each world's own fort (the shell's `settle`).
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire } from '@/empire/lights-api';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { directionOf, hullGap } from '@/empire/voyage/sailing';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { BERTH, LONGSHIP_BEAM, LONGSHIP_LONG } from '../../fighting/foes/longship/longship.rules';
import fleet from '../../fighting/fleet/fleet.rules';
import redFort, { BAND, NATION, SHIPS } from './red-fort.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => setMapSize(48));

const box = (s: { x: number; z: number; heading: number | null }) => ({ x: s.x, z: s.z, heading: s.heading ?? 0, long: LONGSHIP_LONG, beam: LONGSHIP_BEAM });

for (const seed of [7, 1, 12, 23])
  test(`seed ${seed}: the longships lie apart at the jetty, oars clear of it, and keep clear water between them when they wake`, { timeout: 120_000 }, () => {
    const { plan, terrain } = generateEmpireWorld(seed);
    const size = Math.round(Math.sqrt(terrain.height.length));
    const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && terrain.height[x + z * size] === 0;
    const nation = plan.nations.find((n) => n.id === NATION)!;
    const planks = new Set(nation.piers.flatMap((p) => Array.from({ length: p.n }, (_, i) => `${p.x + p.dx * i},${p.z + p.dz * i}`)));
    expect(planks.size).toBeGreaterThan(0);
    const base = createEmpire(seed, null, 0).snapshot() as Record<string, unknown>;
    const ships = [{ id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }];
    const e = createEmpire(seed, { ...base, chapter: 6, gold: 5000, boatRepaired: true, ships, content: { gun: { fitted: true } } }, 1000);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses);
    e.setNations(plan.nations.map((n) => ({ id: n.id, x: n.x, z: n.z })));
    e.setWater(wet);
    contentOf(e, redFort)!.settle(nation);
    let clock = 0;
    const tick = (n: number, each?: () => void): void => {
      for (let i = 0; i < n; i++) {
        clock += 0.25;
        e.tick(1000 + clock * 1000, clock);
        each?.();
      }
    };
    tick(2);
    const band = () => e.foes().filter((x) => x.id.startsWith(`longship-${BAND}-`) && x.afloat);
    const rest = band();
    expect(rest).toHaveLength(SHIPS);
    let least = Infinity;
    for (const a of rest) for (const b of rest) if (a.id < b.id) least = Math.min(least, hullGap(box(a), box(b)));
    expect(least, `seed ${seed} at rest`).toBeGreaterThanOrEqual(BERTH.apart - 1e-6);
    // Hull and oars over open water: no land, not over the jetty's planks.
    for (const s of rest) {
      const [fx, fz] = directionOf(s.heading ?? 0);
      for (let u = -LONGSHIP_LONG / 2; u <= LONGSHIP_LONG / 2 + 1e-9; u += 0.25)
        for (let v = -(LONGSHIP_BEAM / 2 + BERTH.oars); v <= LONGSHIP_BEAM / 2 + BERTH.oars + 1e-9; v += 0.25) {
          const x = Math.floor(s.x + u * fx - v * fz), z = Math.floor(s.z + u * fz + v * fx);
          expect(wet(x, z) && !planks.has(`${x},${z}`), `${s.id} at ${u},${v}`).toBe(true);
        }
    }
    // A cog of hers laid at their mouth: they wake and come out. Never hull in hull.
    const f = contentOf(e, fleet)!;
    f.lay(1, nation.mouth.x + 0.5, nation.mouth.z + 0.5, 0);
    let woke = Infinity;
    tick(120, () => {
      const now = band();
      for (const a of now) for (const b of now) if (a.id < b.id) woke = Math.min(woke, hullGap(box(a), box(b)));
    });
    const moved = band().filter((x) => {
      const was = rest.find((y) => y.id === x.id)!;
      return Math.hypot(x.x - was.x, x.z - was.z) > 2;
    });
    expect(moved.length, `seed ${seed}: they woke`).toBeGreaterThan(0);
    expect(woke, `seed ${seed} woken`).toBeGreaterThan(0);
    console.log(`seed ${seed}: least water between longships at rest ${least.toFixed(2)}, woken ${woke.toFixed(2)}; ${moved.length} came out`);
  });
