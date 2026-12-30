// Home's rules: landfall, settlers, gold, the crops' bubbles, felling, days and nights. Owner: Home.
// installHome() puts the rules other areas call onto the context; homeApi() is Home's part of the Empire.
//
// (Platform 29, Derek 2026-12-17) A building pays what it plainly says, the moment it stands: RATE (./tuning.ts),
// nothing else. No happiness, no goods carried between buildings, no plaza or neighbour bonus, no taught trades, no
// first night's spars. A Stall sells once the town makes anything to sell, anywhere (STALL_SELLS), and sells bread too
// (STALL_BREAD) once a Wheat field, a Windmill and a bakery stand.

import { mortarDue } from '../fighting/mortar-due';
import { runwayDue } from '../fighting/runway-due';
import { tellsOf } from './tells';
import { type CellKey, keyX, keyZ } from '@/core/grid';
import { EARNER_KINDS, HARBOUR_KINDS, isEarner, isHarbour } from '@/core/whole';
import { COLLECTION } from '@/guide/collection';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { LightMask } from '../../light';
import { type Empire, type Gathering, type Idea, type Producer, type ProducerKind, type Ripe, type Served, type SpecialPiece } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { stanceOf } from '../neighbours/towns';
import { BARN_REACH, BLOCK_EASE, BLOCK_WORKS, BOAT_EVERY, BOAT_GROWTH, FIRE_LEVELS, FIRST_BOAT, FIRST_SETTLERS, HANDS, JOB, PENCIL, RATE, RIPE_MIN, RIPE_SECONDS, RIPEN, SPECIAL, STALL_BREAD, STALL_SELLS, SWELL, TOWN_DAY } from '../tuning';
import { ALMANAC_GROWS, entryAt, heightBy, madeCost, newlyMade, playerContents, prizeNow, type PrizeTown, suggest } from './discover';
import { offered, type OfferFacts } from './offer';
import { ideasOf, type Ideas } from './ideas';
import { type Reach, reachOf } from './reach';
import { FLOOR } from '@/style/ground';
import { fieldShare } from '../sea/gear';
import { FIRST_DUSK, IN_BLOCKS, PIER_MORE, SERVES, SIZE } from './tuning';
import { IDLE } from '../shared/tuning';
import { customersAt, joinedOf, paidTo, roadTimes, sells, wouldJoin } from './roads';
import { beside, blocksAt, buyPrice, grows, isWork, joinedWorks, levelOfSize, sizeAt, leanOf, makingPrice, newMakes, paidAt, readWorks, reachTimes, sellPrice, shareOf, sizeTimes, topLevel, WORK_KINDS, WORKS_BAG, type WorkKind, type WorksBag } from './works';
import { ledgerApi } from '../shared/ledger';
import { FIRST_DAWN, skyAt } from '../sky';
import { takenOf } from '../places/taken';
import { givenOf } from './given';
import { holdShare } from '../sea/gear';
import { TAKEN } from '../places/tuning';

/** Home's rules the Empire's part reads beside the context's (kept here so the shared context need not grow). */
const homeOf = new WeakMap<Ctx, { wouldGrow(cells: readonly CellKey[], what: 'garden' | 'tree'): number; ideas: Ideas; offered(thing: string): boolean | undefined; reach: Reach; prizeTown(): PrizeTown; shownRate(): number; reached(): { towns: number; lights: number; areas: number }; works: WorksBag; paid: ReadonlyMap<string, { plain: number; share: number }>; joins(piece: string, cells: readonly CellKey[], n: number): ReturnType<NonNullable<Empire['joins']>> }>();

/** The sky of a game that opens at dawn (Home 02): its first dusk comes FIRST_DUSK seconds of play in. */
export function skyFromDawn(t: number): ReturnType<typeof skyAt> {
  return skyAt(t + FIRST_DAWN);
}

/** Growers ripen bonuses (design 7.2). */
const GROWERS = new Set<ProducerKind>(['wheat-field', 'orchard', 'paddock', 'herb-garden', 'hives']);

/** A height lies by her town (the Lookout cottage is offered only then): read from the town last seen. */
const heightOf = new WeakMap<Ctx, boolean>();

/**
 * (Platform 29) What each building pays now: its own RATE, plainly. A Stall pays RATE.stall once anything the town
 * makes stands anywhere (STALL_SELLS, or bread), and STALL_BREAD more while bread is made (a Wheat field, a Windmill
 * and a bakery, anywhere); with nothing to sell it pays nothing.
 */
export function plainRates(kinds: readonly ProducerKind[]): (kind: ProducerKind) => number {
  const has = new Set(kinds);
  const bread = has.has('wheat-field') && has.has('windmill') && has.has('bakery');
  const sells = bread || STALL_SELLS.some((k) => has.has(k));
  return (kind) => (kind === 'stall' ? (sells ? RATE.stall + (bread ? STALL_BREAD : 0) : 0) : RATE[kind]);
}

