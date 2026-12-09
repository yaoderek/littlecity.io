// The running empire without a browser: saving, the calendar, undo cleared, files, and Free build's
// storage left exactly as it was (design 11, "Never lose towns").

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { key } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { LifeStage } from '@/life/api';
import type { TownView } from '@/render/api';
import { createGame, type Game } from '@/app/game';
import { FALLBACK_KEY, memoryLibrary } from '@/app/library';
import { createKeeper, ID_KEY, PREVIOUS_KEY } from '@/app/towns';
import { encodeTown, SAVE_KEY } from '@/world/save';
import { empireOf } from '../stage';
import { HOME, type EmpireEvents, type EmpireStore } from '../api';
import { bootEmpire, createEmpireSession, readEmpireFile, type EmpireBoot, type SessionDriver } from './index';
import { empireAsk } from './mode';
import { quietStorage } from './quiet';
import { createSaver, memoryStore } from './saver';

const ALMANAC_KEY = 'lc:almanac.built';

function storage(init: Record<string, string> = {}) {
  const data = new Map(Object.entries(init));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

function freeTown(seed: number, n: number): World {
  const blocks = new Map();
  for (let i = 0; i < n; i++) blocks.set(key(10 + i, 2, 10), { kind: 'house', color: 1, rot: 0, seq: i + 1 });
  return { version: 1, seed, nextSeq: n + 1, blocks, floors: new Map(), edges: new Map() };
}

/** A main.ts in miniature: the game on the boot's region, the session over it. */
function play(boot: EmpireBoot, clock: { now: number }) {
  const stage = {} as LifeStage;
  const view = { stage } as unknown as TownView;
  let session: SessionDriver | null = null;
  const game: Game = createGame(boot.start, {
    show: (shape) => session?.shown(shape),
    changed: () => session?.changed(),
  });
  session = createEmpireSession({ boot, view, game, open: (next, between) => (between?.(), game.restart(next)), clock: () => clock.now });
  return { session, game, stage };
}

/** A legal piece on the home island: a house on the first dry, flat column found. */
function firstHouse(game: Game): Edit {
  for (let z = 6; z < 42; z++)
    for (let x = 6; x < 42; x++)
      for (let y = 1; y < 8; y++) {
        const e: Edit = { type: 'placeBlock', cell: key(x, y, z), kind: 'house', color: 'auto', from: null };
        if (game.can(e).ok) return e;
      }
  throw new Error('no place for a house');
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the address', () => {
  test('only ?empire=1 and ?empire=new open Empire; the debug values need empire=new', () => {
    expect(empireAsk(new URLSearchParams(''))).toBeNull();
    expect(empireAsk(new URLSearchParams('?seed=4'))).toBeNull();
    expect(empireAsk(new URLSearchParams('?empire=yes'))).toBeNull();
    expect(empireAsk(new URLSearchParams('?empire=1&coins=9'))).toEqual({ kind: 'saved' });
    expect(empireAsk(new URLSearchParams('?empire=new&seed=7&rank=3&coins=5000&stock=99&play=3600&raid=now'))).toEqual({
      kind: 'new',
      seed: 7,
      rank: 3,
      coins: 5000,
      stock: 99,
      play: 3600,
      raid: true,
    });
    expect(empireAsk(new URLSearchParams('?empire=new&rank=9&coins=-4'))).toEqual({ kind: 'new', seed: 7, rank: 5 });
  });
});

describe('the debug addresses', () => {
  test('a town started at a rank has its Flag standing; a new one has none until the player plants it', async () => {
    const flags = (b: EmpireBoot): number => [...b.start.world.blocks.values()].filter((x) => x.kind === 'flag').length;
    expect(flags(await bootEmpire({ kind: 'new', seed: 7, rank: 3 }, 1000))).toBe(1);
    expect(flags(await bootEmpire({ kind: 'new', seed: 5 }, 1000))).toBe(0);
  });
});

