// (World card K1) The reef: a maze of rock just over the water, 20 to 40 across, with its ways through that a boat
// fits and no other; one variant in three with a wreck at its middle; her boat stopped by its rock, gently, unhurt.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { directionOf, HULL, headingOf, hullFits, hullOf, stepBoat, type Boat, type SeaWind } from '@/empire/voyage/sailing';
import { generateEmpireWorld, LANDING, EMPIRE_SIZE } from '@/world/big/empire-world';
import { placeOf, poseOf } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import { reefLook } from './reef.look';
import { waysOf } from './reef.place';

afterAll(() => setMapSize(48));

const VARIANTS = [0, 1, 2];

/** A variant's solid columns on its own map: its land, and its pieces standing in the water (the wreck). */
function solidOf(variant: number) {
  const p = placeOf('reef', variant)!;
  const A = p.across;
  const mask = new Uint8Array(A * A);
  for (let i = 0; i < mask.length; i++) mask[i] = p.height[i]! > 0 ? 1 : 0;
  for (const [c] of p.blocks) if (keyY(c) === 0) mask[keyX(c) + keyZ(c) * A] = 1;
  // Off the map is open sea.
  const solid = (x: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return cx >= 0 && cz >= 0 && cx < A && cz < A && mask[cx + cz * A] === 1;
  };
  return { p, A, mask, solid };
}

/** Does a hull of `long` × `beam` at a pose touch anything solid (its outline and middle line, every quarter column)? */
function fits(solid: (x: number, z: number) => boolean, x: number, z: number, heading: number, long: number, beam: number): boolean {
  const [dx, dz] = directionOf(heading);
  for (let u = -long / 2; u <= long / 2 + 1e-6; u += 0.25) {
    for (const v of [-beam / 2, 0, beam / 2]) if (solid(x + dx * u - dz * v, z + dz * u + dx * v)) return false;
  }
  return true;
}