export function installHome(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  const ideas = ideasOf(ctx);
  /** Blocks before gold (Home 02): until the town knows gold, nothing pays gold. */
  const goldKnown = () => ideas.knows('gold');
  const payAll = ctx.pay;
  ctx.pay = (gold, at, why) => {
    if (goldKnown()) payAll(gold, at, why);
  };
  // (Home 18) The works' levels, what an older save keeps, and the market post's count (./works.ts).
  const works = readWorks(s.content[WORKS_BAG], s.played > 0, -1);
  // (Kept from the first moment played: a save without it is an older empire's.)
  if (s.played > 0) s.content[WORKS_BAG] = works;
  const plainPrice = ctx.blockPrice;
  ctx.blockPrice = (n) => (ctx.realm.count('marketpost') > 0 ? buyPrice(n, s.bought.blocks, works.sold) : plainPrice(n));
  /** (Home 33) Blocks a minute her works make (before a charter's share), as the last count found them. */
  let made = 0;
  /** Works of hers that stand nowhere now (held, or in ruins): each as a new one, so nothing is cheaper for being taken up. */
  const laidUp = (): number => WORK_KINDS.reduce((n, k) => n + Math.max(0, (s.owned[k] ?? 0) - (s.lost.specials[k] ?? 0) - ctx.found.filter((p) => p.kind === k).length) * newMakes(k), 0);
  const plainSpecial = ctx.specialPrice;
  ctx.specialPrice = (p) => (isWork(p) ? makingPrice(made + laidUp(), newMakes(p)) : plainSpecial(p));
  /** The works standing at the last count, and how many of each kind were written off by then. */
  let stood: ReadonlySet<string> | null = null;
  const gone: Partial<Record<string, number>> = {};
  /**
   * A yard whose house was built onto has a new smallest cell, so a new key: its level goes with it. (Home 40) So does the
   * level of one taken up, to the next of its kind she sets down: she gets back all she built. One lost as a ruin keeps none.
   */
  function carryLevels(): void {
    const keys = new Set(ctx.found.map((p) => p.key)), was = stood;
    stood = keys;
    const lies = (k: string): boolean => ctx.world?.blocks.get(Number(k.slice(k.indexOf('@') + 1)) as CellKey)?.kind === k.slice(0, k.indexOf('@'));
    for (const kind of WORK_KINDS) {
      const lost = s.lost.specials[kind] ?? 0, more = lost - (gone[kind] ?? lost);
      gone[kind] = lost;
      if (more > 0) for (const k of Object.keys(works.level).filter((k) => k.startsWith(`${kind}@`) && !keys.has(k) && !lies(k)).slice(-more)) delete works.level[k];
    }
    for (const p of was ? ctx.found : []) {
      if (!isWork(p.kind) || was!.has(p.key) || works.level[p.key]) continue;
      const k = Object.keys(works.level).filter((k) => k.startsWith(`${p.kind}@`) && !keys.has(k) && !lies(k)).at(-1);
      if (!k) continue;
      works.level[p.key] = works.level[k]!;
      delete works.level[k];
    }
    for (const [k, level] of Object.entries(works.level)) {
      if (keys.has(k)) continue;
      const kind = k.slice(0, k.indexOf('@')), c = Number(k.slice(k.indexOf('@') + 1)) as CellKey;
      const to = ctx.found.find((p) => p.kind === kind && !works.level[p.key] && Math.abs(keyX(p.anchor) - keyX(c)) <= 1 && Math.abs(keyZ(p.anchor) - keyZ(c)) <= 1);
      if (!to) continue;
      works.level[to.key] = level;
      delete works.level[k];
    }
  }
  /** (Home 38) How far she reaches: the towns that joined her, the lighthouses lit (a fort's by its nation beaten). Read from the save alone. */
  const reached = (): { towns: number; lights: number; areas: number } => ({
    towns: Object.values(s.towns).filter((t) => t.joined).length,
    lights: s.relit.length + s.forts.filter((f) => s.nations[f.id]?.beaten && !s.relit.some((r) => r.id === `fort:${f.id}`)).length,
    // (Sea 49) The areas she discovered (src/life/lights/sea/areas/areas.rules.ts keeps them; home is not among them).
    areas: (s.content.areas as { found?: readonly string[] } | undefined)?.found?.length ?? 0,
  });
  const timesOf = (r: { towns: number; lights: number; areas: number }): number => reachTimes(r.towns + r.lights, r.areas);
  const times = (): number => timesOf(reached());
  /** What `times` was as the rates were last made. */
  let timesThen = 1;
  /** People counted: those whose homes stand on clear land (a lost light's people sleep with its land). */
  function awake(): number {
    return Math.min(s.people, ctx.homes);
  }
  /** Home 03b, 12c: every home is lived in the moment it stands; the homes fill in the order built. */
  const reach = reachOf(ctx);
  /** What offering in turn reads of the town now. */
  function offerFacts(): OfferFacts {
    const built = new Set<string>([...ctx.found.map((p) => p.kind), ...s.discovered]);
    for (const [p, n] of Object.entries(s.bought.specials)) if ((n ?? 0) > 0) built.add(p);
    return { knows: (i) => ideas.knows(i), people: awake(), built };
  }
  const offeredNow = (thing: string) => (thing === 'mortar' ? mortarDue(s) : thing === 'runway' ? runwayDue(s) && goldKnown() : isHarbour(thing) || isEarner(thing) ? ctx.realm.due(thing) && goldKnown() : offered(thing, offerFacts()));
  /** (Home 30) The size of the works each joined one is part of, by key. */
  let joined = new Map<string, number>();
  /** (Home 43) What each building's pay was made of: what one more customer would make it (`wouldEarn`). */
  const paid = new Map<string, { plain: number; share: number }>();
  function restaff(): void {
    // Every building of each of her towns pays its plain rate from the moment it stands (Home 12, Platform 29).
    const n = Math.max(1, ctx.homeTownsAt.length);
    const peopleIn = new Array<number>(n).fill(0);
    // The homes fill in the order they were built, every one of them (Home 12c).
    for (const [id, k] of reach.filled()) peopleIn[ctx.houseTown.get(id) ?? 0]! += k;
    ctx.townPeople = peopleIn;
    const rateOf = plainRates(ctx.found.map((p) => p.kind));
    const world = (timesThen = times());
    ctx.rate = 0;
    if (works.kept === -1 && ctx.ownerWorld) works.kept = ctx.ownerWorld.nextSeq;
    carryLevels();
    // (Home 39) What each is worth by itself: its size, and the houses its roads bring it (./roads.ts).
    const { by } = joinedOf(ctx);
    const worth = new Map(ctx.found.map((p) => [p.key, sizeTimes(p.kind, p.cells) * roadTimes(p.kind, by.get(p.key)?.houses.length ?? 0)]));
    // (Home 33) One of a kind pays in full, each further one, whichever town it is in, less (./works.ts shareOf): the one worth most
    // first (Home 39), of two alike the older.
    // (Home 43) By what each really pays, her settlement's charter with it: so nothing one of them gains ever makes the town earn less.
    const more = new Map(ctx.found.map((p) => [p.key, ctx.realm.share(p.kind, ctx.homeTownsAt[ctx.producerTown.get(p.key) ?? 0]?.id ?? '') * fieldShare(ctx.s.content.shop, p.kind)]));
    const pays = (key: string): number => worth.get(key)! * more.get(key)!;
    const nths = new Map<string, number>(), before = new Map<string, number>();
    for (const p of [...ctx.found].sort((a, b) => pays(b.key) - pays(a.key))) {
      const nth = before.get(p.kind) ?? 0;
      before.set(p.kind, nth + 1);
      nths.set(p.key, nth);
    }
    paid.clear();
    ctx.list = ctx.found.map((p): Producer => {
      const nth = nths.get(p.key)!;
      const share = shareOf(p.kind, nth);
      // (Home 18) Her settlement's charter: its buildings' gold, or its works' Blocks.
      const charter = more.get(p.key)!;
      const plain = rateOf(p.kind) * sizeTimes(p.kind, p.cells), r = isWork(p.kind) ? 0 : paidTo(p.kind, plain, share * charter * world, by.get(p.key)?.houses.length ?? 0);
      paid.set(p.key, { plain, share: share * charter * world });
      ctx.rate += r;
      const out: Producer = { key: p.key, kind: p.kind, at: p.at, rate: r, staffed: true, share };
      if (isWork(p.kind)) {
        const level = works.level[p.key] ?? 1, good = p.good === true;
        out.work = { blocks: blocksAt(p.kind, level, good, charter), level, good, next: level < topLevel(p.kind) ? { gold: 0, blocks: 0, makes: blocksAt(p.kind, (level + 1) as 2 | 3, good, charter) } : null };
      }
      return out;
    });
    // (Home 30) Works of a kind side by side are one: the oldest makes the level they come to together, and never less than they
    // made each by itself.
    joined = new Map();
    for (const group of joinedWorks(ctx.found)) {
      const all = group.map((p) => ctx.list.find((q) => q.key === p.key)!), head = all[0]!, kind = group[0]!.kind as WorkKind;
      const size = group.reduce((n, p) => n + sizeAt(kind, works.level[p.key] ?? 1), 0), { level } = levelOfSize(kind, size);
      const good = group.some((p) => p.good === true), more = ctx.realm.share(kind, ctx.homeTownsAt[ctx.producerTown.get(head.key) ?? 0]?.id ?? '');
      const alone = all.reduce((n, q) => n + q.work!.blocks, 0);
      const at = (l: 1 | 2 | 3): number => Math.max(alone, blocksAt(kind, l, good, more));
      const next = level < topLevel(kind) && at((level + 1) as 2 | 3) > at(level) ? { gold: 0, blocks: 0, makes: at((level + 1) as 2 | 3) } : null;
      head.work = { blocks: at(level), level, good, next };
      for (const q of all.slice(1)) q.work = { blocks: 0, level, good, next: null, of: head.key };
      for (const p of group) joined.set(p.key, size);
    }
    // (Home 33) What a level costs: by the Blocks a minute it adds, and all she makes already.
    const workers = ctx.list.filter((p) => p.work), plain = (p: Producer): number => ctx.realm.share(p.kind, ctx.homeTownsAt[ctx.producerTown.get(p.key) ?? 0]?.id ?? '');
    made = workers.reduce((n, p) => n + p.work!.blocks / plain(p), 0);
    const all = made + laidUp();
    for (const p of workers) if (p.work!.next) p.work!.next.gold = makingPrice(all, (p.work!.next.makes - p.work!.blocks) / plain(p));
    // A friendly town's route pays a steady rate (no workers of the player's: her crew sails it).
    const shore = ctx.landingAt();
    for (const t of ctx.townList) {
      if (stanceOf(ctx.townOf(t.id).standing) !== 'friendly' || shore === null) continue;
      ctx.rate += RATE.route;
      ctx.list.push({ key: `route@${t.id}`, kind: 'route', at: shore, rate: RATE.route, staffed: true });
    }
    // A ship of the player's on a route to a friendly town (Stage 4): its plain rate (Platform 29: not by standing).
    // (Home 18) By how far she sails, nothing while she mends after a robbery (./realm.ts).
    for (const { ship, pays, robbed } of shore === null ? [] : ctx.realm.routes()) {
      // (Fighting 23 §5) A big hold: her route's gold × GEAR_FX.hold.
      const rate = robbed > 0 ? 0 : pays * holdShare(s.content.shop, String(ship));
      ctx.rate += rate;
      ctx.list.push({ key: `ship@${ship}`, kind: 'route', at: shore!, rate, staffed: true });
    }
    // (World 08) A guarded place she has taken pays a steady rate, shown in her gold a second (no coin: ../places).
    for (const p of shore === null ? [] : takenOf(ctx)) {
      ctx.rate += TAKEN.rate;
      ctx.list.push({ key: `place@${p.id}`, kind: 'route', at: shore!, rate: TAKEN.rate, staffed: true });
    }
    // (Home 35) A mended ruin that earns: its own steady rate.
    for (const g of givenOf(ctx)) {
      if (g.gold <= 0) continue;
      ctx.rate += g.gold;
      ctx.list.push({ key: g.key, kind: 'route', at: g.at, rate: g.gold, staffed: true });
    }
    // Blocks before gold (Home 02): the town earns nothing until it knows gold (a seller stands, gold is held).
    ideas.notice();
    if (!goldKnown()) {
      ctx.rate = 0;
      for (const p of ctx.list) p.rate = 0;
    }
    ctx.byKey = new Map(ctx.list.map((p) => [p.key, p]));
  }
  /** Seconds a ripe bubble has waited (play up to SWELL.playMax, and time away up to the away limit). */
  function waited(key: string): number {
    const w = s.swell[key];
    return w ? Math.min(SWELL.playMax, w.play) + w.away : 0;
  }
  /** A bubble's size by how long it has waited: plain, plump, heavy, bursting (Round A, proposal 10). */
  function sizeOf(key: string): 0 | 1 | 2 | 3 {
    const t = waited(key);
    return t >= SWELL.sizes[3] ? 3 : t >= SWELL.sizes[2] ? 2 : t >= SWELL.sizes[1] ? 1 : 0;
  }
  function ripeGold(p: Producer): number {
    if (!goldKnown()) return 0;
    // Its worth when it ripens, and half its grower's rate for every second it has waited since.
    const swell = SWELL.perSecond * p.rate * waited(p.key);
    // (Home 33) A further one of its kind ripens less too.
    return Math.round(Math.max(1, RIPE_MIN * (p.share ?? 1), RIPE_SECONDS * p.rate) + swell);
  }
  function barnFor(p: Producer): Producer | null {
    const x = keyX(p.at), z = keyZ(p.at);
    for (const b of ctx.list) if (b.kind === 'barn' && b.staffed && (keyX(b.at) - x) ** 2 + (keyZ(b.at) - z) ** 2 <= BARN_REACH * BARN_REACH) return b;
    return null;
  }
  // (Home 10c) The shown rate: the steady rate and what the town gathered by itself ('auto') in the last
  // SHOWN.window seconds of play, over that window (over the play since the load while there has been less,
  // but never over less than SHOWN.least, so one early pay does not read as a fortune). Not saved: after a
  // load it starts from the steady rate and fills in. Only the count reads it; everything else keeps `rate`.
  const SHOWN = { window: 120, least: 30 } as const;
  const autoPaid: { at: number; gold: number }[] = [];
  const loadedAt = s.played;
  function shownRate(): number {
    const from = s.played - SHOWN.window;
    while (autoPaid.length > 0 && autoPaid[0]!.at <= from) autoPaid.shift();
    // (Home 33) Resting, the town works at a quarter: said as it is paid.
    const rate = ctx.rate * (ctx.resting() ? IDLE.share : 1);
    if (autoPaid.length === 0) return rate;
    let sum = 0;
    for (const a of autoPaid) sum += a.gold;
    return rate + sum / Math.min(SHOWN.window, Math.max(SHOWN.least, s.played - loadedAt));
  }
  function gather(key: string, by: 'tap' | 'auto'): Gathering | null {
    const i = s.ripe.indexOf(key);
    const p = ctx.byKey.get(key);
    if (i < 0 || !p) return null;
    const gold = ripeGold(p);
    const crew = sizeOf(key) + 1;
    s.ripe.splice(i, 1);
    delete s.swell[key];
    const id = s.nextGathering++;
    // (Home 10b) A tap pays at the tap, at the crop: its coin rises there and the count moves with it. What a barn
    // gathers by itself is paid now too, quietly: why 'auto', no coin.
    if (by === 'auto') {
      const barn = barnFor(p);
      ctx.pay(gold, barn ? barn.at : p.at, 'auto');
      if (gold > 0) autoPaid.push({ at: s.played, gold });
    } else ctx.pay(gold, p.at, 'gather');
    // The orchard's apples picked: the town knows the orchard.
    if (p.kind === 'orchard') ideas.mark('orchard');
    emit('changed', null);
    return { id, key, kind: p.kind, gold, stops: [p.at], crew };
  }
  /** A load carried in (a trader's deal: src/empire/lights/neighbours): paid at its last stop. */
  function carried(id: number, stop: number): void {
    const i = s.carrying.findIndex((c) => c.id === id);
    if (i < 0) return;
    const c = s.carrying[i]!;
    if (stop < c.last) return;
    s.carrying.splice(i, 1);
    ctx.pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
    if (c.deal) ctx.dealDone(c.deal.town);
    emit('changed', null);
  }
  function ripen(dt: number): boolean {
    let changed = false;
    for (const p of ctx.list) {
      if (!p.staffed || !GROWERS.has(p.kind)) continue;
      if (s.ripe.includes(p.key)) {
        // A ripe bubble left alone goes on swelling; a barn beside it gathers it once it is plump.
        const w = (s.swell[p.key] ??= { play: 0, away: 0 });
        const before = sizeOf(p.key);
        w.play += dt;
        if (sizeOf(p.key) !== before) changed = true;
        if (sizeOf(p.key) >= 1 && barnFor(p)) {
          gather(p.key, 'auto');
          changed = true;
        }
        continue;
      }
      const g = (s.grow[p.key] ?? 0) + dt;
      if (g < RIPEN) {
        s.grow[p.key] = g;
        continue;
      }
      s.grow[p.key] = 0;
      s.ripe.push(p.key);
      s.swell[p.key] = { play: 0, away: 0 };
      changed = true;
      emit('ripe', { key: p.key });
    }
    for (let i = s.carrying.length - 1; i >= 0; i--) {
      const c = s.carrying[i]!;
      if (c.due > s.played) continue;
      s.carrying.splice(i, 1);
      ctx.pay(c.gold, c.at, c.deal ? 'deal' : 'gather');
      if (c.deal) ctx.dealDone(c.deal.town);
      changed = true;
    }
    return changed;
  }
  /** The sky's parts as they pass: the first night falls and ends (Platform 29: it asks nothing and holds nothing up). */
  function sky(part: 'day' | 'dusk' | 'night' | 'dawn', progress: number): void {
    const n = s.night;
    if (n.first === 'before' && part === 'night') n.first = 'night';
    if (n.first !== 'night') return;
    if (part === 'night') {
      n.progress = Math.max(n.progress, Math.min(1, progress));
      return;
    }
    if (part === 'dusk') return;
    // Dawn: the first night is over.
    n.first = 'done';
    n.progress = 1;
    ctx.checkChapter();
    emit('changed', null);
  }
  /** What the town is now, for what a Discovery pays (prizeNow). */
  function prizeTown(): PrizeTown {
    return { knowsGold: goldKnown(), sold: ideas.sold(), made: s.discovered.length };
  }
  function discover(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    heightOf.set(ctx, heightBy(shape));
    const made = new Set(s.discovered);
    for (const entry of newlyMade(playerContents(shape, dressing, mask, s, ctx.owner), made)) {
      // Priced from what the player's own building cost (a thing of free ground pays the least), as the town is now.
      const cost = madeCost(entry, shape, dressing, s);
      let plot = false;
      let at = entryAt(entry, shape, dressing) ?? ctx.found[0]?.at ?? 0;
      // Built inside the town's pencil within its time: the prize is half as much again (Round A, proposal 8).
      const pen = ctx.pencilled;
      if (pen && pen.entry === entry.id) {
        const near = nearestHolding(entry.id, shape, pen.at) ?? at;
        const d = Math.hypot(keyX(near) - keyX(pen.at), keyZ(near) - keyZ(pen.at));
        if (s.played - pen.since <= PENCIL.within && d <= PENCIL.reach) {
          plot = true;
          at = near;
        }
        ctx.pencilled = null;
      }
      // Blocks before gold (Home 02), and Blocks only until the first sale (Home 06a5).
      const prize = prizeNow(cost, prizeTown(), plot);
      s.discovered.push(entry.id);
      s.blocksIn += prize.blocks;
      s.gold += prize.gold;
      emit('discovered', { entry: entry.id, at, gold: prize.gold, blocks: prize.blocks });
      emit('blocks', { at, n: prize.blocks, why: 'discovery' });
    }
  }
  /** The cell of the structure holding a role entry nearest `to` (null for an entry the dressing proves). */
  function nearestHolding(entry: string, shape: ShapePlan, to: CellKey): CellKey | null {
    const e = COLLECTION.find((x) => x.id === entry);
    if (!e || !('role' in e.proof)) return null;
    let best: CellKey | null = null;
    let bd = Infinity;
    for (const [id, r] of shape.roles) {
      if (r.role !== e.proof.role) continue;
      for (const c of shape.structures.get(id)?.cells ?? []) {
        const d = (keyX(c) - keyX(to)) ** 2 + (keyZ(c) - keyZ(to)) ** 2;
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
    }
    return best;
  }
  /**
   * Seconds between boats: BOAT_EVERY, slower as the town grows past its first twelve (Stage 4: word of a big town
   * travels slower than the first boats).
   */
  function boatEvery(): number {
    return BOAT_EVERY * (1 + Math.max(0, s.people - FIRST_SETTLERS) / BOAT_GROWTH);
  }
  /** Seconds of play until the next boat lands, or null when none is coming: FIRST_BOAT after homes first stand empty, then one every boatEvery() while they stay empty. */
  function boatDue(): number | null {
    if (s.sail) return Math.max(0, s.sail.landsAt - s.played);
    if (awake() >= ctx.homes) return null;
    const since = s.emptySince ?? s.played;
    const at = Math.max(since + FIRST_BOAT, s.lastBoat === null ? -Infinity : s.lastBoat + boatEvery());
    return Math.max(0, at - s.played);
  }
  /** Each block works makes its Blocks (`work.blocks` in each BLOCK_WORKS.every seconds of play), one at a time. */
  function cutTick(dt: number): boolean {
    let changed = ctx.realm.tick();
    // (Home 38) A town joined or a light lit since: every building pays more from now.
    if (times() !== timesThen) {
      ctx.restaff();
      changed = true;
    }
    // (Home 18) The post's sold count eases home a step a minute, as the bought one does (clock.ts).
    if (s.content[WORKS_BAG] !== works) s.content[WORKS_BAG] = works;
    // (Home 30) Each post more brings it home one time faster (clock.ts too).
    const ease = works.sold > 0 ? BLOCK_EASE / Math.max(1, ctx.realm.count('marketpost')) : BLOCK_EASE;
    while (works.sold > 0 && s.played - works.eased >= ease) {
      works.sold--;
      works.eased += ease;
      changed = true;
    }
    if (works.sold === 0) works.eased = s.played;
    for (const p of ctx.list) {
      if (!isWork(p.kind) || !p.work) continue;
      let t = (s.cut[p.key] ?? 0) + dt * p.work.blocks;
      while (t >= BLOCK_WORKS.every) {
        t -= BLOCK_WORKS.every;
        ctx.addBlocks(1, p.at, p.kind);
        changed = true;
      }
      s.cut[p.key] = t;
    }
    // (Home 35) A mended ruin that makes Blocks.
    for (const g of givenOf(ctx)) {
      if (g.blocks <= 0) continue;
      const t = (s.cut[g.key] ?? 0) + dt * g.blocks, n = Math.floor(t / 60);
      s.cut[g.key] = t - n * 60;
      if (n > 0) ctx.addBlocks(n, g.at, 'ruin');
      changed ||= n > 0;
    }
    return changed;
  }
  /**
   * (Platform 29) A tree felled where she clicks: it comes down at once, its Block arrives, and a sapling stands there
   * until it is a tree again (HANDS.saplingDays town days). Only trees in the light that are not a building's (an
   * orchard's) and not already a sapling; and not before the first roof (Home 04). Null: not one she may fell now.
   */
  function fell(cell: CellKey): { blocks: number } | null {
    if (ctx.homes === 0 || !ctx.trees.includes(cell) || s.stumps.some((t) => t.at === cell)) return null;
    s.stumps.push({ at: cell, back: s.played + HANDS.saplingDays * TOWN_DAY });
    ctx.addBlocks(HANDS.fellBlocks, cell, 'felling');
    emit('changed', null);
    return { blocks: HANDS.fellBlocks };
  }
  /** The trees she may fell now (see `fell`). */
  function fellable(): CellKey[] {
    if (ctx.homes === 0) return [];
    const stumps = new Set(s.stumps.map((t) => t.at));
    return ctx.trees.filter((c) => !stumps.has(c));
  }
  /** (Home 30) What `n` more of a kind set beside one of hers make of it (`Empire.joins`). */
  function joins(piece: string, cells: readonly CellKey[], n: number): ReturnType<NonNullable<Empire['joins']>> {
    const kind = piece === 'dock' ? 'pier' : piece;
    if (!grows(kind)) return null;
    let was = 0, size = n, blocks = 0, head: Producer | null = null;
    const met = new Set<string>();
    for (const p of ctx.found) {
      if (p.kind !== kind || !beside(p.cells, cells)) continue;
      const q = ctx.byKey.get(p.key), key = q?.work?.of ?? p.key;
      if (!q || met.has(key)) continue;
      met.add(key);
      head ??= ctx.byKey.get(key) ?? q;
      const its = kind === 'pier' ? p.cells.length : (joined.get(p.key) ?? sizeAt(kind, q.work?.level ?? 1));
      was = Math.max(was, levelOfSize(kind, its).level);
      size += its;
      blocks += ctx.byKey.get(key)?.work?.blocks ?? 0;
    }
    if (!head) return null;
    const now = levelOfSize(kind, size);
    if (now.level === was && now.more === null) return null;
    const level = now.level > was ? now.level : ((was + 1) as 2 | 3), share = (kind === 'pier' ? (head.share ?? 1) : 1) * ctx.realm.share(kind, ctx.homeTownsAt[ctx.producerTown.get(head.key) ?? 0]?.id ?? '');
    return {
      kind, level, more: now.level > was ? 0 : now.more!,
      gold: kind === 'pier' ? paidAt(plainRates(ctx.found.map((p) => p.kind))('pier') * (1 + (size + (now.level > was ? 0 : now.more!) - 1) / PIER_MORE), share * times()) : 0,
      // (Home 33) Never less than each by itself.
      blocks: kind === 'pier' ? 0 : Math.max(blocks + blocksAt(kind, 1, false, share) * n, blocksAt(kind, level, head.work?.good ?? false, share)),
    };
  }
  /** (Home 39) What her fields of these kinds, or orchards, pay more with these squares laid (`Empire.wouldGrow`). */
  function wouldGrow(cells: readonly CellKey[], what: 'garden' | 'tree'): number {
    const w = ctx.world, fresh = w ? cells.filter((c) => (what === 'garden' ? w.floors.get(c) !== 'garden' : !w.blocks.has(c))) : [];
    if (!w || !fresh.length || !goldKnown()) return 0;
    const near = (a: CellKey, b: CellKey): boolean => {
      const dx = Math.abs(keyX(a) - keyX(b)), dz = Math.abs(keyZ(a) - keyZ(b));
      return what === 'garden' ? dx + dz === 1 : (dx === 2 || dz === 2) && dx % 2 === 0 && dz % 2 === 0 && dx <= 2 && dz <= 2;
    };
    const met = ctx.found.filter((p) => (what === 'garden' ? p.kind === 'wheat-field' || p.kind === 'herb-garden' : p.kind === 'orchard') && fresh.some((c) => p.cells.some((d) => near(c, d))));
    let kind = met.find((p) => p.kind === 'wheat-field')?.kind ?? met[0]?.kind ?? null;
    const size = met.reduce((n, p) => n + p.cells.length, 0) + fresh.length;
    // (A field where there was none: four squares or more by a Windmill.)
    if (!kind && what === 'garden' && size >= FLOOR.wheatCells && ctx.found.some((p) => p.kind === 'windmill' && fresh.some((c) => p.cells.some((m) => Math.abs(keyX(c) - keyX(m)) + Math.abs(keyZ(c) - keyZ(m)) <= FLOOR.wheatReach)))) kind = 'wheat-field';
    if (!kind) return 0;
    // All of the kind as they would be, the biggest paid in full.
    const all = (sizes: number[]): number => sizes.sort((a, b) => b - a).reduce((n, x, i) => n + Math.max(1, x / SIZE[kind!]!) * shareOf(kind!, i), 0);
    const rest = ctx.found.filter((p) => p.kind === kind && !met.includes(p)).map((p) => p.cells.length), was = ctx.found.filter((p) => p.kind === kind).map((p) => p.cells.length);
    const at = met[0]?.key ?? '', more = ctx.realm.share(kind, ctx.homeTownsAt[ctx.producerTown.get(at) ?? 0]?.id ?? '') * fieldShare(ctx.s.content.shop, kind);
    return Math.max(0, all([...rest, size]) - all(was)) * RATE[kind] * more * times();
  }
  homeOf.set(ctx, { wouldGrow, ideas, joins, offered: offeredNow, reach, prizeTown, reached, shownRate, works, paid });
  Object.assign(ctx, { awake, restaff, waited, sizeOf, ripeGold, barnFor, gather, carried, ripen, sky, discover, nearestHolding, boatEvery, boatDue, cutTick, fell, fellable });
}

/** The Empire's own `knows`, to the town's facts for what a Discovery pays (discoveryPays). */
const prizeTownOf = new WeakMap<object, () => PrizeTown>();

/**
 * (Home 06a5) What a Discovery of a building that cost `cost` blocks would pay now, as the rules will pay it
 * (`plot`: made inside its pencilled plot in time): the card's and the almanac's one question. Null for an
 * Empire these rules did not make.
 */
export function discoveryPays(e: Pick<Empire, 'knows'>, cost: number, plot = false): { blocks: number; gold: number } | null {
  const town = prizeTownOf.get(e.knows);
  return town ? prizeNow(cost, town(), plot) : null;
}

export function homeApi(ctx: Ctx): Partial<Empire> {
  /** (Home 18) How many of a kind stand in the town nearest a place (her landing's when none is given); (Home 33) of what pays gold, in all her towns, as it is paid. */
  const inTown = (kind: ProducerKind, at: { x: number; z: number } | null): number => {
    if (!isWork(kind)) return ctx.found.filter((p) => p.kind === kind).length;
    let town = 0, bd = Infinity;
    if (at)
      ctx.homeTownsAt.forEach((t, i) => {
        const d = (t.x - at.x) ** 2 + (t.z - at.z) ** 2;
        if (d < bd) [bd, town] = [d, i];
      });
    return ctx.found.filter((p) => p.kind === kind && (ctx.producerTown.get(p.key) ?? 0) === town).length;
  };
  /** The town nearest a place (her landing's when none is given). */
  const townAt = (at: { x: number; z: number } | null): string => {
    let best = ctx.homeTownsAt[0]?.id ?? '', bd = Infinity;
    if (at) for (const t of ctx.homeTownsAt) if ((t.x - at.x) ** 2 + (t.z - at.z) ** 2 < bd) [bd, best] = [(t.x - at.x) ** 2 + (t.z - at.z) ** 2, t.id];
    return best;
  };
  const s = ctx.s;
  const emit = ctx.emit;
  const home = homeOf.get(ctx)!;
  const ledger = ledgerApi(ctx);
  const knows = (idea: Idea): boolean => home.ideas.knows(idea);
  prizeTownOf.set(knows, home.prizeTown);
  let servedNow: { of: object; list: readonly Served[] } | null = null;
  return {
    // (Platform 29) Felling where she clicks: the tree comes down and its Block arrives.
    fell: (cell) => ctx.fell(cell),
    fellable: () => ctx.fellable(),
    // Ideas (Home 02).
    knows,
    teach: (idea: Idea) => home.ideas.teach(idea),
    // Blocks before gold (Home 02).
    get firstDusk() {
      return FIRST_DUSK;
    },
    get played() {
      return s.played;
    },
    // (Slice 04d, Derek: "Stalls should only cost 1 block.") Every Stall is a Block, as a house is: never gold.
    // (Slice 04e) And every Windmill is 2 Blocks (IN_BLOCKS).
    priceInBlocks: (p) => (p === 'stall' || p === 'windmill' ? (IN_BLOCKS[p] ?? null) : null),
    buyBlocks(n) {
      if (!home.ideas.knows('gold')) return false;
      const sold = home.works.sold;
      const was = s.bought.blocks;
      if (!ledger.buyBlocks!(n)) return false;
      // (Home 18) What she sold at the post is walked back first: only the rest leans the price up.
      const back = Math.min(sold, Math.floor(n));
      home.works.sold = sold - back;
      s.bought.blocks = was + Math.floor(n) - back;
      return true;
    },
    // (Home 18) The works, the falling pay, the market post (./works.ts).
    paysNext(kind, at, good = false, cells = []) {
      const n = ctx.found.filter((p) => p.kind === kind).length;
      const share = shareOf(kind, n), more = ctx.realm.share(kind, townAt(at ?? null)) * fieldShare(ctx.s.content.shop, kind);
      if (isWork(kind)) return { gold: 0, blocks: blocksAt(kind, 1, good, share * more), share };
      const kinds = ctx.found.map((p) => p.kind);
      return { gold: paidTo(kind, plainRates([...kinds, kind])(kind), share * more * reachTimes(home.reached().towns + home.reached().lights, home.reached().areas), sells(kind) ? customersAt(ctx, cells) : 0), blocks: 0, share };
    },
    joins: (piece, cells, n = 1) => home.joins(piece, cells, n),
    standing: (kind, at) => inTown(kind, at),
    worksOffered() {
      const stands = (k: ProducerKind): boolean => ctx.found.some((p) => p.kind === k) || s.discovered.includes(k);
      const first = home.offered('sawpit') !== false;
      return [...WORK_KINDS.filter((k) => (ctx.s.owned[k as 'factory'] ?? 0) > 0 || stands(k) || (k === 'factory' ? stands('brickworks') : k === 'brickworks' ? stands('sawpit') || stands('quarry') : first)), ...[...EARNER_KINDS, ...HARBOUR_KINDS, 'runway' as const].filter((k) => home.offered(k))];
    },
    growWork(key) {
      const p = ctx.byKey.get(key);
      const next = p?.work?.next;
      if (!p?.work || !next || s.gold < next.gold || ctx.blocksLeft() < next.blocks) return false;
      s.gold -= next.gold;
      s.lost.blocks += next.blocks; // spent, outside the world
      home.works.level[key] = (p.work.level + 1) as 2 | 3;
      ctx.restaff();
      emit('changed', null);
      return true;
    },
    market: () => ({
      stands: ctx.realm.count('marketpost') > 0,
      lean: leanOf(s.bought.blocks, home.works.sold),
    }),
    realm: ctx.realm,
    sellPrice: (n) => sellPrice(Math.max(0, Math.floor(n)), s.bought.blocks, home.works.sold),
    sellBlocks(n) {
      n = Math.floor(n);
      if (ctx.realm.count('marketpost') === 0 || !(n >= 1) || ctx.blocksLeft() < n) return false;
      const gold = sellPrice(n, s.bought.blocks, home.works.sold), back = Math.min(s.bought.blocks, n);
      s.bought.blocks -= back;
      if (home.works.sold === 0) home.works.eased = s.played;
      home.works.sold += n - back;
      s.lost.blocks += n;
      // (Told of as any sum that comes in at once: its coins pour out at the post.)
      const post = [...(ctx.ownerWorld ?? ctx.world)?.blocks ?? []].find(([, b]) => b.kind === 'marketpost');
      s.gold += gold;
      if (post) emit('earned', { at: post[0], gold, why: 'deal' });
      emit('changed', null);
      return true;
    },
    buySpecial(p) {
      const blocks = p === 'stall' || p === 'windmill' ? IN_BLOCKS[p] : undefined;
      if (blocks === undefined) return ledger.buySpecial!(p);
      if (SPECIAL[p].chapter > s.chapter || ctx.blocksLeft() < blocks) return false;
      s.lost.blocks += blocks; // spent, outside the world
      s.owned[p] = (s.owned[p] ?? 0) + 1;
      s.bought.specials[p] = (s.bought.specials[p] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
    get rate() {
      return ctx.rate;
    },
    get shownRate() {
      return home.shownRate();
    },
    tells: (cell, id, cells) => {
      const x = tellsOf(ctx, cell, id, cells);
      if (!x || x.gold <= 0) return x;
      const r = home.reached(), at = ctx.found.find((p) => p.kind === x.kind && p.cells === x.cells), times = reachTimes(r.towns + r.lights, r.areas);
      const houses = at && joinedOf(ctx).by.get(at.key)?.houses.length || 0, brings = at ? roadTimes(at.kind, houses) : 1;
      return { ...x, reach: { ...r, times }, own: x.gold / times / brings, ...(at && sells(at.kind) ? { roads: { houses, most: SERVES[at.kind]!, adds: brings - 1 } } : {}) };
    },
    // (Home 39) Who the roads serve, and what one house, square of road or of field more would do.
    served: () => {
      const joined = joinedOf(ctx), { by, roads } = joined, out: Served[] = [];
      if (servedNow?.of === joined) return servedNow.list;
      for (const p of ctx.found) {
        if (!sells(p.kind)) continue;
        const on = by.get(p.key), houses = on?.houses ?? [];
        out.push({ key: p.key, kind: p.kind, cells: p.cells, road: on ? on.roads.flatMap((r) => roads[r]!.cells) : [], houses, most: SERVES[p.kind]!, adds: roadTimes(p.kind, houses.length) - 1 });
      }
      servedNow = { of: joined, list: out };
      return out;
    },
    wouldEarn: (cells, what) => {
      let gold = 0;
      // (On a field of hers the field loses by it: nothing is promised.)
      if (cells.some((c) => ctx.world?.floors.get(c) === 'garden')) return 0;
      const more = wouldJoin(ctx, cells, what), { by } = joinedOf(ctx);
      // (The very sum the pay is made by, its rounding too: the hand says what comes.)
      for (const p of ctx.list) {
        const n = more.get(p.key), was = home.paid.get(p.key), had = by.get(p.key)?.houses.length ?? 0;
        if (n && was) gold += paidTo(p.kind, was.plain, was.share, Math.min(had, SERVES[p.kind]!) + n) - p.rate;
      }
      return gold;
    },
    wouldGrow: (cells, what) => home.wouldGrow(cells, what),
    get blocksAMinute() {
      let n = 0;
      for (const p of ctx.list) if (isWork(p.kind) && p.work) n += p.work.blocks;
      n = (n * 60) / BLOCK_WORKS.every;
      for (const g of givenOf(ctx)) n += g.blocks;
      return n * (ctx.resting() ? IDLE.share : 1);
    },
    get people() {
      return ctx.awake();
    },
    get homes() {
      return ctx.homes;
    },
    // Home 03b's boat, kept on the API: nobody is carried and no home is unreached (Home 12c).
    embark: (n) => home.reach.embark(n),
    land: (n, at) => home.reach.land(n, at),
    carrying: () => home.reach.carrying(),
    unreached: () => home.reach.unreached(),
    // Offered in turn (Home 03): a special piece is on the tray once offered (or held); buying is as before.
    specials: () => ledger.specials!().filter((x) => x.held > 0 || home.offered(x.piece) !== false),
    get boatDue() {
      return ctx.boatDue();
    },
    get night() {
      return s.night.first === 'before' ? 0 : s.night.first === 'night' ? s.night.progress : 1;
    },
    sky: ctx.sky,
    producers: () => ctx.list,
    ripe() {
      const out: Ripe[] = [];
      for (const k of s.ripe) {
        const p = ctx.byKey.get(k);
        if (p) out.push({ key: k, at: p.at, kind: p.kind, size: ctx.sizeOf(k) });
      }
      return out;
    },
    suggestions(o) {
      const ok = (p: SpecialPiece) => SPECIAL[p].chapter <= s.chapter || ctx.held(p) > 0;
      // (Slice 04d) By what the town can take on now: her Blocks, two minutes of her gold, what she has found.
      const left = ctx.blocksLeft();
      const price = Math.max(1, ctx.blockPrice(1));
      const gold = home.ideas.knows('gold') ? Math.max(0, s.gold) + Math.max(0, ctx.rate) * ALMANAC_GROWS.incomeSeconds : 0;
      const affords = (p: SpecialPiece): boolean => ctx.held(p) > 0 || ctx.specialPrice(p) <= gold;
      const econ = { budget: left + Math.floor(gold / price), made: s.discovered.filter((d) => !d.startsWith('first-shape.')).length, affords, ...(o?.isNew ? { isNew: o.isNew } : {}) };
      return suggest(new Set(s.discovered), left, ok, 3, (id) => home.offered(id), heightOf.get(ctx) ?? false, econ).map((entry) => ({ entry }));
    },
    gather: ctx.gather,
    carried: ctx.carried,
    jobPaid(job, quality, at) {
      const q = Math.max(0, Math.min(1, Number.isFinite(quality) ? quality : 0));
      if (job !== 'fishing' && job !== 'felling') return { gold: 0, blocks: 0 };
      const day = Math.floor(s.played / TOWN_DAY);
      if (s.jobs.day !== day) s.jobs = { day, goes: {} };
      const goes = (s.jobs.goes[job] ?? 0) + 1;
      s.jobs.goes[job] = goes;
      if (job === 'fishing') {
        let gold = Math.round(JOB.fishMin + (JOB.fishMax - JOB.fishMin) * q);
        if (goes === 1) gold = Math.max(gold, JOB.firstFish);
        ctx.pay(gold, at, 'job');
        emit('changed', null);
        return { gold, blocks: 0 };
      }
      // A stump cannot be felled until it grows back.
      if (s.stumps.some((t) => t.at === at)) return { gold: 0, blocks: 0 };
      s.stumps.push({ at, back: s.played + JOB.regrow });
      const blocks = q >= JOB.perfect ? JOB.fellPerfect : JOB.fellBlocks;
      ctx.addBlocks(blocks, at, 'felling');
      return { gold: 0, blocks };
    },
    get fire() {
      const next = FIRE_LEVELS[s.fire.level];
      return { level: s.fire.level, reach: ctx.fireReach(), price: next ? next.price : null };
    },
    feedFire() {
      const next = FIRE_LEVELS[s.fire.level];
      if (!next || s.fire.x === null || s.fire.z === null || s.gold < next.price) return null;
      s.gold -= next.price;
      s.fire.level++;
      emit('changed', null);
      return ctx.fireLight()!;
    },
    pencil(p) {
      ctx.pencilled = p ? { entry: p.entry, at: p.at, since: s.played } : null;
    },
    setFire(x, z) {
      s.fire.x = x;
      s.fire.z = z;
    },
    stumps: () => s.stumps.map((t) => ({ at: t.at, back: Math.max(0, t.back - s.played) })),
    households: () => home.reach.filled(),
    homeTowns() {
      return ctx.homeTownsAt.map((t, i) => ({
        id: t.id,
        flag: t.flag,
        people: ctx.townPeople[i] ?? 0,
        homes: ctx.homeList.filter((h) => (ctx.houseTown.get(h.id) ?? 0) === i).reduce((a, h) => a + h.cap, 0),
      }));
    },
  };
}
