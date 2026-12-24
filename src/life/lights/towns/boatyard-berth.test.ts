// (Sea 43) A visiting trader never lies in the Boatyard: its slip and the Docks joined to it are solid to her and no pier of
// hers. The Free harbour's big ships and the raiders' longships neither.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { wholeCells } from '@/core/whole';
import { loadContentRules } from '@/empire/lights/shared/content';
import { hullOf } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { raidField } from '@/life/raid/site';
import { resolveScenario, scenario } from '@/scenario';
import boatyard from '../sea/boatyard/scenes/boatyard.scene';
import { clearOfBuilt } from './landing';
import { SeaRoute } from './trader';
import { boatyardColumns, hullAtEnd, liesClear, wayIn, type Shore } from './way-in';

beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

function shoreOf(seed: number): { shore: Shore; yard: Set<number> } {
  let st!: Parameters<typeof boatyard.make>[0]['st'];
  readyScene(boatyard.from, seed, 1_760_000_000_000, [], { ...boatyard, make: (kit) => ((st = kit.st), boatyard.make(kit)) });
  const plan = st.g.plan, size = plan.size, height = st.g.terrain.height, yard = boatyardColumns(st.e.boatyards(), size);
  const atSea = new Set<number>(), docks = new Set<number>();
  for (const [c, b] of st.b.world.blocks) {
    if (keyY(c) !== 0) continue;
    const i = keyX(c) + keyZ(c) * size;
    atSea.add(i);
    if (b.kind === 'dock' && !yard.has(i) && !plan.towns!.some((t) => Math.hypot(keyX(c) - t.x, keyZ(c) - t.z) <= 14)) docks.add(i);
  }
  return { yard, shore: { plan, height, from: plan.towns![0]!.berth, atSea, docks, lit: (x, z) => st.field.clear(x, z), solid: () => solidOf(size, height, atSea).solid, others: [] } };
}

describe('a trader and the Boatyard', () => {
  test.each([7, 1, 12])('seed %i: she lies clear of the slip and its Docks, and sails in clear of them', { timeout: 60_000 }, (seed) => {
    const { shore, yard } = shoreOf(seed), size = shore.plan.size;
    expect(yard.size).toBeGreaterThan(10);
    const w = wayIn(shore)!;
    expect(w).not.toBeNull();
    expect(liesClear(w.route, shore.atSea, size)).toBe(true);
    expect(yard.has(Math.floor(w.shore.x) + Math.floor(w.shore.z) * size)).toBe(false);
    // All along her way as she sails it, laid round what is solid (./towns.system.ts).
    const [long, beam] = hullOf('cog'), laid = SeaRoute.round(w.route, shore.solid(), long, beam);
    for (let s = Math.max(0, laid.length - 60); s <= laid.length; s += 0.25) {
      const p = laid.at(s);
      expect(clearOfBuilt({ x: p.x, z: p.z, heading: ((((p.yaw * 180) / Math.PI) % 360) + 360) % 360, long, beam }, yard, size), `at ${s.toFixed(1)} of ${laid.length.toFixed(1)}`).toBe(true);
    }
  });

  test('a ship of hers where she would lie: she lies elsewhere, clear of it; no room anywhere: she stays home', { timeout: 60_000 }, () => {
    const { shore } = shoreOf(7), size = shore.plan.size;
    const there = hullAtEnd(wayIn(shore)!.route), again = wayIn({ ...shore, others: [there] })!;
    expect(liesClear(again.route, shore.atSea, size, [there])).toBe(true);
    const f = shore.plan.landing.fire;
    expect(wayIn({ ...shore, others: [{ x: f.x, z: f.z, heading: 0, long: 90, beam: 90 }] })).toBeNull();
  });
});

describe('the harbour’s big ships and the raiders', () => {
  test('no big ship berths alongside a Boatyard’s Docks; a quay of the same length gets one; its Docks are solid to a longship', () => {
    const town = (yard: boolean) => resolveScenario(scenario({
      name: 'boatyard-berth', seed: 11,
      terrain: (g) => void g.flat(1).water(4, 24, 43, 43),
      build: (b) => {
        // Its house along the shore, two deep, running to the water (+Z); its slip, and Docks joined along the shore.
        if (yard) wholeCells('boatyard', key(24, 1, 22), 2)!.forEach((c, part) => b.block('boatyard', keyX(c), keyY(c), keyZ(c), { color: part, rot: 2 }));
        for (let x = 18; x <= 27; x++) for (let z = 24; z <= 26; z++) b.block('dock', x, 0, z);
      },
    }));
    const calls = (t: ReturnType<typeof town>): string[] => t.dressing.actors.filter((a) => a.type === 'ship-call' && a.variant !== 'passing').map((a) => a.variant ?? '');
    expect(calls(town(false)).length).toBeGreaterThan(0);
    const t = town(true);
    expect(calls(t)).toEqual([]);
    expect(raidField(t.shape).at(23.5, 25.5)).toBeLessThanOrEqual(0);
  });
});
