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
import { createEmpireJobs, type EmpireJobs, type JobsEmpire } from '@/empire/jobs';
import { createGunBubbles, createGunJob } from '@/empire/jobs/gun';
import type { EmpireEvents } from '@/empire/lights-api';
import { onCannonTap } from '@/life/cannon/guns';
import { lightsRaidsOf } from '@/life/lights/raid/raid.system';
import { mendQuote } from '@/life/lights/raid/defence.system';
import { shoreRock } from '@/empire/jobs/rocks';
import type { TownView } from '@/render/api';
import { setMapSize } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { FIRE_REACH, lightsOf, maskOf, mayBuild, type Light, type LightField } from '@/empire/light';
import { t } from '@/i18n';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { createEmpire, type Empire } from '@/ui/lights/api';
import { EMPIRE_SIZE, generateEmpireWorld, type WorldPlan } from '@/world/big/empire-world';
import { readRecord, toRecord, type EmpireRecord } from '@/world/big/save';
import { setBuildGate } from '@/world/world';

const DB = 'little-city-lights';
const STORE = 'empires';
const ID = 'main';
const TAB_CHANNEL = 'little-city-lights-tabs';
/** A change is written this long after the last one (ms). */
const SAVE_DELAY = 1000;
/** Gold rises by itself: the empire is written at least this often while it changes (ms). */
const SAVE_EVERY = 15_000;

/** Where records are kept. Every call resolves; nothing here throws. */
export interface Shelf {
  get(id: string): Promise<unknown>;
  put(rec: EmpireRecord | (Record<string, unknown> & { id: string })): Promise<boolean>;
}

const request = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

/** The empire's own database, or null where the browser will not keep one (storage blocked). */
export async function openShelf(idb: IDBFactory | null | undefined = globalThis.indexedDB): Promise<Shelf | null> {
  try {
    if (!idb) return null;
    const open = idb.open(DB, 1);
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    const db = await request(open);
    return {
      async get(id) {
        try {
          return (await request(db.transaction(STORE, 'readonly').objectStore(STORE).get(id))) ?? null;
        } catch {
          return null;
        }
      },
      async put(rec) {
        try {
          await request(db.transaction(STORE, 'readwrite').objectStore(STORE).put(rec));
          return true;
        } catch {
          return false;
        }
      },
    };
  } catch {
    return null;
  }
}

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
}

/** Null without `?empire`; else the empire to open (the map is left open at its size). */
export async function bootLights(params: URLSearchParams, now: number, open: () => Promise<Shelf | null> = () => openShelf()): Promise<LightsBoot | null> {
  const asked = params.get('empire');
  if (asked === null) return null;
  const say: string[] = [];
  const fresh = (seed: number, keeps: boolean, shelf: Shelf | null): LightsBoot => {
    const g = generateEmpireWorld(seed);
    return { ...g, seen: new Uint8Array(EMPIRE_SIZE * EMPIRE_SIZE), state: {}, say, keeps, shelf, fresh: true };
  };
  if (asked === 'new') {
    const seed = params.has('seed') ? Number(params.get('seed')) | 0 : hash(now | 0, 'empire') | 0;
    return fresh(seed, false, null);
  }
  const shelf = await open();
  const newSeed = hash(now | 0, 'empire') | 0;
  if (!shelf) {
    say.push(t('This browser will not let the empire be saved, so it lasts only until you close the page.'));
    return fresh(newSeed, false, null);
  }
  const rec = await shelf.get(ID);
  if (rec === null) return fresh(newSeed, true, shelf);
  setMapSize(EMPIRE_SIZE);
  const read = readRecord(rec);
  if (!read.ok) {
    if (read.why === 'newer') {
      // Never written over: opened as a throwaway beside it.
      say.push(t('This empire was saved by a newer Little City, so it will not be saved here.'));
      return fresh(newSeed, false, null);
    }
    // Put aside untouched, and a new empire begun.
    await shelf.put({ ...(rec as Record<string, unknown>), id: `${ID}.kept.${now}` });
    say.push(t('Your empire could not be opened. It is kept safe, and a new one has begun.'));
    return fresh(newSeed, true, shelf);
  }
  const g = generateEmpireWorld(read.world.seed);
  return { world: read.world, terrain: g.terrain, plan: g.plan, seen: read.seen, state: read.state, say, keeps: true, shelf, fresh: false };
}

export interface LightsRun {
  readonly field: LightField;
  /** The lights the resolver does not know of: the landing's fire (relit beacons and the Great Lighthouse later). */
  readonly great: readonly Light[];
  /** The Empire's rules being played. */
  readonly empire: Empire;
  /** Every light that is on now (the fire, lighthouses, houses…), for the view's mist and map. Look. */
  readonly lights: readonly Light[];
  /** The world or its plans changed: light it again, show the Empire, and save soon. */
  update(world: World, shape: ShapePlan): void;
  /** The town's dressing arrived: the Empire sees it (what has been made, the almanac's buildings). */
  dressed(world: World, shape: ShapePlan, dressing: DressingPlan): void;
  /** Once a frame: the Empire's clock. `real`: seconds since the last frame (the seconds played). */
  frame(real: number): void;
  /** Write now (the page is being hidden or closed). */
  flush(): void;
  /** The tab that wrote last; true once another tab has taken this empire over. */
  readonly takenOver: boolean;
}

