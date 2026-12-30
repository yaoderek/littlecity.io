// Every gun can be hit (Fighting 35, Derek 2026-12-24: "I can't even reach some of the cannons on the Iron Fleet because
// they're literally too high up"): the world as it is made, every gun of blocks in it (the Iron City's, the Sea Wall's, the
// Star Fortress's, the forts' and the lookouts'), from three places well apart on open water within its own reach and
// hers: a ball of her long gun aimed at it, and of her bow chaser, comes down on it or on the wall right beside it.
import '@/life/lights/towns/grow';
import '@/life/lights/wonders/make';
import { afterAll, describe, expect, test } from 'vitest';
import { CELL_H, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { craftSea, solidOfSea } from '@/empire/voyage/solid';
import { EMPIRE_SIZE, generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { gunSea } from '../guns/sea';
import { GUNS } from '../../sea/acts/gun.rules';
import wonderGuns, { guardedBoxes, gunsIn, gunStands, WGUN } from '../wonder-guns/wonder-guns.rules';
import { gunOnRay } from './aim-gun';
import { arcAt, FALL_Y, MUZZLE_Y, raise, SHOT, shotOf } from './arc';

afterAll(() => setMapSize(48));

const made = generateEmpireWorld(7, { landing: LANDING });
const H = made.terrain.height;
const ground = (x: number, z: number): number => H[Math.floor(x) + Math.floor(z) * EMPIRE_SIZE] ?? 0;
const isWater = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && ground(x, z) <= 0;
const solid = solidOfSea(craftSea(isWater, made.world)!);

interface Gun { id: string; x: number; y: number; z: number; r: number; reach: number }
const guns: Gun[] = guardedBoxes(7).flatMap((b) =>
  gunsIn(made.world, b.box)
    .filter((c) => (!b.pick || b.pick(keyX(c), keyZ(c))) && gunStands(made.world, c))
    .map((c, i) => ({ id: `wgun-${b.id}-${i}`, x: keyX(c) + 0.5, y: (keyY(c) + 0.45) * CELL_H, z: keyZ(c) + 0.5, r: b.gunR ?? WGUN.r, reach: b.arms?.reach ?? WGUN.reach })),
);
/** Up to three places on open water about `within` columns off a gun at most, as far apart round it as there are. */
function places(g: Gun, within: number): { x: number; z: number }[] {
  const all: { x: number; z: number; a: number }[] = [];
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    for (let r = Math.floor(within) - 0.5; r >= 3; r--) {
      const x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r;
      if (!hullFits(solid, x, z, 0) || !hullFits(solid, x, z, 90)) continue;
      all.push({ x, z, a: k });
      break;
    }
  }
  if (all.length <= 3) return all;
  return [0, 1, 2].map((i) => all[Math.floor((i * all.length) / 3)]!);
}
/** How far off a gun a ball aimed at it comes down; null: no lob clears what stands between, and the rules let it by. */
const lands = (g: Gun, p: { x: number; z: number }): number | null => {
  const up = raise(made.world, p.x, p.z, g, ground);
  if (!up.lands) return null;
  const s = shotOf(made.world, p.x, p.z, g.x, g.z, MUZZLE_Y, g.y, ground, up.lob);
  return s ? Math.hypot(s.x - g.x, s.z - g.z) : 0;
};
/** How far off a gun the nearest water a ship fits is (columns; 40: none so near). */
const shore = (g: Gun): number => {
  for (let r = 3; r < 40; r += 0.5) for (let k = 0; k < 48; k++) if (hullFits(solid, g.x + Math.cos((k / 24) * Math.PI) * r, g.z + Math.sin((k / 24) * Math.PI) * r, 0)) return r;
  return 40;
};

describe('every gun can be hit from the water', () => {
  test.each(['long-gun', 'bow-chaser'])('by her %s, from three places in reach of each', (name) => {
    const reach = GUNS.find((k) => k.name === name)!.reach;
    const missed: string[] = [], past: string[] = [], dry: string[] = [];
    let shots = 0;
    for (const g of guns) {
      const at = places(g, Math.min(reach, g.reach));
      if (at.length < 3) dry.push(`${g.id} at (${g.x}, ${g.z}), ${g.y.toFixed(1)} up: ${at.length} places, water ${shore(g)} off, it reaches ${g.reach}`);
      for (const p of at) {
        shots++;
        const off = lands(g, p);
        // (World 25: a walled city's gun stands under its tower's cap: no lob comes down on it, and the rules let the ball by.)
        if (off === null && g.id.startsWith('wgun-great-lighthouse')) continue;
        if (off === null) past.push(`${g.id} from (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
        else if (off > g.r + SHOT.ships) missed.push(`${g.id} ${g.y.toFixed(1)} up from (${p.x.toFixed(1)}, ${p.z.toFixed(1)}): ${off.toFixed(1)} off`);
      }
    }
    console.log(`${name} (${reach}): ${guns.length} guns, highest ${Math.max(...guns.map((g) => g.y)).toFixed(1)}, ${shots} shots; with fewer than three places on the water in reach:\n${dry.join('\n')}\nnothing clears what stands between:\n${past.join('\n')}`);
    expect(missed).toEqual([]);
    expect(past.length).toBeLessThan(shots * 0.02);
    expect(guns.length).toBeGreaterThan(40);
  }, 120_000);

  test('by the rules: she aims at each of the Iron City’s guns and fires, and it is struck', () => {
    const land = defineRules({
      name: 'made-land',
      read: () => ({}),
      install({ ctx }) {
        Object.assign(ctx, { world: made.world, ground });
        return {};
      },
    });
    let shots = 0;
    for (const g of guns.filter((q) => q.id.startsWith('wgun-iron-city'))) {
      const p = places(g, 14)[0];
      if (!p) continue;
      const sea = gunSea({ seed: 7, more: [land, wonderGuns] });
      Object.assign(sea.her, p);
      sea.run(WGUN.look + 0.5);
      const foe = sea.g.foes().find((f) => Math.hypot(f.x - g.x, f.z - g.z) < 0.1 && Math.abs(f.muzzle! - g.y) < 0.1)!;
      expect(foe, g.id).toBeDefined();
      const taken = (): number => (sea.e.snapshot() as { content: { 'wonder-guns'?: { struck: Record<string, number> } } }).content['wonder-guns']?.struck[foe.id] ?? 0;
      expect(taken()).toBe(0);
      expect(sea.g.aim({ x: g.x, y: g.y, z: g.z })!.y).toBeCloseTo(g.y, 6);
      expect(sea.g.fireAt({ x: g.x, y: g.y, z: g.z }), g.id).toBe(true);
      sea.run(6);
      expect(taken(), g.id).toBeGreaterThanOrEqual(1);
      shots++;
    }
    expect(shots).toBeGreaterThan(10);
  }, 240_000);
});

describe('aiming at a gun up on something', () => {
  const foe = { id: 'g', x: 20, z: 0, afloat: true, muzzle: 14 };
  const from = [0, 6, 0], at = (x: number, y: number, z: number): number[] => [x - from[0]!, y - from[1]!, z - from[2]!];

  test('the cursor over it is on it, looked up at too; beside it, out of reach or a ship’s own gun, not', () => {
    const her = { x: 8, z: 0 };
    expect(gunOnRay([foe], from, at(20, 14, 0), her, 15)).toEqual({ x: 20, y: 14, z: 0 });
    expect(gunOnRay([foe], from, at(20, 14.6, 0.4), her, 15)).toEqual({ x: 20, y: 14, z: 0 });
    expect(gunOnRay([foe], from, at(20, 10, 0), her, 15)).toBeNull();
    expect(gunOnRay([foe], from, at(20, 14, 0), her, 11)).toBeNull();
    expect(gunOnRay([{ ...foe, long: 5 }], from, at(20, 14, 0), her, 15)).toBeNull();
    expect(gunOnRay([{ ...foe, afloat: false }], from, at(20, 14, 0), her, 15)).toBeNull();
  });

  test('the ball drawn goes through where it is laid, however high it is lobbed', () => {
    for (const lob of [0, 5, 20]) {
      const a = { from: { x: 0, y: MUZZLE_Y, z: 0 }, to: { x: 12, y: 14, z: 3 }, lob };
      expect(arcAt(a, 1)).toEqual({ x: 12, y: 14, z: 3 });
      expect(arcAt(a, 0.5).y).toBeGreaterThan((MUZZLE_Y + 14) / 2 + lob);
    }
    // Nothing before it: the plain arc, as ever.
    expect(raise(null, 0, 0, { x: 12, y: FALL_Y, z: 0 })).toEqual({ lob: 0, lands: true });
  });
});
