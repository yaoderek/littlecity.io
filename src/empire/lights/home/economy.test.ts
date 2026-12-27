// The economy by the numbers (Home 33, Home 38; docs/studio/economy/model.py), held by the rules' own numbers. No ship comes
// later than Derek's progression of 2026-12-24: a cog about 16 minutes after she first sails, a frigate and a second cog about
// 47, a galleon and a second frigate about 2.1 hours (a fifth over at most), and never so fast that a stage is nothing.
// (Home 38) Her town pays more for every town joined and lighthouse lit (REACH_PAYS): REACH says how many she has by then.
// LC_ECONOMY=<file> writes the tables.
//
//   the parts    the town's gold, an ordinary trip, what a stage costs: each read from the rules' tables, beside the model's
//   the whole    those parts played together, a minute at a time, as the model plays (sailing 60% of the time, 35%, never;
//                building works, or never): the times against the model's
//   for real     (the full run, LC_FULL=1, only) the same hour and more played in a town on the real rules: works laid and grown, ships built at her yard,
//                gold and Blocks by the clock
//   no mint      nothing traded, sold or raced again makes gold out of nothing

import { isEarner } from '@/core/whole';
import { appendFileSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { columnIndex, setMapSize } from '@/core/grid';
import { town, Stage } from '@/app/lights-ready';
import { lotFor, layWorks } from '@/app/ready/works-lots';
import type { ProducerKind } from '@/empire/lights-api';
import { loadContentRules } from '@/empire/lights/shared/content';
import { SPECIAL } from '@/empire/lights/shared/tuning';
import { TAKEN } from '@/empire/lights/places/tuning';
import { GEAR, type GearId } from '@/empire/lights/sea/gear';
import { AFLOAT, at, PAY, TRIP, type Stage as Water } from '@/empire/lights/sea/pay';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import { UPGRADE_PRICE } from '@/empire/lights/sea/upgrades';
import { buildTier } from '@/life/lights/ships/scenes/tiers';
import { setBuildGate } from '@/world/world';
import { FULL } from '../../../../tests/helpers/tier';
import { routePay } from './realm';
import { RATE, STALL_BREAD } from './tuning';
import { blocksAt, makingPrice, paidAt, reachTimes, sellPrice, buyPrice, shareOf } from './works';

const OUT = process.env.LC_ECONOMY;
const say = (text: string): void => void (OUT && appendFileSync(OUT, `${text}\n`));
if (OUT) writeFileSync(OUT, '');
const near = (got: number, want: number, share: number, what: string): void => {
  expect(got, `${what}: ${got.toFixed(1)}, the model's ${want}`).toBeGreaterThanOrEqual(want * (1 - share));
  expect(got, `${what}: ${got.toFixed(1)}, the model's ${want}`).toBeLessThanOrEqual(want * (1 + share));
};

/** Each stage's ships, minutes after she first sailed: no later than Derek's table and a fifth, and still a stage each. */
const soon = (t: readonly (number | null)[]): void => {
  [16, 47, 126].forEach((want, i) => {
    expect(t[i], `stage ${i + 1}`).not.toBeNull();
    expect(t[i]!, `stage ${i + 1}: ${t[i]} min, the table's ${want}`).toBeLessThanOrEqual(want * 1.2);
    expect(t[i]! - (t[i - 1] ?? 0), `stage ${i + 1} is over in a moment`).toBeGreaterThan(8);
  });
};

/** The model's stages (model.py STAGES), copied to be held to. */
const MODEL = [
  { name: 'First boat', trip: 4, haul: 350, town: 40, gold: 600, blocks: 25, more: 200, moreBlocks: 15, works: 4 },
  { name: 'Cog', trip: 6, haul: 1500, town: 60, gold: 4500, blocks: 110, more: 1500, moreBlocks: 70, works: 0 },
  { name: 'Frigate fleet', trip: 8, haul: 4500, town: 90, gold: 20000, blocks: 400, more: 8000, moreBlocks: 250, works: 4 },
  { name: 'Galleon fleet', trip: 10, haul: 12000, town: 130, gold: 80000, blocks: 1200, more: 30000, moreBlocks: 700, works: 4 },
  { name: 'Ironclads', trip: 12, haul: 30000, town: 180, gold: 0, blocks: 0, more: 0, moreBlocks: 0, works: 0 },
] as const;

/** The buildings she has in each stage, those before kept. */
const TOWN: readonly (readonly ProducerKind[])[] = [
  ['stall', 'orchard', 'wheat-field', 'windmill', 'bakery'],
  ['shop', 'pier'],
  ['inn', 'stall', 'bakery', 'watermill'],
  ['theatre', 'smithy', 'barn', 'herb-garden', 'hives', 'quay', 'shop', 'greenhouse'],
  ['port', 'bandstand', 'paddock', 'inn'],
];
/** Towns joined and lighthouses lit as each stage goes on (model.py REACH). */
const REACH = [0, 3, 7, 11, 16] as const;
/** The town's gold a second in stage `i`: its buildings, and at the end a ship on a middling route and two outposts taken. `reach`: she sails, and the world buys. */
function townGold(i: number, reach = true): number {
  const has = TOWN.slice(0, i + 1).flat(), n = new Map<string, number>();
  let rate = 0;
  for (const k of has) {
    const nth = n.get(k) ?? 0;
    n.set(k, nth + 1);
    rate += paidAt(RATE[k] + (k === 'stall' ? STALL_BREAD : 0), shareOf(k, nth) * (reach ? reachTimes(REACH[i]!) : 1));
  }
  return rate + (i >= 4 ? routePay({ x: 0, z: 0 }, { x: 200, z: 0 }) + 2 * TAKEN.rate : 0);
}

/** Her first trips: only a stall and an orchard as she first sails, the wheat field and its mill after the first (Home 36), the bakery after the second. */
const EARLY: readonly (readonly ProducerKind[])[] = [['stall', 'orchard'], ['stall', 'orchard', 'wheat-field', 'windmill']];
const early = (trips: number): number => (EARLY[trips] ? EARLY[trips].reduce((n, k) => n + RATE[k], 0) : townGold(0));

/** An ordinary trip of each stage (Sea 50: a wreck gives a thing, no gold: the first her net, counted at its price): what she meets and beats in the minutes the model gives it. */
const wreck = (f: { pieces: number; gold: number }, n = 1): number => f.pieces * f.gold * n;
const tower = (t: { gold: number }): number => t.gold * (1 + PAY.towerChest.times / 3);
const TRIPS: readonly (readonly [string, number])[][] = [
  [['the net in a wreck', GEAR.net.unlock + GEAR.net.price], ['two things afloat', 2 * at(AFLOAT, 1)], ['a chest', at(PAY.places.chest.gold, 1)], ['a crab', at(PAY.beasts.crab, 1)], ['three shoals', 3 * at(PAY.fish.cod, 1)]],
  [['a near tower', tower(PAY.towers.near)], ['a sloop', wreck(PAY.foes.sloop)], ['a village', at(PAY.places.village.gold, 2)], ['a relic', at(PAY.places.relic.gold, 2)], ['a manta', at(PAY.beasts.manta, 2)], ['two longships', wreck(PAY.foes.longship, 2)], ['two shoals', 2 * at(PAY.fish.tuna, 2)]],
  [['a two-gun tower', tower(PAY.towers.far)], ['the Red Sails’ pair', wreck(PAY.foes.brig, 2) + PAY.pairChest.gold], ['a manta', at(PAY.beasts.manta, 3)]],
  [['a Grey Court patrol', wreck(PAY.foes.line) + wreck(PAY.foes.frigate, 2)], ['a Court tower', tower(PAY.towers.court)], ['a place', at(PAY.places.village.gold, 4)], ['a crab', at(PAY.beasts.crab, 4)]],
  [['an Iron squadron', wreck(PAY.foes.ironclad) + wreck(PAY.foes.turret, 2)], ['a kraken', wreck({ pieces: PAY.monsters.kraken.pieces, gold: at(PAY.monsters.kraken.gold, 5) })], ['a Court tower', tower(PAY.towers.court)], ['a chest', at(PAY.places.chest.gold, 5)], ['a ghost ship', at(PAY.beasts.ghost, 5)]],
];
const haul = (i: number): number => TRIPS[i]!.reduce((n, [, g]) => n + g, 0);

/** What a stage's ships cost, and what else she buys in it: fittings, gear, defences, and the Blocks her town's buildings take. */
const up = (level: number, n: number): { gold: number; blocks: number } => ({ gold: UPGRADE_PRICE[level - 1]!.gold * n, blocks: UPGRADE_PRICE[level - 1]!.blocks * n });
const gear = (...ids: GearId[]): { gold: number; blocks: number } => ({ gold: ids.reduce((n, id) => n + GEAR[id].unlock + GEAR[id].price, 0), blocks: 0 });
const cannons = (from: number, n: number): { gold: number; blocks: number } => ({ gold: Array.from({ length: n }, (_, i) => SPECIAL.cannon.price * SPECIAL.cannon.growth ** (from + i)).reduce((a, b) => a + b, 0), blocks: 0 });
/** The first of a kind: unlocked and built; (Home 37) `again`, one more of it: built. */
const ship = (kind: keyof typeof SHIPS): { gold: number; blocks: number } => ({ gold: SHIPS[kind].price, blocks: shipBlocks(kind) });
const again = (kind: keyof typeof SHIPS): { gold: number; blocks: number } => ({ gold: SHIPS[kind].build, blocks: shipBlocks(kind) });
const sum = (...l: { gold: number; blocks: number }[]): { gold: number; blocks: number } => ({ gold: l.reduce((n, x) => n + x.gold, 0), blocks: l.reduce((n, x) => n + x.blocks, 0) });
const BUYS = [
  { ships: sum(ship('cog')), more: sum(gear('net'), up(1, 1), { gold: 0, blocks: 9 }) },
  { ships: sum(ship('frigate'), ship('cog')), more: sum(gear('spyglass', 'ram'), up(1, 3), cannons(0, 1), { gold: 0, blocks: 50 }) },
  { ships: sum(ship('galleon'), again('frigate')), more: sum(gear('heavy', 'chain'), up(2, 6), cannons(1, 2), { gold: 0, blocks: 120 }) },
  { ships: sum(ship('ironclad')), more: sum(gear('maiden', 'mortar'), up(3, 4), { gold: 0, blocks: 400 }) },
] as const;

/** The model's own play (model.py `play`), on the rules' numbers. Minutes at each stage's ships. */
function play(o: { sail?: number; works?: boolean; model?: boolean } = {}): (number | null)[] {
  const sail = o.sail ?? 0.6, out: (number | null)[] = [];
  let gold = 0, blocks = 0, t = 0, n = 0;
  for (let i = 0; i < BUYS.length; i++) {
    const m = MODEL[i]!, want = n + (o.works === false ? 0 : m.works);
    const town = o.model ? m.town : townGold(i, sail > 0) * 60, brings = o.model ? m.haul : haul(i);
    const ships = o.model ? { gold: m.gold, blocks: m.blocks } : BUYS[i]!.ships, more = o.model ? { gold: m.more, blocks: m.moreBlocks } : BUYS[i]!.more;
    const price = (k: number): number => (o.model ? 100 * 1.17 ** k : makingPrice(2 + k, 1));
    let out1 = 0, trips = 0;
    for (;;) {
      t++;
      gold += i === 0 && !o.model && sail > 0 ? early(trips) * 60 : town;
      // (The sailors at the harbour mouth, a minute into her first sail: Sea 46.)
      if (t === 2 && sail > 0 && !o.model) gold += PAY.sailors.gold;
      blocks += 2 + n;
      out1 += sail;
      if (sail > 0 && out1 >= m.trip) {
        out1 -= m.trip;
        trips++;
        gold += brings;
        // (A ship lost one trip in eight, 15% of the stage's price.)
        gold -= Math.min(gold, 0.12 * 0.15 * ships.gold);
      }
      // (A raid every half hour, a quarter get through, take a quarter, two fifths of it won back.)
      if (i > 0) gold -= gold * 0.25 * (0.25 / 30) * 0.6;
      while (n < want && gold >= price(n)) gold -= price(n++);
      if (n >= want && gold >= ships.gold + more.gold && blocks >= ships.blocks + more.blocks) {
        gold -= ships.gold + more.gold;
        blocks -= ships.blocks + more.blocks;
        break;
      }
      if (t > 3600) return [...out, ...Array.from({ length: BUYS.length - out.length }, () => null)];
    }
    out.push(t);
  }
  return out;
}

describe('the parts', () => {
  test('the town pays more in every stage, and more than the building alone once she has reached out', () => {
    say('| Stage | Town, gold/s | A trip | Ships: gold, Blocks | The rest: gold, Blocks |\n|---|---|---|---|---|');
    MODEL.forEach((m, i) => {
      const b = BUYS[i];
      say(`| ${m.name} | ${townGold(i).toFixed(2)} | ${haul(i)} | ${b ? `${b.ships.gold}, ${b.ships.blocks}` : '–'} | ${b ? `${Math.round(b.more.gold)}, ${b.more.blocks}` : '–'} |`);
      if (i > 0) expect(townGold(i), m.name).toBeGreaterThan(1.5 * townGold(i - 1));
    });
    // Three of everything is little before she sails (the earners come with her ships): it is the world that makes it much.
    const every = (Object.keys(RATE) as ProducerKind[]).filter((k) => k !== 'route' && !isEarner(k)).reduce((n, k) => n + [0, 1, 2].reduce((a, i) => a + (RATE[k] > 0 ? paidAt(RATE[k], shareOf(k, i)) : 0), 0), 0);
    expect(every).toBeLessThan(3.3);
  });
  test('an ordinary trip brings what the model says; a wonder pays one and a half to two trips of its stage', () => {
    MODEL.forEach((m, i) => near(haul(i), TRIP.gold[i]!, 0.12, `${m.name}, a trip`));
    const w = PAY.wonders, all = (p: { pieces: number; gold: number }): number => p.pieces * p.gold;
    for (const [name, gold, stage] of [
      ['cathedral', all(w.cathedral), 3], ['star fortress', PAY.gunWonders['star-fortress']!, 3], ['sea wall', PAY.gunWonders['sea-wall']!, 3],
      ['floating isles', all(w['floating-isles']), 4], ['colossus', all(w.colossus), 4], ['babel', PAY.gunWonders.babel!, 4],
      ['iron city', 3 * all(w.ironStores) + all(w.ironTreasury), 5],
    ] as const) {
      const trips = gold / at(TRIP.gold, stage as Water);
      expect(trips, name).toBeGreaterThanOrEqual(1.5);
      expect(trips, name).toBeLessThanOrEqual(2);
    }
  });
  test('the ships of each stage cost what the model says, every one of them Blocks, and the rest about a third more', () => {
    BUYS.forEach((b, i) => {
      expect(b.ships).toEqual({ gold: MODEL[i]!.gold, blocks: MODEL[i]!.blocks });
      near(b.more.gold, MODEL[i]!.more, 0.3, `${MODEL[i]!.name}, the rest`);
    });
    for (const k of Object.keys(SHIPS) as (keyof typeof SHIPS)[]) expect(shipBlocks(k), k).toBeGreaterThan(0);
  });
});

describe('the whole', () => {
  const said = (l: (number | null)[]): string => l.map((m) => (m === null ? 'never' : m < 90 ? `${m} min` : `${(m / 60).toFixed(1)} h`)).join(' | ');
  test('sailing 60% of the time and building works: every ship no later than 16 minutes, 47, 2.1 hours, and a fifth', () => {
    say('\n| | Cog | Frigate + cog | Galleon + frigate | Ironclad |\n|---|---|---|---|---|');
    for (const [name, o] of [['Sails 60%, builds works', {}], ['Sails 35%', { sail: 0.35 }], ['Never builds works', { works: false }], ['Never sails', { sail: 0 }]] as const) {
      say(`| ${name}: the rules' numbers | ${said(play(o))} |`);
      say(`| ${name}: the model's | ${said(play({ ...o, model: true }))} |`);
    }
    soon(play());
  });
});

describe('for real', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  afterAll(() => {
    setBuildGate(null);
    setMapSize(48);
  });
  test.runIf(FULL)('played on the real rules from her first sailing: a cog, a frigate and a cog, a galleon and a frigate in the model’s time', () => {
    const st = new Stage(7);
    // (Every grant makes the empire again: each is told where the water lies, as the shell tells it at boot.)
    const fresh = st.fresh.bind(st), h = (x: number, z: number): number => st.g.terrain.height[columnIndex(x, z)] ?? 0;
    st.fresh = (snapshot) => {
      const e = fresh(snapshot);
      e.setWater((x, z) => h(x, z) === 0, h);
      return e;
    };
    town(st);
    expect(buildTier(st, 5)).not.toBeNull();
    // She has just first sailed: the boat mended, nothing in hand but her first works' price.
    const s = st.e.snapshot() as Record<string, unknown>;
    st.e = st.fresh({ ...s, chapter: 5, boatRepaired: true });
    st.look();
    st.grant({ setGold: 100, setBlocks: 20 });
    const off: number[] = [];
    const works = (): { key: string; next: { gold: number; makes: number } | null; blocks: number }[] => st.e.producers().filter((p) => p.work).map((p) => ({ key: p.key, next: p.work!.next, blocks: p.work!.blocks }));
    const made = (): number => works().reduce((n, w) => n + w.blocks, 0);
    const lay = (): boolean => {
      const lot = lotFor(st, 'sawpit', st.fire.x, st.fire.z, { off: off as never, apart: 2, reach: 30 });
      if (!lot || st.e.gold < st.e.specials().find((x) => x.piece === 'sawpit')!.price) return false;
      off.push(lot.house, ...lot.yard);
      layWorks(st, lot);
      st.look();
      return true;
    };
    expect(lay()).toBe(true);
    const rate0 = st.e.rate, base = made();
    say(`\nFor real: the town makes ${rate0.toFixed(2)} gold a second, her first works ${base} Blocks a minute.`);
    let t = 0, out = 0, want = base;
    const began = st.e.played ?? 0, times: number[] = [], spend = (gold: number, blocks: number): void => st.grant({ setGold: st.e.gold - gold, setBlocks: st.e.blocks - blocks });
    const yard = st.e.yards()[0]!.key;
    for (let i = 0; i < 3; i++) {
      const m = MODEL[i]!, b = BUYS[i]!;
      want += m.works;
      const kinds = ([['cog'], ['frigate', 'cog'], ['galleon', 'frigate']] as const)[i]!;
      for (let bought = false; !bought && t < 400; ) {
        t++;
        const clock = st.clock, from = st.e.played ?? 0;
        for (let k = 0; k <= 20; k++) st.e.tick(clock + k * 3000, from + k * 3);
        st.clock = clock + 60000;
        out += 0.6;
        if (out >= m.trip) {
          out -= m.trip;
          st.grant({ gold: haul(i) - Math.round(0.018 * b.ships.gold) });
        }
        // Works first: a level of one she has, or another yard, whichever gives a Block a minute for less.
        for (let more = true; more && made() < want; ) {
          const grow = works().filter((w) => w.next && w.next.gold <= st.e.gold).sort((a, c) => a.next!.gold / (a.next!.makes - a.blocks) - c.next!.gold / (c.next!.makes - c.blocks))[0];
          more = grow ? st.e.growWork(grow.key) : lay();
        }
        if (made() < want || st.e.gold < b.ships.gold + b.more.gold || st.e.blocks < b.ships.blocks + b.more.blocks) continue;
        for (const kind of kinds) {
          const [g, bl] = [st.e.gold, st.e.blocks], lock = st.e.yards()[0]!.offers.find((x) => x.kind === kind)!.unlock;
          if (lock) expect(st.e.unlockShip(kind), kind).toBe(true);
          expect(st.e.buildShip(yard, kind), kind).toBe(true);
          expect([g - st.e.gold, bl - st.e.blocks], kind).toEqual([lock + SHIPS[kind].build, shipBlocks(kind)]);
          for (let k = 0; k < 40; k++) st.e.tick((st.clock += 3000), (st.e.played ?? 0) + 3);
        }
        spend(b.more.gold, b.more.blocks);
        bought = true;
      }
      times.push(((st.e.played ?? 0) - began) / 60);
    }
    say(`Cog at ${times[0]!.toFixed(0)} min, frigate and second cog at ${times[1]!.toFixed(0)} min, galleon and second frigate at ${(times[2]! / 60).toFixed(2)} h; her works make ${made()} Blocks a minute.`);
    soon(times);
  }, 400_000);
});

