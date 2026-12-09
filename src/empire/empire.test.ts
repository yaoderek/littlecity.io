// The ledger's Empire as the session, the town and the interface use it: founding, the gate on edits,
// stock derived from the census, buying, purses over clock time, collecting, raids' sums, powers.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { KINDS } from '@/core/kinds';
import type { Edit, Terrain, World } from '@/core/world';
import { resolveTown } from '@/resolve';
import { flatTerrain } from '@/scenario';
import { applyEdits, emptyWorld } from '@/world/world';
import { HOME, type EmpireEvents } from './api';
import { census, stockOf } from './census';
import { makeChart, regionNatural } from './chart';
import { createEmpire, newEmpireState } from './empire';
import { HOUR_MS, LIGHTNING, PRICE, PURSE, RANKS, REQUESTS, SHIPS } from './tuning';

const HAS_FLAG = 'flag' in KINDS;
const T0 = 1_800_000_000_000;

const house = (x: number, z: number, y = 1): Edit => ({ type: 'placeBlock', cell: key(x, y, z), kind: 'house', color: 5, from: null });
const flag = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, z), kind: 'flag' as never, color: 0, from: null });
const stall = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, z), kind: 'stall', color: 0, from: null });
const path = (x: number, z: number): Edit => ({ type: 'placeFloor', cell: key(x, 1, z), floor: 'path' });

/** An empire on a flat home island, with a hand that applies what the gate allows and shows the result. */
function play(seed = 7) {
  const chart = makeChart(seed);
  const state = newEmpireState(seed, T0, 'e1');
  const empire = createEmpire({ state, chart });
  const terrain: Terrain = flatTerrain(seed);
  let world: World = emptyWorld(seed);
  let clock = T0;
  let seconds = 0;
  const show = () => {
    const plan = resolveTown(world, terrain);
    empire.see({ region: HOME, world, shape: plan.shape, dressing: plan.dressing, flagshipHere: false });
  };
  const hand = (...edits: Edit[]) => {
    const r = empire.gate.allows(edits);
    if (!r.ok) return r;
    world = applyEdits(world, terrain, r.edits).world;
    show();
    return r;
  };
  const wait = (ms: number, playSeconds = 0) => {
    clock += ms;
    seconds += playSeconds;
    empire.tick(clock, seconds);
  };
  empire.tick(clock, 0);
  show();
  const found = () => {
    if (HAS_FLAG) hand(flag(10, 10));
    empire.giftLanded(0);
  };
  return { empire, state, hand, wait, show, found, get world() { return world; }, set world(w: World) { world = w; } };
}

describe('stock', () => {
  test('every tray piece draws on its stock; the six Blocks kinds share one', () => {
    for (const k of ['auto', 'house', 'tower', 'lighthouse', 'arch', 'dock']) expect(stockOf(k)).toBe('blocks');
    expect(stockOf('marble')).toBe('marble');
    expect(stockOf('path')).toBe('path');
    expect(stockOf('wall')).toBe('wall');
    expect(stockOf('cannon')).toBe('cannon');
    expect(stockOf('flag')).toBe('flag');
    expect(stockOf('blocks')).toBe(null);
    expect(stockOf('nonsense')).toBe(null);
  });

  test('the census counts blocks by placed kind, floors, and edge pieces like fences in squares', () => {
    const t = flatTerrain(1);
    const w = applyEdits(emptyWorld(1), t, [house(10, 10), house(11, 10), path(12, 10), { type: 'placeBlock', cell: key(14, 1, 10), kind: 'fence', color: 0, from: null }, { type: 'placeEdge', edge: key(20, 1, 20) * 2, kind: 'fence' }]).world;
    expect(census(w)).toEqual({ blocks: 2, path: 1, fence: 2 });
  });

  test('a new empire is at Landing with only the settlers’ Flag', () => {
    const s = newEmpireState(3, T0, 'x');
    expect(s.rank).toBe(0);
    expect(s.owned.flag).toBe(1);
    expect(s.owned.blocks).toBe(0);
    expect(s.coins).toBe(0);
    expect(s.at).toBe(HOME);
  });
});

