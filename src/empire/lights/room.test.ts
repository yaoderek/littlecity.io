// Room to build at the real landing (lights/main's world: a cove lit by a fire of reach 10, each house
// lighting 5 more round it): the simulator's town fits there, built in the order the model player builds
// it, every piece on land that is clear when it is placed.

// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { writeFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { EMPIRE_SIZE, generateEmpireWorld } from '@/world/big/empire-world';
import { FIRE_REACH, maskOf, SMALL_REACH, type Light } from '../light';
import { footprint, simulate } from './sim';
import { sized } from '../../../tests/helpers/tier';

const report: string[] = [];
afterAll(() => {
  setMapSize(48);
  if (process.env.ROOM_REPORT) writeFileSync(process.env.ROOM_REPORT, report.join('\n'));
});

const n = EMPIRE_SIZE;

describe('room at the landing', () => {
  const steps = footprint();
  /** The order the model player builds its steps in. */
  const ORDER = simulate(1, 'always').order;
  test.each(sized([7], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]))('seed %i: the model town fits in the lit cove, growing by its own houses', (seed) => {
    const w = generateEmpireWorld(seed);
    const fire: Light = { id: 'fire', x: w.plan.landing.fire.x, z: w.plan.landing.fire.z, great: true, reach: FIRE_REACH };
    const land = (x: number, z: number) => x >= 0 && z >= 0 && x < n && z < n && w.terrain.height[x + z * n]! > 0;
    const fireMask = maskOf(n, [fire], new Uint8Array(n * n));
    let litLand = 0;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (land(x, z) && fireMask.clear(x, z)) litLand++;
    expect(litLand).toBeGreaterThanOrEqual(200);
    // Try every corner within the fire's light and four turns.
    const turn = (r: number, [dx, dz]: [number, number]): [number, number] => (r === 0 ? [dx, dz] : r === 1 ? [-dz, dx] : r === 2 ? [-dx, -dz] : [dz, -dx]);
    let fits = 0;
    for (let oz = fire.z - FIRE_REACH; oz <= fire.z + FIRE_REACH; oz++)
      for (let ox = fire.x - FIRE_REACH; ox <= fire.x + FIRE_REACH; ox++)
        for (let r = 0; r < 4; r++) {
          const lights: Light[] = [fire];
          let ok = true;
          for (const i of ORDER) {
            const mask = maskOf(n, lights, new Uint8Array(n * n));
            const cols = steps[i]!.cols.map((c) => turn(r, c)).map(([dx, dz]) => [ox + dx, oz + dz] as const);
            if (!cols.every(([x, z]) => land(x, z) && mask.clear(x, z))) {
              ok = false;
              break;
            }
            if (steps[i]!.house) {
              const mx = cols.reduce((a, c) => a + c[0], 0) / cols.length, mz = cols.reduce((a, c) => a + c[1], 0) / cols.length;
              lights.push({ id: `h${i}`, x: mx, z: mz, great: false, reach: SMALL_REACH });
            }
          }
          if (ok) fits++;
        }
    report.push(`seed ${seed}: ${litLand} columns of land lit, the town fits ${fits} ways`);
    expect(fits).toBeGreaterThan(0);
  }, 60_000);
});
