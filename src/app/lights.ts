// The Empire shell on one world (design 5, 6, 16; docs/lights/CONTRACTS.md, the shell). Owner: Engine.
//
// `?empire=1` opens the saved empire, or makes one; `?empire=new&seed=N` makes a throwaway (never
// saved). The world is generateEmpireWorld's (src/world/big/empire-world.ts): the land comes back from
// the seed, the player's pieces and what has been seen from the record (src/world/big/save.ts).
//
// Kept in its own IndexedDB database (`little-city-lights`, store `empires`, key `id`), never Free
// build's. Never losing an empire: the record there is kept as `<id>.prev` before each write; a record
// that cannot be read, or one made by a newer version, is put aside untouched (`<id>.kept.<time>`) and
// never written over; a second tab that opens the same empire takes it over and this one stops writing;
// where storage is blocked the player is told the empire lasts only until the page closes.
//
// (The first Empire build's lattice, regions with a moving focus, was removed at the Stage 1 join.)
//
// The Empire's rules (CONTRACTS Stage 1; wiring owned by Interface): made here from the record's state
// (`state.empire`, its snapshot) and kept with the world; shown the world after every edit and at every
// dressing, with the light mask; ticked every frame with the clock and the seconds played (`state.play`).

import { hash } from '@/core/rand';
import { restFoes } from '@/empire/lights/fighting/foes';
import { landingFaults, layBeach } from '@/life/lights/beach';
import { roofSpot } from '@/ui/lights/guide/spot';
import { partPhases } from '@/life/signals';
import { SEASON } from '@/style/season';
import { createEmpireJobs, type EmpireJobs, type JobsEmpire } from '@/empire/jobs';
import { createGunBubbles, createGunJob } from '@/empire/jobs/gun';
import type { EmpireEvents } from '@/empire/lights-api';
import { onCannonTap } from '@/life/cannon/guns';
import { lightsRaidsOf } from '@/life/lights/raid/raid.system';
import { mendQuote } from '@/life/lights/raid/defence.system';
import type { TownView } from '@/render/api';
import { columnIndex, inColumnBounds, keyX, keyZ, setMapSize, SIZE_X } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { allyLight, FIRE_REACH, lightsOf, maskOf, mayBuild, townLights, type Light, type LightField, type LightMask } from '@/empire/light';
import { harbourWash, isleWash } from '@/empire/wash';
import { t } from '@/i18n';
import { loadContentLines } from '@/i18n/content';
import { standingLights } from '@/empire/lights/lighthouses/goals';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { loadFirstShows, loadLaterShows } from '@/life/discover';
import type { System } from '@/life/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { createEmpire, type Empire } from '@/ui/lights/api';
// Towns (Stage 3, marked): the world's survivor towns are grown by the town maker, handed over here.
import '@/life/lights/towns/grow';
import { nearKeep } from './near-keep';
import { EMPIRE_SIZE, generateEmpireWorldSoon, generateLanding, keptNear, LANDING, landOf, nearKeyOf, shapeOf, type NearKeep, type Shape, type WorldPlan } from '@/world/big/empire-world';
import { nearSoon } from './near-soon';
import { bakedComes, bakedWorld, lightsOwed } from './baked-world';
export { bakedTaken, lightsKnown } from './baked-world';
import { geographySoon } from '@/world/big/geography/soon';
import { settled } from '@/world/stands';
import { packSteps, readRecord, toRecord, versionOf, worldsSeq, type PackedLists } from '@/world/big/save';
import { openShelf, UNREAD, type Shelf } from './shelf';
import { debugAsked, surveyAsked } from './debug';
import { applyGround, groundOf, groundWalk, mineOf, outerHash, relayRecord } from '@/world/big/relay';
import { allPorts, layPorts, refusePorts } from '@/world/big/ports';
import monuments from '@/life/lights/wonders/mending/monuments.rules';
import { pharosGround } from '@/life/lights/wonders/great-lighthouse';
import { ORIGIN, ACROSS as CITY_ACROSS } from '@/life/lights/wonders/great-lighthouse.plan';
import { stretchOf } from '@/life/lights/wonders/walled-city/whole';
import { setDistrictCuts } from '@/resolve/districts';
import { CHART_SIZE } from '@/world/big/chart';
import { layRuins, onRuin, ruinGround } from '@/world/big/ruins';
import { setBuildGate } from '@/world/world';
import { cellsOfKind, keptCells } from '@/world/standing';
import { setDownOldWorks } from '@/empire/lights/home/old-works';
import { beachKeepOff, postSpot } from '@/life/lights/home/market/spot';
import { warmAudioAside } from '@/life/sound/context';
import { soundOn } from '@/life/sound/volume';

const ID = 'main';
export { openShelf, type Shelf };
const TAB_CHANNEL = 'little-city-lights-tabs';
/** A change is written this long after the last one (ms), (Home 43) and while she builds on and on, this long after the first. */
const SAVE_DELAY = 1000, SAVE_LATEST = 8000;
/** (Home 43) What a frame gives the record being made (ms). */
const PACK_MS = 1;
/** (Home 43) A page left while the worker is writing stays this long for its own write to be taken in (ms): nobody sees it wait. */
const LEAVE_HOLD = 400;
/** Gold rises by itself: the empire is written at least this often while it changes (ms). */
const SAVE_EVERY = 15_000;

export interface LightsBoot {
  world: World;
  terrain: Terrain;
  plan: WorldPlan;
  /** What has been seen through the mist (written in place by the light field; saved). */
  seen: Uint8Array;
  state: Record<string, unknown>;
  /** Lines to tell the player once the page is up. */
  say: string[];
  /** Saved as it changes: false for a throwaway, an unreadable or newer record, or blocked storage. */
  keeps: boolean;
  /** A new empire, never opened before: the opening plays (design 4, chapter 1). */
  fresh: boolean;
  shelf: Shelf | null;
  /**
   * (Platform 10) The record key it is kept under: `main` (absent: `main`), or a debug session's own (src/app/debug.ts),
   * so a debug session never writes the player's empire.
   */
  save?: string;
}

/** Null without `?empire`; else the empire to open (the map is left open at its size). */
/**
 * (Home 06a6) What is wrong with seed's landing for the first ten minutes (empty: good): the landing alone, as a
 * new Empire's world shapes it, asked of the guide's first roof square (as the guide asks it, src/ui/lights/guide)
 * and of the grass for the Orchard (src/life/lights/beach.ts `landingFaults`).
 */
export function goodLanding(seed: number): string[] {
  const land = generateLanding(seed, { landing: LANDING });
  const g = { seed, height: land.terrain.height, material: land.terrain.material };
  const fire = land.landing.fire, wreck = layBeach(g, land.landing, seed).wreck;
  const taken = new Set<number>();
  for (const k of land.blocks.keys()) taken.add(columnIndex(keyX(k), keyZ(k)));
  const level = (x: number, z: number): number => (inColumnBounds(x, z) ? (g.height[columnIndex(x, z)] ?? 0) : 0);
  return landingFaults(g, fire, wreck, roofSpot({ fire, wreck, level, free: (x, z) => !taken.has(columnIndex(x, z)) }));
}