describe('founding and the gate', () => {
  test('before the Flag only the Flag may be placed; planting it founds the town and the Landing crates bring the pieces', () => {
    const p = play();
    const ranks: number[] = [];
    p.empire.on('rank', (r) => ranks.push(r));
    if (HAS_FLAG) {
      expect(p.empire.settled).toBe(false);
      expect(p.hand(house(10, 10))).toEqual({ ok: false, refusal: { why: 'unsettled' } });
      p.hand(flag(10, 10));
      expect(ranks).toEqual([0]);
    }
    expect(p.empire.settled).toBe(true);
    expect(p.state.giftDue).toBe(0);
    expect(p.empire.gate.left('blocks')).toBe(0);
    p.empire.giftLanded(0);
    expect(p.empire.gate.left('blocks')).toBe(RANKS[0]!.gift.blocks);
    expect(p.empire.gate.left('path')).toBe(30);
    expect(p.state.giftDue).toBe(null);
  });

  test('a run places as many as stock allows and stops; with none left it is refused', () => {
    const p = play();
    p.found();
    const run = Array.from({ length: 20 }, (_, i) => house(6 + i, 20));
    const r = p.hand(...run);
    // What home came with (its landing pier) may be put back for free: the flat test island has none of it standing.
    expect(r.ok && r.edits.length).toBe(16 + (regionNatural(makeChart(7), HOME).blocks ?? 0));
    expect(p.empire.gate.left('blocks')).toBe(0);
    expect(p.hand(house(6, 22))).toEqual({ ok: false, refusal: { why: 'stock', stock: 'blocks' } });
  });

  test('left is always owned less the census, through placing, erasing and putting back', () => {
    const p = play();
    p.found();
    p.hand(house(10, 20), house(11, 20), house(12, 20), path(10, 22), path(11, 22));
    const owned = p.state.owned;
    const check = () => {
      const c = census(p.world);
      const natural = regionNatural(makeChart(7), HOME);
      for (const st of ['blocks', 'path'] as const) expect(p.empire.gate.left(st)).toBe(owned[st] - Math.max(0, (c[st] ?? 0) - (natural[st] ?? 0)));
    };
    check();
    p.hand({ type: 'eraseBlock', cell: key(11, 1, 20) }, { type: 'eraseFloor', cell: key(10, 1, 22) });
    check();
    // An undo puts the world back as it was: the count follows the world, never a tally.
    p.world = applyEdits(p.world, flatTerrain(7), [house(11, 20), path(10, 22)]).world;
    p.show();
    check();
  });

  test('nothing is placed in the channels; Change cannot turn a block into another stock’s piece', () => {
    const p = play();
    p.found();
    expect(p.hand(house(1, 20))).toEqual({ ok: false, refusal: { why: 'channel' } });
    expect(p.hand(house(20, 45))).toEqual({ ok: false, refusal: { why: 'channel' } });
    p.hand(house(20, 20));
    expect(p.hand({ type: 'setKind', cell: key(20, 1, 20), kind: 'dock' }).ok).toBe(true);
    expect(p.empire.gate.allows([{ type: 'setKind', cell: key(20, 1, 20), kind: 'stairs' }]).ok).toBe(false);
  });

  test('pieces and tools the rank has not brought are refused', () => {
    const p = play();
    p.found();
    expect(p.hand({ type: 'placeBlock', cell: key(20, 1, 20), kind: 'tower', color: 0, from: null })).toEqual({ ok: false, refusal: { why: 'rank' } });
    expect(p.hand({ type: 'land', up: [20 + 20 * 48], down: [] })).toEqual({ ok: false, refusal: { why: 'rank' } });
    expect(p.empire.gate.known('marble')).toBe(false);
    expect(p.empire.gate.known('stall')).toBe(true);
  });

  test('buying costs the price and adds to the stock; without the coins it does nothing', () => {
    const p = play();
    p.found();
    expect(p.empire.gate.price('blocks', 10)).toBe(PRICE.blocks * 10);
    expect(p.empire.gate.buy('blocks', 10)).toBe(false);
    p.empire.pay(PRICE.blocks * 10 + 5, 'prize');
    expect(p.empire.gate.buy('blocks', 10)).toBe(true);
    expect(p.state.coins).toBe(5);
    expect(p.empire.gate.left('blocks')).toBe(16 + 10);
  });
});

