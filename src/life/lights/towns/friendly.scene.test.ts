// (Neighbours 04) The friendly town's scene `ready=friendly` (./friendly.scene.ts), opened as the shell opens it:
// chapter 4, the first town friendly, her trader on her way in, and room off the player's shore for two of her
// fishing boats beside her way in.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { hullGap, hullOf } from '@/empire/voyage/sailing';
import { traderWay } from '@/world/big/towns';
import { pierOfHead } from '../ships/harbour';
import { landingFor } from './landing';
import { loadContentRules } from '@/empire/lights/shared/content';
import { solidOf } from '@/empire/voyage/voyage';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { FRIENDLY_STANDING } from './friendly.scene';
import { berthRoute, FISH_APART, fishSpots, SeaRoute, traderLie } from './trader';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe.each([7])('ready=friendly, seed %i', (seed) => {
  test('the first town friendly and met; her pier life has her fishers, and two spots off the shore are free', () => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=friendly&seed=${seed}`), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolver.poll()!.dressing);
    run.frame(0.25);
    const e = run.empire;
    const first = boot.plan.towns[0]!;
    expect(e.chapter).toBe(4);
    const her = e.towns().find((t) => t.id === first.id)!;
    expect(her.met).toBe(true);
    expect(her.standing).toBe(FRIENDLY_STANDING);
    expect(her.stance).toBe('friendly');
    expect(neighboursOf(e).kindOf(first.id)!.pier[her.stance].fishers).toBe(true);
    // Two spots for her boats beside the end of her way in, clear of land, the pier, the first boat and her.
    const size = boot.plan.size, h = boot.terrain.height, w = boot.world;
    const atSea = new Set<number>();
    for (const c of w.blocks.keys()) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * size);
    const docks = new Set<number>();
    for (const [c, b] of w.blocks) if (b.kind === 'dock' && keyY(c) === 0) docks.add(keyX(c) + keyZ(c) * size);
    const end = landingFor(boot.plan, h, atSea, (x, z) => run.landClear(x, z), docks)!;
    const pier = pierOfHead(end.shore, (x, z) => w.blocks.get(key(x, 0, z))?.kind === 'dock', (x, z) => h[x + z * size]! > 0)!;
    const fb = e.pierBerth()!;
    const [fl, fbm] = hullOf('first');
    const boat = { x: fb.x, z: fb.z, heading: fb.heading, long: fl, beam: fbm };
    const { solid } = solidOf(size, h, atSea);
    const lie = traderLie(pier, solid, [boat])!;
    const way = traderWay(h, size, atSea, first.berth.x + first.berth.z * size, end.open)!;
    const route = berthRoute(SeaRoute.fromColumns(way, size), pier, lie);
    const spots = fishSpots(route, solid, [boat]);
    expect(spots).toHaveLength(2);
    expect(Math.hypot(spots[0]!.x - spots[1]!.x, spots[0]!.z - spots[1]!.z)).toBeGreaterThanOrEqual(FISH_APART);
    // Neither under her at her berth, nor by the first boat.
    const [cl, cb] = hullOf('cog');
    const herBox = { x: lie.x, z: lie.z, heading: (lie.yaw * 180) / Math.PI, long: cl, beam: cb };
    for (const p of spots) {
      const box = { x: p.x, z: p.z, heading: p.heading, long: 2, beam: 1 };
      expect(hullGap(box, herBox)).toBeGreaterThanOrEqual(1.5);
      expect(hullGap(box, boat)).toBeGreaterThanOrEqual(1.5);
    }
  });
});