describe('the session', () => {
  test('puts the empire on the stage, sees the town after every edit, and takes it off when left', async () => {
    const boot = await bootEmpire({ kind: 'new', seed: 3 }, 1000);
    const seen: (World | null)[] = [];
    const see = boot.empire.see.bind(boot.empire);
    boot.empire.see = (f) => {
      seen.push(f.dressing === null ? f.world : null);
      see(f);
    };
    const { session, game, stage } = play(boot, { now: 1000 });
    expect(empireOf(stage)).toBe(boot.empire);
    expect(seen).toHaveLength(1);
    game.edit(firstHouse(game));
    expect(seen.at(-1)).toBe(game.world);
    expect(session.toRender({ sx: 12 * 48 + 5, sz: 12 * 48 + 7 })).toEqual([5, 7]);
    expect(session.toSea(5, 7)).toEqual({ sx: 12 * 48 + 5, sz: 12 * 48 + 7 });
    session.dispose();
    expect(empireOf(stage)).toBeNull();
  });

  test("the empire's history event clears the game's undo", async () => {
    const boot = await bootEmpire({ kind: 'new', seed: 3 }, 1000);
    const history: (() => void)[] = [];
    const on = boot.empire.on.bind(boot.empire);
    boot.empire.on = ((e: keyof EmpireEvents, fn: () => void) => (e === 'history' ? (history.push(fn), () => {}) : on(e, fn))) as typeof boot.empire.on;
    const { game } = play(boot, { now: 1000 });
    game.edit(firstHouse(game));
    expect(game.canUndo).toBe(true);
    for (const fn of history) fn();
    expect(game.canUndo).toBe(false);
  });

  test('frames move play time and the calendar on; both are in the saved record', async () => {
    const store = memoryStore();
    const boot = await bootEmpire({ kind: 'saved' }, 5000, { store });
    const clock = { now: 5000 };
    const { session } = play(boot, clock);
    for (let i = 0; i < 100; i++) session.frame(0.1, 0.1);
    expect(boot.empire.play).toBeCloseTo(10, 6);
    expect(session.clockStart().at).toBeCloseTo(10, 6);
    clock.now = 9000;
    session.hidden();
    await vi.runAllTimersAsync();
    const id = boot.empire.state.id;
    const saved = store.records.get(id)!;
    expect(saved.play).toBeCloseTo(10, 6);
    expect(saved.calendar).toBeCloseTo(10, 6);
    expect(saved.updated).toBe(9000);
    // Opened again: the clock carries on from where it was.
    const again = await bootEmpire({ kind: 'saved' }, 20000, { store });
    expect(again.empire.state.id).toBe(id);
    const second = play(again, { now: 20000 });
    expect(second.session.clockStart().at).toBeCloseTo(10, 6);
    expect(second.session.away()).toMatchObject({ ms: 11000, coins: expect.any(Number) });
  });

  test('an edit is saved 500 ms later, once, with the record before it kept', async () => {
    const store = memoryStore();
    const boot = await bootEmpire({ kind: 'saved' }, 1000, { store });
    const { session, game } = play(boot, { now: 1000 });
    game.edit(firstHouse(game));
    await vi.advanceTimersByTimeAsync(400);
    expect(store.records.size).toBe(0);
    await vi.advanceTimersByTimeAsync(200);
    expect(store.records.size).toBe(1);
    session.save();
    await vi.runAllTimersAsync();
    expect(store.records.has(`${boot.empire.state.id}.prev`)).toBe(true);
  });

  test('?empire=new is never saved; a record from a newer version is opened and never written', async () => {
    const store = memoryStore();
    const fresh = await bootEmpire({ kind: 'new', seed: 9 }, 1000, { store });
    const a = play(fresh, { now: 1000 });
    a.game.edit(firstHouse(a.game));
    a.session.save();
    await vi.runAllTimersAsync();
    expect(store.records.size).toBe(0);

    const newer = { ...fresh.empire.snapshot(), id: 'later', v: 2 as unknown as 1, updated: 50 };
    await store.save(newer);
    const boot = await bootEmpire({ kind: 'saved' }, 2000, { store });
    expect(boot.readOnly).toBe(true);
    const b = play(boot, { now: 2000 });
    b.game.edit(firstHouse(b.game));
    b.session.save();
    await vi.runAllTimersAsync();
    expect(store.records.get('later')).toEqual(newer);
    expect(store.records.has('later.prev')).toBe(false);
  });

  test('an empire file is the record; opening one keeps it and reopens', async () => {
    const store = memoryStore();
    const boot = await bootEmpire({ kind: 'saved' }, 1000, { store });
    const reopened = vi.fn();
    const stage = {} as LifeStage;
    let session: SessionDriver | null = null;
    const game = createGame(boot.start, { show: (s) => session?.shown(s) });
    session = createEmpireSession({ boot, view: { stage } as unknown as TownView, game, open: (n, between) => (between?.(), game.restart(n)), clock: () => 3000, reopen: reopened });
    const { name, blob } = session.file();
    expect(name).toMatch(/\.littleempire\.json$/);
    const text = await blob.text();
    expect((readEmpireFile(text) as { id: string }).id).toBe(boot.empire.state.id);
    expect(readEmpireFile('{"no":1}')).toBe('This is not an empire file.');
    expect(readEmpireFile('nonsense')).toBe('This is not an empire file.');
    expect(readEmpireFile(JSON.stringify({ ...JSON.parse(text), v: 2 }))).toBe('This empire needs a newer Little City.');
    expect(await session.openFile(JSON.stringify({ ...JSON.parse(text), id: 'from-file', updated: 10 }))).toBeNull();
    expect(reopened).toHaveBeenCalledOnce();
    expect((await store.list())[0]!.id).toBe('from-file');
  });
});

