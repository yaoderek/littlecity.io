// The look (see()): what the town is now, read from the world, its shape and dressing, and the light. Every
// area's standing things are found here in one pass, in a fixed order. Owner: Platform.

import { type CellKey, key, keyX, keyZ } from '@/core/grid';
import type { World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { ruinedStructures } from '@/resolve/ruins';
import { householdOf } from '@/rules/life/people.lib';
import type { LightMask } from '../../light';
import { findLinks } from '../home/chains';
import { findProducers } from '../home/gold';
import { countWants } from '../home/happiness';
import { findWalks, homesFor } from '../home/staff';
import { FLAG_TOWN, TIMBER_STAND } from '../tuning';
import { findPieceYards } from '../sea/yard';
import { edgesOf, spentIn } from './blocks';
import type { Ctx } from './context';
import { ownerOf } from './own';

export function installLook(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  function see(w: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void {
    if (s.baseSeq === null) {
      s.baseSeq = w.nextSeq;
      s.naturalEdges = edgesOf(w);
      ctx.natural = new Set(s.naturalEdges);
    }
    const now = spentIn(w, s.baseSeq, ctx.natural);
    // A ruin of the player's that is gone now was erased: its cost is written off, not given back.
    if (ctx.spent)
      for (const [cell, c] of ctx.spent.ruins) {
        if (w.blocks.has(cell)) continue;
        ctx.writeOff(c);
      }
    ctx.spent = now;
    ctx.world = w;
    const ruined = ruinedStructures(shape);
    // Only the player's own things count (own.ts): the player's pieces, a mended ruin, an ally's town.
    const playerFlags: [CellKey, number][] = [];
    for (const [c, b] of w.blocks) if (b.kind === 'flag' && !b.ruin && b.seq >= (s.baseSeq ?? 0)) playerFlags.push([c, b.seq]);
    const flagCells = playerFlags.sort((a, b) => a[1] - b[1]).map(([c]) => c);
    // The same world, light and mends: the same owner (its readings of the dressing are kept).
    const joinedAt = [
      ...ctx.townList.filter((t) => ctx.townOf(t.id).joined).map((t) => ({ x: t.x, z: t.z })),
      ...s.forts.filter((f) => s.nations[f.id]?.beaten).map((f) => ({ x: f.x, z: f.z })),
    ];
    const ownKey = `${s.baseSeq}|${mask?.version ?? -1}|${s.mended.length}|${flagCells.join(',')}|${joinedAt.map((p) => `${p.x},${p.z}`).join(';')}`;
    if (!ctx.owner || ctx.ownerWorld !== w || ctx.ownerMask !== mask || ctx.ownerKey !== ownKey) {
      ctx.owner = ownerOf(w, mask, s.baseSeq ?? 0, s.mended, flagCells, joinedAt);
      ctx.ownerWorld = w;
      ctx.ownerMask = mask;
      ctx.ownerKey = ownKey;
    }
    const own = ctx.owner;
    ctx.counts = countWants(shape, mask, ruined, undefined, own.owns);
    // Every producer of the player's, and those on clear land: one under mist (a lost light) sleeps, keeping what it had made.
    const all = findProducers(shape, dressing, null, ruined).filter((p) => own.owns(p.structure !== null ? (shape.structures.get(p.structure)?.cells ?? p.cells) : p.cells));
    ctx.found = mask ? all.filter((p) => mask.clear(keyX(p.anchor), keyZ(p.anchor))) : all;
    // (Perf: the same producers on the same walking graph have the same links; the look after an edit, before
    // its dressing, reads the graph the last dressing made.)
    const linkNav = dressing?.nav ?? null;
    const linkKey = ctx.found.map((p) => `${p.key}|${p.kind}|${p.structure}|${p.cells.join(',')}`).join(';');
    if (!ctx.linksOf || ctx.linksOf.nav !== linkNav || ctx.linksOf.key !== linkKey) ctx.linksOf = { nav: linkNav, key: linkKey, links: findLinks(ctx.found, linkNav) };
    ctx.allLinks = ctx.linksOf.links;
    if (dressing) {
      // What belonged to buildings no longer there is let go (not while the dressing is pending: hives and quays need it).
      const keys = new Set(all.map((p) => p.key));
      for (const k of Object.keys(s.made)) if (!keys.has(k)) delete s.made[k];
      for (const k of Object.keys(s.grow)) if (!keys.has(k)) delete s.grow[k];
      s.ripe = s.ripe.filter((k) => keys.has(k));
    }
    ctx.homes = 0;
    ctx.homesAll = 0;
    for (const st of shape.structures.values()) {
      if (st.kind !== 'house' || st.cells.length === 0 || !own.owns(st.cells)) continue;
      const n = householdOf(st);
      // Every house of the player's standing, ruins too: a burnt house's people wait for its mend.
      ctx.homesAll += n;
      if (!ruined.has(st.id) && own.clear(st.cells[0]!)) ctx.homes += n;
    }
    // The homes on clear land and the walks from each producer to their doors (staffing by walk).
    const awakeHouses = [...shape.structures.values()].filter(
      (st) => st.kind === 'house' && st.cells.length > 0 && !ruined.has(st.id) && own.mine(st.cells),
    );
    ctx.homeList = homesFor(awakeHouses, dressing?.nav ?? null);
    // Stage 4: the player's own towns: the landing, and each Flag planted more than FLAG_TOWN.apart columns from
    // every town before it. A building belongs to the town whose anchor is nearest.
    const landing = s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : null;
    const firstHouse = awakeHouses[0]?.cells[0];
    const anchor0 = landing ?? (flagCells[0] !== undefined ? { x: keyX(flagCells[0]), z: keyZ(flagCells[0]) } : firstHouse !== undefined ? { x: keyX(firstHouse), z: keyZ(firstHouse) } : { x: 0, z: 0 });
    ctx.homeTownsAt = [{ id: 'landing', x: anchor0.x, z: anchor0.z, flag: flagCells[0] ?? key(anchor0.x, 0, anchor0.z) }];
    for (const t of ctx.townList)
      if (ctx.townOf(t.id).joined && ctx.homeTownsAt.every((h) => (h.x - t.x) ** 2 + (h.z - t.z) ** 2 > FLAG_TOWN.apart ** 2))
        ctx.homeTownsAt.push({ id: `ally@${t.id}`, x: t.x, z: t.z, flag: key(t.x, 0, t.z) });
    for (const c of flagCells) {
      const x = keyX(c), z = keyZ(c);
      if (ctx.homeTownsAt.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > FLAG_TOWN.apart ** 2)) ctx.homeTownsAt.push({ id: `flag@${c}`, x, z, flag: c });
    }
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
    ctx.countsIn = ctx.homeTownsAt.length > 1 ? ctx.homeTownsAt.map((_, i) => ({ ...countWants(shape, mask, ruined, (x, z) => nearestTown(x, z) === i, own.owns), ruins: 0 })) : [];
    ctx.plazaSize = new Map();
    for (const st of shape.structures.values()) if (st.kind === 'plaza' && own.mine(st.cells)) ctx.plazaSize.set(st.id, st.cells.length);
    ctx.chapelAt = null;
    for (const [id, r] of shape.roles) {
      const st = shape.structures.get(id);
      if (r.role === 'chapel' && !ruined.has(id) && st && own.mine(st.cells)) ctx.chapelAt ??= st.cells[0] ?? null;
    }
    // Shipyards (the base game's, recognised as now) and their slips: the way itself (not the side decks).
    const slips = new Map<number, number>();
    for (const ft of shape.features) if (ft.type === 'slipway' && ft.variant === 'way') slips.set(ft.structure, (slips.get(ft.structure) ?? 0) + 1);
    ctx.yardList = [];
    const oldYard = new Set<CellKey>();
    for (const [id, r] of shape.roles) {
      if (r.role !== 'shipyard' || ruined.has(id)) continue;
      const st = shape.structures.get(id);
      if (!st || st.cells.length === 0 || !own.mine(st.cells)) continue;
      const anchor = Math.min(...st.cells);
      ctx.yardList.push({ key: `yard@${anchor}`, at: anchor, slip: slips.get(id) ?? 0 });
      for (const c of st.cells) oldYard.add(c);
    }
    // Sea 06: the shipyards of four pieces (slip, quay, timber shed, sail loft set touching), ../sea/yard.ts.
    if (ctx.isWater) for (const y of findPieceYards(w, ctx.isWater, own.mine, oldYard)) ctx.yardList.push({ key: y.key, at: y.at, slip: y.slip });
    // Stage 5a: barracks (the Pieces owner's recognised building, role `barracks`) and the town each stands in.
    ctx.barracksList = [];
    for (const [id, r] of shape.roles) {
      if ((r.role as string) !== 'barracks' || ruined.has(id)) continue;
      const st = shape.structures.get(id);
      if (!st || !own.mine(st.cells)) continue;
      const anchor = Math.min(...st.cells);
      ctx.barracksList.push({ key: `barracks@${anchor}`, at: anchor, town: ctx.homeTownsAt[nearestTown(keyX(anchor), keyZ(anchor))]?.id ?? 'landing' });
    }
    // Bridges: the player's Path, Plaza or Arch over water; a span's squares past six cost gold, taken (or given
    // back) as they are seen.
    ctx.bridgeSquares = new Set();
    if (ctx.isWater) {
      const water = ctx.isWater;
      for (const [c, f] of w.floors) if ((f === 'path' || f === 'plaza') && water(keyX(c), keyZ(c)) && own.mine([c])) ctx.bridgeSquares.add(ctx.colOf(c));
      for (const [c, b] of w.blocks) if (b.kind === 'arch' && water(keyX(c), keyZ(c)) && b.seq >= (s.baseSeq ?? 0)) ctx.bridgeSquares.add(ctx.colOf(c));
    }
    if (ctx.bridgeSquares.size > 0) s.bridgeBuilt = true;
    const owed = ctx.bridgeGold(ctx.bridgeSquares);
    if (owed !== s.bridgeCharged) {
      s.gold = Math.max(0, s.gold - (owed - s.bridgeCharged));
      s.bridgeCharged = owed;
    }
    // Trees the woodcutter may fell: in the light, not part of a producer (an orchard's trees) and not a find's
    // good timber (that is salvage's).
    const working = new Set<CellKey>();
    for (const p of all) for (const c of p.cells) working.add(c);
    const timber = [...ctx.findsById.values()].filter((f) => f.kind === 'timber');
    ctx.trees = [];
    for (const [cell, b] of w.blocks) {
      if (b.kind !== 'tree' || b.ruin || working.has(cell) || (mask && !mask.clear(keyX(cell), keyZ(cell)))) continue;
      if (timber.some((f) => (keyX(cell) - f.x) ** 2 + (keyZ(cell) - f.z) ** 2 <= TIMBER_STAND ** 2)) continue;
      ctx.trees.push(cell);
    }
    ctx.walks = findWalks(ctx.found, ctx.homeList, dressing?.nav ?? null);
    ctx.lastMask = mask;
    ctx.flags = flagCells.filter((c) => own.clear(c)).length;
    ctx.halls = 0;
    ctx.warehouses = 0;
    for (const [id, r] of shape.roles) {
      if (ruined.has(id) || !own.mine(shape.structures.get(id)?.cells ?? [])) continue;
      if (r.role === 'town-hall') ctx.halls++;
      else if (r.role === 'warehouse') ctx.warehouses++;
    }
    ctx.seen = true;
    // Safety weighs the player's own ruins (a find's old ruin is not the town's); a raid's ruins all mended answer it.
    ctx.counts.ruins = now.ruins.size;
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
    ctx.checkChapter();
    emit('changed', null);
  }
  Object.assign(ctx, { see });
}
