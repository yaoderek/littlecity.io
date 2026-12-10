// The fights' prepared scenes (./battle.ts): each built headlessly, opened as the shell opens an empire (runLights
// over the boot, then the fort given to the rules and the expedition taken up as src/life/lights/battle/start.ts
// does), and checked for what its line in the list promises.

import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { solidOf } from '@/empire/voyage/voyage';
import { Expedition } from '@/life/lights/battle/expedition';
import { standInFort } from '@/life/lights/battle/fort';
import { FORT_REACH, FORTS, ASSAULT } from '@/empire/lights/tuning';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { readyBoot, SCENES } from '../lights-ready';
import { runLights, type LightsBoot } from '../lights';
import type { BattleSceneId } from './battle';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

/** Opened as the shell opens it, the stand-in fort given to the rules as the battle's start does. */
function open(boot: LightsBoot): { e: Empire; boot: LightsBoot; x: () => Expedition | null } {
  const clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  const e = run.empire;
  const fort = standInFort(boot.plan, boot.terrain.height)!;
  if (!e.nations().some((n) => n.id === 'red-sails')) e.setNations([{ id: 'red-sails', x: Math.floor(fort.beacon.x), z: Math.floor(fort.beacon.z) }]);
  const size = boot.plan.size;
  const atSea: number[] = [];
  for (const c of boot.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * size);
  const { solid } = solidOf(size, boot.terrain.height, atSea);
  const H = (x: number, z: number) => boot.terrain.height[Math.floor(x) + Math.floor(z) * size] ?? 0;
  let ex: Expedition | null = null;
  const make = (): Expedition | null => {
    const was = e.expedition();
    if (!was) return null;
    ex = new Expedition({ rules: e, fort: () => fort, solid, height: boot.terrain.height, size, ground: (x, z) => H(x, z) > 0, lying: () => null, gather: () => ({ x: boot.plan.landing.cove.x + 0.5, z: boot.plan.landing.cove.z + 0.5 }), wind: () => ({ dirX: 1, dirZ: 0, strength: 0.4 }) }, was.nation, was.ships, was.phase);
    const ready = (boot.state.battle as { ready?: string } | undefined)?.ready;
    if (ready === 'seafight') ex.sailOn(10 * 2.6);
    if (ready === 'relight') ex.land?.prepare('relight');
    return ex;
  };
  return { e, boot, x: () => ex ?? make() };
}

const scene = (id: BattleSceneId): LightsBoot => readyBoot(new URLSearchParams(`empire=new&ready=${id}`), NOW, []);

describe('the fights’ prepared scenes', () => {
  test('listed once each', () => {
    for (const id of ['fleet', 'seafight', 'landing', 'relight']) expect(SCENES.filter((s) => s.id === id).length).toBe(1);
  });

  test('fleet: chapter 6, three cogs, two squads aboard, the flagship and two with her, the Red Sails weakened: "Send the fleet" goes', () => {
    const { e } = open(scene('fleet'));
    expect(e.chapter).toBe(6);
    const ships = e.ships().filter((s) => s.kind === 'cog' && s.state === 'idle');
    expect(ships.length).toBe(3);
    expect(e.flagship).toBe(ships[0]!.id);
    expect(e.fleet().length).toBeGreaterThanOrEqual(2);
    expect(e.squads().filter((q) => q.state === 'aboard').length).toBe(2);
    const n = e.nations().find((x) => x.id === 'red-sails')!;
    expect(n).toMatchObject({ noticed: true, strength: FORTS['red-sails'].ships - ASSAULT.weakenShips, garrison: FORTS['red-sails'].garrison - ASSAULT.weakenGarrison });
    expect(e.sendFleet('red-sails')).toBe(true);
  });

  test('seafight: the fleet sent; their ships come out about ten seconds after the page opens', () => {
    const { e, x } = open(scene('seafight'));
    expect(e.expedition()?.phase).toBe('sailing');
    const ex = x()!;
    expect(ex.sea.hulls.filter((h) => h.side === 'ours').length).toBe(3);
    let t = 0;
    for (; t < 30 && ex.phase === 'sail'; t += 1 / 30) ex.step(1 / 30);
    expect(ex.phase).toBe('battle');
    expect(t).toBeGreaterThan(5);
    expect(t).toBeLessThan(16);
    expect(ex.sea.fighting('theirs').length).toBeGreaterThan(0);
  });

  test('landing: the sea won, the fleet at the anchorage, the squads’ boats pulling in and ashore within ten seconds', () => {
    const { e, x } = open(scene('landing'));
    expect(e.expedition()?.phase).toBe('landing');
    const ex = x()!;
    expect(ex.phase).toBe('landing');
    expect(ex.land!.phase).toBe('boats');
    for (let t = 0; t < 10; t += 1 / 30) ex.step(1 / 30);
    expect(['form', 'advance']).toContain(ex.land!.phase);
    expect(ex.land!.standing('ours')).toBe(16);
  });

  test('relight: the gate open, the garrison beaten, one press relights their beacon (the great light of reach 60)', () => {
    const { e, x } = open(scene('relight'));
    const ex = x()!;
    expect(ex.land!.phase).toBe('relight');
    expect(ex.land!.gateOpen).toBe(true);
    expect(ex.land!.standing('theirs')).toBe(0);
    const light = ex.relight();
    expect(light).toMatchObject({ id: 'fort:red-sails', reach: FORT_REACH });
    expect(e.nations().find((n) => n.id === 'red-sails')!.beaten).toBe(true);
  });
});
