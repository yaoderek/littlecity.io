// (Neighbours 04) Her own berth at the player's pier, on the trader's scene as the shell opens it: Sea's berth rule
// gives it (`traderLie`), clear of the first boat's berth and of the pier, and her route ends there, her bow to the
// shore, never on the first boat.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { boxGap, hullBox, pierBox } from '@/empire/lights/sea/berths';
import { hullGap, hullOf } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { traderWay } from '@/world/big/towns';
import { pierOfHead } from '../ships/harbour';
import { landingFor } from './landing';
import { BERTH_ROOM, berthRoute, SeaRoute, traderLie } from './trader';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe.each([7])('her berth at the player\'s pier, ready=trader seed %i', (seed) => {
  test('alongside, clear of the pier and of the first boat\'s berth; her route ends there, bow to the shore', () => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=trader&seed=${seed}`), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolver.poll()!.dressing);
    run.frame(0.25);
    const size = boot.plan.size, h = boot.terrain.height, w = boot.world;
    const atSea = new Set<number>();
    for (const c of w.blocks.keys()) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * size);
    const docks = new Set<number>();
    for (const [c, b] of w.blocks) if (b.kind === 'dock' && keyY(c) === 0) docks.add(keyX(c) + keyZ(c) * size);
    const end = landingFor(boot.plan, h, atSea, (x, z) => run.landClear(x, z), docks)!;
    expect(end.pier).toBe(true);
    const pier = pierOfHead(end.shore, (x, z) => w.blocks.get(key(x, 0, z))?.kind === 'dock', (x, z) => h[x + z * size]! > 0)!;
    expect(pier).not.toBeNull();
    const fb = run.empire.pierBerth()!;
    const [fl, fbm] = hullOf('first');
    const first = { x: fb.x, z: fb.z, heading: fb.heading, long: fl, beam: fbm };
    const { solid } = solidOf(size, h, atSea);
    const lie = traderLie(pier, solid, [first]);
    expect(lie, JSON.stringify({ pier, fb })).not.toBeNull();
    const [cl, cb] = hullOf('cog');
    const her = { x: lie!.x, z: lie!.z, heading: ((((lie!.yaw * 180) / Math.PI + 180) % 360) + 360) % 360, long: cl, beam: cb };
    expect(hullGap(her, first)).toBeGreaterThanOrEqual(BERTH_ROOM);
    expect(boxGap(hullBox(lie!.x, lie!.z, lie!.yaw, 'trader'), pierBox(pier))).toBeGreaterThan(0);
    const town = boot.plan.towns![0]!;
    const way = traderWay(h, size, atSea, town.berth.x + town.berth.z * size, end.open)!;
    const route = berthRoute(SeaRoute.fromColumns(way, size), pier, lie!);
    const last = route.at(route.length);
    expect(Math.hypot(last.x - lie!.x, last.z - lie!.z)).toBeLessThan(1e-6);
    // Her bow to the shore, along the pier.
    expect(Math.cos(last.yaw - lie!.yaw)).toBeGreaterThan(0.999);
  });
});