describe('the reef', () => {
  test.each(VARIANTS)('variant %i: 20 to 40 across, rock at the lowest land there is, all rock (its heads and its look are drawn: reef.look.ts)', (v) => {
    const { p, A } = solidOf(v);
    expect(A).toBeGreaterThanOrEqual(20);
    expect(A).toBeLessThanOrEqual(40);
    let land = 0;
    for (let i = 0; i < A * A; i++) {
      const h = p.height[i]!;
      if (!h) continue;
      land++;
      expect(h).toBe(1);
      expect(p.material[i]).toBe(MAT.rock);
    }
    // A maze, not an island: a good part of it rock, a good part water.
    expect(land / (A * A)).toBeGreaterThan(0.25);
    expect(land / (A * A)).toBeLessThan(0.7);
  });

  test.each(VARIANTS)('variant %i: every way through takes her first boat and a cog end to end, a galleon along its reaches', (v) => {
    const { solid } = solidOf(v);
    const [cl, cb] = hullOf('cog'), [gl, gb] = hullOf('galleon');
    for (const way of waysOf(v)) {
      for (let i = 1; i < way.length; i++) {
        const [ax, az] = way[i - 1]!, [bx, bz] = way[i]!;
        const heading = headingOf(bx - ax, bz - az), len = Math.hypot(bx - ax, bz - az);
        const n = Math.ceil(len * 4);
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, at = `${v} at ${x.toFixed(1)},${z.toFixed(1)}`;
          expect(hullFits(solid, x, z, heading), `boat ${at}`).toBe(true);
          expect(fits(solid, x, z, heading, cl, cb), `cog ${at}`).toBe(true);
          // (A galleon swings wide at a bend, as a long hull does: she is held to the straight between them.)
          const fromBend = Math.min(i > 1 ? (len * k) / n : Infinity, i < way.length - 1 ? len - (len * k) / n : Infinity);
          if (fromBend > gl / 2) expect(fits(solid, x, z, heading, gl, gb), `galleon ${at}`).toBe(true);
        }
      }
    }
  });

  test.each(VARIANTS)('variant %i: no other way into its heart', (v) => {
    const { A, mask } = solidOf(v);
    const ways = waysOf(v);
    const near = (x: number, z: number): boolean =>
      ways.some((w) => w.some((_, i) => i > 0 && segDist(x + 0.5, z + 0.5, w[i - 1]!, w[i]!) < 4.5));
    // Water a hull fits (three columns wide each way) and not on a way: flooded in from the map's rim.
    const open = (x: number, z: number): boolean => {
      if (near(x, z)) return false;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const a = x + dx, b = z + dz;
        if (a >= 0 && b >= 0 && a < A && b < A && mask[a + b * A]) return false;
      }
      return true;
    };
    const seen = new Uint8Array(A * A), q: number[] = [];
    for (let i = 0; i < A; i++) {
      for (const [x, z] of [[i, 0], [i, A - 1], [0, i], [A - 1, i]] as const) {
        if (!open(x, z) || seen[x + z * A]) continue;
        seen[x + z * A] = 1;
        q.push(x + z * A);
      }
    }
    while (q.length) {
      const c = q.pop()!, x = c % A, z = (c - x) / A;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const a = x + dx, b = z + dz;
        if (a < 0 || b < 0 || a >= A || b >= A || seen[a + b * A] || !open(a, b)) continue;
        seen[a + b * A] = 1;
        q.push(a + b * A);
      }
    }
    const mid = A / 2;
    for (let z = 0; z < A; z++) for (let x = 0; x < A; x++) if (seen[x + z * A]) expect(Math.hypot(x + 0.5 - mid, z + 0.5 - mid), `${v} reached ${x},${z}`).toBeGreaterThan(A * 0.28);
  });

  test('one variant in three holds a wreck at its middle, of few pieces', () => {
    const counts = VARIANTS.map((v) => placeOf('reef', v)!.blocks.length);
    expect(counts.filter((n) => n > 0).length).toBe(1);
    const { p, A } = solidOf(2);
    expect(p.blocks.length).toBeGreaterThan(8);
    expect(p.blocks.length).toBeLessThan(150);
    for (const [c, b] of p.blocks) {
      expect(['dock']).toContain(b.kind);
      expect(Math.hypot(keyX(c) + 0.5 - A / 2, keyZ(c) + 0.5 - A / 2)).toBeLessThan(8);
    }
  });

  test.each(VARIANTS)('variant %i: her boat sailed at its rock stops short of it, unhurt, and backs off', (v) => {
    const { A, mask, solid } = solidOf(v);
    // The row with the longest run of rock in from its west side, off every way.
    const ways = waysOf(v);
    let best = { z: -1, x: 0, run: 0 };
    for (let z = 2; z < A - 2; z++) {
      if (ways.some((w) => w.some((_, i) => i > 0 && segDist(A / 4, z + 0.5, w[i - 1]!, w[i]!) < 6))) continue;
      const x = [...Array(A).keys()].find((c) => mask[c + z * A] && mask[c + (z - 1) * A] && mask[c + (z + 1) * A]);
      if (x === undefined) continue;
      let run = 0;
      while (x + run < A && mask[x + run + z * A]) run++;
      if (run > best.run) best = { z, x, run };
    }
    expect(best.run).toBeGreaterThanOrEqual(3);
    const boat: Boat = { x: -8, z: best.z + 0.5, heading: headingOf(1, 0), speed: 0, throttle: 1 };
    const wind: SeaWind = { dirX: 1, dirZ: 0, strength: 0.6 };
    // She comes on under way, is checked by the rock (never in it, not one tick), and is left free to slide off along
    // its face or back away: no harm is done (stepBoat has none to do).
    let fastest = 0, checked = false;
    for (let t = 0; t < 20 * 20; t++) {
      stepBoat(boat, 0, wind, solid, 1 / 20);
      fastest = Math.max(fastest, boat.speed);
      expect(hullFits(solid, boat.x, boat.z, boat.heading), `${v} tick ${t}`).toBe(true);
      if (best.x - boat.x < HULL[0] / 2 + 1 && boat.speed < fastest * 0.7) checked = true;
    }
    expect(fastest).toBeGreaterThan(1);
    expect(checked).toBe(true);
  });

  test.each([1, 7])('seed %i: the Greenwood’s reef, as laid on the chart, still lets her boat through', (seed) => {
    const { plan, terrain, world } = generateEmpireWorld(seed, { landing: LANDING });
    const p = plan.places!.find((q) => q.kind === 'reef' && q.region === 'greenwood')!;
    const rp = REGIONS.find((r) => r.id === 'greenwood')!.places.find((q) => q.id === p.id)!;
    const A = placeOf('reef', p.variant)!.across;
    const { turn, mirror } = poseOf(rp, seed);
    // A point of its own map on the chart (turnXZ's, for points rather than columns).
    const on = (x: number, z: number): [number, number] => {
      let a = mirror ? A - x : x, b = z;
      for (let q = 0; q < turn; q++) [a, b] = [A - b, a];
      return [a + p.box[0], b + p.box[1]];
    };
    const atSea = new Set<number>();
    for (const c of p.cells) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    const solid = (x: number, z: number): boolean => {
      const i = Math.floor(x) + Math.floor(z) * EMPIRE_SIZE;
      return terrain.height[i]! > 0 || atSea.has(i);
    };
    expect(world.blocks.size).toBeGreaterThan(0);
    for (const way of waysOf(p.variant)) {
      for (let i = 1; i < way.length; i++) {
        const [ax, az] = on(...way[i - 1]!), [bx, bz] = on(...way[i]!);
        const heading = headingOf(bx - ax, bz - az), n = Math.ceil(Math.hypot(bx - ax, bz - az) * 4);
        for (let k = 0; k <= n; k++) {
          const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
          expect(hullFits(solid, x, z, heading), `${seed} at ${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
        }
      }
    }
  }, 60_000);

  test.each(VARIANTS)('variant %i: its look stands on its rock, never out over the water she sails, and is not heavy', (v) => {
    const { A, mask } = solidOf(v);
    const land = (x: number, z: number): number => (x >= 0 && z >= 0 && x < A && z < A ? mask[x + z * A]! : 0);
    const m = reefLook(land, [0, 0, A, A], 99);
    const n = m.position.length / 3;
    expect(n).toBeGreaterThan(1000);
    expect(n).toBeLessThan(200_000);
    // Anything standing up off the awash top (a head, a gull) is within half a column of rock.
    const near = (x: number, z: number): boolean => {
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz;
        if (!land(cx, cz)) continue;
        if (Math.hypot(Math.max(cx - x, 0, x - cx - 1), Math.max(cz - z, 0, z - cz - 1)) <= 0.5) return true;
      }
      return false;
    };
    for (let i = 0; i < n; i++) {
      const x = m.position[i * 3]!, y = m.position[i * 3 + 1]!, z = m.position[i * 3 + 2]!;
      if (y > 0.86) expect(near(x, z), `${v}: ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`).toBe(true);
    }
  });

  test.skip('dump', () => {
    for (const v of VARIANTS) {
      const { p, A } = solidOf(v);
      const rows: string[] = [];
      for (let z = 0; z < A; z++) {
        let r = '';
        for (let x = 0; x < A; x++) {
          const i = x + z * A, h = p.height[i]!;
          const blk = p.blocks.some(([c]) => keyX(c) === x && keyZ(c) === z);
          r += blk ? 'W' : !h ? '.' : h === 2 ? '#' : p.material[i] === MAT.sand ? 's' : 'o';
        }
        rows.push(r);
      }
      console.log(`variant ${v} (${A}), galleon ${hullOf('galleon')}, cog ${hullOf('cog')}\n${rows.join('\n')}`);
    }
  });
});

function segDist(x: number, z: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]): number {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}
