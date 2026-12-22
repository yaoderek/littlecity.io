// What the music is told: a raid ashore, a great foe claimed, and nothing at all in Free build.
import { beforeEach, expect, test, vi } from 'vitest';
import type { LifeStage, Signals } from '@/life/api';
import { useEmpire, type TownEmpire } from '../empire';
import { useSea, type SeaShow } from '../sea/show';
import { readFacts } from './facts';
import { bossAt } from './hooks';

const raid = vi.hoisted(() => ({ beat: null as string | null }));
vi.mock('@/life/raid/raids', async (real) => ({ ...(await real<object>()), raidsOf: () => ({ current: raid.beat ? { beat: raid.beat } : null }) }));

const signals = (night = false): Signals => ({ time: { isNight: night, seconds: 0 }, wind: () => ({ dirX: 1, dirZ: 0, strength: 0.3 }), on: () => () => undefined }) as unknown as Signals;
const helm = (on: boolean): SeaShow => ({ voyage: { helm: on, boat: { x: 5, z: 5, speed: 2.6 }, darkAt: () => 0 }, brailed: false, wreck: null }) as unknown as SeaShow;
let stage: LifeStage;
beforeEach(() => {
  stage = {} as LifeStage;
  raid.beat = null;
  useEmpire(stage, {} as TownEmpire);
});

test('with no empire there is nothing to say', () => {
  expect(readFacts({} as LifeStage).read(0.1, signals(), 0, 0)).toBeNull();
});

test('raiders on their way are not a fight yet; landing they are, and to one at a helm far off they are not', () => {
  const f = readFacts(stage);
  const on = (): boolean => f.read(1.1, signals(), 0, 0)!.threat.on;
  expect(on()).toBe(false);
  raid.beat = 'sighted';
  expect(on()).toBe(false);
  expect(f.read(1.1, signals(), 0, 0)!.near).toBe('fight'); // (Its music is made ready.)
  raid.beat = 'landing';
  expect(on()).toBe(true);
  raid.beat = 'ashore';
  expect(on()).toBe(true);
  useSea(stage, helm(true));
  expect(on()).toBe(false);
  useSea(stage, null);
  raid.beat = 'recall';
  expect(on()).toBe(false);
  const wins = f.read(0.1, signals(), 0, 0)!.threat.wins;
  f.won();
  expect(f.read(0.1, signals(), 0, 0)!.threat.wins).toBe(wins + 1);
});

test('a serpent claimed through the hook is a great threat, as hurt as it says; beaten it is a win', () => {
  useSea(stage, helm(true));
  const f = readFacts(stage);
  bossAt(stage, 'serpent', { nearly: 0.7 });
  const up = f.read(0.1, signals(), 0, 0)!;
  expect(up.threat).toMatchObject({ on: true, boss: true, nearly: 0.7, lost: false });
  expect(up.near).toBe('boss');
  bossAt(stage, 'serpent', null, true);
  expect(f.read(0.1, signals(), 0, 0)!.threat).toMatchObject({ on: false, wins: up.threat.wins + 1 });
});

test('the scene: at the helm, the night, her way through the water', () => {
  const f = readFacts(stage);
  expect(f.read(0.1, signals(true), 0, 0)!.scene).toEqual({ helm: false, night: true, deep: false });
  useSea(stage, helm(true));
  const at = f.read(0.1, signals(), 0, 0)!;
  expect(at.scene).toEqual({ helm: true, night: false, deep: false });
  expect(at.weather.speed).toBeCloseTo(1);
});