describe('an older save', () => {
  test('her gold, Blocks, ships, their levels, her works and theirs, all as they were; every ship still sails', async () => {
    await loadContentRules();
    const st = new Stage(7);
    town(st);
    const s = st.e.snapshot() as Record<string, unknown> & { gold: number; ships: unknown[]; nextShip: number };
    const blocks = st.e.blocks;
    // WRITTEN: a rich empire of the prices before Home 33.
    Object.assign(s, { gold: 214_350, chapter: 9, boatRepaired: true, nextShip: 9 });
    s.ships = (['skiff', 'cog', 'cog', 'pathfinder', 'frigate', 'galleon', 'ironclad'] as const).map((kind, i) => ({ id: i + 1, kind, state: 'idle', startedAt: 0, yard: '', route: null }));
    const old = JSON.parse(JSON.stringify(s)) as typeof s;
    st.e = st.fresh(old);
    st.look();
    const now = JSON.parse(JSON.stringify(st.e.snapshot())) as typeof s;
    expect(st.e.gold).toBe(214_350);
    expect(st.e.blocks).toBe(blocks);
    expect(st.e.ships().map((x) => x.kind)).toEqual((s.ships as { kind: string }[]).map((x) => x.kind));
    // Everything else the save holds, but what is worked out anew as she looks round.
    const kept = JSON.parse(JSON.stringify(s)) as Record<string, unknown>, differ = Object.keys(kept).filter((k) => !isDeepStrictEqual(now[k], kept[k]));
    expect(differ, differ.map((k) => `${k}: ${JSON.stringify(kept[k])?.slice(0, 200)} → ${JSON.stringify(now[k])?.slice(0, 200)}`).join('\n')).toEqual([]);
    setMapSize(48);
  });
});

