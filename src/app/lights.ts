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
import { shoreRock } from '@/empire/jobs/rocks';
import type { TownView } from '@/render/api';
import { setMapSize } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { FIRE_REACH, lightsOf, maskOf, mayBuild, townLight, type Light, type LightField, type LightMask } from '@/empire/light';
import { t } from '@/i18n';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { createEmpire, type Empire } from '@/ui/lights/api';
// Towns (Stage 3, marked): the world's survivor towns are grown by the town maker, handed over here.
import '@/life/lights/towns/grow';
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
    const boot = fresh(seed, false, null);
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
  /** The mask the rules and the build gate read (the field, the boat's lamp left out). */
  readonly landMask: LightMask;
  /**
   * Towns (Stage 3): the survivor towns whose own light is in the field (seen once: always clear after). Their
   * light is theirs: `landMask` leaves it out and says `theirs` there.
   */
  readonly townsLit: ReadonlySet<string>;
}

/** Voyage (Stage 2): the boat's lamp, columns: what she is beside shows in colour. */
export const BOAT_LAMP = 4.5;

/** Lights the empire, gates the player's edits by the light, and keeps it saved. */
export function runLights(boot: LightsBoot, world: World, shape: ShapePlan, tell: (line: string) => void, now: () => number): LightsRun {
  const fire = boot.plan.landing.fire;
  const great: Light[] = [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }];
  // Towns (Stage 3, marked): a survivor town's buildings light nothing of the player's (lightsOf leaves them
  // out); its own light joins the field once the town has been seen.
  const towns = boot.plan.towns ?? [];
  const lightsNow = (w: World, s: ShapePlan): Light[] => lightsOf(w, s, great, towns);
  let lights = lightsNow(world, shape);
  const field = maskOf(boot.plan.size, lights, boot.seen);
  // Voyage (Stage 2, marked): the boat's lamp shows what she is beside in colour, but clears nothing to
  // build on, mend or work: the rules and the gate read the field with it left out.
  let boat: Light | null = null;
  const boatOnly = (x: number, z: number): boolean => boat !== null && Math.hypot(x - boat.x, z - boat.z) <= boat.reach && field.ownLightsAt(x, z) === 1;
  // (Towns, Stage 3: a column only a survivor town's light reaches is not the player's either.)
  const landClear = (x: number, z: number): boolean => field.ownLightsAt(x, z) > 0 && !boatOnly(x, z);
  const landMask: LightMask = {
    get size() {
      return field.size;
    },
    clear: landClear,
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
  setBuildGate((e) => mayBuild(landMask, e));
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
  // Voyage (Stage 2, marked): the world's finds to the rules (never saved: the world gives them back), and
  // the beacons relit before, lit again.
  guarded('finds', () => empire.setFinds(boot.plan.finds));
  let shapeNow = shape;
  let current = world;
  const addGreat = (l: Light): void => {
    if (great.some((g) => g.id === l.id)) return;
    great.push(l);
    lights = lightsNow(current, shapeNow);
    field.setLights(lights);
  };
  for (const l of empire.lights()) addGreat(l);
  // A beacon relit (from the boat's bubble or the find's card): its light joins the field as the lamp catches.
  empire.on('relit', (p) => addGreat(p.light));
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
  const townsLit = new Set<string>();
  const lightTowns = (): void => {
    for (const t of towns) {
      if (townsLit.has(t.id) || !field.seen(Math.round(t.x), Math.round(t.z))) continue;
      townsLit.add(t.id);
      addGreat(townLight(t));
    }
  };
  lightTowns();
  guarded('first look', () => empire.see(world, shape, null, landMask));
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
  // A new empire is written at once.
  if (boot.keeps) write();
  for (const line of boot.say) tell(line);
  return {
    field,
    great,
    empire,
    update(w, s) {
      current = w;
      shapeNow = s;
      lights = lightsNow(w, s);
      field.setLights(lights);
      guarded('look after an edit', () => empire.see(w, s, dressing, landMask));
      if (boot.keeps && !takenOver && !timer) timer = setTimeout(write, SAVE_DELAY);
    },
    dressed(w, s, d) {
      dressing = d;
      guarded('look at the dressing', () => empire.see(w, s, d, landMask));
    },
    frame(real) {
      play += Math.max(0, Math.min(0.25, real));
      // Towns (Stage 3): a town seen (by the boat, or from clear land) stands in its own light from now on.
      if (townsLit.size < towns.length) lightTowns();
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
    addGreat,
    keep() {
      changedSince = true;
    },
    get lights() {
      return boat ? lights.filter((l) => l !== boat) : lights;
    },
    setBoat,
    landClear,
    landMask,
    townsLit,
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
    clear: (x, z) => o.run.landClear(x, z),
    rock: () => rock,
    ...(o.track ? { track: o.track } : {}),
  });
}
