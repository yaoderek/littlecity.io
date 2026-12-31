// The look (see()): what the town is now, read from the world, its shape and dressing, and the light. Every
// area's standing things are found here in one pass, in a fixed order. Owner: Platform.

import { type CellKey, key, keyX, keyZ } from '@/core/grid';
import type { World } from '@/core/world';
import type { DressingPlan, ShapePlan, Structure, StructureId } from '@/resolve/plan';
import { walksOf } from '@/resolve/walks';
import { keptBy, partBox, shapeParts } from '@/resolve/parts';
import { ruinedStructures } from '@/resolve/ruins';
import { householdOf } from '@/rules/life/people.lib';
import { landUse } from '@/rules/urban/land-use.fact';
import { orchards } from '@/rules/urban/orchards.fact';
import type { LightMask } from '../../light';
import { SPECIAL_PIECES } from '../../lights-api';
import { playerContents } from '../home/discover';
import { findProducers, type Found } from '../home/gold';
import { joinHomes } from '../home/roads';
import { homesFor } from '../home/staff';
import { FLAG_TOWN, TIMBER_STAND } from '../tuning';
import { seeBoatyards, slipCells } from '../sea/boatyard';
import { keptKey, seeYards, type KeptYard, type SeenYard } from '../sea/yard';
import { edgesOf, spentIn } from './blocks';
import type { Ctx } from './context';
import { isWorlds, ownerOf, type Owner } from './own';
import { piecesOf } from './pieces';
import { takenOf } from '../places/taken';
import { wonderSlotOf } from '../lighthouses/goals';
import { CHART_SIZE, slotBox, slotOf } from '@/world/big/chart';
import { builtColumns, laidCells } from '@/world/standing';

const GREAT_SLOT = slotOf('great-lighthouse') ?? null;

// (Platform 33) The look is taken after every edit, and every time a district is dressed or let go by distance (two or
// three times a second under sail): then the world and what is hers are the same as the look before, and every district
// but one is too. So what a look reads of the world is kept while the world and her land are the same, and what it reads
// of a district is kept with the district (@/resolve/parts). What is found is the same, look for look.

/** A district's homes, shipyards, town halls and warehouses, in its own order. */
const buildingsOf = keptBy((part: ShapePlan) => {
  const houses: Structure[] = [], yards: { st: Structure; slip: boolean }[] = [], halls: Structure[] = [], stores: Structure[] = [];
  const ways = new Set<StructureId>();
  for (const ft of part.features) if (ft.type === 'slipway' && ft.variant === 'way') ways.add(ft.structure);
  part.structures.forEach((st) => {
    if (st.kind === 'house' && st.cells.length > 0) houses.push(st);
  });
  part.roles.forEach((r, id) => {
    const st = part.structures.get(id);
    if (!st || st.cells.length === 0) return;
    if (r.role === 'shipyard') yards.push({ st, slip: ways.has(id) });
    else if (r.role === 'town-hall') halls.push(st);
    else if (r.role === 'warehouse') stores.push(st);
  });
  return { houses, yards, halls, stores };
});
/** An owner's own houses of a district. */
const ownHouses = keptBy((own: Owner) =>
  keptBy((part: ShapePlan): readonly Structure[] => {
    const all = buildingsOf(part).houses;
    return all.length > 0 && own.about(...partBox(part)) ? all.filter((st) => own.owns(st.cells)) : [];
  }),
);

/** What `make` made last, while everything in `of` is what it was then. */
function whileSame<T>(): (of: readonly unknown[], make: () => T) => T {
  let was: readonly unknown[] | null = null, v: T;
  return (of, make) => {
    if (!was || was.length !== of.length || of.some((x, i) => x !== was![i])) {
      v = make();
      was = of;
    }
    return v;
  };
}