/** (Platform 31) What `startLights` began for a page's boot: the keeper, and a new Empire's near sea from a worker. */
let begun: { params: string; now: number; keep: NearKeep | null; seed: number | null; near: Promise<unknown> | null; /** (Platform 36) Whether a kept Empire was looked for, and with none the new one's seed found. */ looked: Promise<void> } | null = null;

/**
 * The one world every Empire is played in (Derek, 2026-12-30: "lock it to a set world"). The chart was the same for all already;
 * the home island and the sea round it came from the clock. World 7: the prepared scenes' own, and the opening film is seen on its
 * beach the way it was composed (on most others, in a mirror). A kept Empire stays in the world it was begun in, whatever this says.
 */
export const THE_WORLD = 7;
/** (Platform 44) The world the beta's build writes down (./baked-world.ts, tools/bake-world.main.ts). */
const isBaked = (seed: number, landing: Shape): boolean => seed === THE_WORLD && landing === LANDING;
/** A new Empire's seed: the address's (for looking at another), or the one world's. */
const seedAt = (params: URLSearchParams): number => (params.has('seed') ? Number(params.get('seed')) | 0 : THE_WORLD);

/** A new Empire's seed as the boot reads it (null: not a new Empire, or a prepared scene). */
function newSeedOf(params: URLSearchParams): number | null {
  const asked = params.get('empire');
  const ready = (asked === 'new' && params.has('ready')) || asked === 'scenes';
  return asked === 'new' && !ready ? seedAt(params) : null;
}

/**
 * (World 17) The chart's geography begun in its worker as early as can be: a new Empire's land at once; a kept one's as
 * soon as its record says which land it was begun on (only a head start: the boot reads the record itself, and waits for
 * the land that Empire needs).
 */
async function geographyEarly(fresh: boolean, open: () => Promise<Shelf | null>, save: string, keep: NearKeep | null = null): Promise<void> {
  const rec = fresh ? null : await open().then((s) => s?.get(save)).catch(() => null);
  // (Platform 44) What the build wrote down needs none of it made (`fresh`: the caller has seen that it is another world, or a scene).
  if (!fresh && bakedComes() && (!rec || isBaked(Number((rec as { seed?: unknown }).seed), shapeOf((rec as { state?: { landing?: unknown } }).state?.landing)))) return;
  const landing = rec ? shapeOf((rec as { state?: { landing?: unknown } }).state?.landing) : LANDING;
  // (4 to 6 are put aside for a new Empire: see `bootOf`.)
  if (landing >= 4) await geographySoon(landOf(landing >= 7 ? landing : LANDING), keep);
}

/**
 * (Platform 31, Derek's notes M2) Begun by the page as soon as the Empire's code is here, before the language and the
 * rest are loaded: the chart's geography and a new Empire's near sea are made in workers from then on (a copy kept from
 * an earlier visit is read instead). `bootLights` with the same address and clock takes what was begun.
 */
export function startLights(params: URLSearchParams, now: number): void {
  const asked = params.get('empire');
  if (asked === null || begun) return;
  const ready = (asked === 'new' && params.has('ready')) || asked === 'scenes';
  const keep = ready ? null : nearKeep();
  const seed = newSeedOf(params), baked = seed !== null && bakedComes() && isBaked(seed, LANDING);
  if (!baked) void geographyEarly(asked === 'new' || ready, () => openShelf(), ID, keep);
  // (Platform 33) The page's sound too: made later it froze one frame of play (src/life/sound/context.ts).
  if (soundOn()) void warmAudioAside();
  const b = (begun = { params: params.toString(), now, keep, seed, near: seed !== null && !baked ? nearUnlessKept(keep, seed, LANDING) : null, looked: Promise.resolve() });
  // (Platform 36) At the game's own address a new Empire is begun where none is kept: its sea too is made from now on, not once
  // everything else is here.
  if (seed === null && !ready && !debugAsked(params) && !surveyAsked(params))
    b.looked = openShelf()
      .then((s) => s?.has?.(ID) ?? false)
      .then((kept) => {
        // (Platform 44) An Empire already begun waits for all the drawings: sent for as soon as it is known to be there.
        if (kept) return void loadLaterShows().catch(() => undefined);
        b.seed = seedAt(params);
        if (bakedComes() && isBaked(b.seed, LANDING)) return;
        b.near = nearUnlessKept(keep, b.seed, LANDING);
      })
      .catch(() => undefined);
}


/** (Platform 31) The near sea from a worker, unless a copy is kept (then null: the kept one is read as before). */
async function nearUnlessKept(keep: NearKeep | null, seed: number, landing: Shape): Promise<unknown> {
  return keep && keptNear(await keep.get(nearKeyOf(seed, { landing })).catch(() => null)) ? null : nearSoon(seed, { landing });
}

/** (World 27) The walled city is worked out stretch by stretch, quarter by quarter. */
export const cutCity = (): void =>
  setDistrictCuts({ size: CHART_SIZE, box: [ORIGIN.x, ORIGIN.z, ORIGIN.x + CITY_ACROSS, ORIGIN.z + CITY_ACROSS], at: (x, z) => stretchOf(x - ORIGIN.x, z - ORIGIN.z) });

export async function bootLights(params: URLSearchParams, now: number, open: () => Promise<Shelf | null> = () => openShelf(), save: string = ID): Promise<LightsBoot | null> {
  cutCity();
  const boot = await bootOf(params, now, open, save);
  // (Platform 44) An Empire already begun, or a prepared scene, may meet anything at once: all its drawings are there before it opens.
  if (boot && (!boot.fresh || preparedScene(params))) await loadLaterShows();
  return boot && readied(boot);
}
const preparedScene = (params: URLSearchParams): boolean => (params.get('empire') === 'new' && params.has('ready')) || params.get('empire') === 'scenes';

/** (Platform 44) Once a page is up: seconds between asks for a file that did not come. */
const ASK_AGAIN = 5;
/**
 * (Platform 44) The drawings a new Empire's first island does not need (src/life/content-later.ts), given to the life already made
 * (`add`): their files are sent for once the game is up, and run once its opening film is over (nothing may hold a frame of it up),
 * before she can do anything; each is then made in a frame of its own (LifeRuntime.add). Asked again until they come.
 */
export function showsBehind(add: (more: readonly System[]) => void): void {
  const page = globalThis as { lcParts?: { later?: string[] } };
  let sent = false;
  const look = (): void => {
    if (document.querySelector('.lc-loading:not([data-state="done"])')) return void setTimeout(look, 200);
    if (!sent) {
      sent = true;
      for (const href of page.lcParts?.later ?? []) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', crossOrigin: '', href }));
    }
    if (document.querySelector('[data-ui="opening-veil"]')) return void setTimeout(look, 200);
    loadLaterShows().then(add, () => setTimeout(look, ASK_AGAIN * 1000));
  };
  look();
}

/** (Platform 44) How near the fire (columns, to its box) a district is worked out for a new Empire's first picture; the worker does the others. */
export const FIRST_SHAPES = 64;
/** What is done to a world just made or read, before it is played. */
export function readied(boot: LightsBoot): LightsBoot {
  // (Lighthouses 10) The old chain's lights that are no goal and that she never lit do not stand.
  boot.plan = standingLights(boot.plan, relitIn(boot.state.empire));
  // (Home 35) The ruins worth mending, where the old ones stood.
  Object.assign(boot, layRuins(boot));
  return boot;
}

