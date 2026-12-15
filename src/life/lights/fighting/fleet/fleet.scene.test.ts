// The fleet's two prepared scenes (order 06a; order 11: she at the helm, her ships in her line), opened as the shell opens them.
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
/** Where the scene puts her at the helm. */
let voyage: { x: number; z: number; heading: number } | null = null;
const open = (scene: typeof command) => {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  voyage = r.boot.state.voyage as typeof voyage;
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
  // The shell's water (the world of seed 7).
  const height = (sea ??= new Stage(7)).g.terrain.height;
  e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0);
  return e;
};

describe("fleet command's scenes", () => {
  test('fleet-command (order 11): at the helm 12 columns out, her gun fitted; three cogs in her line astern, each with a gun, one squad aboard; a hulk 15 out; two longships holding 30 out', { timeout: 120_000 }, () => {
    const e = open(command);
    const f = contentOf(e, fleet)!;
    const home = (e.snapshot() as { content: { fleet: { home: { x: number; z: number } }; gun: { fitted: boolean } } }).content;
    expect(home.gun.fitted).toBe(true);
    const pier = home.fleet.home;
    expect(voyage).toBeTruthy();
    expect(Math.hypot(voyage!.x - pier.x, voyage!.z - pier.z)).toBeGreaterThan(FLEET.castOff);
    const cogs = f.ships().filter((s) => s.kind === 'cog');
    expect(cogs).toHaveLength(3);
    for (const c of cogs) {
      expect(c.out).toBe(true);
      expect(c.guns).toBe(1);
      expect(Math.hypot(c.x - voyage!.x, c.z - voyage!.z)).toBeLessThan(12);
    }
    for (const a of cogs) for (const b of cogs) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(3 - 1e-9);
    expect(cogs.map((c) => c.squads).sort()).toEqual([0, 0, 1]);
    const hk = contentOf(e, hulk)!.at!;
    // (Order 11) 15 out and up to 12 aside, off her ships' way to the longships.
    const hd = Math.hypot(hk.x - pier.x, hk.z - pier.z);
    expect(hd).toBeGreaterThan(FLEET_SCENE.hulk - 2);
    expect(hd).toBeLessThan(Math.hypot(FLEET_SCENE.hulk, 12) + 2);
    const band = contentOf(e, longship)!.bands.fleet!;
    expect(band.ships).toHaveLength(2);
    for (const s of band.ships) expect(Math.abs(Math.hypot(s.x - pier.x, s.z - pier.z) - FLEET_SCENE.longships)).toBeLessThan(4);
  });

  test('fleet-fort (06c; order 11): she at the helm, a galleon and three cogs out in her line astern, the water before them explored, five longships just out in the mist, their home water reaching past her', { timeout: 120_000 }, () => {
    let lit: Stage | null = null;
    const e = open({ ...fort, make: (a) => ((lit = a.st), fort.make(a)) } as typeof fort);
    const clear = (x: number, z: number): boolean => lit!.field.seen(Math.floor(x), Math.floor(z));
    const f = contentOf(e, fleet)!;
    const mine = f.ships().filter((s) => s.kind !== 'first');
    expect(mine.map((s) => s.kind).sort()).toEqual(['cog', 'cog', 'cog', 'galleon']);
    expect(mine.every((s) => s.out)).toBe(true);
    expect(voyage).toBeTruthy();
    for (const s of mine) expect(Math.hypot(s.x - voyage!.x, s.z - voyage!.z)).toBeLessThan(14);
    for (const s of mine) expect(clear(s.x, s.z)).toBe(true);
    const band = contentOf(e, longship)!.bands.fort!;
    expect(band.ships).toHaveLength(5);
    for (const s of band.ships) expect(clear(s.x, s.z)).toBe(false);
    for (const s of mine) expect(Math.hypot(s.x - band.home.x, s.z - band.home.z)).toBeLessThan(band.home.r - 2);
    const mx = mine.reduce((a, s) => a + s.x, 0) / 4, mz = mine.reduce((a, s) => a + s.z, 0) / 4;
    const lx = band.ships.reduce((a, s) => a + s.x, 0) / 5, lz = band.ships.reduce((a, s) => a + s.z, 0) / 5;
    // (Order 11) Her ships lie astern of her: the band lies FORT_SCENE.fort beyond the pier's `out`, ahead of her.
    // (Fighting 12) Her line lies 6 astern, not 4, so hulls never overlap: the middle of her line is that much further back.
    expect(Math.abs(Math.hypot(lx - mx, lz - mz) - FORT_SCENE.fort)).toBeLessThan(10);
    expect(Math.hypot(lx - voyage!.x, lz - voyage!.z)).toBeLessThan(Math.hypot(lx - mx, lz - mz));
    // The water between explored (the mist lifted there).
    expect(clear((mx + lx) / 2, (mz + lz) / 2)).toBe(true);
  });
});
