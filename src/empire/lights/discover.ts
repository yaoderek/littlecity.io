// Discovery (design 7.5): the first time the player makes each of the almanac's buildings it pays blocks
// (2 to 12 by its size) and gold; and the three The town asks suggests. Owner: Rules. Pure.
//
// What counts is the player's own: a structure with a piece the player placed (or a floor region) on clear
// land, Auto blocks the player placed, and the dressing's props and actors on clear land. The almanac's
// `holds` decides, on contents read that way (src/guide/proof.ts's `contentsOf`, narrowed).

import { below, keyX, keyZ, MAP_DEFAULT, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { COLLECTION } from '@/guide/collection';
import { guideScenario, type GuideEntry } from '@/guide/entries';
import { holds, type TownContents } from '@/guide/proof';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { buildScenario } from '@/scenario';
import type { LightMask } from '../light';
import type { SpecialPiece } from '../lights-api';
import { blockCost, squaresToBlocks } from './blocks';
import { MEND_NEAR, PRIZE_BLOCKS_MAX, PRIZE_BLOCKS_MIN, PRIZE_GOLD_PER_BLOCK, PRIZE_PER_BLOCK_SPENT } from './tuning';

/** What an entry's own recipe costs to make, and its size (pieces of every kind). */
export interface Recipe {
  blocks: number;
  specials: readonly SpecialPiece[];
  size: number;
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
  const specials = new Set<SpecialPiece>();
  for (const [cell, b] of world.blocks) {
    const c = blockCost(b.kind, world.blocks.get(below(cell)));
    blocks += c.blocks;
    squares += c.squares;
    if (c.special) specials.add(c.special);
  }
  r = { blocks: blocks + squaresToBlocks(squares), specials: [...specials].sort(), size: world.blocks.size + world.floors.size + world.edges.size };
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

const lit = (mask: LightMask | null, c: CellKey): boolean => !mask || mask.clear(keyX(c), keyZ(c));

/** The props part of the contents, kept for the dressing it was read from (props are many; see() is often). */
let propsFor: { dressing: DressingPlan; mask: LightMask | null; version: number; props: Set<string> } | null = null;

/** What the player's own town contains, for the almanac's proofs. */
export function playerContents(
  shape: ShapePlan,
  dressing: DressingPlan | null,
  mask: LightMask | null,
  baseSeq: number,
  mended: readonly { x: number; z: number }[] = [],
): TownContents {
  const roles = new Set<string>();
  // A mended ruin's buildings are the player's (design 8: "each kind mended counts as discovered").
  const nearMended = (c: CellKey) => mended.some((m) => (keyX(c) - m.x) ** 2 + (keyZ(c) - m.z) ** 2 <= MEND_NEAR * MEND_NEAR);
  for (const [id, r] of shape.roles) {
    const s = shape.structures.get(id);
    if (!s || s.cells.length === 0 || !lit(mask, s.cells[0]!)) continue;
    if (mended.length > 0 && s.cells.some(nearMended)) {
      roles.add(r.role);
      continue;
    }
    let mine = true;
    for (const c of s.cells) {
      const b = shape.world.blocks.get(c);
      if (b && b.seq < baseSeq) mine = false;
      if (b && b.seq >= baseSeq) {
        mine = true;
        break;
      }
    }
    if (mine) roles.add(r.role);
  }
  const autoKinds = new Set<string>();
  for (const [cell, b] of shape.world.blocks) {
    if (b.kind !== 'auto' || b.seq < baseSeq || !lit(mask, cell)) continue;
    const k = shape.kinds.get(cell);
    if (k) autoKinds.add(k);
  }
  let props: Set<string> | null = null;
  if (dressing) {
    const version = mask?.version ?? -1;
    if (propsFor && propsFor.dressing === dressing && propsFor.mask === mask && propsFor.version === version) props = propsFor.props;
    else {
      props = new Set();
      for (const p of dressing.props) {
        if ('cell' in p.at && !lit(mask, p.at.cell)) continue;
        props.add(p.rule);
        props.add(`${p.rule}|${p.type}`);
      }
      for (const a of dressing.actors) {
        props.add(`actor:${a.rule}`);
        props.add(`actor:${a.rule}|${a.type}`);
      }
      for (const s of dressing.sockets) props.add(`socket:${s.rule}`);
      propsFor = { dressing, mask, version, props };
    }
  }
  return { roles, autoKinds, props };
}

/** Almanac buildings the town holds that are not yet discovered, in the almanac's order. */
export function newlyMade(town: TownContents, discovered: ReadonlySet<string>): GuideEntry[] {
  return COLLECTION.filter((e) => !discovered.has(e.id) && holds(e.proof, town) === true);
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
 * smallest) first among each, the almanac's order among equals.
 */
export function suggest(discovered: ReadonlySet<string>, blocks: number, specialOk: (p: SpecialPiece) => boolean, n = 3): string[] {
  const out: { id: string; r: Recipe; i: number; fits: boolean }[] = [];
  COLLECTION.forEach((e, i) => {
    if (discovered.has(e.id)) return;
    const r = recipeOf(e);
    if (!r.specials.every(specialOk)) return;
    out.push({ id: e.id, r, i, fits: r.blocks <= blocks });
  });
  out.sort((a, b) => (a.fits === b.fits ? 0 : a.fits ? -1 : 1) || a.r.blocks - b.r.blocks || a.r.size - b.r.size || a.i - b.i);
  return out.slice(0, n).map((x) => x.id);
}
