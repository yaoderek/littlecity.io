// Discovery (design 7.5): the first time the player makes each of the almanac's buildings it pays blocks
// (2 to 12 by its size) and gold; and the three The town asks suggests. Owner: Rules. Pure.
//
// What a Discovery pays now is asked in one place, prizeNow(): Blocks only until the town's first sale (Home
// 06a5; before gold is known the first few only 2 to 4, Home 02), Blocks and gold from the sale on.
//
// What counts is the player's own: a structure with a piece the player placed (or a floor region) on clear
// land, Auto blocks the player placed, and the dressing's props and actors on clear land. The almanac's
// `holds` decides, on contents read that way (src/guide/proof.ts's `contentsOf`, narrowed).

import { below, keyX, keyZ, MAP_DEFAULT, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { COLLECTION } from '@/guide/collection';
import { guideScenario, type GuideEntry } from '@/guide/entries';
import { holds, type TownContents } from '@/guide/proof';
import { dressingParts, keptBy, partBox, shapeParts, type DressedPart } from '@/resolve/parts';
import type { DressingPlan, ShapePlan, Structure } from '@/resolve/plan';
import { buildScenario } from '@/scenario';
import type { LightMask } from '../../light';
import type { SpecialPiece } from '../../lights-api';
import { blockCost, squaresToBlocks } from '../shared/blocks';
import { piecesOf } from '../shared/pieces';
import { isWorlds, ownerOf, placeOf, socketCells, type Mine, type Owner } from '../shared/own';
import { BEFORE_GOLD, PENCIL, PRIZE_BLOCKS_MAX, PRIZE_BLOCKS_MIN, PRIZE_GOLD_PER_BLOCK, PRIZE_PER_BLOCK_SPENT } from '../tuning';

/** What an entry's own recipe costs to make, and its size (pieces of every kind). */
export interface Recipe {
  blocks: number;
  specials: readonly SpecialPiece[];
  size: number;
  /** (Slice 04d) Its pieces that cost nothing (path, plaza, garden squares…): still pieces to lay. */
  free: number;
  /** (Slice 04d) The kinds it is made of (blocks, floors, edges), sorted. */
  kinds: readonly string[];
}
const recipes = new Map<string, Recipe>();
export function recipeOf(entry: GuideEntry): Recipe {
  let r = recipes.get(entry.id);
  if (r) return r;
  // The almanac's scenarios are made on the plain game's map: built in the page while the Empire's bigger
  // world is open, the map is set back to it for the moment (every size-reading function follows it).
  const was = SIZE_X;
  let world;
  try {
    setMapSize(MAP_DEFAULT);
    world = buildScenario(guideScenario(entry)).world;
  } finally {
    setMapSize(was);
  }
  let blocks = 0;
  let squares = world.edges.size;
  let free = world.floors.size;
  const specials = new Set<SpecialPiece>();
  const kinds = new Set<string>();
  for (const [cell, b] of world.blocks) {
    const c = blockCost(b.kind, world.blocks.get(below(cell)));
    blocks += c.blocks;
    squares += c.squares;
    if (c.special) specials.add(c.special);
    if (!c.blocks && !c.squares && !c.special) free++;
    kinds.add(b.kind);
  }
  for (const f of world.floors.values()) kinds.add(f);
  for (const e of world.edges.values()) kinds.add(e);
  r = { blocks: blocks + squaresToBlocks(squares), specials: [...specials].sort(), size: world.blocks.size + world.floors.size + world.edges.size, free, kinds: [...kinds].sort() };
  recipes.set(entry.id, r);
  return r;
}

/**
 * The prize for discovering an entry: blocks by its size (2 to 12) and gold by the blocks. Its size is what
 * it takes to make, in blocks: a row of trees (free) pays the least, so greenery is never a mint of blocks.
 */
export function prizeOf(entry: GuideEntry): { blocks: number; gold: number } {
  const blocks = Math.max(PRIZE_BLOCKS_MIN, Math.min(PRIZE_BLOCKS_MAX, Math.round(recipeOf(entry).blocks * PRIZE_PER_BLOCK_SPENT)));
  return { blocks, gold: blocks * PRIZE_GOLD_PER_BLOCK };
}


/** (Platform 33) A district's buildings by their role, read once and kept with it (@/resolve/parts). */
const byRole = keptBy((part: ShapePlan): ReadonlyMap<string, readonly Structure[]> => {
  const out = new Map<string, Structure[]>();
  part.roles.forEach((r, id) => {
    const s = part.structures.get(id);
    if (!s) return;
    const list = out.get(r.role);
    if (list) list.push(s);
    else out.set(r.role, [s]);
  });
  return out;
});

/** (Platform 33) Those of them with no piece in them, only ground: all that can be hers in a district nothing of hers lies in or by (`Owner.about`). */
const bareByRole = keptBy((part: ShapePlan): ReadonlyMap<string, readonly Structure[]> => {
  const out = new Map<string, readonly Structure[]>();
  for (const [role, list] of byRole(part)) {
    const bare = list.filter((s) => !s.cells.some((c) => part.world.blocks.has(c)));
    if (bare.length > 0) out.set(role, bare);
  }
  return out;
});

/** What a district's dressing proves, and in which columns each thing that proves it stands. */
interface Placed {
  /** The proofs (one or two: `rule`, `rule|type`) of each kind of thing, and a cell for every column one stands in. */
  things: readonly { proofs: readonly string[]; at: readonly CellKey[] }[];
  /** The columns they lie in, ends in. */
  box: readonly [number, number, number, number];
}

/** Every thing of a dressing with its place (one that cannot be placed counts nowhere). */
function placedIn(dressing: DressingPlan, shapeSockets: readonly { id: string; cell: CellKey }[], structures: ShapePlan['structures']): Placed {
  const sockets = socketCells(dressing, shapeSockets);
  const things = new Map<string, { proofs: readonly string[]; at: Map<number, CellKey> }>();
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  const put = (lead: string, rule: string, type: string | null, at: CellKey | null): void => {
    if (at === null) return;
    const x = keyX(at), z = keyZ(at), one = lead + rule, two = type === null ? one : `${one}|${type}`;
    let t = things.get(two);
    if (!t) things.set(two, (t = { proofs: type === null ? [one] : [one, two], at: new Map() }));
    t.at.set(x | (z << 10), at);
    x0 = Math.min(x0, x);
    z0 = Math.min(z0, z);
    x1 = Math.max(x1, x);
    z1 = Math.max(z1, z);
  };
  for (const p of dressing.props) put('', p.rule, p.type, placeOf(p.at, sockets));
  for (const a of dressing.actors) put('actor:', a.rule, a.type, placeOf(a.at, sockets, a.home !== undefined ? (structures.get(a.home)?.cells[0] ?? null) : null));
  for (const so of dressing.sockets) put('socket:', so.rule, null, so.cell);
  return { things: [...things.values()].map((t) => ({ proofs: t.proofs, at: [...t.at.values()] })), box: [x0, z0, x1, z1] };
}
const placedOf = keptBy((p: DressedPart) => placedIn(p.dressing, p.shape.sockets, p.shape.structures));

/** Those of them on the player's land beside something of the player's. */
function provenBy(own: Owner, placed: Placed): readonly string[] {
  if (placed.things.length === 0 || !own.about(...placed.box)) return [];
  return placed.things.filter((t) => t.at.some((c) => own.near(c))).flatMap((t) => t.proofs);
}

/** What each district holds of an owner's, kept with the owner (one look's to the next while neither the world nor her light changes). */
const heldBy = keptBy((own: Owner) => ({
  roles: keptBy((part: ShapePlan): readonly string[] => [...(own.about(...partBox(part)) ? byRole : bareByRole)(part)].filter(([, list]) => list.some((s) => own.mine(s.cells))).map(([role]) => role)),
  props: keptBy((p: DressedPart): readonly string[] => provenBy(own, placedOf(p))),
}));

/** The town told of last, and what it contains: the look asks what was worked out ahead of it (../shared/look.ts). */
let toldLast: { shape: ShapePlan; dressing: DressingPlan | null; owner: Owner; holds: TownContents } | null = null;
/** What the player's own town contains, for the almanac's proofs. */
export function playerContents(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null, mine: Mine, owner: Owner | null = null): TownContents {
  if (!owner) return contentsOf(shape, dressing, mask, mine, null);
  if (toldLast?.shape !== shape || toldLast.dressing !== dressing || toldLast.owner !== owner) toldLast = { shape, dressing, owner, holds: contentsOf(shape, dressing, mask, mine, owner) };
  return toldLast.holds;
}
function contentsOf(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null, mine: Mine, owner: Owner | null): TownContents {
  // Only the player's own (own.ts): without an owner given, the player's pieces on the player's land.
  const own = owner ?? ownerOf(shape.world, mask, mine, []);
  const held = heldBy(own);
  const parts = shapeParts(shape);
  const roles = new Set<string>();
  for (const part of parts) for (const r of held.roles(part)) roles.add(r);
  const autoKinds = new Set<string>();
  for (const cell of piecesOf(shape.world).autos) {
    if (!own.mine([cell])) continue;
    const k = shape.kinds.get(cell);
    if (k) autoKinds.add(k);
  }
  let props: Set<string> | null = null;
  if (dressing) {
    // A thing of the dressing counts only where it can be placed, on the player's land, beside the player's own.
    props = new Set();
    const now = new Set(parts);
    const stale: DressedPart[] = [];
    for (const p of dressingParts(dressing, shape)) {
      if (now.delete(p.shape)) for (const x of held.props(p)) props.add(x);
      else stale.push(p);
    }
    // Between an edit and its dressing: a district dressed as it was, its sockets where they are now.
    if (stale.length > 0) {
      for (const p of stale) {
        const [x0, z0, x1, z1] = partBox(p.shape);
        if (!own.about(x0 - 2, z0 - 2, x1 + 2, z1 + 2)) continue;
        const sockets = [...now].filter((part) => { const b = partBox(part); return b[0] <= x1 && b[2] >= x0 && b[1] <= z1 && b[3] >= z0; }).flatMap((part) => part.sockets);
        for (const x of provenBy(own, placedIn(p.dressing, sockets, shape.structures))) props.add(x);
      }
    }
  }
  return { roles, autoKinds, props };
}

/** The almanac's Lookout cottage: offered only when a height lies by her town. */
export const LOOKOUT = 'lookout-cottage';
/**
 * A height lies by her town: her island's highest ground stands two levels or more (the rule that names a
 * Lookout cottage, R-H14, finds none on a flatter island, so it is never offered there).
 */
export function heightBy(shape: ShapePlan): boolean {
  const h = shape.terrain.height;
  for (let i = 0; i < h.length; i++) if (h[i]! >= 2) return true;
  return false;
}

/** Almanac buildings the town holds that are not yet discovered, in the almanac's order. */
export function newlyMade(town: TownContents, discovered: ReadonlySet<string>): GuideEntry[] {
  return COLLECTION.filter((e) => !discovered.has(e.id) && holds(e.proof, town) === true);
}

/** What a structure cost the player in blocks: its structural pieces, its fences and walls a third each, a special one. */
function structureCost(shape: ShapePlan, cells: readonly CellKey[]): number {
  let blocks = 0;
  let squares = 0;
  for (const c of cells) {
    const b = shape.world.blocks.get(c);
    if (!b) continue;
    const k = blockCost(b.kind, shape.world.blocks.get(below(c)));
    blocks += k.blocks + (k.special ? 1 : 0);
    squares += k.squares;
  }
  return blocks + squares / 3;
}

/**
 * Round A, mend 1: what the player's own building for `entry` cost in blocks (the dearest of the player's
 * structures that hold it). A thing made only of free ground costs nothing, and so pays the least prize.
 */
export function madeCost(entry: GuideEntry, shape: ShapePlan, dressing: DressingPlan | null, m: Mine): number {
  const p = entry.proof;
  /** The player placed a piece of it (a floor region has none: it is the player's). */
  const mine = (cells: readonly CellKey[]) => {
    let any = false;
    for (const c of cells) {
      const b = shape.world.blocks.get(c);
      if (!b) continue;
      if (!isWorlds(b.seq, m)) return true;
      any = true;
    }
    return !any;
  };
  let best = 0;
  if ('role' in p) {
    // The player's own; failing that (a mended ruin's building), the dearest that holds it.
    let others = 0;
    let own = false;
    for (const [id, r] of shape.roles) {
      if (r.role !== p.role) continue;
      const st = shape.structures.get(id);
      if (!st || st.cells.length === 0) continue;
      const c = structureCost(shape, st.cells);
      if (mine(st.cells)) {
        own = true;
        best = Math.max(best, c);
      } else others = Math.max(others, c);
    }
    if (!own) best = others;
  } else if ('autoKinds' in p) {
    for (const b of shape.world.blocks.values()) if (b.kind === 'auto' && !isWorlds(b.seq, m)) best++;
  } else if (dressing) {
    // A prop or an actor of the dressing: the structure it stands at, if any.
    for (const x of dressing.props) {
      if (!('prop' in p) || x.rule !== p.prop.rule || (p.prop.type && x.type !== p.prop.type) || !('cell' in x.at)) continue;
      const id = shape.structureAt.get(x.at.cell) ?? shape.structureAt.get(below(x.at.cell));
      const st = id === undefined ? undefined : shape.structures.get(id);
      if (st) best = Math.max(best, structureCost(shape, st.cells));
    }
  }
  return best;
}

/** The prize for a building that cost `cost` blocks: half that in blocks, 2 to 12; gold so much a block. */
export function prizeFor(cost: number): { blocks: number; gold: number } {
  const blocks = Math.max(PRIZE_BLOCKS_MIN, Math.min(PRIZE_BLOCKS_MAX, Math.round(cost * PRIZE_PER_BLOCK_SPENT)));
  return { blocks, gold: blocks * PRIZE_GOLD_PER_BLOCK };
}

/** What the town is, for what a Discovery pays now. */
export interface PrizeTown {
  /** The town knows gold (a seller stands, Home 02). */
  knowsGold: boolean;
  /** The town has made its first sale (Home 06a5). */
  sold: boolean;
  /** Discoveries made before this one. */
  made: number;
}

/**
 * What a Discovery of a building that cost `cost` blocks pays now (`plot`: made inside its pencilled plot in
 * time, half as much again, rounded up). Blocks only until the first sale, and the gold is not owed later.
 * Before gold is known the first BEFORE_GOLD.first pay BEFORE_GOLD.prizeMin to prizeMax Blocks (Home 02).
 */
export function prizeNow(cost: number, town: PrizeTown, plot = false): { blocks: number; gold: number } {
  let prize = prizeFor(cost);
  if (plot) prize = { blocks: Math.ceil(prize.blocks * PENCIL.bonus), gold: Math.ceil(prize.gold * PENCIL.bonus) };
  if (!town.knowsGold && town.made < BEFORE_GOLD.first) prize = { ...prize, blocks: Math.max(BEFORE_GOLD.prizeMin, Math.min(BEFORE_GOLD.prizeMax, prize.blocks)) };
  return town.knowsGold && town.sold ? prize : { blocks: prize.blocks, gold: 0 };
}

/** Where to celebrate an entry: a structure with its role, a prop of its proof, or null. */
export function entryAt(entry: GuideEntry, shape: ShapePlan, dressing: DressingPlan | null): CellKey | null {
  const p = entry.proof;
  if ('role' in p) {
    for (const [id, r] of shape.roles) {
      if (r.role !== p.role) continue;
      const s = shape.structures.get(id);
      if (s && s.cells.length > 0) return s.cells[0]!;
    }
  }
  if ('prop' in p && dressing)
    for (const x of dressing.props) if (x.rule === p.prop.rule && (!p.prop.type || x.type === p.prop.type) && 'cell' in x.at) return x.at.cell;
  return null;
}

/**
 * Three almanac buildings to suggest: not yet discovered, every special piece of the recipe on the tray now
 * or held; those whose blocks the player holds first, then the rest; cheapest (fewest blocks, then
 * smallest) first among each, the almanac's order among equals. The Lookout cottage only with `height` (a
 * height by her town, `heightBy`).
 */
export function suggest(discovered: ReadonlySet<string>, blocks: number, specialOk: (p: SpecialPiece) => boolean, n = 3, inTurn?: (id: string) => boolean | undefined, height = true, econ?: Economy): string[] {
  const out: { id: string; r: Recipe; i: number; fits: boolean; due: boolean; work: number; fresh: number }[] = [];
  COLLECTION.forEach((e, i) => {
    if (discovered.has(e.id) || (e.id === LOOKOUT && !height)) return;
    const r = recipeOf(e);
    if (!r.specials.every(specialOk)) return;
    // Offered in turn (Home 03): a producer not yet offered is left out; one just offered comes first.
    const turn = inTurn?.(e.id);
    if (turn === false) return;
    // (Slice 04d) With her economy: her Blocks and two minutes of gold pay for it, and each special piece in it is held or within reach.
    const fits = r.blocks <= (econ ? Math.max(blocks, econ.budget) : blocks) && (!econ?.affords || r.specials.every((p) => econ.affords!(p)));
    out.push({ id: e.id, r, i, fits, due: turn === true, work: workOf(r) + (MORE_WORK[e.id] ?? 0), fresh: econ?.isNew ? r.kinds.filter((k) => econ.isNew!(k)).length : 0 });
  });
  if (!econ) {
    out.sort((a, b) => (a.fits === b.fits ? 0 : a.fits ? -1 : 1) || (a.due === b.due ? 0 : a.due ? -1 : 1) || a.r.blocks - b.r.blocks || a.r.size - b.r.size || a.i - b.i);
    return out.slice(0, n).map((x) => x.id);
  }
  // (Slice 04d) Derek, 2026-12-16: "The starter Almanac builds are too hard. There should be a clear progression …
  // This should scale with your economy." Only buildings no bigger than her town can take now (`capOf`), those she
  // can pay for first (her Blocks and two minutes of her gold), the least work first; a building of kinds she has
  // before one that brings a new kind, and of the three at most one brings new kinds (the fewest): one at a time.
  const cap = capOf(econ);
  const target = targetOf(econ);
  const order = (a: (typeof out)[number], b: (typeof out)[number]): number =>
    (a.fits === b.fits ? 0 : a.fits ? -1 : 1) || (a.due === b.due ? 0 : a.due ? -1 : 1) || Math.min(a.fresh, 2) - Math.min(b.fresh, 2) || Math.abs(a.work - target) - Math.abs(b.work - target) || a.work - b.work || a.i - b.i;
  const within = out.filter((x) => x.work <= cap).sort(order);
  const picked: (typeof out)[number][] = [];
  let newOnes = 0;
  for (const x of within) {
    if (picked.length >= n) break;
    if (x.fresh > 0 && (newOnes >= 1 || x.fresh > 1)) continue;
    if (x.fresh > 0) newOnes++;
    picked.push(x);
  }
  // Too few: the smallest of the rest, the fewest new kinds first (a town that has made every small thing still has three to aim for).
  if (picked.length < n) {
    const rest = out.filter((x) => !picked.includes(x)).sort((a, b) => Math.min(a.fresh, 2) - Math.min(b.fresh, 2) || a.work - b.work || a.i - b.i);
    picked.push(...rest.slice(0, n - picked.length));
  }
  return picked.map((x) => x.id);
}

/** (Slice 04d) What the town can take on now, for the Almanac's tries. */
export interface Economy {
  /** Blocks she could have within two minutes: hers, and what two minutes of her gold buys once gold is known. */
  budget: number;
  /** Buildings found so far (not the first shapes). */
  made: number;
  /** A kind not on her bar yet (the block kinds the Almanac unlocks). */
  isNew?(kind: string): boolean;
  /** A special piece she holds, or could buy within two minutes. */
  affords?(piece: SpecialPiece): boolean;
}

/**
 * (Slice 04d) The size of building the Almanac leads with now: 4 at the start, 1 more with each building found
 * (those nearest it first, so the sizes grow as she grows; smaller ones still come when nothing nearer is left).
 */
export const targetOf = (econ: Pick<Economy, 'made'>): number => ALMANAC_GROWS.start + ALMANAC_GROWS.perFound * Math.max(0, econ.made);

/** (Slice 04d) The work a building is: its Blocks, and a third of a Block for each piece that costs nothing (a path square). */
export const workOf = (r: Pick<Recipe, 'blocks' | 'free'>): number => r.blocks + Math.ceil(r.free / 3);

/**
 * (Slice 04d) The most work the Almanac offers now: 4 at the start (a tall house, an observatory: two to four
 * Blocks), growing by 1 with each building found and by half of what she could spend within two minutes.
 */
export function capOf(econ: Pick<Economy, 'budget' | 'made'>): number {
  return ALMANAC_GROWS.start + ALMANAC_GROWS.perFound * Math.max(0, econ.made) + Math.floor(Math.max(0, econ.budget) * ALMANAC_GROWS.perBlock);
}

/** (Slice 04d) Buildings that are more work than their pieces: the Dug river is dug with the land tools first. */
const MORE_WORK: Readonly<Record<string, number>> = { 'dug-river': 14 };

/** (Slice 04d) How the Almanac's offer grows (`capOf`). */
export const ALMANAC_GROWS = { start: 4, perFound: 1, perBlock: 0.5, incomeSeconds: 120 } as const;
