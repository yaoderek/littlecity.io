// No seed throws (Platform 06): seeds 1 to 500 on landings 1 and 3, cut into files of 10 so that each
// finishes in about two minutes. On landing 1 every world that was made before is made exactly as it was
// (its beacon, land and pieces, by the fingerprints taken before the change), and a seed that threw is made.
// (Each file imports the town maker first: the world grows its towns with it.)
//
// (Platform 32) All 500 in the full run. The gate makes seeds 1 and 2 (the first file's first two), landing 1 still
// held to its fingerprints there.
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { nearAt, nearOf } from '@/world/big/chart';
import { generateEmpireWorld, type Shape } from '@/world/big/empire-world';
import before from '../fixtures/landing-1-before.json';
import { FULL } from '../../../../tests/helpers/tier';

const fnv = (a: ArrayLike<number>): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i]!, 0x01000193) >>> 0;
  return h;
};

function print(seed: number, landing: Shape): string {
  const g = generateEmpireWorld(seed, { landing });
  const b = g.plan.finds.find((f) => f.kind === 'beacon')!;
  // (World 01.) The world is the chart's now, the seeded one in its near corner: hashed is that corner, the
  // same columns as before; the sea beyond it holds no land.
  const at = nearAt(landing);
  if (nearOf(g.terrain.height, at).reduce((a, h) => a + h, 0) !== g.terrain.height.reduce((a, h) => a + h, 0)) return 'land beyond the near sea';
  return `${b.x},${b.z} ${fnv(nearOf(g.terrain.height, at))} ${fnv(nearOf(g.terrain.material, at))} ${fnv([...g.world.blocks.keys()])}`;
}

/** The test for seeds `from` to `from + 9`. */
export function noThrow(from: number): void {
  afterAll(() => setMapSize(48));
  const to = FULL ? from + 9 : from + 1;
  test.runIf(FULL || from === 1)(`seeds ${from} to ${to}: no landing throws, and landing 1 is as it was`, () => {
    const was = before as Record<string, string>;
    const bad: string[] = [];
    for (let seed = from; seed <= to; seed++) {
      for (const landing of [1, 3] as const) {
        let got: string;
        try {
          got = print(seed, landing);
        } catch (e) {
          bad.push(`seed ${seed} landing ${landing} throws: ${(e as Error).message}`);
          continue;
        }
        if (landing === 1 && was[seed] !== 'throws' && got !== was[seed]) bad.push(`seed ${seed} landing 1 moved: ${got} was ${was[seed]}`);
      }
    }
    expect(bad).toEqual([]);
  }, 600_000);
}