/** (World 27) At the walled city, or coming near it. */
export const atWalledCity = (x: number, z: number): boolean => SIZE_X === CHART_SIZE && Math.hypot(x - ORIGIN.x - CITY_ACROSS / 2, z - ORIGIN.z - CITY_ACROSS / 2) < 220;

/** The ids of the lights a saved Empire has lit (its `relit`, each `{ id, x, z }`). */
export const relitIn = (empire: unknown): string[] => {
  const r = (empire as { relit?: unknown } | null | undefined)?.relit;
  return Array.isArray(r) ? r.flatMap((l) => (typeof (l as { id?: unknown } | null)?.id === 'string' ? [(l as { id: string }).id] : [])) : [];
};

/** (Platform 36) Whether a new Empire is about to open (its film, its storm), known before anything of it is made or read. */
export async function freshSoon(params: URLSearchParams, save: string = ID): Promise<boolean> {
  if (params.get('empire') === 'new') return !(Number(params.get('chapter')) >= 2);
  return (await (await openShelf())?.has?.(save)) !== true;
}

async function bootOf(params: URLSearchParams, now: number, open: () => Promise<Shelf | null>, save: string): Promise<LightsBoot | null> {
  const asked = params.get('empire');
  if (asked === null) return null;
  // (Platform 17) The chart's geography, the same on every seed, is made in a worker while the near sea is made here.
  const ready = (asked === 'new' && params.has('ready')) || asked === 'scenes';
  const was = begun && begun.params === params.toString() && begun.now === now ? begun : null;
  const newSeedNow = newSeedOf(params), baked = newSeedNow !== null && bakedComes() && isBaked(newSeedNow, LANDING);
  if (!was && !baked) void geographyEarly(asked === 'new' || ready, open, save);
  // (Platform 17b) The near sea as this build made it last time for this seed, if the page kept it (./near-keep.ts).
  const keep = was ? was.keep : ready ? null : nearKeep();
  // (Platform 31, Derek's notes M2) A new Empire's near sea is made in a worker (begun by startLights, or from here on),
  // while the content below is fetched (./near-soon: off the page's thread; a kept copy is taken instead, unasked).
  const early = was ? was.near : newSeedNow !== null && !baked ? nearUnlessKept(keep, newSeedNow, LANDING) : null;
  // Content found by file name (docs/studio/HOW-TO-WORK.md, "Adding one piece of content"): its rules,
  // drawing and lines, fetched here only (each kind one module, ./content-all.ts), before any empire is made or drawn.
  await Promise.all([loadContentRules(), loadFirstShows(), loadContentLines()]);
  const say: string[] = [];
  const made = async (seed: number, landing: Shape): ReturnType<typeof generateEmpireWorldSoon> =>
    (isBaked(seed, landing) ? await bakedWorld(seed, landing) : null) ?? generateEmpireWorldSoon(seed, { landing }, landing >= 4 ? geographySoon(landOf(landing)) : Promise.resolve(), keep ?? undefined, landing === LANDING && seed === newSeedNow && early ? early : landing === LANDING && was?.near && seed === was.seed ? was.near : () => nearSoon(seed, { landing }));
  const fresh = async (seed: number, keeps: boolean, shelf: Shelf | null): Promise<LightsBoot> => {
    // (Home 04: a new empire lands as landings are shaped now; the save keeps the number, and is opened with it below.)
    // (Slice 11: the opening film and its lighthouse are sent for meanwhile.)
    // (Platform 44) Its shaders are asked for before the town is made: made first, the town kept the page busy and put its own before them.
    const film = ready || params.get('opening') === '0' ? null : import('@/life/lights/opening/film').then((m) => (m.sendForInk(), void m.sendForTower().catch(() => undefined))).catch(() => undefined);
    const g = await made(seed, LANDING);
    await film;
    // (World 06) The outer sea it was laid on, as a number: a kept Empire whose number is not today's is laid anew round her.
    return { ...g, seen: new Uint8Array(EMPIRE_SIZE * EMPIRE_SIZE), state: { landing: LANDING, outer: outerHash(LANDING), ports: allPorts(g) }, say, keeps, shelf, fresh: true };
  };
  // Prepared scenes (dev only, marked; src/app/lights-ready.ts, loaded only here): `?empire=new&ready=<scene>`
  // opens a throwaway already set up at a mechanic; `?empire=scenes` lists them. (`ready=opening` and
  // `ready=landfall` are scene files on the landing a new Empire gets: src/life/lights/opening/*.scene.ts.)
  // (A prepared scene makes its world in one go: the geography made meanwhile is waited for, as the content was.)
  if (ready) {
    await geographySoon(landOf(LANDING));
    const boot = (await import('./lights-ready')).readyBoot(params, now, say);
    // (Home 43) `keep=1`: written as a played game is, under an id of its own: a scene kept nothing, so what saving costs was never seen in one.
    return params.has('keep') ? { ...boot, keeps: true, shelf: await openShelf(), save: 'scene' } : boot;
  }
  if (asked === 'new') {
    const seed = seedAt(params);
    const boot = await fresh(seed, false, null);
    // Voyage (Stage 2, marked): a throwaway opened at a later chapter for looking at it (`&chapter=3`):
    // the night passed, blocks and gold enough for the boat and a beacon.
    const ch = Number(params.get('chapter'));
    if (ch >= 2) {
      boot.state.empire = { v: 1, seed, chapter: Math.floor(ch), gold: 2000, blocksIn: 60, houseAt: 0, people: 0 };
      boot.fresh = false;
      // Towns (Stage 3, marked): `&chapter=4` opens it with the boat repaired and the dead beacon relit.
      const beacon = boot.plan.finds.find((f) => f.kind === 'beacon');
      if (ch >= 4 && beacon) Object.assign(boot.state.empire as Record<string, unknown>, { boatRepaired: true, seen: ['beacon'], relit: [{ id: beacon.id, x: beacon.x, z: beacon.z }] });
      // (The world's own pieces are free: the rules take what stands now as the world's when they first see
      // it, as for a new empire. Without this the survivor towns' pieces were counted as the player's spending.)
      (boot.state.empire as Record<string, unknown>).baseSeq = null;
    }
    return boot;
  }
  const shelf = await open();
  // (Home 06a6, dev) `?empire=1&seed=N`: a new Empire, when one is begun here, is made on seed N; one already kept ignores it.
  // Without one, the one world's (THE_WORLD). A kept Empire is never moved.
  await was?.looked;
  const newSeed = (): number => was?.seed ?? seedAt(params);
  if (!shelf) {
    say.push(t('This browser will not let the empire be saved, so it lasts only until you close the page.'));
    return await fresh(newSeed(), false, null);
  }
  let rec = await shelf.get(save);
  // (Platform 37) Never begun over one the browser could not read just now: played beside it, and never written.
  if (rec === UNREAD) {
    say.push(t('Your empire could not be read just now. It is safe: reload the page to try again. What you do here is not kept.'));
    return await fresh(newSeed(), false, null);
  }
  if (rec === null) return { ...(await fresh(newSeed(), true, shelf)), save };
  setMapSize(EMPIRE_SIZE);
  /** Put aside untouched, and a new empire begun; not to be put aside (a full disk): left where it is, and nothing written over it. */
  const putAside = async (): Promise<LightsBoot> => {
    if (!(await shelf.put({ ...(rec as Record<string, unknown>), id: `${save}.kept.${now}` }))) {
      say.push(t('This browser will not let the empire be saved, so it lasts only until you close the page.'));
      return await fresh(newSeed(), false, null);
    }
    say.push(t('Your empire could not be opened. It is kept safe, and a new one has begun.'));
    return { ...(await fresh(newSeed(), true, shelf)), save };
  };
  let read = readRecord(rec);
  if (!read.ok && read.why === 'damaged') {
    // (Platform 37) The one written just before it opens instead, if it can, the damaged one put aside first.
    const before = await shelf.get(`${save}.prev`), was = readRecord(before);
    if (was.ok && (await shelf.put({ ...(rec as Record<string, unknown>), id: `${save}.kept.${now}` }))) [rec, read] = [before, was];
  }
  // (Platform 37) A landing this build does not know would be read as 1, and her town laid on another world's ground.
  if (read.ok && typeof read.state.landing === 'number' && read.state.landing > LANDING) read = { ok: false, why: 'newer' };
  if (!read.ok) {
    if (read.why === 'newer') {
      // Never written over: opened as a throwaway beside it.
      say.push(t('This empire was saved by a newer Little City, so it will not be saved here.'));
      return await fresh(newSeed(), false, null);
    }
    return await putAside();
  }
  // (Home 04: a save made before it has no `state.landing`, and its landing is shaped as it always was;
  // Platform 06: as they were saved, anything else as 1.)
  const shape = shapeOf(read.state.landing);
  // (World 15) A save of landing 4 to 6 lies on the chart as it was before its blocks were rearranged round a near sea
  // in the middle: its town would stand in another region's water. It is put aside untouched, as one that cannot be
  // read is, and a new Empire begun (Derek's order: old Empire saves need not be kept).
  if (shape >= 4 && shape <= 6) {
    return await putAside();
  }
  const g = await made(read.world.seed, shape);
  // (World 06) A save made on the chart before its outer sea last changed is laid anew round her
  // (src/world/big/relay.ts): her town, her ground, her ships and what she lit and took all kept.
  let { world, seen, state, ground } = read;
  if (shape >= 7) {
    // (World 26) The ports of the far sea she has not yet are laid too, each by itself, but where she has built (./ports.ts).
    refusePorts(read, g);
    const anew = state.outer !== outerHash(shape);
    if (anew) {
      ({ world, seen, state, ground } = relayRecord(read, g, shape));
      state.landing = shape;
      state.outer = outerHash(shape);
    }
    ({ world, state } = layPorts({ world, state, ground }, g, anew));
  }
  applyGround(g.terrain, ground);
  // (Home 30) What was bought at a tag and drawn is a piece now: it is set down where it stood.
  const { terrain, plan: { landing } } = g;
  ({ world, empire: state.empire } = setDownOldWorks(world, state.empire, (x, z) => terrain.height[columnIndex(x, z)] ?? 0, (w) => {
    const piers = cellsOfKind(w, 'dock').map((at) => ({ kind: 'pier' as const, at }));
    return postSpot(w, terrain, piers, null, beachKeepOff(terrain, landing, w.seed), landing.fire);
  }));
  // (Fighting 39) Nothing of a town broken before hangs where what it stood on is gone.
  world = settled(world, terrain);
  return { world, terrain: g.terrain, plan: g.plan, seen, state, say, keeps: true, shelf, fresh: false, save };
}

