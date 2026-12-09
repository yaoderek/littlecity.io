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
  /** Earner kinds the region has at work, and what they make an hour together. */
  earners: readonly EarnerKind[];
  rates?: Partial<Record<EarnerKind, number>>;
  /** What the requests already open on the region want (a new one is not the same). */
  open?: readonly RequestWant[];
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
  // The first request after the lessons asks for a boathouse while the island has none: at Hamlet it keeps
  // the skiff (design 8.2), and nothing else on screen says that one is wanted.
  if (n === LESSON_ORDER.length && ctx.buildable.includes('boathouse')) {
    return { n, region: ctx.region, want: { type: 'build', entry: 'boathouse' }, reward: rewardFor(seed, n, ctx.rank), done: false };
  }
  const options: RequestWant[] = [];
  const build = ctx.buildable.slice(0, REQUESTS.buildChoices);
  if (build.length > 0) options.push({ type: 'build', entry: pick(build, null, seed, 'request-build', n) });
  for (const job of ctx.jobs) if (job === 'fishing' || job === 'harvest') options.push({ type: 'job', job, count: REQUESTS.jobCount[job], done: 0 });
  // Only earners that make the asked coins within about `collectHours`: a lone fisher's pier (8 an hour) asked
  // for 10 coins is more than an hour of waiting.
  const collectable = ctx.earners.filter((k) => k !== 'shipyard' && k !== 'chest' && (ctx.rates?.[k] ?? Infinity) * REQUESTS.collectHours >= REQUESTS.collectMin);
  if (collectable.length > 0) {
    const from = pick(collectable, null, seed, 'request-from', n);
    const coins = Math.max(REQUESTS.collectMin, Math.round((ctx.rates?.[from] ?? 0) * REQUESTS.collectHours));
    options.push({ type: 'collect', from, coins, done: 0 });
  }
  if (options.length === 0) return null;
  // Not the same as one already open ("Land 3 more fish" twice), unless there is nothing else to ask.
  const same = (a: RequestWant, b: RequestWant): boolean =>
    a.type === b.type && (a.type !== 'build' || a.entry === (b as typeof a).entry) && (a.type !== 'job' || a.job === (b as typeof a).job) && (a.type !== 'collect' || a.from === (b as typeof a).from);
  const fresh = options.filter((o) => !(ctx.open ?? []).some((w) => same(o, w)));
  if (fresh.length > 0 && fresh.length < options.length) options.splice(0, options.length, ...fresh);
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

interface Recipe {
  /** The tray pieces it places (placed kinds, floors, edge pieces). */
  pieces: readonly string[];
  /** How many pieces in all: its size, for asking the small ones first. */
  size: number;
}
const recipes = new Map<string, Recipe>();
/** What an almanac entry's own recipe places, worked out once. */
export function recipeOf(entry: GuideEntry): Recipe {
  let out = recipes.get(entry.id);
  if (!out) {
    const world = buildScenario(guideScenario(entry)).world;
    const pieces = new Set<string>();
    for (const b of world.blocks.values()) pieces.add(b.kind);
    for (const f of world.floors.values()) pieces.add(f);
    for (const e of world.edges.values()) pieces.add(e);
    out = { pieces: [...pieces].sort(), size: world.blocks.size + world.floors.size + world.edges.size };
    recipes.set(entry.id, out);
  }
  return out;
}

/**
 * Almanac buildings a region does not hold yet and the rank's pieces can make, smallest recipe first (the
 * almanac's order among equals): the deck asks for one of the first few, so a request is always one a
 * player can reach with what the rank has brought.
 */
export function buildableEntries(rank: Rank, town: TownContents | null): string[] {
  const out: { id: string; size: number; i: number }[] = [];
  COLLECTION.forEach((e, i) => {
    if (!('role' in e.proof) && !('autoKinds' in e.proof)) return; // the dressing's proofs are not asked for: the town makes them
    if (town && holds(e.proof, town) === true) return;
    const r = recipeOf(e);
    if (r.pieces.every((p) => pieceKnown(rank, p, stockOf(p)))) out.push({ id: e.id, size: r.size, i });
  });
  return out.sort((a, b) => a.size - b.size || a.i - b.i).map((x) => x.id);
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
