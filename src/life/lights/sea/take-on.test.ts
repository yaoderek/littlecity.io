// (Sea 16e) `ready=take-on`: the pier stands where the guide's run is, and E (the voyage's `comeAlongside` at the
// pier by her berth) brings her alongside within about 20 s of frames.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { loadContentRules } from '@/empire/lights/shared/content';
import { createVoyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { groundAt } from '@/life/lights/towns/hail';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import takeOn from './take-on.scene';

const NOW = 1_800_000_000_000;
const DT = 1 / 30;

describe('ready=take-on', () => {
  beforeAll(async () => void (await loadContentRules()));
  afterAll(() => (setBuildGate(null), setMapSize(48)));
  // (Seed 12 not yet: the take-on scene's light leaves only the creek lit, so its pier is still 70,64..66, up the
  // creek, where she is held up; `test.fails` until it moves. Order Sea 16e, Not done.)
  for (const seed of [7, 12])
    (seed === 12 ? test.fails : test)(`seed ${seed}: the pier stands, and E brings her alongside within 20 s`, () => {
      const { boot } = readyScene(takeOn.from, seed, NOW, [], takeOn);
      const shape = resolveShape(boot.world, boot.terrain);
      const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
      run.dressed(boot.world, shape, resolveDressing(shape));
      run.frame(0.25);
      const size = boot.plan.size;
      const atSea: number[] = [];
      let docks = 0;
      for (const [c, b] of boot.world.blocks) {
        if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * size);
        if ((b as { kind?: string }).kind === 'dock') docks++;
      }
      expect(docks).toBeGreaterThanOrEqual(3);
      const wreck = layBeach(boot.terrain, boot.plan.landing, seed).wreck;
      const v = createVoyage({ plan: boot.plan, height: boot.terrain.height, material: boot.terrain.material, atSea, field: run.field, rules: run.empire, saved: boot.state.voyage as never, wreck });
      v.step(DT, { dirX: 1, dirZ: 0, strength: 0.3 });
      const berth = (v as unknown as { berth: { x: number; z: number } }).berth;
      const stand = groundAt(boot.world, boot.terrain.height, size);
      let best: { x: number; z: number; d: number } | null = null;
      for (let dz = -3; dz <= 3; dz++)
        for (let dx = -3; dx <= 3; dx++) {
          const x = Math.floor(berth.x) + dx + 0.5, z = Math.floor(berth.z) + dz + 0.5;
          if (stand(Math.floor(x), Math.floor(z)) === null) continue;
          const d = Math.hypot(x - berth.x, z - berth.z);
          if (!best || d < best.d) best = { x, z, d };
        }
      expect(best).not.toBeNull();
      const pier = v.pierAt(best!.x, best!.z);
      expect(pier.length).toBeGreaterThan(0);
      let ok: boolean | null = null;
      v.on('alongside', (p) => (ok = p.ok));
      v.comeAlongside(pier);
      for (let t = 0; t < 20 && ok === null; t += DT) v.step(DT, { dirX: 1, dirZ: 0, strength: 0.3 });
      expect(ok).toBe(true);
    }, 120_000);
});