describe('purses', () => {
  function withStall() {
    const p = play();
    p.found();
    // Homes for workers, and a stall on a path.
    p.hand(house(10, 20), house(11, 20), house(12, 20), house(10, 21), house(11, 21), house(12, 21));
    p.hand(path(20, 20), path(21, 20), path(22, 20), stall(21, 21));
    return p;
  }

  test('a stall is an earner; staffed, its purse starts part full and fills with clock time to its cap', () => {
    const p = withStall();
    const e = p.empire.earners().find((x) => x.kind === 'stall');
    expect(e).toBeDefined();
    expect(e!.staffed).toBe(true);
    const cap = e!.rate * PURSE.hours;
    const at0 = p.empire.purse(e!.key);
    expect(at0).toBeCloseTo(cap * PURSE.start);
    const quarter = PURSE.hours / 4;
    p.wait(HOUR_MS * quarter);
    expect(p.empire.purse(e!.key)).toBeCloseTo(Math.min(cap, at0 + e!.rate * quarter));
    p.wait(10 * HOUR_MS);
    expect(p.empire.purse(e!.key)).toBeCloseTo(cap);
    // A clock gone backwards counts as no time passed.
    p.wait(-5 * HOUR_MS);
    expect(p.empire.purse(e!.key)).toBeCloseTo(cap);
  });

  test('collecting empties the purse into the treasury and says where the coins flew from', () => {
    const p = withStall();
    const e = p.empire.earners().find((x) => x.kind === 'stall')!;
    p.wait(PURSE.hours * HOUR_MS);
    const seen: EmpireEvents['coins'][] = [];
    p.empire.on('coins', (c) => seen.push(c));
    const got = p.empire.collect([e.key]);
    expect(got).toBe(Math.floor(e.rate * PURSE.hours));
    expect(p.state.coins).toBe(got);
    expect(seen[0]).toMatchObject({ delta: got, why: 'purse' });
    expect(p.empire.purse(e.key)).toBeLessThan(1);
  });

  test('an earner with nobody to work it earns nothing', () => {
    const p = play();
    p.found();
    p.hand(path(20, 20), stall(21, 21));
    const e = p.empire.earners().find((x) => x.kind === 'stall')!;
    expect(e.staffed).toBe(false);
    const before = p.empire.purse(e.key);
    p.wait(3_600_000);
    expect(p.empire.purse(e.key)).toBe(before);
  });

  test('an earner that is erased keeps its purse on the ground until it is collected', () => {
    const p = withStall();
    const e = p.empire.earners().find((x) => x.kind === 'stall')!;
    p.wait(3_600_000);
    p.hand({ type: 'eraseBlock', cell: key(21, 1, 21) });
    expect(p.empire.earners().some((x) => x.kind === 'stall')).toBe(false);
    const lying = p.empire.purses().find((x) => x.key === e.key);
    expect(lying).toBeDefined();
    expect(p.empire.collect([e.key])).toBeGreaterThan(0);
    expect(p.empire.purses().some((x) => x.key === e.key)).toBe(false);
  });
});

