// (Fighting 26b) The raid's scenes look at the beach the raid lands on, on any world, and the raid is quick to land.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { FOUND, readyScene } from '@/app/lights-ready';
import { FIGHTING_BAG } from '@/empire/lights/fighting/raids';
import { loadContentRules } from '@/empire/lights/shared/content';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const SEED = Number(process.env.SCENE_SEED ?? 7);
for (const id of ['raid', 'raid-red'])
  test(`${id}, seed ${SEED}: the view opens by her own fire, on the beach they land on; the sails within 2 s, ashore within 20 s`, () => {
    const scene = FOUND.find((s) => s.id === id)!;
    const r = readyScene(scene.from, SEED, 1_800_000_000_000, [], scene);
    const fire = r.boot.plan.landing.fire;
    // (It opened on another island in her light, 70 columns off.)
    expect(Math.hypot(r.look!.x - fire.x, r.look!.z - fire.z)).toBeLessThan(25);
    const empire = r.boot.state.empire as { played: number; raid: { nextAt: number }; content: Record<string, { soon?: number }> };
    const sails = empire.raid.nextAt - empire.played, keel = empire.content[FIGHTING_BAG]!.soon!;
    expect(sails).toBeLessThanOrEqual(2);
    expect(sails + keel).toBeLessThanOrEqual(20);
  }, 240_000);
