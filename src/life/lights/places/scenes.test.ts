// The places' prepared scenes (World 07, ./place.scene.ts), opened as the shell opens them:
//
//   place-<kind>  her boat 20 to 36 columns off the Greenwood's place of that kind (from its edge for Greenhaven),
//                 her bow to it, the mist cleared over it;
//   greenwood     her boat just past the near sea's edge (column 256), her bow to the World Tree;
//   the places the rules see (for the map and E) are the ones the world stamped, marks and all.
//   (World 08) the Red Sails' Waters' scenes: her ship (a galleon; a cog off the raider camp) the asked distance off
//   its place, her bow to it; the region's scene at its corner nearest home; `red-sails-hers` conquered at load.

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
const KINDS = ['fishing-village', 'trading-post', 'lone-house', 'wreck', 'small-island', 'ruin', 'shrine', 'watchtower', 'reef'];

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

test('(K1) the reef’s way-through scene lays her boat inside the reef, in its way, her hull clear of its rock', async () => {
  const { hullFits } = await import('@/empire/voyage/sailing');
  const { solidOf } = await import('@/empire/voyage/voyage');
  const boot = readyBoot(new URLSearchParams('empire=new&ready=place-reef-through&seed=7'), NOW, []);
  const p = (boot.plan.places ?? []).find((q) => q.region === 'greenwood' && q.kind === 'reef')!;
  const v = boatOf(boot);
  expect(v.x).toBeGreaterThan(p.box[0]);
  expect(v.x).toBeLessThan(p.box[2]);
  expect(v.z).toBeGreaterThan(p.box[1]);
  expect(v.z).toBeLessThan(p.box[3]);
  expect(hullFits(solidOf(EMPIRE_SIZE, boot.terrain.height, []).solid, v.x, v.z, v.heading)).toBe(true);
  expect(boot.seen[p.x + p.z * EMPIRE_SIZE]).toBeGreaterThan(0);
}, 60_000);

test('the Greenwood scene starts just past the near sea, its bow to the World Tree', async () => {
  const { headingOf } = await import('@/empire/voyage/sailing');
  const boot = readyBoot(new URLSearchParams('empire=new&ready=greenwood&seed=7'), NOW, []);
  const v = boatOf(boot);
  const tree = SLOTS.find((s) => s.id === 'world-tree')!;
  // (World 15) Just over the near sea's north edge (row 256), the near sea in the chart's block (1,1).
  expect(v.x).toBeGreaterThan(256);
  expect(v.x).toBeLessThan(512);
  expect(v.z).toBeGreaterThan(220);
  expect(v.z).toBeLessThan(256);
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
  // (World 10b) A lookout's marks as the rules list them carry its recipe's heights, not its ground's (@/world/big/towers.ts
  // `towersOn`: the rules have no world; the show reads the world for where it stands): its heights are not compared.
  const strip = (l: readonly { id: string; kind?: string; box: number[]; marks: readonly { kind: string; x: number; y: number; z: number }[] }[]) =>
    l.map((p) => ({ id: p.id, box: p.box, marks: p.kind === 'lookout' ? p.marks.map((m) => ({ kind: m.kind, x: m.x, z: m.z })) : p.marks }));
  expect(strip(api.all())).toEqual(strip(boot.plan.places ?? []));
  expect(api.all().length).toBeGreaterThanOrEqual(10);
});

// (World 08) Her ship's bow, in degrees (headingOf's) off the line to the place: within this.
const BOW = 1.5;

const GUARDED: [scene: string, place: string, off: number, kind: string][] = [
  ['place-outpost', 'cinder-point', 50, 'galleon'],
  ['place-outpost-taken', 'cinder-point', 30, 'galleon'],
  ['place-watchtower-armed', 'ember-watch', 15, 'galleon'],
  ['place-raider-camp', 'scorch-bay', 45, 'cog'],
];