export interface LightsRun {
  readonly field: LightField;
  /** The lights the resolver does not know of: the landing's fire (relit beacons and the Great Lighthouse later). */
  readonly great: readonly Light[];
  /** The Empire's rules being played. */
  readonly empire: Empire;
  /** Every light that is on now (the fire, lighthouses, houses…), for the view's mist and map. Look. */
  readonly lights: readonly Light[];
  /**
   * The world or its plans changed: light it again, show the Empire, and save soon. (Platform 33) `later`: the rules look
   * once, with the dressing that follows (`dressed`), or when `look` is called.
   */
  update(world: World, shape: ShapePlan, later?: boolean): void;
  /** (Platform 33) The look `update` left for later, if no dressing has come since. */
  look(): void;
  /** (Platform 33) What that look will ask for, made for `ms` or so (Empire.ahead): true once there is no more to make. */
  ahead(ms: number): boolean;
  /** (Platform 33) That look is still to come: what the rules say of the town is of the town before. */
  readonly owed: boolean;
  /** Shore (Round A): the landing's fire was built up: its new great light takes the old one's place. */
  fireFed(light: Light): void;
  /** The town's dressing arrived: the Empire sees it (what has been made, the almanac's buildings). */
  dressed(world: World, shape: ShapePlan, dressing: DressingPlan): void;
  /** Once a frame: the Empire's clock. `real`: seconds since the last frame (the seconds played). */
  frame(real: number): void;
  /** Write now (the page is being hidden or closed). */
  flush(): void;
  /** The empire is put away (the page left for good): its input listeners go. */
  dispose(): void;
  /** The tab that wrote last; true once another tab has taken this empire over. */
  readonly takenOver: boolean;
  /** Voyage (Stage 2): a great light the town did not build (a relit beacon) joins the field; its light spreads. */
  addGreat(light: Light): void;
  /** Voyage (Stage 2): something kept in `boot.state` changed (the boat moved): write within SAVE_EVERY. */
  keep(): void;
  /**
   * Voyage (Stage 2): the boat's lamp, a small disc of light round her (BOAT_LAMP) so what she is beside
   * shows in colour; null while she is wrecked. It is seen by, never built on: `landClear` leaves it out.
   */
  setBoat(at: { x: number; z: number } | null): void;
  /** Clear by a light of the land's own (not only by the boat's lamp): what may be built, mended, worked. */
  landClear(x: number, z: number): boolean;
  /** (Platform 33) Whether any column of a box may be `landClear` (x0 to x1, z0 to z1, the last not in it): false, none is. */
  mayClear(x0: number, z0: number, x1: number, z1: number): boolean;
  /** The mask the rules and the build gate read (the field, the boat's lamp left out). */
  readonly landMask: LightMask;
  /**
   * Towns (Stage 3): the survivor towns whose own light is in the field (seen once: always clear after). Their
   * light is theirs: `landMask` leaves it out and says `theirs` there.
   */
  readonly townsLit: ReadonlySet<string>;
}

/** ms from a light's lighting to the mist rolling back from it (its lamp caught and its beam out first: src/life/lights/lighthouses/towers.ts LIGHTING). */
export const RELIT_SPREAD_MS = 1300;
/** (Home 35) ms from a ruin's mending to its last piece in place (src/life/lights/ruins/ruins.show.ts MEND). */
export const RUIN_UP_MS = 2100;
/** Voyage (Stage 2): the boat's lamp, columns: what she is beside shows in colour. */
export const BOAT_LAMP = 4.5;