describe('requests', () => {
  test('the first lesson asks for homes for three families, and pays when seen', () => {
    const p = play();
    p.found();
    const first = p.empire.requests()[0]!;
    expect(first.want).toEqual({ type: 'lesson', id: 'homes' });
    p.hand(house(10, 20), house(14, 20), house(18, 20));
    expect(p.empire.requests()[0]!.done).toBe(true);
    const coins = p.state.coins;
    p.empire.requestSeen(first.n);
    expect(p.state.coins).toBeGreaterThan(coins);
    expect(p.empire.requests().some((r) => r.n === first.n)).toBe(false);
  });
});

describe('the almanac in an empire', () => {
  const tower = (x: number, y: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, y, z), kind: 'tower', color: 1, from: null });

  test('the first chapel the empire builds is recorded, celebrated where it stands and pays a small prize, once', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.state.owned.blocks = 100;
    const built: EmpireEvents['built'][] = [];
    p.empire.on('built', (b) => built.push(b));
    p.hand(house(18, 20), house(19, 20), house(20, 20), tower(21, 1, 20), tower(21, 2, 20));
    // A house beside a short tower is a smithy: that is a first too.
    expect(built.map((b) => b.entry)).toEqual(['smithy']);
    built.length = 0;
    const coins = p.state.coins;
    p.hand(tower(21, 3, 20));
    expect(built.map((b) => b.entry).sort()).toEqual(['chapel', 'steeple']);
    expect(built.find((b) => b.entry === 'chapel')!.at).not.toBeNull();
    expect(p.state.built).toContain('chapel');
    expect(p.state.coins).toBeGreaterThan(coins);
    p.hand(tower(21, 4, 20));
    expect(built.filter((b) => b.entry === 'chapel').length).toBe(1);
  });

  test('a rank need once met stays met: the chapel taken down again still counts toward Village', () => {
    const p = play();
    p.found();
    p.state.rank = 1;
    p.state.owned.blocks = 100;
    p.hand(house(18, 20), house(19, 20), tower(20, 1, 20), tower(20, 2, 20), tower(20, 3, 20));
    const chapel = () => p.empire.needs().find((n) => n.id === 'chapel')!;
    expect(chapel().have).toBe(1);
    p.hand({ type: 'eraseBlock', cell: key(20, 3, 20) });
    expect(chapel().have).toBe(1);
    expect(p.state.met).toContain('2:chapel');
  });

  test('after the lessons, a build request asks for an almanac building the island lacks', async () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.state.owned.blocks = 100;
    p.state.requests.made = 5;
    p.state.requests.open = [];
    p.show();
    const reqs = p.empire.requests();
    expect(reqs.length).toBe(3);
    const build = reqs.find((r) => r.want.type === 'build');
    expect(build).toBeDefined();
    // One of the few smallest the island lacks and the rank's pieces can make.
    const { buildableEntries } = await import('./requests');
    expect(buildableEntries(2, null).slice(0, REQUESTS.buildChoices)).toContain((build!.want as { entry: string }).entry);
  });
});

