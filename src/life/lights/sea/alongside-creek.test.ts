// Seed 12's pier lies up a narrow creek: from her berth beside it (bow the other way) and from up the creek she comes
// alongside, backing and turning where there is room (16g), not held up where she is.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { loadContentRules } from '@/empire/lights/shared/content';
import { createVoyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import takeOn from './take-on.scene';

const NOW = 1_800_000_000_000;
const DT = 1 / 30;
beforeAll(async () => void (await loadContentRules()));
afterAll(() => (setBuildGate(null), setMapSize(48)));

test('seed 12: alongside the creek pier from her berth and from up the creek', () => {
  const seed = 12;
  const { boot } = readyScene(takeOn.from, seed, NOW, [], takeOn);
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
  run.dressed(boot.world, shape, resolveDressing(shape));
  run.frame(0.25);
  const size = boot.plan.size;
  const atSea: number[] = [];
  for (const [c] of boot.world.blocks) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * size);
  const wreck = layBeach(boot.terrain, boot.plan.landing, seed).wreck;
  const mk = (saved: unknown) => createVoyage({ plan: boot.plan, height: boot.terrain.height, material: boot.terrain.material, atSea, field: run.field, rules: run.empire, saved: saved as never, wreck });
  // (Her berth by the pier, as `take-on-berth` lays her, and up the creek, as `take-on-creek` does.)
  for (const pose of [{ x: 69.225, z: 65.45, heading: 180 }, { x: 72.53, z: 68.83, heading: Math.atan2(-(69.3 - 72.53), -(65 - 68.83)) * (180 / Math.PI) }]) {
    const v = mk(pose);
    v.step(DT, { dirX: 1, dirZ: 0, strength: 0 });
    const pier = v.pierAt(70.5, 65.5);
    let ok: boolean | null = null;
    v.on('alongside', (p) => (ok = p.ok));
    expect(v.comeAlongside(pier)).toBeTruthy();
    for (let t = 0; t < 40 && ok === null; t += DT) v.step(DT, { dirX: 1, dirZ: 0, strength: 0 });
    expect(ok, `from ${pose.x},${pose.z}`).toBe(true);
  }
}, 200_000);