/** Lights the empire, gates the player's edits by the light, and keeps it saved. */
export function runLights(boot: LightsBoot, world: World, shape: ShapePlan, tell: (line: string) => void, now: () => number): LightsRun {
  const fire = boot.plan.landing.fire;
  /** The record key it is written under (Platform 10: a debug session's own, never `main`). */
  const id = boot.save ?? ID;
  const empire = createEmpire(world.seed, boot.state.empire ?? null, now());
  // The rules must know where the fire stands, or it can never be built up (feedFire answers null).
  empire.setFire(fire.x, fire.z);
  // ── Shore (Round A, Build up the fire): the fire's reach is the rules' (its level is saved with them). ──
  const fireReach = (): number => {
    const r = (empire as Partial<Pick<Empire, 'fire'>>).fire?.reach;
    return typeof r === 'number' && r > 0 ? r : FIRE_REACH;
  };
  const great: Light[] = [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: fireReach() }];
  // ── end Shore ──
  // Towns (Stage 3, marked): a survivor town's buildings light nothing of the player's (lightsOf leaves them
  // out); its own light joins the field once the town has been seen.
  const towns = boot.plan.towns ?? [];
  // Pieces (Stage 5a, marked): an ally's town (the rules' `joined`) is the player's: its buildings light the
  // player's land as any of the player's do, and its own light joins the player's (the `town` flag dropped).
  const joined = new Set<string>();
  const joinedNow = (): void => {
    for (const t of (empire as Partial<Pick<Empire, 'towns'>>).towns?.() ?? []) if ((t as { joined?: boolean }).joined) joined.add(t.id);
  };
  const lightsNow = (w: World, s: ShapePlan): Light[] => {
    const all = lightsOf(w, s, great, joined.size ? towns.filter((t) => !joined.has(t.id)) : towns);
    return boot.fresh ? all.concat(lightsOwed(w, s)) : all;
  };
  let lights = lightsNow(world, shape);
  const field = maskOf(boot.plan.size, lights, boot.seen);
  // Voyage (Stage 2, marked): the boat's lamp shows what she is beside in colour, but clears nothing to
  // build on, mend or work: the rules and the gate read the field with it left out.
  let boat: Light | null = null;
  const boatOnly = (x: number, z: number): boolean => boat !== null && Math.hypot(x - boat.x, z - boat.z) <= boat.reach && field.ownLightsAt(x, z) === 1;
  // (Towns, Stage 3: a column only a survivor town's light reaches is not the player's either.)
  const landClear = (x: number, z: number): boolean => field.ownLightsAt(x, z) > 0 && !boatOnly(x, z);
  // ── (World 24) The harbour lit whole by her first Dock, and the water round every island won (src/empire/wash.ts) ──
  // The picture shows it lit and the gate lets her build there. To the rules it is her land only where a thing of hers
  // stands (within 2 columns, as src/empire/lights/shared/own.ts `near`): that earns, and nothing else moves: no gold, no
  // Discovery of what the world has there, no foe who notices more light.
  const chart = { size: boot.plan.size, height: boot.terrain.height };
  const owned = mineOf((boot.state.empire as Record<string, unknown> | undefined) ?? null), hersFrom = owned.baseSeq ?? world.nextSeq;
  const hers = keptCells((b) => !worldsSeq(b.seq, hersFrom, owned.laid)), docks = keptCells((b) => b.kind === 'dock' && !worldsSeq(b.seq, hersFrom, owned.laid));
  /** The places already washed, by their lights' ids. */
  const washed = new Set<string>();
  let dock: (Light & { spread: number }) | null = null;
  const washHarbour = (w: World): void => {
    const first = docks(w)[0];
    if (dock || (first === undefined && boot.state.harbourLit !== true)) return;
    const { fire: camp, cove, bay } = boot.plan.landing;
    // (Its light spreads from the Dock.)
    dock = { id: 'harbour', x: first === undefined ? cove.x : keyX(first), z: first === undefined ? cove.z : keyZ(first), great: false, reach: 0, spread: 3 };
    // (Hers for good, though that Dock is taken up again.)
    boot.state.harbourLit = true;
    field.wash(harbourWash(chart, { fire: camp, cove, ...(bay ? { bay } : {}) }));
  };
  let home: Set<number> | null = null;
  const washIsles = (ls: readonly Light[]): void => {
    for (const l of ls) {
      if (l.town !== undefined || l.asleep || washed.has(l.id) || !/^(beacon|fort|place|town):/.test(l.id)) continue;
      washed.add(l.id);
      const about = isleWash(chart, l);
      field.wash(about);
      // (A light that touches her own island lights all of it, Dock or none: never a line across it.)
      home ??= new Set(isleWash(chart, boot.plan.landing.fire));
      if (about.some((i) => chart.height[i]! > 0 && home!.has(i))) field.wash([...home]);
    }
  };
  let standsAt: { world: World; places: number; harbour: boolean; at: Set<number> } | null = null;
  const herThings = (): Set<number> => {
    if (standsAt?.world === current && standsAt.places === washed.size && standsAt.harbour === (dock !== null)) return standsAt.at;
    const at = new Set<number>();
    for (const c of hers(current)) {
      const x = keyX(c), z = keyZ(c);
      if (field.inWash(x, z)) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) at.add(x + dx + (z + dz) * field.size);
    }
    standsAt = { world: current, places: washed.size, harbour: dock !== null, at };
    return at;
  };
  // ── end World 24 ──
  const landMask: LightMask = {
    get size() {
      return field.size;
    },
    clear: (x, z) => landClear(x, z) || (field.inWash(x, z) && herThings().has(x + z * field.size)),
    seen: (x, z) => field.seen(x, z),
    mendable: (x, z) => field.mendable(x, z),
    theirs: (x, z) => field.theirs(x, z),
    get version() {
      return field.version;
    },
    get bytes() {
      return field.bytes;
    },
  };
  // (Lighthouses 11: nor under the Great Lighthouse's drawn tower.)
  const ruins = new Set([...ruinGround(boot.plan.finds), ...pharosGround()]);
  const gateMask: LightMask = {
    size: field.size,
    clear: (x, z) => landClear(x, z) || field.inWash(x, z),
    seen: landMask.seen,
    mendable: landMask.mendable,
    theirs: (x, z) => field.theirs(x, z),
    get version() {
      return field.version;
    },
    get bytes() {
      return field.bytes;
    },
  };
  setBuildGate((e) => onRuin(ruins, e) ?? mayBuild(gateMask, e), (cell) => empire.stumps().some((t) => t.at === cell));
  let play = typeof boot.state.play === 'number' && Number.isFinite(boot.state.play) ? Math.max(0, boot.state.play) : 0;
  let dressing: DressingPlan | null = null;
  /**
   * The rules never stop the game: a fault inside them is reported once (the console) and that call is
   * skipped, so the town goes on being drawn and built while the count stands still. (A throw from see()
   * inside the frame loop once froze the whole game at the first house.)
   */
  let faulted = false;
  const guarded = (what: string, run: () => void): void => {
    try {
      run();
    } catch (error) {
      if (!faulted) console.error(`lights: the empire's ${what} failed`, error);
      faulted = true;
    }
  };
  // Voyage (Stage 2, marked): the world's finds to the rules (never saved: the world gives them back), and
  // the beacons relit before, lit again.
  guarded('finds', () => empire.setFinds(boot.plan.finds));
  guarded('lighthouses', () => empire.setLighthouses(boot.plan.lighthouses ?? []));
  let shapeNow = shape;
  let current = world;
  const addGreat = (...ls: Light[]): void => {
    const more = ls.filter((l) => !great.some((g) => g.id === l.id));
    if (!more.length) return;
    great.push(...more);
    lights = lightsNow(current, shapeNow);
    field.setLights(lights);
    washIsles(more);
  };
  for (const l of empire.lights()) addGreat(l);
  washHarbour(world);
  // (Home 35) A ruin mended whose gift is the sight of the land round it: as its last piece lands.
  empire.on('mended', (p) => void (p.sight && setTimeout(() => field.look(p.shows.x, p.shows.z, p.sight), RUIN_UP_MS)));
  // A beacon relit (from the boat's bubble or the find's card): its light joins the field once the lamp is
  // burning (the Finds owner's lamp: a spark, a flare, then settled), never before. Saved at once by the rules.
  // (Look 12) The Great Lighthouse's at once: its light goes out with the ending's ring (src/render/light-ring.ts holds its front till
  // then), and what it costs to work out the whole chart's light is spent as the key is pressed, not while the view flies.
  empire.on('relit', (p) => void setTimeout(() => addGreat(p.light), p.id === 'great' ? 0 : RELIT_SPREAD_MS));
  const setBoat = (at: { x: number; z: number } | null): void => {
    if (!at && !boat) return;
    if (at && boat && Math.hypot(at.x - boat.x, at.z - boat.z) < 1) return;
    const i = great.findIndex((g) => g.id === 'boat');
    if (i >= 0) great.splice(i, 1);
    boat = at ? { id: 'boat', x: at.x, z: at.z, great: true, reach: BOAT_LAMP } : null;
    if (boat) great.push(boat);
    lights = lightsNow(current, shapeNow);
    field.setLights(lights);
  };
  // Towns (Stage 3, marked): the world's survivor towns to the rules (never saved: the world gives them back;
  // standing, met and the trader's clock are kept by id), and the light of each one seen before.
  guarded('towns', () => empire.setTowns(towns));
  // Nations (Stage 5a, marked): the forts to the rules (never saved: the world gives them back); a fort taken in
  // this sitting: its great light joins the field as its beacon catches (src/life/lights/nations draws the flare).
  guarded('nations', () => empire.setNations((boot.plan.nations ?? []).map((n) => ({ id: n.id, x: n.x, z: n.z }))));
  empire.on('beaten', (p) => void setTimeout(() => addGreat(p.light), RELIT_SPREAD_MS));
  // (Pieces, Stage 5a: the towns that joined before this was opened are the player's from the start.)
  guarded('allies', joinedNow);
  if (joined.size) {
    lights = lightsNow(current, shapeNow);
    field.setLights(lights);
  }
  const townsLit = new Set<string>();
  const lightTowns = (): void => {
    for (const t of towns) {
      // (Home 43) One that is hers is lit whatever was seen of it: three ports of hers stood dark, and refused every house, as she came back.
      if (townsLit.has(t.id) || !(joined.has(t.id) || field.seen(Math.round(t.x), Math.round(t.z)))) continue;
      townsLit.add(t.id);
      addGreat(...townLights(t).map((l) => allyLight(l, joined.has(t.id))));
    }
  };
  lightTowns();
  // Pieces (Stage 5a, marked): the rules' `joined`: the town's light loses its `town` flag (its clearing is the
  // player's land from now on) and its buildings light the player's land. Seen or not, its light is lit now.
  empire.on('joined', (p) => {
    joined.add(p.town);
    const t = towns.find((x) => x.id === p.town);
    if (!t) return;
    for (const l of townLights(t)) {
      const i = great.findIndex((g) => g.id === l.id);
      if (i >= 0) great[i] = allyLight(great[i]!, true);
      else great.push(allyLight(l, true));
    }
    townsLit.add(t.id);
    lights = lightsNow(current, shapeNow);
    field.setLights(lights);
    washIsles(great);
    guarded('look after an ally joined', () => empire.see(current, shapeNow, dressing, landMask));
  });
  // Pieces (Stage 5a, marked): the rules are told where the sea is, so Path, Plaza or Arch over water is a bridge
  // (its gold past six squares in a span). The ground as the plans have it now (land raised or lowered counts).
  guarded('water', () =>
    empire.setWater(
      (x, z) => x >= 0 && z >= 0 && x < boot.plan.size && z < boot.plan.size && shapeNow.terrain.height[x + z * boot.plan.size] === 0,
      (x, z) => (x >= 0 && z >= 0 && x < boot.plan.size && z < boot.plan.size ? shapeNow.terrain.height[x + z * boot.plan.size]! : 0),
    ),
  );
  guarded('first look', () => empire.see(world, shape, null, landMask));
  /** (Platform 33) The rules have not looked at the town since its last change (`update`, later). */
  let owed = false;
  const lookNow = (): void => {
    if (owed) guarded('look after an edit', () => empire.see(current, shapeNow, dressing, landMask));
    owed = false;
    coming = null;
  };
  /** What the look owed will ask for, being made: for which town. */
  let coming: { w: World; s: ShapePlan; d: DressingPlan | null; steps: Iterator<void> } | null = null;
  const lookAhead = (ms: number): boolean => {
    if (!owed || !empire.ahead) return true;
    if (coming?.w !== current || coming.s !== shapeNow || coming.d !== dressing) coming = { w: current, s: shapeNow, d: dressing, steps: empire.ahead(current, shapeNow, dressing, landMask) };
    const steps = coming.steps, till = performance.now() + ms;
    let made = false;
    // (One that fails is given up: the look makes it all, and says what is wrong.)
    guarded('ahead of the look', () => {
      made = true;
      do if (steps.next().done) return;
      while (performance.now() < till);
      made = false;
    });
    return made;
  };
  /** The Empire changed since it was last written (gold rising): written within SAVE_EVERY. */
  let changedSince = false;
  let lastWrite = now();
  empire.on('changed', () => (changedSince = true));
  let timer: ReturnType<typeof setTimeout> | null = null;
  let takenOver = false;
  const tab = String(hash(now() | 0, 'tab', Math.floor(now() * 1000) % 1e9) >>> 0);
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(TAB_CHANNEL) : null;
  if (boot.keeps && channel) {
    channel.onmessage = (m: MessageEvent) => {
      const d = m.data as { id?: string; tab?: string } | null;
      if (!d || d.id !== id || d.tab === tab || takenOver) return;
      takenOver = true;
      tell(t('This empire is open in another tab. What you do here is not kept.'));
    };
    channel.postMessage({ id, tab });
  }
  /** She was told that it is not kept (once, till it is again). */
  let refused = false;
  /** (Platform 39) Which write is the last begun: one overtaken while its older copy was being made is dropped. */
  let begun = 0;
  /** `leaving`: the page may close now, so it goes in one piece, the one before it not kept again. */
  const write = (leaving = false): void => {
    timer = null;
    const shelf = boot.shelf;
    if (!boot.keeps || takenOver || !shelf) return;
    const prev = `${id}.prev`;
    let held = 0;
    if (packing || keeping) {
      if (!leaving) return void (timer = setTimeout(write, SAVE_DELAY));
      // (This one is newer than the one under way.)
      packing = null;
      if (keeping) held = performance.now() + LEAVE_HOLD;
      keeping?.stop();
      keeping = null;
    }
    editedAt = null;
    const mine = ++begun;
    if (!leaving && shelf.keep) {
      lastWrite = now();
      boot.state.empire = empire.snapshot();
      boot.state.play = play;
      changedSince = false;
      try {
        const walk = groundWalk(boot.state.empire as Record<string, unknown>, boot.terrain, boot.plan.size), w = contentOf(empire, monuments)?.stood(current) ?? current;
        // (All of the same moment: the state is copied now, the world is never written to.)
        packing = { w, steps: packSteps(w, walk.each), state: structuredClone(boot.state), seen: boot.seen.slice(), ground: walk.ground, saved: now() };
      } catch {
        put(shelf, prev);
      }
      return;
    }
    if (leaving) {
      put(shelf, undefined);
      // (The worker given up holds the shelf a moment yet, and what waits behind it is lost with a page that is gone: she stays for it.)
      while (performance.now() < held);
      return;
    }
    if (!shelf.copy) return put(shelf, prev);
    // (What is written is of the moment it is handed over: the record is made only once the older copy stands.)
    lastWrite = now();
    void shelf.copy(id, prev).then((copied) => {
      if (mine === begun && !takenOver) put(shelf, copied ? undefined : prev);
    });
  };
  /** (Home 43) A record being made in what the frames have over, and one being written by the worker. */
  let packing: { w: World; steps: Generator<void, PackedLists>; state: Record<string, unknown>; seen: Uint8Array; ground(): [number, number, number][]; saved: number } | null = null;
  let keeping: { stop(): void } | null = null;
  /** The first change not written yet. */
  let editedAt: number | null = null;
  const writeSoon = (): void => {
    if (!boot.keeps || takenOver) return;
    if (editedAt === null) editedAt = now();
    else if (!timer || now() - editedAt > SAVE_LATEST - SAVE_DELAY) return void (timer ??= setTimeout(write, SAVE_DELAY));
    if (timer) clearTimeout(timer);
    timer = setTimeout(write, SAVE_DELAY);
  };
  const pack = (): void => {
    const p = packing, shelf = boot.shelf;
    if (!p || !shelf?.keep) return;
    const until = performance.now() + PACK_MS;
    let r: IteratorResult<void, PackedLists>;
    try {
      do r = p.steps.next();
      while (!r.done && performance.now() < until);
    } catch {
      // (Whatever it was: on the page, as before.)
      packing = null;
      if (!takenOver) put(shelf, `${id}.prev`);
      return;
    }
    if (!r.done) return;
    packing = null;
    if (takenOver) return;
    const mine = begun, ground = p.ground(), prev = `${id}.prev`;
    const job = shelf.keep({ v: versionOf(p.state), id, seed: p.w.seed, size: boot.plan.size, nextSeq: p.w.nextSeq, lists: r.value, land: [...(p.w.terrainEdits ?? [])], seen: p.seen, state: p.state, ...(ground.length ? { ground } : {}), saved: p.saved }, prev);
    keeping = job;
    void job.done.then((ok) => {
      if (keeping !== job) return;
      keeping = null;
      // (No worker, no room for two: on the page, as before.)
      if (!ok && mine === begun && !takenOver) put(shelf, prev);
      else if (ok) refused = false;
    });
  };
  const put = (shelf: Shelf, before: string | undefined): void => {
    boot.state.empire = empire.snapshot();
    boot.state.play = play;
    changedSince = false;
    lastWrite = now();
    const rec = toRecord(id, contentOf(empire, monuments)?.stood(current) ?? current, boot.plan.size, boot.seen, boot.state, now(), groundOf(current, boot.state.empire as Record<string, unknown>, boot.terrain, boot.plan.size));
    void shelf.put(rec, before).then((ok) => {
      if (!ok && !refused) tell(t('This browser will not let the empire be saved, so it lasts only until you close the page.'));
      refused = !ok;
    });
  };
  // ── Defence owner (Stage 3): raids set out only in a game being played (the rules' touched) ──
  // Any input (a key, a press, the wheel; Home 33: the pointer moved) reports the seconds played so far: an idle game is never
  // attacked, and its town rests (src/empire/lights/shared/tuning.ts IDLE).
  const touch = (): void => guarded('touch', () => empire.touched(play));
  const TOUCHED_BY = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;
  for (const type of TOUCHED_BY) globalThis.addEventListener?.(type, touch, { passive: true, capture: true });
  // ── end Defence owner ──
  // A new empire is written at once.
  if (boot.keeps) write();
  for (const line of boot.say) tell(line);
  return {
    field,
    great,
    empire,
    update(w, s, later) {
      current = w;
      shapeNow = s;
      lights = lightsNow(w, s);
      field.setLights(lights);
      washHarbour(w);
      owed = later ?? false;
      if (!later) guarded('look after an edit', () => empire.see(w, s, dressing, landMask));
      writeSoon();
    },
    fireFed(light) {
      // ── Shore (Round A): the fire's light, kept at the landing's own place under its own id. ──
      const i = great.findIndex((l) => l.id === 'fire');
      const next: Light = { ...light, id: 'fire', x: fire.x, z: fire.z, great: true };
      if (i >= 0) great[i] = next;
      else great.unshift(next);
      lights = lightsNow(current, shapeNow);
      field.setLights(lights);
      guarded('look after the fire', () => empire.see(current, shapeNow, dressing, landMask));
      writeSoon();
      // ── end Shore ──
    },
    get owed() {
      return owed;
    },
    look: lookNow,
    ahead: lookAhead,
    dressed(w, s, d) {
      dressing = d;
      shapeNow = s;
      owed = false;
      coming = null;
      guarded('look at the dressing', () => empire.see(w, s, d, landMask));
    },
    frame(real) {
      play += Math.max(0, Math.min(0.25, real));
      // Towns (Stage 3): a town seen (by the boat, or from clear land) stands in its own light from now on.
      if (townsLit.size < towns.length) lightTowns();
      restFoes(false);
      guarded('tick', () => empire.tick(now(), play));
      restFoes(true);
      pack();
      if (changedSince && boot.keeps && !takenOver && !timer && now() - lastWrite > SAVE_EVERY) timer = setTimeout(write, 0);
    },
    dispose() {
      // (Interface, Stage 3 join: the Defence owner's `touched` listeners, taken off with the empire.)
      for (const type of TOUCHED_BY) globalThis.removeEventListener?.(type, touch, { capture: true });
    },
    flush() {
      if (timer) clearTimeout(timer);
      // (What is written is of the town as it is.)
      lookNow();
      write(true);
    },
    get takenOver() {
      return takenOver;
    },
    addGreat,
    keep() {
      changedSince = true;
    },
    get lights() {
      const shore = boat ? lights.filter((l) => l !== boat) : lights;
      return dock ? [...shore, dock] : shore;
    },
    setBoat,
    landClear,
    mayClear: (x0, z0, x1, z1) => field.reaches(x0, z0, x1, z1, 'boat'),
    landMask,
    townsLit,
  };
}