describe('ranks', () => {
  test('Hamlet: twelve people and a staffed stall; the gift ship is due, and its crates bring the pieces', () => {
    const p = play();
    p.found();
    p.state.owned.blocks = 100;
    const ranks: number[] = [];
    p.empire.on('rank', (r) => ranks.push(r));
    expect(p.empire.needs().map((n) => n.id)).toEqual(['people', 'staffed-stall']);
    for (let i = 0; i < 6; i++) p.hand(house(8 + i * 4, 20), house(9 + i * 4, 20), house(8 + i * 4, 21), house(9 + i * 4, 21));
    expect(p.empire.people).toBe(12);
    expect(ranks).toEqual([]);
    p.hand(path(20, 30), path(21, 30), stall(21, 31));
    expect(ranks).toEqual([1]);
    expect(p.state.rank).toBe(1);
    expect(p.state.giftDue).toBe(1);
    expect(p.empire.gate.known('fountain')).toBe(true);
    const fountains = p.empire.gate.left('fountain');
    p.empire.giftLanded(1);
    expect(p.empire.gate.left('fountain')).toBe(fountains + 1);
    expect(p.empire.needs()[0]).toMatchObject({ id: 'people', want: 35 });
  });

  test('Capital: three colonies that are villages in their own right, a galleon, four islands, the port', async () => {
    const { grantRank } = await import('./rank');
    const p = play();
    p.found();
    grantRank(p.state, 4);
    const colony = (id: number, people: number, village: { chapel: boolean; shop: boolean; wheat: boolean }) => {
      p.state.regions[id] = { id, world: null, natural: {}, placed: { flag: 1 }, purses: [], harvested: {}, people, village };
    };
    const all = { chapel: true, shop: true, wheat: true };
    colony(HOME + 1, 40, all);
    colony(HOME - 1, 35, all);
    colony(HOME + 25, 50, { ...all, wheat: false });
    p.show();
    const need = (id: string) => p.empire.needs().find((n) => n.id === id)!;
    expect(need('islands')).toMatchObject({ have: 4, want: 4 });
    expect(need('colonies-village')).toMatchObject({ have: 2, want: 3 });
    expect(need('galleon')).toMatchObject({ have: 0, want: 1 });
    p.state.regions[HOME + 25]!.village!.wheat = true;
    p.state.ships.push({ id: 9, kind: 'galleon', role: 'flagship', from: HOME, at: { sx: 0, sz: 0 }, heading: 0 });
    expect(need('colonies-village')).toMatchObject({ have: 3 });
    expect(need('galleon')).toMatchObject({ have: 1 });
  });

  test('a placed Flag takes the empire colour, the colour of the first house block placed', () => {
    const p = play();
    p.found();
    expect(p.state.colour).toBe(-1);
    p.hand({ type: 'placeBlock', cell: key(20, 1, 20), kind: 'house', color: 6, from: null });
    expect(p.state.colour).toBe(6);
    p.state.owned.flag += 1;
    const r = p.empire.gate.allows([flag(30, 30)]);
    expect(r.ok && r.edits[0]).toMatchObject({ kind: 'flag', color: 6 });
  });

  test('debugRaidNow makes a raid due at once, even just after arriving', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    expect(p.empire.raid.due()).toBe(false);
    p.empire.debugRaidNow();
    expect(p.empire.raid.due()).toBe(true);
  });

  test('a bottle fished up inks one island not yet on the chart, near the focus, the same for the same empire', () => {
    const a = play();
    const b = play();
    const before = a.state.inked.length;
    const to = a.empire.bottleFound();
    expect(to).not.toBeNull();
    expect(a.state.inked.length).toBe(before + 1);
    expect(a.state.inked).toContain(to);
    expect(a.empire.chart.regions[to!]!.bounty).not.toBe('skerry');
    expect(b.empire.bottleFound()).toBe(to);
    expect(a.empire.bottleFound()).not.toBe(to);
  });

  test('the focus island keeps what the village test reads', () => {
    const p = play();
    p.found();
    p.hand(house(10, 20));
    expect(p.state.regions[HOME]!.village).toEqual({ chapel: false, shop: false, wheat: false });
  });

  test('grantRank lands every gift up to a rank once', async () => {
    const { grantRank } = await import('./rank');
    const s = newEmpireState(1, T0, 'g');
    grantRank(s, 3);
    let blocks = 0;
    for (let r = 0; r <= 3; r++) blocks += RANKS[r]!.gift.blocks ?? 0;
    expect(s.owned.blocks).toBe(blocks);
    expect(s.rank).toBe(3);
    grantRank(s, 3);
    expect(s.owned.blocks).toBe(blocks);
  });
});