/** Lights the empire, gates the player's edits by the light, and keeps it saved. */
export function runLights(boot: LightsBoot, world: World, shape: ShapePlan, tell: (line: string) => void, now: () => number): LightsRun {
  const fire = boot.plan.landing.fire;
  const great: Light[] = [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }];
  let lights = lightsOf(world, shape, great);
  const field = maskOf(boot.plan.size, lights, boot.seen);
  setBuildGate((e) => mayBuild(field, e));
  let play = typeof boot.state.play === 'number' && Number.isFinite(boot.state.play) ? Math.max(0, boot.state.play) : 0;
  const empire = createEmpire(world.seed, boot.state.empire ?? null, now());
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
  guarded('first look', () => empire.see(world, shape, null, field));
  /** The Empire changed since it was last written (gold rising): written within SAVE_EVERY. */
  let changedSince = false;
  let lastWrite = now();
  empire.on('changed', () => (changedSince = true));
  let current = world;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let takenOver = false;
  const tab = String(hash(now() | 0, 'tab', Math.floor(now() * 1000) % 1e9) >>> 0);
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(TAB_CHANNEL) : null;
  if (boot.keeps && channel) {
    channel.onmessage = (m: MessageEvent) => {
      const d = m.data as { id?: string; tab?: string } | null;
      if (!d || d.id !== ID || d.tab === tab || takenOver) return;
      takenOver = true;
      tell(t('This empire is open in another tab. What you do here is not kept.'));
    };
    channel.postMessage({ id: ID, tab });
  }
  const write = (): void => {
    timer = null;
    const shelf = boot.shelf;
    if (!boot.keeps || takenOver || !shelf) return;
    boot.state.empire = empire.snapshot();
    boot.state.play = play;
    changedSince = false;
    lastWrite = now();
    const rec = toRecord(ID, current, boot.plan.size, boot.seen, boot.state, now());
    void (async () => {
      const before = await shelf.get(ID);
      if (before) await shelf.put({ ...(before as Record<string, unknown>), id: `${ID}.prev` });
      if (!(await shelf.put(rec))) tell(t('This browser will not let the empire be saved, so it lasts only until you close the page.'));
    })();
  };
  // ── Defence owner (Stage 3): raids set out only in a game being played (the rules' touched) ──
  // Any input (a key, a press, the wheel) reports the seconds played so far: an idle game is never attacked.
  const touch = (): void => guarded('touch', () => empire.touched(play));
  for (const type of ['pointerdown', 'keydown', 'wheel'] as const) globalThis.addEventListener?.(type, touch, { passive: true, capture: true });
  // ── end Defence owner ──
  // A new empire is written at once.
  if (boot.keeps) write();
  for (const line of boot.say) tell(line);
  return {
    field,
    great,
    empire,
    update(w, s) {
      current = w;
      lights = lightsOf(w, s, great);
      field.setLights(lights);
      guarded('look after an edit', () => empire.see(w, s, dressing, field));
      if (boot.keeps && !takenOver && !timer) timer = setTimeout(write, SAVE_DELAY);
    },
    dressed(w, s, d) {
      dressing = d;
      guarded('look at the dressing', () => empire.see(w, s, d, field));
    },
    frame(real) {
      play += Math.max(0, Math.min(0.25, real));
      guarded('tick', () => empire.tick(now(), play));
      if (changedSince && boot.keeps && !takenOver && !timer && now() - lastWrite > SAVE_EVERY) timer = setTimeout(write, 0);
    },
    flush() {
      if (timer) clearTimeout(timer);
      write();
    },
    get takenOver() {
      return takenOver;
    },
    get lights() {
      return lights;
    },
  };
}

/**
 * Chapter 1's sky (design 4: "landfall at dusk; a house and a fire; night passes"): dusk is held until the
 * first house stands, night is held through the Empire's first night (the town lights the fire as it
 * falls), then the sky glides on to dawn and, once there, the day runs on its own. An empire opened past
 * its first night runs as ever. `was`: what was asked last (null at first); `part`: the sky's part now.
 */
export function skyFor(e: { readonly night: number }, was: SkyAsk | null, part: string): SkyAsk {
  if (e.night <= 0) return 'dusk';
  if (e.night < 1) return 'night';
  if (was === 'night' || (was === 'dawn' && part !== 'dawn')) return 'dawn';
  return 'run';
}
export type SkyAsk = 'dusk' | 'night' | 'dawn' | 'run';

// ── Jobs owner (Stage 1): the mini-games over the empire being played ───────────────────────────────
/**
 * Fishing from the rocks and a pier, and felling any tree in the light (src/empire/jobs), with their hand
 * buttons and the felled trees drawn in the town. Made once there is an interface to put them in;
 * `step(dt, real)` once a frame; `dispose()` with the empire. `empire` is the Rules owner's Empire once the
 * shell makes one (a stand-in from src/empire/jobs/standin.ts until then).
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
  const rock = shoreRock(o.boot.terrain, o.boot.plan.size, o.boot.plan.landing.fire, o.boot.plan.landing.cove);
  return createEmpireJobs({
    view: o.view,
    parent: o.parent,
    ...(o.hud ? { hud: o.hud } : {}),
    empire: o.empire,
    shape: o.shape,
    seed: () => o.boot.world.seed,
    clear: (x, z) => o.run.field.clear(x, z),
    rock: () => rock,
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