export function installLook(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  const spentWhile = whileSame<ReturnType<typeof spentIn>>(), bridgesWhile = whileSame<Set<number>>(), docksWhile = whileSame<number>(), treesWhile = whileSame<CellKey[]>(), overWater = whileSame<CellKey[]>();
  const producersWhile = whileSame<Found[]>();
  let yardsSeen: { of: readonly unknown[]; kept: KeptYard[]; yards: SeenYard[] } | null = null;
  /** An owner made ahead of the look that will ask for it (`ahead`). */
  /** (Home 40) The producers of the last look: by kind and age (their oldest Block's placing order, which a turn keeps), the key. */
  let agesWere = new Map<string, string>();
  let ready: { world: World; mask: LightMask | null; key: string; owner: Owner } | null = null;
  const laidNow = (): string => `${s.baseSeq}|${s.laid.length}|${s.laid[s.laid.length - 1]?.[1] ?? 0}`;
  /** Whose things are whose, for this world and light as the rules stand now: the one made last while none of it changes. */
  function ownerNow(w: World, mask: LightMask | null): { owner: Owner; key: string } {
    // Only the player's own things count (own.ts): the player's pieces, a mended ruin, an ally's town.
    // The same world, light and mends: the same owner (its readings of the dressing are kept).
    const joinedAt = [
      ...ctx.townList.filter((t) => ctx.townOf(t.id).joined).map((t) => ({ x: t.x, z: t.z })),
      ...s.forts.filter((f) => s.nations[f.id]?.beaten).map((f) => ({ x: f.x, z: f.z })),
      // (World 08) The guarded places she has taken.
      ...takenOf(ctx).map((p) => ({ x: p.x, z: p.z })),
    ];
    // (World 13b) The wonders' own ground (each wonder with a light on this chart, its slot's box): never hers.
    const boxes =
      mask?.size === CHART_SIZE
        ? ctx
            .lighthouseList()
            // (The Great one at the Great Lighthouse's foot is that wonder's light: kind 'great', within its slot's reach.)
            .map((l) => wonderSlotOf(l.id) ?? (l.kind === 'great' ? (GREAT_SLOT && Math.hypot(l.x - GREAT_SLOT.x, l.z - GREAT_SLOT.z) <= GREAT_SLOT.across ? GREAT_SLOT : null) : null))
            .filter((x): x is NonNullable<typeof x> => x !== null)
            .map((x) => slotBox(slotOf(x.id)!))
        : [];
    const wonders = (c: CellKey): boolean => {
      const x = keyX(c), z = keyZ(c);
      return boxes.some((b) => x >= b[0] && z >= b[1] && x < b[2] && z < b[3]);
    };
    const key = `${s.baseSeq}|${s.laid.length}|${mask?.version ?? -1}|${s.mended.length}|${joinedAt.map((p) => `${p.x},${p.z}`).join(';')}|${boxes.length}`;
    if (ctx.owner && ctx.ownerWorld === w && ctx.ownerMask === mask && ctx.ownerKey === key) return { owner: ctx.owner, key };
    if (ready && ready.world === w && ready.mask === mask && ready.key === key) return ready;
    return { owner: ownerOf(w, mask, s, s.mended, joinedAt, boxes.length ? wonders : undefined), key };
  }
  const producersNow = (shape: ShapePlan, dressing: DressingPlan | null, own: Owner): Found[] => {
    const ruined = ruinedStructures(shape);
    return producersWhile([shape, dressing, ruined, own], () => findProducers(shape, dressing, null, ruined, own.owns));
  };
  // Bridges: the player's Path, Plaza or Arch over water.
  const bridgesNow = (w: World, shape: ShapePlan, own: Owner): Set<number> =>
    bridgesWhile([own, ctx.isWater, laidNow()], () => {
      const out = new Set<number>(), water = ctx.isWater;
      if (!water) return out;
      // (Platform 33: the squares over water, kept while no Path or Plaza is laid or lifted, not every floor of the world at every look.)
      for (const c of overWater([laidCells(w), water, shape.terrain], () => laidCells(w).filter((c) => water(keyX(c), keyZ(c))))) if (own.mine([c])) out.add(ctx.colOf(c));
      for (const c of piecesOf(w).arches) if (water(keyX(c), keyZ(c)) && !isWorlds(w.blocks.get(c)!.seq, s)) out.add(ctx.colOf(c));
      return out;
    });
  // Trees she may fell: in the light, not part of a producer (an orchard's trees) and not a find's
  // good timber (that is salvage's).
  function treesNow(w: World, mask: LightMask | null, own: Owner, all: readonly Found[]): CellKey[] {
    const trees = piecesOf(w).trees;
    const timber = [...ctx.findsById.values()].filter((f) => f.kind === 'timber');
    const planted = all.filter((p) => p.kind === 'orchard');
    // (Platform 33: by the trees and the light, not by the owner, who is another after every edit; the light asked first:
    // nearly all the world's trees stand in the dark.)
    return treesWhile([trees, mask, mask?.version, planted.map((p) => `${p.key}:${p.cells.length}`).join(), timber.map((f) => `${f.x},${f.z}`).join()], () => {
      const working = new Set<CellKey>();
      for (const p of all) for (const c of p.cells) working.add(c);
      return trees.filter((cell) => {
        if (!own.clear(cell) || working.has(cell)) return false;
        return !timber.some((f) => (keyX(cell) - f.x) ** 2 + (keyZ(cell) - f.z) ** 2 <= TIMBER_STAND ** 2);
      });
    });
  }
  /**
   * (Platform 33) What the look of this town will ask for, worked out a piece at a time before it, in the frames after an
   * edit: whose is whose, what earns, the trees, what her town contains. Each is kept by all it is made of, so the look
   * finds it if that is still so and makes it afresh if not; nothing of the rules' state is touched. The look was 8 to 14
   * ms in one frame on a laptop saving its battery.
   */
  function* ahead(w: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): Generator<void, void> {
    if (s.baseSeq === null) return;
    spentWhile([w, ctx.natural, laidNow()], () => spentIn(w, s, ctx.natural));
    piecesOf(w);
    yield;
    const { owner, key } = ownerNow(w, mask);
    ready = { world: w, mask, key, owner };
    yield;
    // (A new district's own facts, one and then the other.)
    orchards(shape.facts);
    yield;
    landUse(shape.facts);
    yield;
    const all = producersNow(shape, dressing, owner);
    yield;
    shapeParts(shape).forEach(ownHouses(owner));
    bridgesNow(w, shape, owner);
    treesNow(w, mask, owner, all);
    yield;
    playerContents(shape, dressing, mask, s, owner);
  }
  function see(w: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    const opened = s.baseSeq !== null;
    if (!opened) {
      s.baseSeq = w.nextSeq;
      s.naturalEdges = edgesOf(w);
      ctx.natural = new Set(s.naturalEdges);
    }
    const laid = laidNow();
    const now = spentWhile([w, ctx.natural, laid], () => spentIn(w, s, ctx.natural));
    // A ruin of the player's that is gone now was erased: its cost is written off, not given back.
    if (ctx.spent)
      for (const [cell, c] of ctx.spent.ruins) {
        if (w.blocks.has(cell)) continue;
        ctx.writeOff(c);
        const was = ctx.world?.blocks.get(cell);
        if (was) ctx.writtenOff.set(cell, { cost: c, seq: was.seq });
      }
    // (Home 40) That undone, the ruin stands again and is paid for as it stands: not a second time.
    for (const [cell, o] of ctx.writtenOff) {
      if (w.blocks.get(cell)?.seq !== o.seq) continue;
      ctx.writtenOff.delete(cell);
      s.lost.blocks -= o.cost.blocks;
      s.lost.squares -= o.cost.squares;
      if (o.cost.special) s.lost.specials[o.cost.special] = Math.max(0, (s.lost.specials[o.cost.special] ?? 0) - 1);
    }
    ctx.spent = now;
    // (Home 48) A tree planted where she had felled one is another tree: it stands. (Not one an undo brings back: that one is felled yet.)
    const next = ctx.world?.nextSeq ?? Infinity;
    const planted = (t: { at: CellKey }): boolean => w.blocks.get(t.at)?.kind === 'tree' && w.blocks.get(t.at)!.seq >= next;
    if (s.stumps.some(planted)) s.stumps = s.stumps.filter((t) => !planted(t));
    ctx.world = w;
    // (Home 40) An older save may have more standing than its count was ever told of (pieces priced since, a building given
    // whole): what stands was paid for, so a thing taken back is one more in her hand, never a debt made smaller.
    if (!ctx.seen && opened) {
      for (const p of SPECIAL_PIECES) if (ctx.held(p) < 0) s.owned[p] = (s.owned[p] ?? 0) - ctx.held(p);
      if (ctx.blocksLeft() < 0) s.blocksIn -= ctx.blocksLeft();
    }
    const pieces = piecesOf(w);
    const parts = shapeParts(shape);
    const ruined = ruinedStructures(shape);
    const mine = ownerNow(w, mask);
    ready = null;
    ctx.owner = mine.owner;
    ctx.ownerWorld = w;
    ctx.ownerMask = mask;
    ctx.ownerKey = mine.key;
    const own = ctx.owner;
    // Every producer of the player's, and those on clear land: one under mist (a lost light) sleeps, keeping what it had made.
    const all = producersNow(shape, dressing, own);
    ctx.found = mask ? all.filter((p) => mask.clear(keyX(p.anchor), keyZ(p.anchor))) : all;
    // (Home 40) A building turned where it stands is the same one (its Blocks keep their placing order) with another smallest
    // cell, so another key: what it had made, its field and its cutting go with it.
    const ages = new Map(all.map((p) => [`${p.kind}:${p.age}`, p.key]));
    const moved = [...agesWere].flatMap(([id, was]) => (ages.has(id) && ages.get(id) !== was ? [[was, ages.get(id)!] as const] : []));
    if (moved.length) {
      for (const store of [s.made, s.grow, s.swell, s.cut] as Record<string, unknown>[]) {
        const taken = moved.map(([was]) => store[was]);
        for (const [was] of moved) delete store[was];
        moved.forEach(([, now], i) => taken[i] !== undefined && (store[now] = taken[i]));
      }
      const to = new Map(moved);
      s.ripe = s.ripe.map((k) => to.get(k as never) ?? k) as typeof s.ripe;
    }
    agesWere = ages;
    if (dressing) {
      // What belonged to buildings no longer there is let go (not while the dressing is pending: hives and quays need it).
      const keys = new Set(all.map((p) => p.key));
      for (const k of Object.keys(s.grow)) if (!keys.has(k)) delete s.grow[k];
      s.ripe = s.ripe.filter((k) => keys.has(k));
    }
    ctx.homes = 0;
    ctx.homesAll = 0;
    const houses = parts.flatMap(ownHouses(own));
    for (const st of houses) {
      const n = householdOf(st);
      // Every house of the player's standing, ruins too: a burnt house's people wait for its mend.
      ctx.homesAll += n;
      if (!ruined.has(st.id) && own.clear(st.cells[0]!)) ctx.homes += n;
    }
    // The homes on clear land, with their doors.
    const awakeHouses = houses.filter((st) => !ruined.has(st.id) && own.clear(st.cells[0]!));
    ctx.homeList = homesFor(awakeHouses, dressing ? walksOf(dressing) : null);
    // (Home 39) Which of them the roads bring to which of her shops.
    joinHomes(ctx, w, awakeHouses);
    // Stage 4: the player's own towns: the landing, and each town that joined more than FLAG_TOWN.apart columns
    // from every town before it (the Flag that once founded one is cut, Slice 03b). A building belongs to the
    // town whose anchor is nearest.
    const landing = s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : null;
    const firstHouse = awakeHouses[0]?.cells[0];
    const anchor0 = landing ?? (firstHouse !== undefined ? { x: keyX(firstHouse), z: keyZ(firstHouse) } : { x: 0, z: 0 });
    ctx.homeTownsAt = [{ id: 'landing', x: anchor0.x, z: anchor0.z, flag: key(anchor0.x, 0, anchor0.z) }];
    // (Home 18) Then her settlements: each founded by her first big building on another island (home/realm.ts).
    ctx.realm.found(anchor0);
    for (const t of ctx.realm.settlements()) ctx.homeTownsAt.push({ id: t.id, x: t.x, z: t.z, flag: key(t.x, 0, t.z) });
    for (const t of ctx.townList)
      if (ctx.townOf(t.id).joined && ctx.homeTownsAt.every((h) => (h.x - t.x) ** 2 + (h.z - t.z) ** 2 > FLAG_TOWN.apart ** 2))
        ctx.homeTownsAt.push({ id: `ally@${t.id}`, x: t.x, z: t.z, flag: key(t.x, 0, t.z) });
    const nearestTown = (x: number, z: number) => {
      let best = 0;
      let bd = Infinity;
      ctx.homeTownsAt.forEach((t, i) => {
        const d = (t.x - x) ** 2 + (t.z - z) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    ctx.houseTown = new Map(awakeHouses.map((h) => [h.id, nearestTown(keyX(h.cells[0]!), keyZ(h.cells[0]!))]));
    ctx.producerTown = new Map(ctx.found.map((p) => [p.key, nearestTown(keyX(p.anchor), keyZ(p.anchor))]));
    // Shipyards (the base game's, recognised as now) and their slips: the way itself (not the side decks).
    ctx.yardList = [];
    ctx.boatyards = [];
    const oldYard = new Set<CellKey>(), slips = new Set<CellKey>(), shared = new Set<CellKey>();
    for (const part of parts)
      for (const { st, slip } of buildingsOf(part).yards) {
        if (ruined.has(st.id) || !own.mine(st.cells)) continue;
        const anchor = Math.min(...st.cells);
        // (Sea 24) The base game's yard: a slip and its warehouse, a yard of two tiers (the skiff and the cog).
        ctx.yardList.push({ key: `yard@${anchor}`, at: anchor, slip: slip ? 2 : 0 });
        for (const c of st.cells) oldYard.add(c);
      }
    // (Sea 40) Once the Iron City is hers, her yard grows by its iron works too.
    const works = ctx.lighthouseLit('wonder-iron-city'), water = ctx.isWater, ground = ctx.ground;
    const stand = () => ({ blocks: w.blocks, docks: pieces.docks, bases: pieces.bases, built: builtColumns(w) });
    const sight = water && {
      water,
      level: (x: number, z: number) => ground?.(x, z) ?? (water(x, z) ? 0 : 1),
      mine: own.mine,
      may: (x: number, z: number) => !mask || mask.clear(x, z),
      works,
    };
    // (Sea 43) Her Boatyards first: a Dock built onto one is never taken for a new shipyard's slip, nor a shipyard's Dock for theirs.
    if (pieces.boatyards.length) {
      const theirs = new Set(oldYard);
      if (sight && s.sea.yards.length) {
        const was = new Set(s.sea.yards.map((k) => keptKey(k.x, k.z, k.dx, k.dz).key));
        for (const y of yardsSeen?.yards ?? seeYards(s.sea.yards, stand(), sight).yards) if (was.has(y.key)) for (const p of y.pieces) if (p.kind === 'slip' || p.kind === 'quay') for (const c of p.cols) theirs.add(key(c.x, 0, c.z));
      }
      ctx.boatyards = seeBoatyards(pieces.boatyards, w.blocks, own.mine, theirs);
      for (const y of ctx.boatyards) {
        const onto = new Set(y.onto);
        for (const c of y.docks) {
          oldYard.add(c);
          (onto.has(c) ? shared : slips).add(c);
        }
      }
    }
    // Sea 06: the shipyards of pieces (slip, timber shed, long slip, quay, sail loft set touching), ../sea/yard.ts.
    // Sea 24: grown tier by tier, each with where its next tier goes. Sea 28: kept, once seen, until its slip is taken up.
    if (water && sight) {
      const yards: SeenYard[] = [];
      const of = [own, water, ground, [...oldYard].join(), works];
      if (!yardsSeen || yardsSeen.kept !== s.sea.yards || of.some((x, i) => x !== yardsSeen!.of[i])) {
        const was = s.sea.yards;
        const seen = seeYards(was, stand(), { ...sight, taken: oldYard, slips, shared });
        s.sea.yards = seen.kept;
        // (Kept for the next look only when reading them again would read the same: a yard learns its parts as it is read.)
        yardsSeen = JSON.stringify(was) === JSON.stringify(seen.kept) ? { of, kept: seen.kept, yards: seen.yards } : null;
        for (const y of seen.yards) yards.push(y);
      } else yards.push(...yardsSeen.yards);
      for (const y of yards) ctx.yardList.push({ key: y.key, at: y.at, slip: y.slip, grow: y.grow, pieces: y.pieces });
    }
    // A bridge's squares past six in a span cost gold, taken (or given back) as they are seen.
    ctx.bridgeSquares = bridgesNow(w, shape, own);
    if (ctx.bridgeSquares.size > 0) s.bridgeBuilt = true;
    const owed = ctx.bridgeGold(ctx.bridgeSquares);
    if (owed !== s.bridgeCharged) {
      s.gold = Math.max(0, s.gold - (owed - s.bridgeCharged));
      s.bridgeCharged = owed;
    }
    // (Slice 04) Her Docks cost gold besides their Block (sea/rules.ts `dockCharge`).
    // (Sea 43) Not a Boatyard's slip: it came with the house.
    const given = new Set(ctx.boatyards.flatMap((y) => slipCells(y.house, y.rot)));
    if (ctx.isWater) ctx.dockCharge(docksWhile([own, laid, [...given].join()], () => pieces.docks.reduce((n, c) => (!given.has(c) && !isWorlds(w.blocks.get(c)!.seq, s) && own.mine([c]) ? n + 1 : n), 0)));
    ctx.trees = treesNow(w, mask, own, all);
    ctx.lastMask = mask;
    ctx.halls = 0;
    ctx.warehouses = 0;
    for (const part of parts) {
      const b = buildingsOf(part);
      for (const st of b.halls) if (!ruined.has(st.id) && own.mine(st.cells)) ctx.halls++;
      for (const st of b.stores) if (!ruined.has(st.id) && own.mine(st.cells)) ctx.warehouses++;
    }
    ctx.seen = true;
    // A raid's ruins all mended answer it.
    ctx.firstHome = awakeHouses[0]?.cells[0] ?? null;
    if (s.raid.owed && now.ruins.size === 0) {
      s.raid.owed = false;
      s.raid.answered = true;
    }
    ctx.discover(shape, dressing, mask);
    // People leave only when their homes are gone; under mist they sleep and are not counted (`awake`).
    if (s.people > ctx.homesAll) s.people = ctx.homesAll;
    if (ctx.homes > 0 && s.houseAt === null) s.houseAt = s.played;
    ctx.restaff();
    // (Platform 37) And what it had made, of buildings and of what earns without one (a ship's route, a friend's, a place taken:
    // known only now). Let go at every look, those paid nothing while she built.
    if (dressing) {
      const stands = new Set(all.map((p) => p.key));
      for (const k of Object.keys(s.made)) if (!stands.has(k) && !ctx.byKey.has(k)) delete s.made[k];
    }
    ctx.checkChapter();
    emit('changed', null);
  }
  Object.assign(ctx, { see, ahead });
}
