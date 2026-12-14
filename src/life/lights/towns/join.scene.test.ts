// The join's scene `ready=join` (./join.scene.ts) and the Mole Light's `ready=mole`
// (../lighthouses/mole/mole.scene.ts), opened as the shell opens a prepared scene.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules, contentOf } from '@/empire/lights/shared/content';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import mole, { N } from '../lighthouses/mole/mole.rules';
import { OFF } from '../lighthouses/firstlight/firstlight.scene';
import { HAIL_OFF } from './hail.scene';
import { GOLD } from './join.scene';
import relightAct from '../sea/acts/relight.act';
import type { ActWorld } from '../sea/acts/act';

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

describe.each([7, 1])('ready=mole, seed %i', (seed) => {
  test('1 to 4 lit, lying off the Mole Light with her want aboard; guarded until given; given and relit, the Mole town joins', () => {
    const { boot, e } = open('mole', seed);
    const me = contentOf(e, mole)!;
    const at = me.place!;
    expect(at.n).toBe(N);
    const v = boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(v.x - (at.x + 0.5), v.z - (at.z + 0.5))).toBeLessThanOrEqual(OFF);
    const t = me.town()!;
    const n = neighboursOf(e);
    expect(n.hailed(t.id)).toBe(true);
    expect(n.hold).toBe(n.wantOf(t.id)!.good);
    expect(n.wantOf(t.id)!.name).toBe(t.want);
    expect(e.relightBlock(at.id)).toBe('guarded');
    // Guarded, the light wears no relight word: her pier's give is the word there (else E could never give).
    const w = { empire: e, finds: [{ kind: 'beacon', id: at.id, x: at.x, z: at.z }], status: () => ({ found: true, done: false }) } as unknown as ActWorld;
    expect(relightAct.targets(w).length).toBe(0);
    expect(n.give(t.id)).toBeNull();
    expect(e.relightBlock(at.id)).toBeNull();
    expect(relightAct.targets(w).length).toBe(1);
    expect(e.relight(at.id)).not.toBeNull();
    expect(e.towns().find((q) => q.id === t.id)!.joined).toBe(true);
  });
});
