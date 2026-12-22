// The defence in Empire, with the app's own wiring and no renderer (tests/helpers/turmoil.ts): a raid of the
// rules played and reported once; nothing rebuilt by itself (and Free build's rebuilding unchanged); Mend
// paid before it starts and refused when it cannot be; a power not held not used.

import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setStyle } from '@/core/style';
import type { CellKey } from '@/core/grid';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { RAID } from '@/style/raid';
import { ruinMending, ruinStage } from '@/world/damage';
import { createTurmoil, type Turmoil } from '../../../../tests/helpers/turmoil';
import { raidsOf } from '../../raid/raids';
import { throwerOf } from '../../mischief/thrown.system';
import { useEmpire } from '../empire';
import { hullGap, type HullBox } from '@/empire/voyage/sailing';
import { passLine, setPassing } from '../tag/passing';
import { useSea, type SeaShow } from '../sea/show';
import { fakeEmpire } from '../testing/fake';
import type { DefenceEmpire, Power } from './empire';
import { lightsRaidsOf } from './raid.system';
import { loadContentShows } from '@/life/discover';

interface Fake extends DefenceEmpire {
  calls: unknown[][];
  held: Partial<Record<Power, number>>;
  canPay: boolean;
  emit: ReturnType<typeof fakeEmpire>['emit'];
}

function defenceFake(): Fake {
  const base = fakeEmpire({ chapter: 4, night: 1, gold: 500, blocks: 20, people: 24 });
  const f = base as unknown as Fake;
  f.held = {};
  f.canPay = true;
  Object.assign(f, {
    raiding: null,
    raidOver(id: number, r: unknown) {
      f.calls.push(['raidOver', id, r]);
      return { stolen: 0, burnt: 0, seenOff: true };
    },
    mendPrice: (squares: number) => ({ blocks: Math.ceil(squares / 3), gold: Math.ceil(squares / 3) * 20 }),
    payMend(squares: number, paidWith: 'blocks' | 'gold') {
      f.calls.push(['payMend', squares, paidWith, f.canPay]);
      return f.canPay;
    },
    usePower(p: Power) {
      f.calls.push(['usePower', p]);
      if ((f.held[p] ?? 0) <= 0) return false;
      f.held[p]! -= 1;
      return true;
    },
    powers: () => [],
  });
  return f;
}

function town(empire: Fake | null): Turmoil {
  const built = buildScenario(findScenario('grown-harbour')!);
  const t = createTurmoil({ world: built.world, terrain: built.terrain });
  if (empire) useEmpire(t.stage, empire);
  t.run(3);
  return t;
}

/** A house of the town: its first cell. */
function aHouse(t: Turmoil): CellKey {
  const s = [...t.game.shape.structures.values()].find((x) => x.kind === 'house' && x.cells.length >= 4)!;
  return s.cells[0]!;
}
const damaged = (t: Turmoil, cell: CellKey) => t.mischief.cellsOf(cell).map((c) => t.game.world.blocks.get(c)?.ruin ?? 0);

// (Platform 18) The Empire's own systems (the defence, its raids) come with its boot (src/app/lights.ts); loaded here as there.
beforeAll(async () => {
  await loadContentShows();
}, 60_000);

