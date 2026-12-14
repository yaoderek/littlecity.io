// Home 06b: the scene `ready=town` (src/app/lights-ready.ts) is ready for the Flag: chapter 2, twelve people
// and more, three goods made, the Flag held and unplanted; so the bar offers it and the guide says so.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { columnIndex, inColumnBounds, key, keyX, keyZ, setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { layBeach } from '@/life/lights/beach';
import { flagOffered } from '@/ui/lights/guide/offer';
import { FLAG_CLEAR, fireGround, flagSpot } from '@/ui/lights/guide/spot';
import { canApply, setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(scene: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  let phase = (boot.state.sky as { phase: number }).phase;
  const play = (seconds: number): void => {
    for (let t = 0; t < seconds; t += 0.25) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
  };
  play(0.5);
  return { e: run.empire, play, boot, shape };
}

describe('ready=town', () => {
  test('seed 7: the town is ready for the Flag: offered on the bar, held, not yet planted', () => {
    const { e, play } = open('town', 7);
    play(2);
    const why = JSON.stringify({ people: e.people, kinds: e.producers().map((p) => `${p.kind}${p.staffed ? '' : '(shut)'}`), specials: e.specials() });
    expect(e.chapter, why).toBe(2);
    expect(e.flagOffer(), why).toMatchObject({ offered: true, peopleShort: 0, goodsShort: 0 });
    expect(e.specials().find((s) => s.piece === 'flag')?.held, why).toBeGreaterThan(0);
    expect(e.knows('flag'), why).toBe(false);
    expect(flagOffered(e), why).toBe(true);
  });

  // (Home 06b4) Seed 12's landing has no room for the wheat field where seed 7's stands: the scene lays it a few
  // columns off, as a player would, so its orchard and field stand and the Flag is offered there too.
  test('seed 12: the orchard and the wheat field stand, and the Flag is offered', () => {
    const { e, play } = open('town', 12);
    play(2);
    const why = JSON.stringify({ people: e.people, kinds: e.producers().map((p) => p.kind), offer: e.flagOffer() });
    expect(e.chapter, why).toBe(2);
    expect(e.producers().some((p) => p.kind === 'orchard'), why).toBe(true);
    expect(e.producers().some((p) => p.kind === 'wheat-field'), why).toBe(true);
    expect(e.flagOffer(), why).toMatchObject({ offered: true, peopleShort: 0, goodsShort: 0 });
    expect(flagOffered(e), why).toBe(true);
  });

  // (Home 06b4) Its past behind it: the first Block bought and a wish seen through the rules, and the guide past
  // chapter 2's notes up to the Flag, so none is said again when it opens.
  test.each([7, 12])('seed %i: the first sale, the Block and the wish are past; the guide holds them taught', (seed) => {
    const { e, boot } = open('town', seed);
    expect(e.knows('buying')).toBe(true);
    expect(e.knows('wish')).toBe(true);
    const taught = (boot.state as { guide?: { taught?: string[] } }).guide?.taught ?? [];
    expect(taught).toEqual(expect.arrayContaining(['chapter-2', 'sail', 'stall-earns', 'buy-block', 'chain-field', 'chain-carried', 'wish', 'ripe']));
    expect(taught).not.toContain('flag');
  });
});

describe.each([7, 12])('ready=first-sale, seed %i', (seed) => {
  test('the Flag is not on offer at the first sale (the rules hold one from the morning chapter 2 opens)', () => {
    const { e, play } = open('first-sale', seed);
    play(2);
    expect(e.chapter).toBe(2);
    expect(e.specials().find((s) => s.piece === 'flag')?.held).toBeGreaterThan(0);
    expect(flagOffered(e)).toBe(false);
  });
});

// (Home 06b2) The Flag's marked square is in her own town: on the fire's own ground (no water and no cliff
// between it and the fire), the open square nearest the fire, clear of roofs, paths and the wreck.
describe.each([7, 1, 12, 23])('the Flag\'s square in ready=town, seed %i', (seed) => {
  test('it is on the fire\'s own ground, two columns and more from the fire, on bare open ground', () => {
    const { boot, shape, play } = open('town', seed);
    play(2);
    const w = boot.world;
    const level = (x: number, z: number): number => (inColumnBounds(x, z) ? (shape.terrain.height[columnIndex(x, z)] ?? 0) : 0);
    const cols = new Set<number>();
    for (const k of w.blocks.keys()) cols.add(keyX(k) * 4096 + keyZ(k));
    const built = (x: number, z: number): boolean => cols.has(x * 4096 + z);
    const laid = (x: number, z: number): boolean => w.floors.has(key(x, level(x, z), z));
    const fire = boot.plan.landing.fire;
    const wreck = layBeach(boot.terrain, boot.plan.landing, w.seed).wreck ?? null;
    const can = (x: number, z: number): boolean => canApply(w, boot.terrain, { type: 'placeBlock', cell: key(x, level(x, z), z), kind: 'flag', color: 'auto', from: null } as never).ok;
    const q = flagSpot({ fire, wreck, level, built, laid, kept: () => false, can });
    expect(q, 'a square is found').not.toBeNull();
    const at = q!;
    const fx = Math.floor(fire.x), fz = Math.floor(fire.z);
    const why = JSON.stringify({ fire: [fx, fz, level(fx, fz)], at: [at.x, at.z, level(at.x, at.z)], wreck });
    // Walked from the fire a column at a time at the fire's own level: never water (level 0), never a cliff.
    expect(fireGround({ fire, level, built }).has(at.x * 4096 + at.z), why).toBe(true);
    expect(level(at.x, at.z), why).toBe(level(fx, fz));
    const d = Math.hypot(at.x - fx, at.z - fz);
    expect(d, why).toBeGreaterThanOrEqual(FLAG_CLEAR);
    // In her town: nearer the fire than the town's far houses are.
    expect(d, why).toBeLessThanOrEqual(4);
    expect(built(at.x, at.z) || laid(at.x, at.z), why).toBe(false);
    // No roof beside it: the eight squares round it stand empty and level.
    for (let ax = -1; ax <= 1; ax++) for (let az = -1; az <= 1; az++) {
      expect(built(at.x + ax, at.z + az), why).toBe(false);
      expect(level(at.x + ax, at.z + az), why).toBe(level(at.x, at.z));
    }
    if (wreck) expect(Math.hypot(at.x - wreck.x, at.z - wreck.z), why).toBeGreaterThanOrEqual(3);
    expect(can(at.x, at.z), why).toBe(true);
    console.log(`flag square seed ${seed}: ${why}`);
  });
});