describe('jobs’ pay', () => {
  test('a field pays for each of its squares once a year; fish halve after ten in a day', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.state.owned.field = 20;
    p.state.owned.garden = 50;
    p.state.owned.windmill = 1;
    expect(p.empire.mow('wheat-field@123', 2)).toBe(0); // no such field: nothing to pay
    // The harvest scenario's field: a garden beside a windmill is wheat.
    const edits: Edit[] = [{ type: 'placeBlock', cell: key(19, 1, 16), kind: 'windmill', color: 0, from: null }];
    for (let x = 21; x <= 25; x++) for (let z = 15; z <= 18; z++) edits.push({ type: 'placeFloor', cell: key(x, 1, z), floor: 'garden' });
    p.hand(...edits);
    const f = p.empire.earners().find((e) => e.kind === 'wheat-field')!;
    expect(f).toBeDefined();
    let paid = 0;
    for (let i = 0; i < 25; i++) paid += p.empire.mow(f.key, 2);
    expect(paid).toBe(20 * 2);
    for (let i = 0; i < 200; i++) p.wait(1000, 30);
    expect(p.empire.mow(f.key, 3)).toBe(3);
    let fish = 0;
    for (let i = 0; i < 12; i++) fish += p.empire.landFish('perch', 20 + i, 10);
    expect(fish).toBe(10 * 10 + 2 * 5);
    expect(p.state.fish.perch).toEqual({ n: 12, best: 31 });
  });
});

describe('keels', () => {
  test('a keel is laid for coins, builds over clock time while away, and its launch makes the flagship', async () => {
    const { resolveScenario } = await import('@/scenario');
    const yardScn = (await import('../../scenarios/life/L75.shipyard.scenario')).default;
    const p = play();
    p.found();
    const r = resolveScenario(yardScn);
    p.empire.see({ region: HOME, world: r.world, shape: r.shape, dressing: r.dressing, flagshipHere: false });
    const yard = p.empire.earners().find((e) => e.kind === 'shipyard')!;
    expect(yard).toBeDefined();
    expect(p.empire.layKeel(yard.key, 'cog')).toBe(false);
    p.empire.pay(SHIPS.cog.keel + 100 - p.state.coins, 'prize');
    expect(p.empire.layKeel(yard.key, 'cog')).toBe(true);
    expect(p.state.coins).toBe(100);
    expect(p.empire.keel(yard.key)).toEqual({ kind: 'cog', progress: 0 });
    p.wait(15 * 60_000);
    expect(p.empire.keel(yard.key)!.progress).toBeCloseTo(0.5);
    p.wait(60 * 60_000);
    expect(p.empire.keel(yard.key)!.progress).toBe(1);
    const ship = p.empire.launched(yard.key, { sx: 600, sz: 620 }, 90);
    expect(ship).toMatchObject({ id: 1, kind: 'cog', role: 'flagship', from: HOME });
    expect(p.empire.keel(yard.key)).toBe(null);
  });
});