// ── Shore (Round A, Derek 2026-12-09): the sky is never moved by the player ─────────────────────────
// The day, the seasons and the weather run by themselves in every chapter (src/life/signals.ts). Nothing
// here holds or glides them: the shell only sets where they start, and tells the Empire where they are.

/** A new empire's first evening: this many seconds of afternoon before dusk begins. */
export const FIRST_EVENING = 30;
/** A new empire's year: late summer (0.6 of the way through it), so autumn's colours come within about ten minutes. */
export const FIRST_YEAR = 0.25 + 0.6 * 0.25;

/**
 * Where the sky starts: a new empire at dawn (Home 02b: its first dusk comes 315 s in, the rules' `firstDusk`), late in summer; a saved one where its sky
 * was (`state.sky`, kept by the shell); an old save without one in mid-morning of its year's second day.
 */
export function skyStart(boot: Pick<LightsBoot, 'fresh' | 'state'>): { phase: number; year: number } {
  const p = partPhases();
  if (boot.fresh) return { phase: p.dawn.start, year: FIRST_YEAR };
  const sky = boot.state.sky as { phase?: unknown; year?: unknown } | undefined;
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1;
  if (sky && ok(sky.phase) && ok(sky.year)) return { phase: sky.phase, year: sky.year };
  return { phase: p.day.start + (p.day.end - p.day.start) * 0.35, year: SEASON.start };
}