describe('the saver', () => {
  test('a store that refuses is reported once, and play goes on', async () => {
    const refusing: EmpireStore = { list: async () => [], load: async () => null, save: async () => false, remove: async () => {} };
    const failed = vi.fn();
    const boot = await bootEmpire({ kind: 'new', seed: 1 }, 0);
    const saver = createSaver({ store: refusing, record: () => boot.empire.snapshot(), onFail: failed });
    saver.flush();
    saver.flush();
    await saver.settled();
    expect(failed).toHaveBeenCalledOnce();
    expect(saver.failed).toBe(true);
  });

  test('a store that keeps nothing past the page (storage blocked) is reported once too', async () => {
    const { openEmpireStore } = await import('../store');
    const memory = await openEmpireStore({ indexedDB: null, storage: null });
    const failed = vi.fn();
    const boot = await bootEmpire({ kind: 'new', seed: 1 }, 0);
    const saver = createSaver({ store: memory, record: () => boot.empire.snapshot(), onFail: failed });
    saver.changed();
    saver.flush();
    saver.changed();
    saver.flush();
    await saver.settled();
    expect(failed).toHaveBeenCalledOnce();
  });
});

describe('Free build is left exactly as it was (design 11)', () => {
  for (const legacy of [false, true]) {
    test(`playing an empire writes no Free build key${legacy ? ' (a town saved before My towns, with no id yet)' : ''}`, async () => {
      const mine = encodeTown(freeTown(4, 3));
      const s = storage({
        [SAVE_KEY]: mine,
        ...(legacy ? {} : { [ID_KEY]: 'town-a' }),
        [PREVIOUS_KEY]: JSON.stringify({ id: 'town-b', code: encodeTown(freeTown(5, 2)) }),
        [FALLBACK_KEY]: JSON.stringify([{ id: 'town-a', code: mine, name: 'Town 1', created: 1, updated: 2 }]),
        [ALMANAC_KEY]: '{"chapel":1}',
        'little-city.town.v1.extra': 'kept',
      });
      const before = new Map(s.data);
      const library = memoryLibrary();
      const put = vi.spyOn(library, 'put');

      // As main.ts starts in Empire: the keeper is made quiet, and the library is not opened.
      let quiet = true;
      const keeper = createKeeper({ storage: quietStorage(s, () => quiet), library: new Promise(() => {}), worth: (w) => w.blocks.size > 0 });
      quiet = false;
      expect(keeper.current).toBeNull();

      const store = memoryStore();
      const boot = await bootEmpire(empireAsk(new URLSearchParams('?empire=1'))!, 1000, { store });
      expect(boot.empire.state.at).toBe(HOME);
      const { session, game } = play(boot, { now: 1000 });
      game.edit(firstHouse(game));
      game.undo();
      game.redo();
      for (let i = 0; i < 30; i++) session.frame(0.1, 0.1);
      await vi.advanceTimersByTimeAsync(600);
      session.hidden();
      session.dispose();
      await vi.runAllTimersAsync();

      expect(store.records.size).toBeGreaterThan(0);
      expect(put).not.toHaveBeenCalled();
      expect(s.data).toEqual(before);
    });
  }
});

describe('naming an island', () => {
  test('rename sets the region its name, is saved, and an empty name gives the chart its own back', async () => {
    const store = memoryStore();
    const boot = await bootEmpire({ kind: 'saved' }, 1000, { store });
    const { session } = play(boot, { now: 1000 });
    session.rename(HOME + 1, '  The   Green  Isle ');
    expect(boot.empire.state.regions[HOME + 1]?.name).toBe('The Green Isle');
    await vi.advanceTimersByTimeAsync(600);
    expect(store.records.get(boot.empire.state.id)?.regions[HOME + 1]?.name).toBe('The Green Isle');
    session.rename(HOME + 1, '   ');
    expect(boot.empire.state.regions[HOME + 1]?.name).toBeUndefined();
  });
});

describe('the calendar and the town agree', () => {
  test("the town's season starts where the ledger's year says (harvest pay and the field's season)", async () => {
    const { createSignals } = await import('@/life/signals');
    const { yearPosition } = await import('../tuning');
    for (const at of [0, 1234, 5760 * 0.7, 5760 * 3 + 999]) expect(createSignals(5, { at }).season.year).toBeCloseTo(yearPosition(at), 9);
  });
});
