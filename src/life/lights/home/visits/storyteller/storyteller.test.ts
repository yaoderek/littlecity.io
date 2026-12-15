// The storyteller: through createEmpire with his rules alone, the sky told as the shell tells it (his calling at
// each five found, the one telling, his leaving at dawn and coming back untold), the save's bag, his shore by a
// made-up beach, and his scene opened as the shell opens it.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { columnIndex, key, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { createEmpire } from '@/empire/lights/empire';
import { suggest } from '@/empire/lights/home/discover';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { ShapePlan } from '@/resolve/plan';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import storytellerLines from './storyteller.lines';
import storyteller, { STORYTELLER } from './storyteller.rules';
import { nameToldWith, shoreFor, toldLine } from './storyteller.show';

/** Entries in the collection's offered order (any five to be "found"). */
const IDS = suggest(new Set(), 999, () => true, 40, undefined, false);

function empire(found: number, saved: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, [storyteller]).snapshot() as Record<string, unknown>;
  const night = { ...(base.night as object), first: 'done' };
  const e = createEmpire(1, { ...base, chapter: 2, houseAt: 'x', night, people: 30, discovered: IDS.slice(0, found), ...saved }, 0, [storyteller]);
  e.setFire(60, 60);
  let play = 0;
  e.sky('day', 0.5);
  e.tick(0, 0);
  const at = (part: 'dusk' | 'night' | 'dawn' | 'day'): void => {
    e.sky(part, 0.1);
    play += 1;
    e.tick(play * 1000, play);
  };
  return { e, s: contentOf(e, storyteller)!, at };
}

describe('storyteller rules', () => {
  test('not called under five found; called at five, he comes at dusk and not before', () => {
    const four = empire(4);
    expect(four.s.owed()).toBe(0);
    for (const p of ['dusk', 'night', 'dawn', 'day'] as const) four.at(p);
    expect(four.s.here()).toBe(false);
    const { s, at } = empire(STORYTELLER.every);
    expect(s.owed()).toBe(1);
    at('day');
    expect(s.here()).toBe(false);
    at('dusk');
    expect(s.here()).toBe(true);
  });

  test('one tap: he tells of the first unfound (or the one asked), ribboned; never twice for the same count', () => {
    const { e, s, at } = empire(5);
    at('dusk');
    const want = IDS.find((x) => !IDS.slice(0, 5).includes(x))!;
    const offered = e.suggestions().map((x) => x.entry);
    const ask = offered[0] ?? want;
    expect(s.tell(ask)).toBe(true);
    expect(s.told()).toBe(ask);
    expect(s.ribbons()).toEqual([ask]);
    expect(s.tell()).toBe(false);
    expect((e.snapshot() as { content: Record<string, { ribbons: string[] }> }).content.storyteller!.ribbons).toEqual([ask]);
    // The same count: he goes at dawn and does not come again.
    at('night');
    at('dawn');
    expect(s.here()).toBe(false);
    for (let d = 0; d < 3; d++) for (const p of ['day', 'dusk', 'night', 'dawn'] as const) at(p);
    expect(s.here()).toBe(false);
    expect(s.owed()).toBe(0);
    // No gold, no price.
    expect((e.snapshot() as { gold: number }).gold).toBe((createEmpire(1, e.snapshot(), 0, [storyteller]).snapshot() as { gold: number }).gold);
  });

  test('untold: he leaves at dawn and comes back the next dusk', () => {
    const { s, at } = empire(5);
    at('dusk');
    expect(s.here()).toBe(true);
    at('night');
    expect(s.here()).toBe(true);
    at('dawn');
    expect(s.here()).toBe(false);
    at('day');
    at('dusk');
    expect(s.here()).toBe(true);
  });

  test('at ten found with one ribbon he is called again; old saves read no ribbons', () => {
    const ten = empire(10, { content: { storyteller: { ribbons: [IDS[20]] } } });
    expect(ten.s.ribbons()).toEqual([IDS[20]]);
    expect(ten.s.owed()).toBe(1);
    const old = empire(5, { content: {} });
    expect(old.s.ribbons()).toEqual([]);
    const junk = empire(5, { content: { storyteller: { ribbons: [3, '', 'a', 'a'] } } });
    expect(junk.s.ribbons()).toEqual(['a']);
  });

  test('saved while he sits at the fire: on a load he is still there, and walks off at dawn', () => {
    const { e, s, at } = empire(5);
    at('dusk');
    expect(s.here()).toBe(true);
    const saved = e.snapshot() as { content: Record<string, { in: boolean }> };
    expect(saved.content.storyteller!.in).toBe(true);
    const back = createEmpire(1, saved, 0, [storyteller]);
    const b = contentOf(back, storyteller)!;
    expect(b.here()).toBe(true);
    back.sky('dawn', 0.1);
    back.tick(1000, 1);
    expect(b.here()).toBe(false);
    expect((back.snapshot() as { content: Record<string, { in: boolean }> }).content.storyteller!.in).toBe(false);
    // An old save (no word of him) reads him not in town.
    expect(empire(5, { content: { storyteller: { ribbons: [] } } }).s.here()).toBe(false);
  });
});

