// Landfall is sound on every seed (Home 04): 500 seeds through the world's generator.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateEmpireWorld, generateLanding, LANDING, landingOnChart } from '@/world/big/empire-world';
import { layBeach } from '../beach';
import { roofSpot } from '@/ui/lights/guide/spot';
import { faults } from './sound';
import { sized } from '../../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

describe('landfall is sound on every seed (Home 04)', () => {
  // `generateLanding` is `generateEmpireWorld` left after the home landmass is shaped: the same code, a
  // thirtieth of the time. (The whole world is made for seeds 7 and 23 below, and must agree with it.)
  // (Platform 32) 500 seeds in the full run; in the gate the first 12 and the seeds the old landings got wrong.
  const SEEDS = sized([...Array.from({ length: 12 }, (_, i) => i + 1), 15, 23, 31], Array.from({ length: 500 }, (_, i) => i + 1));
  test(`${SEEDS.length} seeds on the landing a new Empire gets (3): the wreck on sand at the water clear of the stream, the six crates on its strand, the fire on level ground with room beside it, a square for the first roof`, () => {
    const bad: string[] = [];
    for (const seed of SEEDS) {
      const g = generateLanding(seed);
      const f = faults({ terrain: g.terrain, landing: g.landing, blocks: g.blocks.keys(), seed }, roofSpot);
      if (!g.landing.wreck) f.push('no strand laid');
      else if (!g.landing.wreck.tide) f.push('no crates laid on the strand');
      if (f.length) bad.push(`seed ${seed}: ${f.join('; ')}`);
    }
    expect(bad).toEqual([]);
  }, 240_000);

  test('as landings were shaped before Home 04, most seeds were not sound (the test catches them): 7, 12, 15, 23, 31', () => {
    for (const seed of [7, 12, 15, 23, 31]) {
      const g = generateLanding(seed, { landing: 1 });
      expect(faults({ terrain: g.terrain, landing: g.landing, blocks: g.blocks.keys(), seed }, roofSpot), `seed ${seed}`).not.toEqual([]);
    }
  });

  test.each(sized([7], [7, 23]))('seed %i, the whole world made: sound, and the landing the same as the landing alone', (seed) => {
    const g = generateEmpireWorld(seed, { nations: false, landing: LANDING });
    expect(faults({ terrain: g.terrain, landing: g.plan.landing, blocks: g.world.blocks.keys(), seed }, roofSpot)).toEqual([]);
    const alone = generateLanding(seed);
    // (World 15) The landing alone is said on the near sea's own map; the world's where the near sea lies on the chart.
    const on = landingOnChart(alone.landing), dx = on.fire.x - alone.landing.fire.x, dz = on.fire.z - alone.landing.fire.z;
    expect(g.plan.landing.fire).toEqual(on.fire);
    expect(g.plan.landing.cove).toEqual(on.cove);
    const a = layBeach(g.terrain, g.plan.landing, seed).wreck, b = layBeach(alone.terrain, alone.landing, seed).wreck;
    expect([a.x - dx, a.z - dz, a.yaw]).toEqual([b.x, b.z, b.yaw]);
  }, 120_000);

  // (World 12) Re-taken on the harbour home (landing 6), deliberately.
  test('seed 7 keeps its fire where every prepared scene has it', () => {
    expect(generateLanding(7).landing.fire).toEqual({ x: 93, z: 84 });
  });
});
