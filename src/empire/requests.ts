// The request deck (design 6.3): the first five lessons, then build, lend-a-hand and fill-a-purse
// requests, seeded from the empire seed and the count of requests so far. Owner: Ledger. Pure.

import type { CellKey } from '@/core/grid';
import { pick, rand } from '@/core/rand';
import { COLLECTION } from '@/guide/collection';
import { guideScenario, type GuideEntry } from '@/guide/entries';
import { holds, type TownContents } from '@/guide/proof';
import type { ShapePlan } from '@/resolve/plan';
import { buildScenario } from '@/scenario';
import type { EarnerKind, EmpireState, JobId, OpenRequest, Rank, RegionId, RequestWant, Reward, StockId } from './api';
import { stockOf } from './census';
import { pieceKnown, stockKnown } from './rank';
import { LESSONS, REQUESTS } from './tuning';

export const LESSON_ORDER = ['homes', 'stall', 'purse', 'buy', 'pier'] as const;
export type LessonId = (typeof LESSON_ORDER)[number];

/** What the deck may ask of a region just now. */
export interface DeckContext {
  rank: Rank;
  region: RegionId;
  /** Almanac buildings the region does not hold yet and the known pieces can make (GuideEntry ids, almanac order). */
  buildable: readonly string[];
  /** Jobs the region has somewhere to do. */
  jobs: readonly JobId[];
  /** Earner kinds the region has (with a rate). */
  earners: readonly EarnerKind[];
}

/** Stocks a reward may add a few of besides Blocks, in order of preference. */
const EXTRA: readonly StockId[] = ['path', 'garden', 'tree', 'plaza', 'fence', 'stairs', 'field', 'wall', 'fountain', 'pillar', 'marble'];

/** A request's reward at a rank, seeded: coins and Blocks, and some of one other known stock. */
export function rewardFor(seed: number, n: number, rank: Rank): Reward {
  const known = EXTRA.filter((s) => stockKnown(rank, s));
  const extra = pick(known, null, seed, 'request-extra', n);
  const few = extra === 'fountain' ? 1 : extra === 'marble' || extra === 'pillar' ? 3 : 6;
  return { coins: REQUESTS.coins[rank]!, stock: { blocks: REQUESTS.blocks[rank]!, [extra]: few } };
}

/** The next request (the n-th the empire makes): a lesson for the first five, else from the deck. Null: nothing to ask. */
export function makeRequest(seed: number, n: number, ctx: DeckContext): OpenRequest | null {
  if (n < LESSON_ORDER.length) {
    const id = LESSON_ORDER[n]!;
    const reward = LESSONS[id].reward;
    return { n, region: ctx.region, want: { type: 'lesson', id }, reward: { coins: reward.coins, stock: { ...reward.stock } }, done: false };
  }
  const options: RequestWant[] = [];
  const build = ctx.buildable.slice(0, 6);
  if (build.length > 0) options.push({ type: 'build', entry: pick(build, null, seed, 'request-build', n) });
  for (const job of ctx.jobs) if (job === 'fishing' || job === 'harvest') options.push({ type: 'job', job, count: REQUESTS.jobCount[job], done: 0 });
  const collectable = ctx.earners.filter((k) => k !== 'shipyard' && k !== 'chest');
  if (collectable.length > 0) options.push({ type: 'collect', from: pick(collectable, null, seed, 'request-from', n), coins: REQUESTS.collectCoins[ctx.rank]!, done: 0 });
  if (options.length === 0) return null;
  // Build requests are the heart of it: twice as likely as the others.
  const weights = options.map((o) => (o.type === 'build' ? 2 : 1));
  const want = pick(options, weights, seed, 'request', n);
  return { n, region: ctx.region, want, reward: rewardFor(seed, n, ctx.rank), done: false };
}

/** Moves the schedule on: a new request replaces a done one REQUESTS.replaceAfter play seconds after it was seen paid. */
export function requestDue(state: Readonly<EmpireState>, region: RegionId, play: number): boolean {
  const open = state.requests.open.filter((r) => r.region === region).length;
  return open < REQUESTS.open && play >= state.requests.nextAt;
}

/** A seeded chance for anything else the deck needs. */
export function deckChance(seed: number, ...parts: (string | number)[]): number {
  return rand(seed, 'deck', ...parts);
}

// ── the almanac in an empire (design 6.3) ──

const recipes = new Map<string, readonly string[]>();
/** The tray pieces an almanac entry's recipe places (its placed kinds and floors), worked out once. */
export function recipePieces(entry: GuideEntry): readonly string[] {
  let out = recipes.get(entry.id);
  if (!out) {
    const world = buildScenario(guideScenario(entry)).world;
    const pieces = new Set<string>();
    for (const b of world.blocks.values()) pieces.add(b.kind);
    for (const f of world.floors.values()) pieces.add(f);
    for (const e of world.edges.values()) pieces.add(e);
    out = [...pieces].sort();
    recipes.set(entry.id, out);
  }
  return out;
}

/** Almanac buildings a region does not hold yet and the rank's pieces can make, in the almanac's order. */
export function buildableEntries(rank: Rank, town: TownContents | null): string[] {
  const out: string[] = [];
  for (const e of COLLECTION) {
    if (!('role' in e.proof) && !('autoKinds' in e.proof)) continue; // the dressing's proofs are not asked for: the town makes them
    if (town && holds(e.proof, town) === true) continue;
    if (recipePieces(e).every((p) => pieceKnown(rank, p, stockOf(p)))) out.push(e.id);
  }
  return out;
}

/** A build request is done: the region holds the entry. */
export function entryHeld(entryId: string, town: TownContents | null): boolean {
  const e = COLLECTION.find((x) => x.id === entryId);
  return !!e && !!town && holds(e.proof, town) === true;
}

/** Almanac buildings the town holds that the empire has not recorded (its firsts). */
export function newlyHeld(town: TownContents, built: ReadonlySet<string>): GuideEntry[] {
  return COLLECTION.filter((e) => !built.has(e.id) && holds(e.proof, town) === true);
}

/** Where to celebrate an entry: the smallest cell of a structure with its role, or null. */
export function entryCell(entry: GuideEntry, shape: ShapePlan): CellKey | null {
  if (!('role' in entry.proof)) return null;
  for (const [id, r] of shape.roles) {
    if (r.role !== entry.proof.role) continue;
    const s = shape.structures.get(id);
    if (s && s.cells.length > 0) return Math.min(...s.cells);
  }
  return null;
}
