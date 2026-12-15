// Only the player's own things count (the Stage 3 fix): a fresh game on the real world, with its three survivor
// towns grown, discovers nothing and owns nothing; a mended ruin and an allied town are the only ways another's
// buildings become the player's.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { EMPIRE_SIZE, generateEmpireWorld } from '@/world/big/empire-world';
import { FIRE_REACH, lightsOf, maskOf, townLight, type Light, type LightMask } from '../light';
import { createEmpire, type EmpireEvents } from '../lights-api';
import { town } from './testing';
import { JOIN, STANDING, WRECK_BLOCKS } from './tuning';

afterAll(() => setMapSize(48));

describe('a fresh game on the real world', () => {
  test('seed 7, its three survivor towns grown: the first look discovers nothing; 6 blocks, 0 gold, 0 rate, 0 homes', () => {
    const w = generateEmpireWorld(7);
    expect(w.plan.towns.length).toBe(3);
    setMapSize(EMPIRE_SIZE);
    const shape = resolveShape(w.world, w.terrain);
    const dressing = resolveDressing(shape);
    // The land the shell hands the rules: the player's own light only (the towns' clearings are theirs).
    const fire: Light = { id: 'fire', x: w.plan.landing.fire.x, z: w.plan.landing.fire.z, great: true, reach: FIRE_REACH };
    const great = [fire, ...w.plan.towns.map(townLight)];
    const field = maskOf(EMPIRE_SIZE, lightsOf(w.world, shape, great, w.plan.towns), new Uint8Array(EMPIRE_SIZE * EMPIRE_SIZE));
    const land: LightMask = { ...field, size: field.size, version: field.version, bytes: field.bytes, clear: (x, z) => field.ownLightsAt(x, z) > 0, seen: (x, z) => field.seen(x, z), mendable: (x, z) => field.mendable(x, z) };
    const e = createEmpire(7, null, 0);
    const found: EmpireEvents['discovered'][] = [];
    e.on('discovered', (p) => found.push(p));
    e.setFire(fire.x, fire.z);
    e.see(w.world, shape, null, land);
    e.see(w.world, shape, dressing, land);
    expect(found).toEqual([]);
    expect(e.blocks).toBe(WRECK_BLOCKS);
    expect(e.gold).toBe(0);
    expect(e.rate).toBe(0);
    expect(e.homes).toBe(0);
    expect(e.producers()).toEqual([]);
    expect(e.yards()).toEqual([]);
    // Even shown the towns' land as if it were the player's, nothing of theirs is the player's (baseSeq).
    const all: LightMask = { ...land, clear: () => true };
    e.see(w.world, shape, dressing, all);
    expect(found).toEqual([]);
    expect(e.homes).toBe(0);
    expect(e.producers()).toEqual([]);
    expect(e.links()).toEqual([]);
    expect(e.wants.green ?? 0).toBe(0);
    setMapSize(48);
  }, 120_000);
});

describe("another's buildings become the player's only by a mend or an alliance", () => {
  const theirs = (b: Parameters<Parameters<typeof town>[0]>[0]) => {
    b.house(10, 10, { w: 4, d: 2 });
    b.put('stall', 14, 12);
  };

  test("a town that stood before the empire saw it is not the player's", () => {
    const t = town(theirs);
    const e = createEmpire(1, null, 0);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(0);
    expect(e.producers()).toEqual([]);
  });

  test('a mended ruin there: its buildings are the player\'s', () => {
    const t = town(theirs);
    const e = createEmpire(1, null, 0);
    e.setFinds([{ id: 'r', kind: 'ruin', x: 11, z: 11, landmass: 0 }]);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.mend('r')).toBe(true);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(4);
    expect(e.producers().some((p) => p.kind === 'stall')).toBe(true);
  });

  test("an allied town (it joined the empire, asked and paid for): its buildings are the player's", () => {
    // The Flag that once claimed a town is cut (Slice 03b); a town is allied now by joining (Neighbours 02).
    const t = town(theirs);
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, gold: JOIN.prices[0], towns: { kin: { met: true, standing: STANDING.friendly } } }, 0);
    e.setTowns([{ id: 'kin', name: 'Kin', x: 12, z: 11, landmass: 0, seed: 5, makes: 'wool', wants: 'apples' }]);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(0); // a friend, not yet hers
    expect(e.producers()).toEqual([]);
    expect(e.askToJoin('kin')).toBe(true);
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.homes).toBe(4);
    expect(e.producers().some((p) => p.kind === 'stall')).toBe(true);
  });
});