describe('nothing rebuilds by itself in Empire', () => {
  test('Free build: a knocked house gets its scaffolding by itself', () => {
    const t = town(null);
    const cell = aHouse(t);
    expect(t.mischief.knock(cell)).toBe(true);
    for (let s = 0; s < 40 && !damaged(t, cell).some(ruinMending); s++) t.run(1);
    expect(damaged(t, cell).some(ruinMending)).toBe(true);
    expect(t.mischief.paidMending).toBe(false);
    expect(t.mischief.gate).toBeNull();
  });

  test('Empire: it stands as a ruin; Mend is paid first, then the builders see it through', () => {
    const e = defenceFake();
    const t = town(e);
    const cell = aHouse(t);
    expect(t.mischief.knock(cell)).toBe(true);
    t.run(1);
    const was = damaged(t, cell).map(ruinStage);
    expect(was.some((x) => x > 0)).toBe(true);
    t.run(40);
    expect(damaged(t, cell).some(ruinMending)).toBe(false);
    expect(damaged(t, cell).map(ruinStage)).toEqual(was);
    // Cannot be paid: refused, nothing begun.
    e.canPay = false;
    expect(t.mischief.gate!('mend', cell)).toMatch(/Not enough blocks or gold/);
    expect(damaged(t, cell).some(ruinMending)).toBe(false);
    // Paid (blocks first), then the repair; the scaffolding is up and the mending goes on by itself.
    e.canPay = true;
    e.calls.length = 0;
    expect(t.mischief.gate!('mend', cell)).toBeNull();
    expect(e.calls[0]).toEqual(['payMend', damaged(t, cell).filter((r) => r).length, 'blocks', true]);
    expect(t.mischief.mend(cell)).toBe(true);
    expect(damaged(t, cell).every((r) => !r || ruinMending(r))).toBe(true);
    // Paid for: mending it on costs nothing more.
    e.calls.length = 0;
    expect(t.mischief.gate!('mend', cell)).toBeNull();
    expect(e.calls).toEqual([]);
    const before = damaged(t, cell).join();
    t.run(20);
    expect(damaged(t, cell).join()).not.toBe(before);
    // Nothing damaged: nothing to pay.
    const sound = [...t.game.shape.structures.values()].find((s) => s.kind === 'house' && s.cells.every((c) => !t.game.world.blocks.get(c)?.ruin))!;
    expect(t.mischief.gate!('mend', sound.cells[0]!)).toBe('that is not damaged');
  });

  test('a power not held is not used; one held is spent', () => {
    const e = defenceFake();
    const t = town(e);
    expect(t.mischief.gate!('torch', null)).toMatch(/No lightning held/);
    expect(t.mischief.gate!('nuke', null)).toMatch(/No Big One held/);
    e.held.bomb = 1;
    expect(t.mischief.gate!('bomb', null)).toBeNull();
    expect(e.held.bomb).toBe(0);
    expect(t.mischief.gate!('bomb', null)).toMatch(/No bomb held/);
  });
});

describe('raiders out of the mist', () => {
  const ashore = RAID.ashore;
  beforeAll(() => {
    setStyle('raid', 'ashore', 30);
    setStyle('raid', 'sally', 0);
  });
  afterAll(() => {
    setStyle('raid', 'ashore', ashore);
    setStyle('raid', 'sally', 1);
  });

  test('the rules raid plays as longships with their band, warned with the bell, and its end is reported once', () => {
    const e = defenceFake();
    const t = town(e);
    const sounds: string[] = [];
    raidsOf(t.stage).on((s) => sounds.push(s.type));
    e.emit('raid', { id: 3, ships: 2, raiders: 5, from: { x: 2, z: 2 }, warned: true, landsIn: 25 });
    t.run(1);
    const list = raidsOf(t.stage).list;
    expect(list.length).toBe(2);
    expect(list.every((r) => r.kind === 'landing' && r.gold !== null)).toBe(true);
    expect(list.map((r) => r.raiders.length).sort()).toEqual([2, 3]);
    // The first sail's horn, and at once the bell (a friendly town warned).
    expect(sounds.slice(0, 2)).toEqual(['horn', 'bell']);
    expect(lightsRaidsOf(t.stage)!.under).toEqual([3]);
    // Sink one at sea with the guns' hits; the other lands and goes about it.
    const first = list[0]!;
    for (let s = 0; s < 30 && first.shipState === 'arrive' && first.holdFor > 0; s++) t.run(1);
    for (let k = 0; k < 3; k++) first.hitVessel(first.ship!);
    expect(first.ship!.hurt).toBe(3);
    // A raider ashore thrown by the Hand is out of the raid: up again, he runs for the sea.
    const other = list[1]!;
    for (let s = 0; s < 120 && !other.raiders.some((r) => r.where === 'ashore' && r.person && !r.routed); s++) t.run(1);
    const thrown = other.raiders.find((r) => r.where === 'ashore' && r.person && !r.routed)!;
    expect(thrown).toBeDefined();
    expect(throwerOf(t.stage)!.fling(thrown.person!, 1.5, 3, 0)).toBe(true);
    for (let s = 0; s < 30 && !thrown.routed; s++) t.run(1);
    expect(thrown.routed).toBe(true);
    for (let s = 0; s < 400 && raidsOf(t.stage).list.length > 0; s++) t.run(1);
    expect(raidsOf(t.stage).list.length).toBe(0);
    const told = e.calls.filter((c) => c[0] === 'raidOver');
    expect(told.length).toBe(1);
    expect(told[0]![1]).toBe(3);
    // (03b) The raid kept its plan: what is reported is the plan's outcome (raid-plan.ts outcomeOf).
    expect(told[0]![2]).toMatchObject({ ships: 2, burnt: expect.any(Array), stolen: expect.any(Boolean), inSea: expect.any(Number) });
    // Later frames, a reset: never told again.
    raidsOf(t.stage).end();
    t.run(3);
    expect(e.calls.filter((c) => c[0] === 'raidOver').length).toBe(1);
  }, 400_000);
});