/** As far from home (columns) as a view is opened on again: further out the land is not there yet as the page opens. */
const LOOK_BACK = 60;
/**
 * (Home 41) Where she was looking when she left (`state.look`, kept by the shell as the sky is): a saved town opens there. Null: the
 * opening view (a new empire, an old save, her view far out at sea or up on the map).
 */
export function lookedAt(boot: Pick<LightsBoot, 'fresh' | 'state' | 'plan'>): { yaw: number; pitch: number; zoom: number; target: [number, number, number] } | null {
  const l = boot.state.look as { yaw?: unknown; pitch?: unknown; zoom?: unknown; x?: unknown; z?: unknown } | undefined;
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (boot.fresh || !l || !ok(l.yaw) || !ok(l.pitch) || !ok(l.zoom) || !ok(l.x) || !ok(l.z)) return null;
  const { fire } = boot.plan.landing;
  if (l.zoom < 1 || l.zoom > 8 || Math.hypot(l.x - fire.x, l.z - fire.z) > LOOK_BACK) return null;
  return { yaw: l.yaw, pitch: l.pitch, zoom: l.zoom, target: [l.x, 1, l.z] };
}

/** The part of the day at a phase of the loop, and how far through it (0–1): what the Empire is told each frame. */
export function skyNow(phase: number): { part: 'day' | 'dusk' | 'night' | 'dawn'; progress: number } {
  const p = partPhases();
  const part = (['day', 'dusk', 'night', 'dawn'] as const).find((k) => phase < p[k].end) ?? 'dawn';
  return { part, progress: Math.max(0, Math.min(1, (phase - p[part].start) / (p[part].end - p[part].start))) };
}

