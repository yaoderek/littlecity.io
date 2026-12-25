// (Sea 31) Every wonder on the chart has its first sight at the helm: the look round, once, with its name.
import { describe, expect, test } from 'vitest';
import '@/life/lights/wonders/make';
import { helmJob, type HelmTarget } from '@/empire/jobs/helm';
import type { JobContext, JobInput } from '@/empire/jobs/types';
import type { Voyage } from '@/empire/voyage/voyage';
import { CHART_SIZE, SLOTS, slotBox } from '@/world/big/chart';
import { wonderLights } from '@/world/big/lighthouses';
import { wonderVersion } from '@/world/big/wonders';
import { lighthouseName, nameOf } from '../../lighthouses/chain';
import { seeWonder, sightOf, wonderInSight, wonderLightId, wondersSeen } from './first-sight';

const none: JobInput = { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 };

/** The chart's wonders as the plan has them (each built, 60 levels high), and the chain's lights for them. */
const wonders = SLOTS.map((s) => ({ id: s.id, name: s.name, x: s.x, z: s.z, box: slotBox(s), built: true, top: 60, light: { x: s.x, z: s.z } }));
const lights = wonderLights(wonders, new Uint8Array(CHART_SIZE * CHART_SIZE), CHART_SIZE, { x: 40, z: 40 });
const empire = { lighthouses: () => lights.map((l) => ({ id: l.id, n: l.n })) } as unknown as Parameters<typeof lighthouseName>[0];
const named = (id: string): string | null => lighthouseName(empire, id);

/** A helm sailing her in a straight line from (x0, z0) to (x1, z1), one column a step: the wonders whose look round began, with the names shown. */
function sail(x0: number, z0: number, x1: number, z1: number, seen: Set<string>, hold = 0): { began: string[]; shown: string[]; lasted: Record<string, number> } {
  const boat = { x: x0, z: z0, heading: 0, speed: 3, throttle: 0 };
  const voyage = { repaired: true, relighting: null, launching: false, helm: false, boat, reached: null, course: null, steer: 0, throttle: 0, craft: { kind: 'first', ship: null }, takeHelm: () => true, on: () => () => {}, isLit: () => false };
  const shown: string[] = [];
  const began: string[] = [];
  const ctx: JobContext = { empire: { jobPaid: () => ({ gold: 0, blocks: 0 }) }, eye: () => {}, hint: () => {}, show: (c) => void shown.push(c.title), leave: () => {} };
  const job = helmJob();
  const target: HelmTarget = {
    voyage: voyage as unknown as Voyage,
    aspect: () => 1.6,
    follow: () => {},
    brail: () => {},
    mouseLook: true,
    // As ./start.ts asks: the one whose look round shows now comes first too.
    wonder: (x, z) => wonderInSight(wonders, x, z, named, (id) => id !== job.showing() && seen.has(id)),
    firstVisit: (id) => (seen.has(id) ? false : (seen.add(id), true)),
  };
  job.start(ctx, target);
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0));
  let was: string | null = null;
  const lasted: Record<string, number> = {};
  for (let i = 0; i <= n + hold; i++) {
    boat.x = x0 + ((x1 - x0) * Math.min(i, n)) / n;
    boat.z = z0 + ((z1 - z0) * Math.min(i, n)) / n;
    job.step(0.05, none);
    const now = job.showing();
    if (now && now !== was) began.push(now);
    if (now) lasted[now] = (lasted[now] ?? 0) + 0.05;
    was = now;
  }
  job.end();
  return { began, shown, lasted };
}