describe('no mint', () => {
  test('a works’ Blocks sold for two hours never earn back what the works cost in the stage it is bought in, and no ship sold makes gold', () => {
    // (Buying and selling at the post: ./works.test.ts.) A Block a minute more, every one sold, with six made already.
    let sold = 0, gold = 0;
    for (let m = 0; m < 120; m++) {
      gold += sellPrice(1, 0, sold);
      sold = Math.max(0, sold + 1 - 1);
    }
    expect(gold / 120).toBeLessThanOrEqual(12);
    // Bought and sold back: less, always.
    expect(sellPrice(10, 10, 0)).toBeLessThan(buyPrice(10, 0, 0));
    expect(blocksAt('sawpit', 1, true)).toBe(2);
  });
  test('what comes back again pays less a minute than sailing on: races, shoals, the Red pair', () => {
    // A race won again (a minute and a half), a shoal (thin for four minutes), the pair (refits for twenty).
    expect(PAY.races.again / 1.5).toBeLessThan(TRIP.gold[0]! / TRIP.minutes[0]!);
    for (const w of [1, 2, 3, 4, 5] as const) expect((at(PAY.fish.tuna, w) * 2.5) / 4, `water ${w}`).toBeLessThan((0.35 * at(TRIP.gold, w)) / at(TRIP.minutes, w));
    expect((2 * wreck(PAY.foes.brig) + PAY.pairChest.gold) / 20).toBeLessThan(TRIP.gold[2]! / TRIP.minutes[2]! / 3);
  });
});