// ── Jobs owner (Stage 1): the frame for the jobs played from a person's eyes ────────────────────────
/**
 * The frame the helm, the cannon and the flagship run in (src/empire/jobs). Made once there is an
 * interface to put it in; `step(dt, real)` once a frame; `dispose()` with the empire. (The first-person
 * fishing and felling, with their hands, were deleted: Home 02b.)
 */
export function startLightsJobs(o: {
  boot: LightsBoot;
  run: LightsRun;
  view: TownView;
  parent: HTMLElement;
  hud?: { hide(on: boolean): void; readonly hidden?: boolean };
  shape(): ShapePlan;
  empire(): JobsEmpire | null;
  track?(event: string, props: Record<string, string | number>): void;
}): EmpireJobs {
  // (Home 04: the opening, for a new empire only. Its own chunk: nothing else loads it.)
  // (Slice 07: the page's own paper is laid over the town with the loading drawing kept on top of it, so that neither the town nor an
  // empty page is seen before the film: ./loader.ts leaves the drawing to the film.)
  if (o.boot.fresh) {
    document.body.insertAdjacentHTML('beforeend', '<div data-ui="opening-veil" style="position:fixed;inset:0;z-index:2147482990;pointer-events:none;background:#f2ede3"></div>');
    const drawing = document.querySelector<HTMLElement>('.lc-loading');
    if (drawing) {
      drawing.dataset.kept = '1';
      drawing.style.cssText += 'z-index:2147482991;opacity:1;transition:none;';
    }
    void import('@/life/lights/opening/film').then((m) => m.playOpening({ view: o.view, parent: o.parent, hud: o.hud })).catch(() => {
      document.querySelector('[data-ui="opening-veil"]')?.remove();
      drawing?.remove();
    });
  }
  return createEmpireJobs({
    view: o.view,
    parent: o.parent,
    ...(o.hud ? { hud: o.hud } : {}),
    empire: o.empire,
    ...(o.track ? { track: o.track } : {}),
  });
}

// ── Defence owner (Stage 3): manning a gun, and the raids' dev handle ───────────────────────────────
/**
 * The gun job (src/empire/jobs/gun.ts) registered with the jobs' frame, the bubbles over the town's guns in
 * a raid (and a tap on a gun itself) to man one, and the handles for the console and the browser checks:
 * `raid(e)` plays a raid as the rules' event would (never reported to the rules), `mendQuote(cell)` is
 * Mend's price at a building (Interface shows it at the cursor). `frame()` once a frame, after the jobs.
 */
export interface LightsDefence {
  frame(): void;
  /** Mans the gun at `cell` (false: no raid, or a job runs). */
  man(cell: number): boolean;
  raid(e?: Partial<EmpireEvents['raid']>): void;
  mendQuote(cell: number): ReturnType<typeof mendQuote>;
  dispose(): void;
}

export function startLightsDefence(o: { view: TownView; jobs: EmpireJobs; parent: HTMLElement; hud?: { readonly hidden?: boolean } }): LightsDefence {
  const stage = o.view.stage;
  o.jobs.frame.register(createGunJob() as never);
  const bubbles = createGunBubbles({ view: o.view, frame: o.jobs.frame, parent: o.parent, hidden: () => o.hud?.hidden === true, onTap: (fn) => onCannonTap(stage, fn) });
  let devId = -1;
  return {
    frame: () => bubbles.frame(),
    man: (cell) => bubbles.man(cell),
    raid(e = {}) {
      const c = o.view.getCamera().target;
      lightsRaidsOf(stage)?.play({ id: devId--, ships: 1, raiders: 4, from: { x: c[0]! - 30, z: c[2]! - 30 }, warned: true, landsIn: 25, ...e });
    },
    mendQuote: (cell) => mendQuote(stage, cell),
    dispose: () => bubbles.dispose(),
  };
}
// ── end Defence owner ──