describe('(Sea 31) every wonder\'s first sight at the helm', () => {
  test('every wonder on the chart is built (its recipe handed in), the Iron City and the Great Lighthouse among them', () => {
    expect(SLOTS.map((s) => s.id)).toEqual(expect.arrayContaining(['iron-city', 'great-lighthouse']));
    for (const s of SLOTS) expect(wonderVersion(s.id), s.id).toBeGreaterThan(0);
  });

  test('every wonder is named as its light in the chain (the Great Lighthouse as the Great one), never the chart\'s English', () => {
    expect(wonderLightId('great-lighthouse')).toBe('great');
    const names = SLOTS.map((s) => named(wonderLightId(s.id)));
    for (const [i, s] of SLOTS.entries()) {
      const light = lights.find((l) => l.id === wonderLightId(s.id));
      expect(light, s.id).toBeDefined();
      expect(names[i], s.id).toBe(nameOf(light!.n));
    }
    expect(new Set(names).size).toBe(SLOTS.length);
  });

  test('sailing in toward each wonder from the open sea, its look round begins once, on first coming within sight, with its name', () => {
    for (const s of SLOTS) {
      const [x0, , x1] = slotBox(s);
      const across = x1 - x0;
      // From the near sea's side (home is north-west), well out of sight, straight in to its edge.
      const a = Math.atan2(40 - s.z, 40 - s.x);
      const from = sightOf(across, s.id) + 30;
      const seen = new Set<string>();
      const run = sail(s.x + Math.cos(a) * from, s.z + Math.sin(a) * from, s.x + Math.cos(a) * (across / 2), s.z + Math.sin(a) * (across / 2), seen);
      // (On the way another wonder's waters may come first: its own first sight plays then.)
      const at = run.began.indexOf(s.id);
      expect(at, s.id).toBeGreaterThanOrEqual(0);
      expect(run.began.filter((id) => id === s.id), s.id).toHaveLength(1);
      expect(run.shown[at], s.id).toBe(named(wonderLightId(s.id)));
      expect(seen.has(s.id)).toBe(true);
      // Again, later: never twice.
      const again = sail(s.x + Math.cos(a) * from, s.z + Math.sin(a) * from, s.x + Math.cos(a) * (across / 2), s.z + Math.sin(a) * (across / 2), seen);
      expect(again.began.filter((id) => id === s.id), s.id).toEqual([]);
    }
  });

  test('it begins as she comes within sight, not when she arrives: the first frame in reach', () => {
    const s = SLOTS.find((v) => v.id === 'iron-city')!;
    const across = slotBox(s)[2] - slotBox(s)[0];
    const just = sightOf(across) - 0.5;
    // From the east, where no other wonder's waters are.
    expect(wonderInSight(wonders, s.x + just, s.z, named)?.id).toBe('iron-city');
    expect(wonderInSight(wonders, s.x + just + 1, s.z, named)).toBeNull();
  });

  test('a wonder whose waters reach into another\'s seen one has its first sight as she comes within sight of it', () => {
    const wall = SLOTS.find((v) => v.id === 'sea-wall')!;
    const iron = SLOTS.find((v) => v.id === 'iron-city')!;
    // Between them, nearer the Sea Wall, in both their waters.
    const x = iron.x - sightOf(slotBox(iron)[2] - slotBox(iron)[0]) + 2, z = iron.z;
    expect(Math.hypot(wall.x - x, wall.z - z)).toBeLessThan(Math.hypot(iron.x - x, iron.z - z));
    expect(wonderInSight(wonders, x, z, named)?.id).toBe('sea-wall');
    expect(wonderInSight(wonders, x, z, named, (id) => id === 'sea-wall')?.id).toBe('iron-city');
    expect(wonderInSight(wonders, x, z, named, () => true)?.id).toBe('sea-wall');
    // Sailing east from the Sea Wall's waters (seen) into the Iron City's: its look round begins there.
    const seen = new Set(['sea-wall']);
    const run = sail(wall.x + 40, wall.z, x + 4, z, seen, 400);
    expect(run.began).toEqual(['iron-city']);
    // And it plays out (the nearer Sea Wall, seen before, never cuts it short).
    expect(run.lasted['iron-city']).toBeGreaterThan(8);
  });

  test('a missing or broken list of wonders seen never throws', () => {
    expect(wondersSeen(undefined)).toEqual([]);
    expect(wondersSeen('x')).toEqual([]);
    expect(wondersSeen(['babel', 3, null])).toEqual(['babel']);
  });

  test('as its look round begins she has seen the whole of it: every column of its footprint explored', () => {
    const iron = wonders.find((w) => w.id === 'iron-city')!;
    const seen = new Set<string>();
    const field = {
      look(x: number, z: number, r = 0) {
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dz * dz <= r * r) seen.add(`${x + dx},${z + dz}`);
        return true;
      },
    };
    const looks = seeWonder(field, iron);
    expect(looks).toBeLessThan(400);
    const [x0, z0, x1, z1] = iron.box;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) expect(seen.has(`${x},${z}`), `${x},${z}`).toBe(true);
  });
});
