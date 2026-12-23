// The Missions' charter, trade route and great work (Home 18; ./realm-todo.ts): each only when it can be done, one at a time.
import { beforeAll, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import { HOME } from '@/empire/lights/home/realm';
import charterLines from '../works/charter.lines';
import lines from '../works/realm.lines';
import routeLines from '../works/route.lines';
import { realmDone, realmStep, type RealmPlaces } from './realm-todo';
import { factsAt } from './steps';
import { storyOf, todoDone, todoRows, type TodoStop } from './todo';

beforeAll(() => {
  for (const l of [charterLines, lines, routeLines]) addLines(l.byLang);
});

/** The rules as these lines read them. */
function make() {
  const w = {
    towns: [] as { id: string; charter: string | null }[],
    harbours: [{ id: HOME, kind: 'home' }],
    routes: [] as unknown[],
    greats: [{ kind: 'dock', stage: 0, offered: false, waits: false, price: { gold: 900, blocks: 20 } }, { kind: 'market', stage: 0, offered: false, waits: false, price: { gold: 1300, blocks: 25 } }],
    ships: [] as { id: number; kind: string; state: string }[],
    gold: 0, blocks: 0,
    drawn: true,
  };
  const e = {
    get gold() { return w.gold; },
    get blocks() { return w.blocks; },
    ships: () => w.ships,
    snapshot: () => ({}),
    realm: { settlements: () => w.towns, harbours: () => w.harbours, routes: () => w.routes, greats: () => w.greats, whyNot: () => null, pays: () => 0.6 },
  };
  const at: RealmPlaces = { standard: () => w.drawn, site: () => w.drawn };
  return { w, step: () => realmStep(e as never, at), done: () => realmDone(e as never) };
}

test('nothing to do yet: no line; then the charter, the route, the great work, each in its turn', () => {
  const { w, step } = make();
  expect(step()).toBeNull();
  // All three could be done: the charter first.
  w.towns.push({ id: 'isle', charter: null });
  w.harbours.push({ id: 'isle', kind: 'settlement' });
  w.ships.push({ id: 1, kind: 'cog', state: 'idle' });
  w.greats[0]!.offered = true;
  [w.gold, w.blocks] = [1000, 30];
  expect(step()).toMatchObject({ id: 'realm-charter', town: 'isle' });
  w.towns[0]!.charter = 'trade';
  expect(step()).toMatchObject({ id: 'realm-route', ship: 1 });
  w.routes.push({});
  expect(step()).toMatchObject({ id: 'realm-great', work: 'dock', gold: 900 });
  w.greats[0]!.stage = 1;
  expect(step()).toBeNull();
});

test('only what can be done: no free ship, one harbour, short of gold, no place on the water: no line', () => {
  const { w, step } = make();
  w.towns.push({ id: 'isle', charter: null });
  w.drawn = false;
  expect(step()).toBeNull();
  w.ships.push({ id: 1, kind: 'cog', state: 'idle' });
  expect(step()).toBeNull();
  w.harbours.push({ id: 'isle', kind: 'settlement' });
  w.ships[0]!.state = 'building';
  expect(step()).toBeNull();
  w.drawn = true;
  w.towns[0]!.charter = 'timber';
  w.greats[0]!.offered = true;
  [w.gold, w.blocks] = [899, 30];
  expect(step()).toBeNull();
  // Shown once, it stays while her gold goes elsewhere.
  w.gold = 900;
  expect(step()?.id).toBe('realm-great');
  w.gold = 10;
  expect(step()?.id).toBe('realm-great');
});

test('listed among the first three lines, whatever else is open, and ticked when done', () => {
  const { w, step, done } = make();
  w.towns.push({ id: 'isle', charter: null });
  const stop = (id: string): TodoStop => ({ id, steps: [], done: () => false, text: () => id, picture: () => ({ boat: true }) });
  const f = factsAt({ chapter: 5, realm: step(), realmDone: done() });
  const mine = storyOf(f).filter((s) => s.id.startsWith('realm-'));
  const story = [stop('ship'), stop('yard-grow'), ...mine, stop('next-light-3'), stop('town-a:hail'), stop('show-net')];
  const rows = todoRows(f, { steps: [], story });
  expect(rows.map((r) => r.id)).toEqual(['ship', 'realm-charter', 'next-light-3']);
  expect(rows[1]!.text).toBe('Choose a charter');
  expect(todoDone(f, 'realm-charter')).toBe(false);
  w.towns[0]!.charter = 'trade';
  expect(todoDone(factsAt({ chapter: 5, realm: step(), realmDone: done() }), 'realm-charter')).toBe(true);
});