describe('storyteller shore', () => {
  afterAll(() => setMapSize(48));
  test('his tag names the building by the name passed from the interface; without one, the plain line', () => {
    // (The lines are the shell's to load: here a line reads as its key.)
    nameToldWith(null);
    const plain = toldLine('orchard');
    expect(plain).toBe('storyteller.told');
    nameToldWith((x) => (x === 'orchard' ? 'Orchard' : ''));
    expect(toldLine('orchard')).toBe('storyteller.toldOf');
    expect(toldLine('plinth')).toBe(plain);
    nameToldWith(null);
    for (const by of Object.values(storytellerLines.byLang)) expect((by as Record<string, string>)['storyteller.toldOf']).toContain('{name}');
  });

  test('his way runs along the water over sand, clear of the pier, ending at his seat by the fire', () => {
    setMapSize(48);
    // Land at height 1 for z < 30, the sea beyond; a pier column at (10, 30); the fire at (24, 24).
    const height = new Uint8Array(SIZE_X * SIZE_Z);
    for (let z = 0; z < 30; z++) for (let x = 0; x < SIZE_X; x++) height[columnIndex(x, z)] = 1;
    const kinds = new Map<number, string>([[key(10, 0, 30), 'pier']]);
    const shape = { terrain: { height }, kinds } as unknown as ShapePlan;
    const s = shoreFor(shape, { x: 24.5, z: 24.5 }, null, [])!;
    expect(s).not.toBeNull();
    expect(Math.hypot(s.seat.x - 24.5, s.seat.z - 24.5)).toBeGreaterThan(2.3);
    expect(s.inWay.at(-1)).toBe(s.seat);
    // Slow enough to be seen for 8 seconds or more (his pace 0.5 columns a second).
    let len = 0;
    for (let i = 1; i < s.inWay.length; i++) len += Math.hypot(s.inWay[i]!.x - s.inWay[i - 1]!.x, s.inWay[i]!.z - s.inWay[i - 1]!.z);
    expect(len / 0.5).toBeGreaterThanOrEqual(8);
    // He starts on the shore row, clear of the pier.
    const start = s.inWay[0]!;
    expect(Math.floor(start.z)).toBe(29);
    expect(Math.hypot(start.x - 10.5, start.z - 30.5)).toBeGreaterThanOrEqual(2.6);
  });
});

describe('storyteller scene', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  afterAll(() => {
    setBuildGate(null);
    setMapSize(48);
  });
  test('ready=storyteller: five found, at dusk he is at the fire (saved as in town through the reload)', () => {
    const NOW = 1_800_000_000_000;
    const boot = readyBoot(new URLSearchParams('empire=new&ready=storyteller&seed=7'), NOW, []);
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolveDressing(shape));
    for (let i = 0; i < 4; i++) run.frame(0.25);
    const s = contentOf(run.empire, storyteller)!;
    expect((run.empire.snapshot() as { discovered: string[] }).discovered.length).toBeGreaterThanOrEqual(5);
    expect(s.owed()).toBe(1);
    expect(s.visits.now).toBe('storyteller');
    expect(s.here()).toBe(true);
    expect(s.ribbons()).toEqual([]);
  }, 60_000);
});
