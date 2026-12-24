// The middle game, modelled (Home 18): a good player from the first Stall to a fleet of six and on, five seconds at a time,
// with the rules' own numbers. Owner: Home. Pure, and only a tool: the tests hold its curves (./middle.test.ts), nothing in
// the game reads it. What she can do is worked out as the rules do it; how she plays is a guess, said here:
//
//   she lays one thing at a time (LAY seconds each), is at sea 130 s of every 300 once her boat is mended, and brings
//   something home; she buys what pays itself back within `patience` minutes (a new kind of building counts for more than
//   it pays), and her next ship or yard part before anything, keeping what it takes once it is two minutes away; short of
//   Blocks with gold over, she buys them, and the other way round at the post.

import { GEAR_IDS, GEAR } from '../sea/gear';
import { SHIP_ROUTE, SHIPS } from '../sea/tuning';
import { UPGRADE_PRICE } from '../sea/upgrades';
import { GREATS, routePay } from './realm';
import { buyOne, blocksAt, levelPrice, paidAt, sellOne, shareOf, WORK_KINDS, type WorkKind } from './works';
import { BLOCK_PRICE, SPECIAL } from '../shared/tuning';
import { GREAT, GREAT_STAGES, RATE, ROUTE, STALL_BREAD } from './tuning';
import type { ProducerKind, ShipKind } from '../../lights-api';

/** The kinds she lays: [Blocks, seconds to lay, from which minute, the most she has room for]. Blocks: the recipes' (guide/entries.ts). */
const LAY: Partial<Record<ProducerKind, readonly [blocks: number, seconds: number, from: number, most: number]>> = {
  stall: [1, 8, 0, 99], shop: [2, 25, 4, 99], orchard: [6, 25, 0, 4], windmill: [2, 10, 3, 2], 'wheat-field': [1, 10, 3, 3], bakery: [1, 10, 4, 4],
  pier: [4, 15, 7, 4], inn: [12, 40, 8, 4], paddock: [4, 25, 10, 4], 'herb-garden': [4, 25, 10, 4], smithy: [4, 20, 14, 3], watermill: [8, 30, 14, 2],
  barn: [12, 30, 14, 2], greenhouse: [2, 25, 18, 4], bandstand: [12, 40, 18, 2], theatre: [30, 70, 20, 2], quay: [6, 30, 16, 3], port: [24, 60, 20, 2],
};
/** The works: [Blocks to lay, from which second, gold]. (Home 19: they cost gold and no Blocks.) */
const LAY_WORK: Readonly<Record<WorkKind, readonly [blocks: number, from: number, gold: number]>> = { sawpit: [0, 360, SPECIAL.sawpit.price], quarry: [0, 420, SPECIAL.quarry.price], brickworks: [0, 540, SPECIAL.brickworks.price], factory: [0, 1200, SPECIAL.factory.price] };
/** The yard's tiers in Blocks, and the fleet of six in the order she buys it. */
const YARD = [4, 4, 8, 8, 8] as const;
const FLEET: readonly ShipKind[] = ['skiff', 'cog', 'cog', 'pathfinder', 'frigate', 'galleon'];

/** What the town paid before this order (RATE then, and no falling pay, levels or post). */
const RATE_BEFORE: Partial<Record<ProducerKind, number>> = { barn: 0.025, smithy: 0.05, watermill: 0.075, greenhouse: 0.05, bandstand: 0.025, theatre: 0.05, port: 0.3 };

export interface Economy {
  /** Before Home 18, or as the rules are now. */
  before?: boolean;
  /** Before: the most works she builds, and the most Stalls and Shops (99: "the only right answer"). */
  works?: number;
  cap?: number;
}
export interface TenMinutes {
  from: number;
  rate: number;
  blocks: number;
  /** Gold and Blocks in and out, by source. */
  goldIn: Record<string, number>;
  goldOut: Record<string, number>;
  blocksIn: Record<string, number>;
  blocksOut: Record<string, number>;
  /** Seconds at home with nothing she could buy, the longest time between two buys, and how many. */
  waited: number;
  longest: number;
  buys: number;
  /** What she held on the average, in minutes of what comes in. */
  heldGold: number;
  heldBlocks: number;
}
export interface Played {
  rows: TenMinutes[];
  /** Minutes: the first shipyard, the fleet of six (null: not in the time). */
  yard: number | null;
  fleet: number | null;
  built: Record<string, number>;
  levels: number[];
}

interface Want {
  id: string;
  gold: number;
  blocks: number;
  seconds: number;
  /** Gold and Blocks a minute more. */
  g: number;
  b: number;
  fresh?: boolean;
  done(): void;
}