// (Fighting 26b) Longships lay beached through the trader and her first boat: a raid was never told of the ships there.
describe('a raid keeps off the ships lying at her shore', () => {
  /** Where a raid of two longships beaches with these ships lying there. */
  const beachedWith = (lying: HullBox[]): HullBox[] => {
    const e = defenceFake();
    const t = town(e);
    useSea(t.stage, { voyage: { afloat: () => lying.map((h, i) => ({ what: `ship:${i}`, ...h })), repaired: false, helm: false }, wreck: null, brailed: false } as unknown as SeaShow);
    e.emit('raid', { id: 3, ships: 2, raiders: 5, from: { x: 2, z: 2 }, warned: false, landsIn: 60 });
    t.run(1);
    return raidsOf(t.stage).list.map((r) => {
      const b = r.site.beached!, { stern, bow, halfBeam } = r.site.hull, mid = (stern + bow) / 2;
      return { x: b.x + Math.sin(b.yaw) * mid, z: b.z + Math.cos(b.yaw) * mid, heading: (b.yaw * 180) / Math.PI, long: bow - stern, beam: halfBeam * 2 };
    });
  };

  test('a cog lying just where they would beach: they beach clear of her, and of each other', () => {
    const free = beachedWith([]);
    expect(free.length).toBe(2);
    const cog: HullBox = { ...free[0]!, long: 5, beam: 1.8 };
    const ships = beachedWith([cog]);
    expect(ships.length).toBe(2);
    for (const s of ships) expect(hullGap(s, cog)).toBeGreaterThan(0.2);
    expect(hullGap(ships[0]!, ships[1]!)).toBeGreaterThan(0);
  }, 120_000);
});

// (Fighting 26b) "A whale, blowing off her side" passed over the town while the sails came in.
test('while a raid is on no passing line is said over the town; before it, it is', () => {
  const e = defenceFake();
  const t = town(e);
  const said: string[] = [];
  setPassing(t.stage, (l) => void said.push(l.key));
  passLine(t.stage, { key: 'before', text: 'A whale' });
  e.emit('raid', { id: 3, ships: 1, raiders: 3, from: { x: 2, z: 2 }, warned: false, landsIn: 60 });
  t.run(2);
  passLine(t.stage, { key: 'during', text: 'A whale' });
  expect(said).toEqual(['before']);
}, 120_000);