for (const [scene, id, off, kind] of GUARDED) {
  test(`(World 08) ${scene}: her ${kind} ${off} columns off ${id}, her bow to it`, async () => {
    await loadContentRules();
    const { headingOf } = await import('@/empire/voyage/sailing');
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=7`), NOW, []);
    const p = (boot.plan.places ?? []).find((q) => q.id === id)!;
    expect(p).toBeTruthy();
    const v = boot.state.voyage as { craft: number; ships: Record<string, { x: number; z: number; heading: number }> };
    const at = v.ships[String(v.craft)]!;
    const ships = (boot.state.empire as { ships: { id: number; kind: string }[] }).ships;
    expect(ships.find((q) => q.id === v.craft)?.kind).toBe(kind);
    const d = Math.hypot(at.x - (p.x + 0.5), at.z - (p.z + 0.5));
    expect(d).toBeGreaterThanOrEqual(off - 5);
    expect(d).toBeLessThanOrEqual(off + 9);
    // The armed tower's: inside its gun's reach.
    if (scene === 'place-watchtower-armed') expect(d).toBeLessThan(18);
    expect(offBow(at, p.x + 0.5, p.z + 0.5, headingOf)).toBeLessThan(BOW);
    expect(boot.seen[p.x + p.z * EMPIRE_SIZE]).toBeGreaterThan(0);
  }, 200_000);
}

test('(World 08) Red Harbour\'s scene lies off it, her bow to it', async () => {
  const { headingOf } = await import('@/empire/voyage/sailing');
  const harbour = readyBoot(new URLSearchParams('empire=new&ready=red-harbour&seed=7'), NOW, []);
  const p = (harbour.plan.places ?? []).find((q) => q.id === 'red-harbour')!;
  const h = boatOf(harbour);
  expect(Math.hypot(h.x - (p.x + 0.5), h.z - (p.z + 0.5))).toBeLessThanOrEqual(20 + 12 + 9);
  expect(offBow(h, p.x + 0.5, p.z + 0.5, headingOf)).toBeLessThan(0.05);
}, 200_000);

test('(World 08) the Red Sails\' Waters\' scene starts at its corner nearest home, her galleon\'s bow to the Star Fortress', async () => {
  await loadContentRules();
  const { headingOf } = await import('@/empire/voyage/sailing');
  const boot = readyBoot(new URLSearchParams('empire=new&ready=red-sails-waters&seed=7'), NOW, []);
  const v = boot.state.voyage as { craft: number; ships: Record<string, { x: number; z: number; heading: number }> };
  const at = v.ships[String(v.craft)]!;
  expect((boot.state.empire as { ships: { id: number; kind: string }[] }).ships.find((q) => q.id === v.craft)?.kind).toBe('galleon');
  expect(at.x).toBeGreaterThanOrEqual(256);
  expect(at.x).toBeLessThan(300);
  expect(at.z).toBeGreaterThanOrEqual(512);
  expect(at.z).toBeLessThan(556);
  const fort = SLOTS.find((s) => s.id === 'star-fortress')!;
  expect(offBow(at, fort.x, fort.z, headingOf)).toBeLessThan(BOW);
}, 200_000);

test('(World 08) red-sails-hers: the region is hers at load, quietly (the save\'s own)', async () => {
  await loadContentRules();
  const { runLights } = await import('@/app/lights');
  const { resolveDressing, resolveShape } = await import('@/resolve/index');
  const conquest = (await import('@/life/lights/fighting/conquest/conquest.rules')).default;
  const { regionConquest } = await import('@/life/lights/fighting/conquest/conquest.rules');
  const boot = readyBoot(new URLSearchParams('empire=new&ready=red-sails-hers&seed=7'), NOW, []);
  const shape = resolveShape(boot.world, boot.terrain);
  let clock = NOW + 300;
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  for (let i = 0; i < 12; i++) {
    clock += 250;
    run.frame(0.25);
  }
  const api = contentOf(run.empire, conquest)!;
  expect(api.isWon(regionConquest('red-sails-waters'))).toBe(true);
  expect(api.isWon(regionConquest('greenwood'))).toBe(false);
  expect(api.fresh.some((f) => f.id === regionConquest('red-sails-waters'))).toBe(false);
}, 200_000);