export function playMiddle(e: Economy, minutes = 80, patience = 14): Played {
  const old = e.before === true;
  const full = (k: ProducerKind): number => (old ? (RATE_BEFORE[k] ?? RATE[k]) : RATE[k]) + (k === 'stall' ? STALL_BREAD / 2 : 0);
  const pays = (k: ProducerKind, n: number): number => paidAt(full(k), old ? 1 : shareOf(k, n));
  const plain = (i: number): number => BLOCK_PRICE.first * BLOCK_PRICE.growth ** i * Math.min(1, BLOCK_PRICE.ease.from + BLOCK_PRICE.ease.by * i);
  const price = old ? plain : buyOne;
  const has: Partial<Record<ProducerKind, number>> = { stall: 1, orchard: 1 };
  const works: { kind: WorkKind; level: 1 | 2 | 3; good: boolean; nth: number }[] = [];
  const makes = (w: (typeof works)[number], level = w.level): number => (old ? 1 : blocksAt(w.kind, level, w.good, shareOf(w.kind, w.nth)));
  let gold = 60, blocks = 8, tier = 0, ships = 0, ups = 0, gear = 0, bought = 0, sold = 0, busy = 0, last = 0, great = 0;
  let yard: number | null = null, fleet: number | null = null;
  const rows: TenMinutes[] = [];
  let row!: TenMinutes, looks = 0;
  const add = (o: Record<string, number>, k: string, n: number): void => void (o[k] = (o[k] ?? 0) + n);
  const gears = GEAR_IDS.map((id) => GEAR[id].price).filter((p) => p > 0 && p < 1000).sort((a, b) => a - b);
  for (let t = 0; t < minutes * 60; t += 5) {
    if (t % 600 === 0) {
      rows.push((row = { from: t / 60, rate: 0, blocks: 0, goldIn: {}, goldOut: {}, blocksIn: {}, blocksOut: {}, waited: 0, longest: 0, buys: 0, heldGold: 0, heldBlocks: 0 }));
      looks = 0;
    }
    // (Two trading ships out at the most, three with the great market; a middling route of 200 columns.)
    let rate = old ? SHIP_ROUTE.rate * Math.min(2, Math.max(0, ships - 2)) : routePay({ x: 0, z: 0 }, { x: 200, z: 0 }) * Math.min(ROUTE.slots + (great >= 2 * GREAT_STAGES ? 1 : 0), Math.max(0, ships - 2));
    for (const [k, n] of Object.entries(has) as [ProducerKind, number][]) for (let i = 0; i < n; i++) rate += pays(k, i);
    const made = works.reduce((a, w) => a + makes(w), 0);
    gold += rate * 5 + 0.75;
    blocks += made / 12;
    add(row.goldIn, 'town', rate * 5);
    add(row.goldIn, 'bubbles', 0.75);
    add(row.blocksIn, 'works', made / 12);
    if (t % 60 === 0) [bought, sold] = [Math.max(0, bought - 1), Math.max(0, sold - 1)];
    looks++;
    row.rate = rate;
    row.blocks = made;
    row.heldGold += (gold / (rate * 60) - row.heldGold) / looks;
    row.heldBlocks += (blocks / Math.max(1, made) - row.heldBlocks) / looks;
    const trip = t % 300;
    if (t > 480 && trip > 0 && trip <= 130) {
      if (trip === 130) {
        const k = Math.min(3, 1 + t / 1800);
        gold += 80 * k;
        blocks += 5 * k;
        add(row.goldIn, 'sea', 80 * k);
        add(row.blocksIn, 'sea', 5 * k);
      } else continue;
    }
    if (t < busy) continue;
    /** What a Block is worth to her now: by which of the two she is short of. */
    const worth = Math.max(10, Math.min(price(bought), (gold + rate * 120 + 20) / (blocks + made * 2 + 2)));
    const grow: Want[] = [];
    for (const [k, [b, seconds, from, most]] of Object.entries(LAY) as [ProducerKind, readonly [number, number, number, number]][]) {
      const n = has[k] ?? 0;
      if (t < from * 60 || n >= (most === 99 ? (e.cap ?? 99) : most)) continue;
      grow.push({ id: k, gold: 0, blocks: b, seconds, g: pays(k, n) * 60, b: 0, fresh: n === 0, done: () => void (has[k] = n + 1) });
    }
    for (const kind of WORK_KINDS) {
      const [b, from, price] = LAY_WORK[kind], nth = works.filter((w) => w.kind === kind).length;
      if (t > from && nth < 5 && works.length < (e.works ?? 99) && !(old && (kind === 'brickworks' || kind === 'factory'))) {
        const w = { kind, level: 1 as const, good: nth === 0, nth };
        grow.push({ id: kind === 'factory' ? 'factory' : 'works', gold: price, blocks: b, seconds: 20, g: 0, b: makes(w), done: () => void works.push(w) });
      }
    }
    if (!old)
      for (const w of works) {
        const p = levelPrice(w.kind, w.level);
        if (p) grow.push({ id: 'levels', gold: p.gold, blocks: p.blocks, seconds: 4, g: 0, b: makes(w, (w.level + 1) as 2 | 3) - makes(w), done: () => void w.level++ });
      }
    const back = (w: Want): number => ((w.gold + w.blocks * worth) * (w.fresh ? 0.4 : 1)) / (w.g + w.b * worth);
    const worthIt = grow.filter((w) => back(w) < patience).sort((a, b) => back(a) - back(b));
    const goals: Want[] = [];
    if (t > 480) {
      const kind = FLEET[ships];
      const now = t;
      if (tier < (kind ? SHIPS[kind].slip : 5)) goals.push({ id: 'shipyard', gold: 0, blocks: YARD[tier]!, seconds: 20, g: 0, b: 0, done: () => void (tier++ === 0 && (yard = now / 60)) });
      else if (kind) goals.push({ id: 'ships', gold: SHIPS[kind].price, blocks: 0, seconds: 8, g: 0, b: 0, done: () => void (++ships === FLEET.length && (fleet = now / 60)) });
      if (!old && ships >= 3 && great < GREATS.length * GREAT_STAGES) {
        const g = GREAT[GREATS[Math.floor(great / GREAT_STAGES)]!].stage;
        goals.push({ id: 'great works', gold: g.gold, blocks: g.blocks, seconds: 5, g: 0, b: 0, done: () => void great++ });
      }
      const open = tier >= 3 ? 3 : tier >= 2 ? 2 : 1;
      if (ships > 0 && ups < ships * open * 3) {
        const u = UPGRADE_PRICE[Math.min(open - 1, Math.floor(ups / 3 / ships))]!;
        goals.push({ id: 'fittings', gold: u.gold, blocks: u.blocks, seconds: 5, g: 0, b: 0, done: () => void ups++ });
      }
      if (ships > 0 && gear < gears.length) goals.push({ id: 'gear', gold: gears[gear]!, blocks: 0, seconds: 5, g: 0, b: 0, done: () => void gear++ });
    }
    const can = (w: Want): boolean => gold >= w.gold && blocks >= w.blocks;
    const wait = (w: Want): number => Math.max((w.gold - gold) / rate, w.blocks > blocks ? (made > 0 ? ((w.blocks - blocks) / made) * 60 : 1e9) : 0);
    const main = goals[0];
    const saving = main && wait(main) < 120 ? main : null;
    const spare = (w: Want): boolean => !saving || ((w.gold === 0 || gold - w.gold >= Math.min(gold, saving.gold)) && (w.blocks === 0 || blocks - w.blocks >= Math.min(blocks, saving.blocks)));
    const pick = (main && can(main) ? main : undefined) ?? worthIt.find((w) => can(w) && spare(w)) ?? goals.slice(1).find((w) => can(w) && spare(w) && w.gold < gold * 0.6);
    if (!pick) {
      const first = worthIt[0];
      const want = main && (!first || wait(main) < wait(first)) ? main : (first ?? main);
      if (want && blocks < want.blocks && gold > want.gold) {
        const n = Math.ceil(want.blocks - blocks);
        let p = 0;
        for (let i = 0; i < n; i++) p += price(bought + i);
        if (gold - p >= want.gold && p / n < 120) {
          gold -= p;
          blocks += n;
          bought += n;
          add(row.goldOut, 'Blocks', p);
          add(row.blocksIn, 'bought', n);
          busy = t + 5;
          continue;
        }
      }
      if (!old && want && gold < want.gold && blocks > want.blocks + 15 && blocks > made * 3) {
        const n = Math.min(10, Math.floor(blocks - want.blocks - 10));
        let p = 0;
        for (let i = 0; i < n; i++) p += sellOne(sold + i);
        if (p / n > 6) {
          gold += p;
          blocks -= n;
          sold += n;
          add(row.goldIn, 'sold', p);
          add(row.blocksOut, 'sold', n);
          busy = t + 5;
          continue;
        }
      }
      row.waited += 5;
      continue;
    }
    gold -= pick.gold;
    blocks -= pick.blocks;
    pick.done();
    busy = t + pick.seconds;
    const under = pick.id in LAY ? 'buildings' : pick.id;
    if (pick.gold > 0) add(row.goldOut, under, pick.gold);
    if (pick.blocks > 0) add(row.blocksOut, under, pick.blocks);
    row.buys++;
    row.longest = Math.max(row.longest, t - last);
    last = t;
  }
  return { rows, yard, fleet, built: { ...has }, levels: works.map((w) => w.level) };
}

/** The curves as a table (markdown), for the order's Result. */
export function table(p: Played): string {
  const f = (o: Record<string, number>): string => Object.entries(o).filter(([, v]) => v >= 0.5).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ') || '–';
  const head = '| from min | gold/s | Blocks/min | holds (min of income) gold · Blocks | buys | longest gap | waits | gold in | gold out | Blocks in | Blocks out |\n|---|---|---|---|---|---|---|---|---|---|---|';
  return [head, ...p.rows.map((r) => `| ${r.from} | ${r.rate.toFixed(1)} | ${r.blocks.toFixed(1)} | ${r.heldGold.toFixed(1)} · ${r.heldBlocks.toFixed(1)} | ${r.buys} | ${r.longest} s | ${r.waited} s | ${f(r.goldIn)} | ${f(r.goldOut)} | ${f(r.blocksIn)} | ${f(r.blocksOut)} |`)].join('\n');
}
