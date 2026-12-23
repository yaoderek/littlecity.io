// (Platform 33) A district worked out off the page's thread. A big world's districts (./districts.ts) are resolved as
// towns of their own, from their own pieces and land alone, so their shapes and dressings can be made anywhere: here, in
// a worker (src/app/town.worker.ts), by the very functions the page would run, and sent back as plain data. Copying a plan
// costs the page about a thirtieth of working it out, and no frame waits for a rule (one rule's look at a harbour was up
// to 30 ms). Where there is no worker, it fails, or it ever gives another plan than the page's, the page works the
// districts out itself, as before.
//
// A plan's facts are functions and stay behind: the page makes them anew over the plan, and what it asks of a district
// (the facts that join, ./joined.ts) comes with the plan, already worked out.

import { setMapSize, withScanBox } from '@/core/grid';
import type { World } from '@/core/world';
import { createFacts, type Fact, type Facts } from './facts/api';
import { dressingRules, resolveShape, type ResolveOptions } from './index';
import { joinables } from './joined';
import { OwnLand } from './own-land';
import type { DressingPlan, ShapePlan } from './plan';
import { withoutRuinedDressing } from './ruins';

/** A district as the page has it: its pieces, its land, and a number of its own (another once either changes). */
export interface District {
  no: number;
  spec: { box: DistrictJob['box']; own: Int32Array };
  world: World;
  terrain: OwnLand;
}
let numbers = 0;
/** The next district's number. */
export const nextDistrict = (): number => ++numbers;

/** What to work out of a district: its shape, or (with `dress`) its dressing. */
export interface DistrictJob {
  id: number;
  /** The district's number: a plan worked out for it may be kept and used again. */
  no: number;
  dress: boolean;
  /** The map's size, and the district's scan box on it. */
  size: number;
  box: readonly [number, number, number, number];
  /** Its own pieces. */
  world: World;
  /** Its own columns, and their heights and grounds (all else is open sea). */
  own: Int32Array;
  land: { seed: number; height: Uint8Array; material: Uint8Array };
  opts: Pick<ResolveOptions, 'skipTownWide' | 'maxTier'>;
}

/** A shape as it travels: without its world, its terrain and its facts, which the page has or makes. */
export type PlainShape = Omit<ShapePlan, 'world' | 'terrain' | 'facts'>;

export interface DistrictResult {
  id: number;
  /** The hash of the shape worked out: the page's own must be the same. */
  hash: number;
  shape: PlainShape | null;
  dressing: DressingPlan | null;
  /** The values of the facts that join, by name. */
  facts: readonly (readonly [string, unknown])[];
}

/** Works districts out for the page (src/app/town-worker.ts), a few at a time. */
export interface DistrictWorker {
  /** It failed: the page works districts out itself from here on. */
  readonly broken: boolean;
  /** How many more jobs it takes now. */
  free(): number;
  /** Asks for a district's shape, or its dressing. */
  post(id: number, dress: boolean, d: District, opts: ResolveOptions): void;
  /**
   * Reads on in the oldest result, a piece at least and more while `go` says so: the result once it is whole, or null.
   * One nobody wants any more (`wanted`, by the job's id) is let go unread.
   */
  take(wanted: (id: number) => boolean, go: () => boolean): DistrictResult | null;
  /** Never asked again (a job failed, or its plan was not the page's). */
  giveUp(why: string): void;
}

/** A district as a job: its pieces, and its own columns of the land. */
export function districtJob(id: number, dress: boolean, size: number, { no, spec, world, terrain: t }: District, opts: ResolveOptions): DistrictJob {
  const { skipTownWide, maxTier } = opts;
  return { id, no, dress, size, box: spec.box, world, own: t.own, land: { seed: t.seed, height: t.heights, material: t.grounds }, opts: { ...(skipTownWide === undefined ? {} : { skipTownWide }), ...(maxTier === undefined ? {} : { maxTier }) } };
}

/** The worker's side: a district's shape, as the page would work it out. */
export function planOf(job: DistrictJob): ShapePlan {
  setMapSize(job.size);
  const [x0, z0, x1, z1] = job.box;
  const terrain = new OwnLand(job.land.seed, job.size * job.size, job.own, job.land.height, job.land.material);
  return withScanBox(x0, z0, x1, z1, () => resolveShape(job.world, terrain, job.opts));
}
/** The worker's side: runs a job, with the plan it has kept for the district, if it has. */
export function runDistrict(job: DistrictJob, plan: ShapePlan = planOf(job)): DistrictResult {
  const [x0, z0, x1, z1] = job.box;
  return withScanBox(x0, z0, x1, z1, () => {
    const dressing = job.dress ? withoutRuinedDressing(plan, dressingRules(plan, job.opts)) : null;
    const facts = joinables().map((f) => [f.factName, joinedValue(plan, f)] as const);
    if (job.dress) letFactsGo(plan);
    const { world: _w, terrain: _t, facts: _f, ...shape } = plan;
    return { id: job.id, hash: plan.hash, shape: job.dress ? null : shape, dressing, facts };
  });
}

/** The values of a district's facts that are known without its own working out: they came with a plan, or were kept (`letFactsGo`). */
const given = new WeakMap<Facts, Map<string, unknown>>();
/** Facts whose values came with a plan: they are not worked out again. */
export function giveFacts(facts: Facts, values: Iterable<readonly [string, unknown]>): void {
  const had = given.get(facts);
  if (had) {
    for (const [name, v] of values) if (!had.has(name)) had.set(name, v);
    return;
  }
  const known = new Map(values), get = facts.get.bind(facts);
  given.set(facts, known);
  facts.get = (fact) => (known.has(fact.factName) ? (known.get(fact.factName) as ReturnType<typeof fact.compute>) : get(fact));
}

/** The joining facts asked of a district's plan by the world's (districts.ts joinShapes), by name. */
const asked = new WeakMap<ShapePlan, Map<string, unknown>>();
/** A joining fact of a district's, for the world's joined plan. */
export function joinedValue<T>(plan: ShapePlan, fact: Fact<T>): T {
  const v = plan.facts.get(fact);
  let m = asked.get(plan);
  if (!m) asked.set(plan, (m = new Map()));
  m.set(fact.factName, v);
  return v;
}

/**
 * What was worked out of a plan let go, but the facts that join (the world's plan asks each district for those at every
 * edit). A district's facts hold tables of the whole map, a megabyte or four each, for rules that have long run: a big
 * world's kept a quarter of a gigabyte. One asked again is worked out again, and is the same.
 */
export function letFactsGo(plan: ShapePlan): void {
  const known = new Map([...(given.get(plan.facts) ?? []), ...(asked.get(plan) ?? [])]);
  const { world, terrain, kinds, structures, structureAt, floorAt, edgeAt, supports } = plan;
  const facts = createFacts({ world, terrain, kinds, structures, structureAt, floorAt, edgeAt, supports });
  facts.attachShape(plan);
  giveFacts(facts, known);
  plan.facts = facts;
}

/** A shape that travelled, whole again: over the page's own world and terrain, with facts of its own. */
export function shapeFrom(plain: PlainShape, world: World, terrain: OwnLand, values: DistrictResult['facts']): ShapePlan {
  const { kinds, structures, structureAt, floorAt, edgeAt, supports } = plain;
  const facts = createFacts({ world, terrain, kinds, structures, structureAt, floorAt, edgeAt, supports });
  const plan: ShapePlan = { world, terrain, facts, ...plain };
  facts.attachShape(plan);
  giveFacts(facts, values);
  return plan;
}
