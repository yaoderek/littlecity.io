// The join's scene `ready=join` (./join.scene.ts), opened as the shell opens a prepared scene.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { HAIL_OFF } from './hail.scene';
import { GOLD } from './join.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(ready: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${ready}&seed=${seed}`), NOW, []);
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  run.frame(0.25);
  return { boot, run, e: run.empire };
}

describe.each([7, 1])('ready=join, seed %i', (seed) => {
  test('chapter 4, the first town friendly and hailed, 1,000 gold, five columns off her pier; asked, she joins and her land is the player\'s', () => {
    const { boot, e } = open('join', seed);
    const town = boot.plan.towns[0]!;
    const n = neighboursOf(e);
    expect(e.chapter).toBe(4);
    // (Her steady income runs on from the scene's making: a little over.)
    expect(e.gold).toBeGreaterThanOrEqual(GOLD);
    expect(e.gold).toBeLessThan(GOLD + 200);
    expect(n.hailed(town.id)).toBe(true);
    expect(e.towns().find((t) => t.id === town.id)!.stance).toBe('friendly');
    expect(n.joinWhy(town.id)).toBeNull();
    expect(n.joinPrice(town.id)).toBe(800);
    const v = boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(v.x - (town.berth.x + 0.5), v.z - (town.berth.z + 0.5))).toBeCloseTo(HAIL_OFF, 3);
    const joins: string[] = [];
    e.on('joined', (p) => joins.push(p.town));
    const before = e.gold;
    // (Her buildings seen as the player's for the first time are discoveries: their prizes come in as she joins.)
    let prizes = 0;
    e.on('discovered', (p) => (prizes += p.gold));
    expect(e.askToJoin(town.id)).toBe(true);
    expect(joins).toEqual([town.id]);
    expect(e.gold).toBe(before - 800 + prizes);
    expect(e.towns().find((t) => t.id === town.id)!.joined).toBe(true);
  });
});