describe('raids', () => {
  test('a raid never takes more from the treasury than its limit; cut short, held coins come back', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.empire.pay(1000, 'prize');
    const terms = p.empire.raid.begun();
    const start = p.state.coins;
    expect(terms.limit).toBe(Math.floor(start * 0.3));
    expect(terms.hull).toBe(4);
    let taken = 0;
    for (let i = 0; i < 80; i++) taken += p.empire.raid.take(null);
    expect(taken).toBe(terms.limit);
    expect(p.state.coins).toBe(start - terms.limit);
    p.empire.raid.lost(100);
    p.empire.raid.ended('cut');
    expect(p.state.coins).toBe(start - 100);
    expect(p.empire.raid.on).toBe(false);
  });

  test('sacks left lying after a repelled raid: tapped, they come back; untapped, the next raid, another island or a reload gives them back', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.empire.pay(1000, 'prize');
    const start = p.state.coins;
    p.empire.raid.begun();
    const a = p.empire.raid.take(null), b = p.empire.raid.take(null);
    p.empire.raid.ended('repelled');
    const prize = p.state.coins - (start - a - b);
    expect(p.state.raids.held).toBe(a + b);
    p.empire.raid.recovered(a, null);
    expect(p.state.raids.held).toBe(b);
    // The next raid begins with the last one's sack still untapped: it is the player's again first.
    p.empire.raid.begun();
    expect(p.state.coins).toBe(start + prize);
    expect(p.state.raids.held).toBe(0);
    const c = p.empire.raid.take(null);
    p.empire.raid.ended('repelled');
    // Opened again (the sacks are not saved): back in the treasury.
    const again = createEmpire({ state: p.empire.snapshot(), chart: makeChart(7) });
    expect(again.state.raids.held).toBe(0);
    expect(again.state.coins).toBe(p.state.coins + c);
  });

  test.each([
    // treasury, sack, sacks until the 30% limit, the last sack
    [100, 15, 2, 15],
    [1205, 48, 8, 25],
    [50000, 400, 38, 200],
  ])('a treasury of %i: sacks of 4%% of it at sighting (15 to 400), and never past 30%%', (coins, sack, sacks, last) => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.empire.pay(coins, 'prize');
    const start = p.state.coins;
    const limit = p.empire.raid.begun().limit;
    expect(limit).toBe(Math.floor(start * 0.3));
    const got: number[] = [];
    for (let n = p.empire.raid.take(null); n > 0; n = p.empire.raid.take(null)) got.push(n);
    expect(got[0]).toBe(sack);
    expect(got.length).toBe(sacks);
    expect(got.at(-1)).toBe(last);
    expect(got.reduce((a, b) => a + b, 0)).toBe(limit);
  });

  test('a looter takes a whole purse only if it holds 20 coins or more', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.hand(house(10, 20), house(11, 20), house(12, 20), house(10, 21), house(11, 21), house(12, 21));
    p.hand(path(20, 20), path(21, 20), stall(21, 21));
    const e = p.empire.earners().find((x) => x.kind === 'stall')!;
    p.empire.raid.begun();
    expect(p.empire.purse(e.key)).toBeLessThan(20);
    expect(p.empire.raid.take(e.key)).toBe(0);
    p.wait(PURSE.hours * HOUR_MS);
    const full = Math.floor(p.empire.purse(e.key));
    expect(p.empire.raid.take(e.key)).toBe(full);
    expect(p.empire.purse(e.key)).toBeLessThan(1);
  });

  test('a sound keep guards the treasury: a raid takes at most 10%; without one, a raid that got away asks for a keep', async () => {
    const { resolveScenario } = await import('@/scenario');
    const { ENTRIES, guideScenario } = await import('@/guide/entries');
    const p = play();
    p.found();
    p.state.rank = 3;
    p.empire.pay(1000, 'prize');
    // No keep: 30%, and a raid that gets away leaves the hint.
    expect(p.empire.raid.begun().limit).toBe(Math.floor(p.state.coins * 0.3));
    p.empire.raid.lost(p.empire.raid.take(null));
    p.empire.raid.ended('looted');
    expect(p.empire.needs().map((n) => n.id)).toContain('keep-hint');
    // The almanac's keep, standing sound: 10%, and the hint goes.
    const keep = resolveScenario(guideScenario(ENTRIES.find((e) => e.id === 'keep')!));
    p.empire.see({ region: HOME, world: keep.world, shape: keep.shape, dressing: keep.dressing, flagshipHere: false });
    expect(p.empire.raid.begun().limit).toBe(Math.floor(p.state.coins * 0.1));
    expect(p.empire.needs().map((n) => n.id)).not.toContain('keep-hint');
  });

  test('a raid with nothing lost is repelled and pays a prize', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.empire.pay(100, 'prize');
    p.empire.raid.begun();
    const sack = p.empire.raid.take(null);
    p.empire.raid.recovered(sack, null);
    const ends: EmpireEvents['raid'][] = [];
    p.empire.on('raid', (r) => ends.push(r));
    p.empire.raid.ended('repelled');
    expect(p.state.coins).toBe(100 + 40);
    expect(ends).toEqual([{ how: 'repelled', lost: 0, prize: 40 }]);
  });

  test("a raid's end says what got away", () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    p.empire.pay(1000, 'prize');
    p.empire.raid.begun();
    const sack = p.empire.raid.take(null);
    const ends: EmpireEvents['raid'][] = [];
    p.empire.on('raid', (r) => ends.push(r));
    p.empire.raid.lost(sack);
    p.empire.raid.ended('looted');
    expect(ends).toEqual([{ how: 'looted', lost: sack, prize: 0 }]);
  });
});

