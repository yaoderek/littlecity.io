// Fleet command's two prepared scenes (order 06a), opened as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import hulk from '../foes/hulk/hulk.rules';
import longship from '../foes/longship/longship.rules';
import fleet, { FLEET } from './fleet.rules';
import command from './fleet-command.scene';
import fort from './fleet-fort.scene';
import { FLEET_SCENE, FORT_SCENE } from './scenes';

const NOW = 1_700_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

let sea: Stage | null = null;
const open = (scene: typeof command) => {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
  // The shell's water (the world of seed 7).
  const height = (sea ??= new Stage(7)).g.terrain.height;
  e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0);
  return e;
};

describe("fleet command's scenes", () => {
  test('fleet-command: three cogs moored 3 apart at the home pier, each with a gun, one squad aboard; a hulk 15 out; two longships holding 30 out', { timeout: 120_000 }, () => {
    const e = open(command);
    const f = contentOf(e, fleet)!;
    const home = (e.snapshot() as { content: { fleet: { home: { x: number; z: number } } } }).content.fleet.home;
    expect(home).toBeTruthy();
    const cogs = f.ships().filter((s) => s.kind === 'cog');
    expect(cogs).toHaveLength(3);
    for (const c of cogs) {
      expect(c.out).toBe(false);
      expect(c.guns).toBe(1);
      expect(Math.hypot(c.x - home.x, c.z - home.z)).toBeLessThan(FLEET.mooring);
    }
    for (const a of cogs) for (const b of cogs) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(FLEET.moor - 1e-9);
    expect(cogs.map((c) => c.squads).sort()).toEqual([0, 0, 1]);
    const hk = contentOf(e, hulk)!.at!;
    expect(Math.abs(Math.hypot(hk.x - home.x, hk.z - home.z) - FLEET_SCENE.hulk)).toBeLessThan(2);
    const band = contentOf(e, longship)!.bands.fleet!;
    expect(band.ships).toHaveLength(2);
    for (const s of band.ships) expect(Math.abs(Math.hypot(s.x - home.x, s.z - home.z) - FLEET_SCENE.longships)).toBeLessThan(4);
  });

  test('fleet-fort (06c): a galleon and three cogs out picked, the water before them explored, five longships just out in the mist, their home water reaching past her', { timeout: 120_000 }, () => {
    let lit: Stage | null = null;
    const e = open({ ...fort, make: (a) => ((lit = a.st), fort.make(a)) } as typeof fort);
    const clear = (x: number, z: number): boolean => lit!.field.seen(Math.floor(x), Math.floor(z));
    const f = contentOf(e, fleet)!;
    const mine = f.ships().filter((s) => s.kind !== 'first');
    expect(mine.map((s) => s.kind).sort()).toEqual(['cog', 'cog', 'cog', 'galleon']);
    expect(mine.every((s) => s.out && s.picked)).toBe(true);
    for (const s of mine) expect(clear(s.x, s.z)).toBe(true);
    const band = contentOf(e, longship)!.bands.fort!;
    expect(band.ships).toHaveLength(5);
    for (const s of band.ships) expect(clear(s.x, s.z)).toBe(false);
    for (const s of mine) expect(Math.hypot(s.x - band.home.x, s.z - band.home.z)).toBeLessThan(band.home.r - 2);
    const mx = mine.reduce((a, s) => a + s.x, 0) / 4, mz = mine.reduce((a, s) => a + s.z, 0) / 4;
    const lx = band.ships.reduce((a, s) => a + s.x, 0) / 5, lz = band.ships.reduce((a, s) => a + s.z, 0) / 5;
    expect(Math.abs(Math.hypot(lx - mx, lz - mz) - FORT_SCENE.fort)).toBeLessThan(4);
    // The water between explored (the mist lifted there).
    expect(clear((mx + lx) / 2, (mz + lz) / 2)).toBe(true);
  });
});
