// The places' prepared scenes (World 07, ./place.scene.ts), opened as the shell opens them:
//
//   place-<kind>  her boat 20 to 36 columns off the Greenwood's place of that kind (from its edge for Greenhaven),
//                 her bow to it, the mist cleared over it;
//   greenwood     her boat just past the near sea's edge (column 256), her bow to the World Tree;
//   the places the rules see (for the map and E) are the ones the world stamped, marks and all.

import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import { setBuildGate } from '@/world/world';
import { SLOTS } from '@/world/big/chart';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { readyBoot } from '@/app/lights-ready';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
const KINDS = ['fishing-village', 'trading-post', 'lone-house', 'wreck', 'small-island', 'ruin', 'shrine', 'watchtower'];

const boatOf = (boot: ReturnType<typeof readyBoot>) => boot.state.voyage as { x: number; z: number; heading: number };
/** The bow's bearing off `heading` to (x, z), in radians (0 dead ahead). */
const offBow = (v: { x: number; z: number; heading: number }, x: number, z: number, heading: (dx: number, dz: number) => number): number => {
  const d = Math.abs(heading(x - v.x, z - v.z) - v.heading) % (2 * Math.PI);
  return Math.min(d, 2 * Math.PI - d);
};

test('each place scene lies off its place, its bow to it, the mist cleared over it', async () => {
  const { headingOf } = await import('@/empire/voyage/sailing');
  for (const scene of [...KINDS.map((k) => `place-${k}`), 'greenhaven']) {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=7`), NOW, []);
    const which = scene === 'greenhaven' ? 'greenhaven' : scene.slice('place-'.length);
    const p = (boot.plan.places ?? []).find((q) => q.region === 'greenwood' && (q.id === which || q.kind === which))!;
    expect(p, scene).toBeTruthy();
    const v = boatOf(boot);
    const half = (p.box[2] - p.box[0]) / 2;
    const d = Math.hypot(v.x - (p.x + 0.5), v.z - (p.z + 0.5));
    expect(d, scene).toBeGreaterThanOrEqual(Math.max(20, half + 8));
    expect(d, scene).toBeLessThanOrEqual(Math.max(25, half + 12) + 9);
    expect(offBow(v, p.x + 0.5, p.z + 0.5, headingOf), scene).toBeLessThan(0.05);
    expect(boot.seen[p.x + p.z * EMPIRE_SIZE], scene).toBeGreaterThan(0);
  }
}, 200_000);

test('the Greenwood scene starts just past the near sea, its bow to the World Tree', async () => {
  const { headingOf } = await import('@/empire/voyage/sailing');
  const boot = readyBoot(new URLSearchParams('empire=new&ready=greenwood&seed=7'), NOW, []);
  const v = boatOf(boot);
  const tree = SLOTS.find((s) => s.id === 'world-tree')!;
  expect(v.x).toBeGreaterThan(256);
  expect(v.x).toBeLessThan(300);
  expect(offBow(v, tree.x, tree.z, headingOf)).toBeLessThan(0.05);
  // The way out is cleared, the World Tree's middle too.
  expect(boot.seen[tree.x + tree.z * EMPIRE_SIZE]).toBeGreaterThan(0);
});

test('the places the rules see are the ones the world stamped', async () => {
  await loadContentRules();
  const { runLights } = await import('@/app/lights');
  const { resolveDressing, resolveShape } = await import('@/resolve/index');
  const boot = readyBoot(new URLSearchParams('empire=new&ready=greenwood&seed=7'), NOW, []);
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
  run.dressed(boot.world, shape, resolveDressing(shape));
  const api = contentOf(run.empire, places)!;
  const strip = (l: readonly { id: string; box: number[]; marks: unknown[] }[]) => l.map((p) => ({ id: p.id, box: p.box, marks: p.marks }));
  expect(strip(api.all())).toEqual(strip(boot.plan.places ?? []));
  expect(api.all().length).toBeGreaterThanOrEqual(10);
});