describe('powers', () => {
  test('lightning has three charges; one comes back every five minutes of play', () => {
    const p = play();
    p.found();
    p.state.rank = 2;
    expect(p.empire.gate.power('torch')).toEqual({ known: true, cost: 0, charges: 3 });
    for (let i = 0; i < 3; i++) expect(p.empire.gate.spend('torch')).toBe(true);
    expect(p.empire.gate.spend('torch')).toBe(false);
    p.wait(0, LIGHTNING.every + 1);
    expect(p.empire.gate.power('torch').charges).toBe(1);
  });

  test('the Flag that founds a settlement clears the undo history: it cannot be undone into a free Flag', () => {
    const p = play();
    let cleared = 0;
    p.empire.on('history', () => cleared++);
    p.show();
    expect(cleared).toBe(0);
    p.found();
    expect(cleared).toBe(1);
    // Building on after that clears nothing more.
    p.hand(house(14, 14));
    expect(cleared).toBe(1);
  });

  test('a bomb costs coins; using any power clears the undo history', () => {
    const p = play();
    p.found();
    p.state.rank = 3;
    let cleared = 0;
    p.empire.on('history', () => cleared++);
    expect(p.empire.gate.spend('bomb')).toBe(false);
    p.empire.pay(100, 'prize');
    expect(p.empire.gate.spend('bomb')).toBe(true);
    expect(p.state.coins).toBe(40);
    expect(p.empire.gate.spend('mallet')).toBe(true);
    expect(cleared).toBe(2);
    expect(p.empire.gate.power('nuke').known).toBe(false);
  });
});

describe('saving', () => {
  test('snapshot is a banked copy: changing it does not change the empire', () => {
    const p = play();
    p.found();
    p.hand(house(10, 20));
    const snap = p.empire.snapshot();
    expect(snap.regions[HOME]!.world!.blocks.length).toBe(p.world.blocks.size);
    snap.coins = 999;
    expect(p.state.coins).toBe(0);
  });
});

describe('budgets', () => {
  test('see() under 2 ms for a 2 000-block town, tick() under 0.05 ms', () => {
    const p = play();
    p.found();
    p.state.owned.blocks = 5000;
    const edits: Edit[] = [];
    for (let z = 4; z < 44; z += 2) for (let x = 4; x < 44; x++) for (let y = 1; y <= 3; y++) if (edits.length < 2000) edits.push(house(x, z, y));
    const terrain = flatTerrain(7);
    const world = applyEdits(p.world, terrain, edits).world;
    expect(world.blocks.size).toBeGreaterThanOrEqual(1990);
    const plan = resolveTown(world, terrain);
    const facts = { region: HOME, world, shape: plan.shape, dressing: plan.dressing, flagshipHere: false };
    p.empire.see(facts);
    // The Mac is shared with other agents: the best of several batches is the code's own time.
    let seeMs = Infinity, tickMs = Infinity;
    for (let batch = 0; batch < 6; batch++) {
      let t = performance.now();
      for (let i = 0; i < 5; i++) p.empire.see({ ...facts, world: { ...world } });
      seeMs = Math.min(seeMs, (performance.now() - t) / 5);
      t = performance.now();
      for (let i = 0; i < 500; i++) p.empire.tick(T0 + (batch * 500 + i) * 16, 100 + (batch * 500 + i) * 0.016);
      tickMs = Math.min(tickMs, (performance.now() - t) / 500);
    }
    expect(seeMs).toBeLessThan(2);
    expect(tickMs).toBeLessThan(0.05);
  });
});
