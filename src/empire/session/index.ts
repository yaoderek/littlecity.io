// The running empire (design 9.2 to 9.5, docs/empire/CONTRACTS.md 3.2). Owner: Session.
//
// main.ts holds one world, one game, one life and one view, as it always has. In Empire it asks this
// folder for the empire to play (bootEmpire, before the game exists: the game opens on the focus
// region), and then makes the session (createEmpireSession), which from then on:
//
//   - hands the empire everything it sees of the focus region: after it opens, after every edit, at
//     every dressing (empire.see);
//   - moves the empire's clock on once a frame (empire.tick) and runs whoever asked for a frame
//     (session.onFrame: the sea, the job frame), before life;
//   - clears the game's undo history when the empire says so (a raid, a power, a paid mend);
//   - is what the interface, the jobs and the voyage reach the running empire by.
//
// The clock is read here and nowhere else in src/empire (host.clock, Date.now by default).

import type { Terrain, World } from '@/core/world';
import { hash } from '@/core/rand';
import { key } from '@/core/grid';
import { applyEdits } from '@/world/world';
import { pierOf } from '../sea/start';
import type { TownView } from '@/render/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { t } from '@/i18n';
import type { ResolveOptions } from '@/resolve/index';
import type { ReadyPlans } from '@/resolve/staged';
import { CHANNEL, REGION, type Chart, type Empire, type EmpireState, type EmpireStore, type RegionId, type SeaPos, type SeaView, type StockId } from '../api';
import { gxOf, gzOf, makeChart, regionAt as chartRegionAt, regionNatural } from '../chart';
import { newRegionState } from '../state';
import { attachEmpire } from '../stage';
import type { EmpireAsk } from './mode';
import { crowdOf } from '@/life/doors/table';
import { carryPeople } from '@/life/people/carry';
import type { Crowd } from '@/life/people/crowd';
import { createAwake } from './awake';
import { freeBuildCopy } from './copy';
import { createEmpire, grantRank, newEmpireState, openEmpireStore, readOnly as isReadOnly } from './ledger';
import { createRegions, regionNow } from './regions';
import { createSaver, type TabLine } from './saver';
export { pageTabLine } from './saver';

export { empireAsk, type EmpireAsk } from './mode';

/** The running empire, as everybody else sees it (CONTRACTS 3.2). */
export interface EmpireSession {
  readonly empire: Empire;
  /**
   * Moves the focus to another region now. False while empire.mayLeave() is false, and while somebody else
   * holds the focus (holdFocus): only `by`, the holder, moves it then.
   */
  focus(id: RegionId, by?: string): boolean;
  /** Sea position ⇄ render space (columns from the focus region's corner). */
  toRender(p: SeaPos): [x: number, z: number];
  toSea(x: number, z: number): SeaPos;
  /** Any region as it now stands: the player's, or as the chart makes it. Plans are null until worked out. */
  region(id: RegionId): { world: World; terrain: Terrain; plans: { shape: ShapePlan; dressing: DressingPlan } | null };
  /** Runs once a frame before life: `dt` the town's clamped step, `real` wall seconds. Returns the unsubscribe. */
  onFrame(fn: (dt: number, real: number) => void): () => void;
  /** The builder's camera is the player's again, or held by somebody (a job, the helm, a glide). */
  holdCamera(by: string | null): void;
  /**
   * The focus is moved by `by` alone for now (fly mode: by its flying eye only, never by the far-off eye of its
   * dolly zoom, nor by a ship sailing herself), or follows the player again (null).
   */
  holdFocus(by: string | null): void;
  save(): void;
}

/** What main.ts opens the game on in Empire. */
export interface EmpireBoot {
  readonly empire: Empire;
  readonly chart: Chart;
  /** The focus region's land and world. */
  readonly start: { world: World; terrain: Terrain };
  /** Where it is saved: null for `?empire=new` (kept in memory only) and for a record opened read-only. */
  readonly store: EmpireStore | null;
  /** The saved record was written by a newer Little City: it is played but never written (design 11). */
  readonly readOnly: boolean;
  /** Clock ms the record was last saved; null for a new empire. */
  readonly savedAt: number | null;
}

/** The empire the address asks for, ready to open: the saved one (the most recently played), or a new one. */
export async function bootEmpire(ask: EmpireAsk, now: number, deps: { store?: EmpireStore | Promise<EmpireStore> } = {}): Promise<EmpireBoot> {
  let state: EmpireState | null = null;
  let store: EmpireStore | null = null;
  let readOnly = false;
  if (ask.kind === 'saved') {
    try {
      store = await (deps.store ?? openEmpireStore());
      const newest = (await store.list())[0];
      state = newest ? await store.load(newest.id) : null;
    } catch (e) {
      console.error('empire: the store could not be read', e);
    }
    if (state && isReadOnly(state)) readOnly = true;
  }
  const savedAt = state ? state.updated : null;
  if (!state) {
    const seed = ask.kind === 'new' ? ask.seed : hash(now | 0, 'empire') | 0;
    const id = ask.kind === 'new' ? `new-${seed}` : `e${(hash(now | 0, 'empire', 'id') >>> 0).toString(36)}`;
    state = newEmpireState(seed, now, id);
    if (ask.kind === 'new') {
      if (ask.play !== undefined) state.play = state.calendar = ask.play;
      if (ask.rank !== undefined) grantRank(state, ask.rank);
      if (ask.coins !== undefined) state.coins = ask.coins;
      if (ask.stock !== undefined) for (const s of Object.keys(state.owned) as StockId[]) state.owned[s] = ask.stock;
    }
  }
  const chart = makeChart(state.seed);
  const { unreadable, ...made } = regionNow(chart, state, state.at);
  if (unreadable) readOnly = true;
  // `&rank=`: home counts as founded, so its Flag stands, as a real town's does (debug addresses only).
  const start = ask.kind === 'new' && ask.rank !== undefined && !state.regions[state.at]?.world ? withFlag(made) : made;
  const empire = createEmpire({ state, chart });
  // A raid due at once, the three minutes after arriving skipped (the ledger's debug hook).
  if (ask.kind === 'new' && ask.raid) empire.debugRaidNow();
  return { empire, chart, start, store: ask.kind === 'new' || readOnly ? null : store, readOnly, savedAt };
}

/**
 * The home island with the settlers' Flag planted on the first open grass inland of its pier (as a player plants
 * it): for the `&rank=` debug address, whose town counts as founded. Unchanged when there is no pier or no room.
 */
export function withFlag(r: { world: World; terrain: Terrain }): { world: World; terrain: Terrain } {
  const { world, terrain } = r;
  if ([...world.blocks.values()].some((b) => b.kind === 'flag')) return r;
  const pier = pierOf(terrain);
  if (!pier) return r;
  const bx = pier.head[0] - pier.dx * 3, bz = pier.head[1] - pier.dz * 3;
  for (let k = 1; k <= 8; k++) {
    for (const side of [0, 1, -1, 2, -2]) {
      const x = bx - pier.dx * k + pier.dz * side, z = bz - pier.dz * k + pier.dx * side;
      if (x < CHANNEL || z < CHANNEL || x >= REGION - CHANNEL || z >= REGION - CHANNEL) continue;
      const h = terrain.height[x + z * REGION] ?? 0;
      if (h <= 0) continue;
      const cell = key(x, h, z);
      if (world.blocks.has(cell) || world.floors.has(cell)) continue;
      const out = applyEdits(world, terrain, [{ type: 'placeBlock', cell, kind: 'flag', color: 0, from: null }]);
      if (out.applied > 0) return { world: out.world, terrain };
    }
  }
  return r;
}

/** An empire file's record, or why it cannot be opened (in the player's language). */
export function readEmpireFile(text: string): EmpireState | string {
  let r: unknown;
  try {
    r = JSON.parse(text);
  } catch {
    return t('This is not an empire file.');
  }
  const o = r as Partial<EmpireState> | null;
  if (!o || typeof o !== 'object' || typeof o.v !== 'number' || typeof o.id !== 'string' || typeof o.seed !== 'number' || typeof o.regions !== 'object') return t('This is not an empire file.');
  if (o.v > 1) return t('This empire needs a newer Little City.');
  return o as EmpireState;
}

/** What the session needs of main.ts. */
export interface SessionHost {
  boot: EmpireBoot;
  view: TownView;
  /** The town being played (src/app/game.ts). */
  game: { readonly world: World; readonly terrain: Terrain; readonly shape: ShapePlan; forget(): void };
  /**
   * main.ts's open(next): the town becomes this one (signals, life and the game start over on it), on its
   * plans when they are ready. `between` runs once the old town's life is gone, before the new one is shown.
   */
  open(start: { world: World; terrain: Terrain; plans?: ReadyPlans }, between?: () => void): void;
  /** The resolve options main.ts opens every town with (the density asked for): neighbours are resolved with the same. */
  resolve?: ResolveOptions;
  /** A desktop keeps the region left last awake; a phone does not (design 9.5). Default: true. */
  desktop?: boolean;
  /** Clock ms (Date.now). */
  clock?(): number;
  /** Opens the newest saved empire afresh (main.ts: the page again at ?empire=1). */
  reopen?(): void;
  /**
   * The builder's camera is gliding somewhere chosen (Escape back to the whole island): the focus waits for
   * it to land. Followed mid-glide, a glide across a channel changed the island half way and ended over
   * the wrong one.
   */
  gliding?(): boolean;
  /** The store could not write: the interface says so once. */
  onSaveFail?(): void;
  /** The line to the page's other tabs (saver.ts pageTabLine): one tab writes an empire at a time. None: never yields. */
  tabs?: TabLine | null;
  /** Another tab opened this empire: this one writes no more, and the interface says so. */
  onTakenOver?(): void;
  /** Keeps a town in My towns (main.ts: the towns' library), for "Copy this island to Free build". */
  keepTown?(world: World, name: string): Promise<boolean>;
}

/** The session, with what only main.ts and the interface call. */
export interface SessionDriver extends EmpireSession {
  /** The town was shown again: opened, or edited (its dressing is still to come). */
  shown(shape: ShapePlan): void;
  /** The dressing for the newest world arrived. */
  dressed(ready: { shape: ShapePlan; dressing: DressingPlan }): void;
  /** Once a frame, before life: the town's clamped step and wall seconds. */
  frame(dt: number, real: number): void;
  /** The page is being hidden or closed. */
  hidden(): void;
  /** Empire is being left: saved, taken off the stage, every listener gone. */
  dispose(): void;
  /** Who holds the builder's camera (holdCamera), or null: the player. */
  readonly cameraHeldBy: string | null;
  /**
   * Where the town's clock starts on the focus region (design 9.4): the empire's calendar now, in
   * seconds, and whether the season is held at winter (a Snow island).
   */
  clockStart(): { at: number; winter: boolean };
  /** The world or the history changed (an edit): save soon. */
  changed(): void;
  /** Saved by a newer Little City: played, never written. The interface says so once. */
  readonly readOnly: boolean;
  /** Time away (design 6.5): how long since the empire was last played, and the coins waiting in the focus region's purses now. Null for a new empire. */
  away(): { ms: number; coins: number } | null;
  /** "Save empire to a file": the record as JSON, and a name for the file. */
  file(): { name: string; blob: Blob };
  /**
   * "Open an empire file": the text of a file. On success the empire is kept in the store and
   * `host.reopen()` opens it; otherwise the reason, in the player's language.
   */
  openFile(text: string): Promise<string | null>;
  /**
   * "Copy this island to Free build" (design 9.2): the focus region as an ordinary town in My towns,
   * without its cannons and flags. Resolves to the line to show (through t()).
   */
  copyToFree(): Promise<string>;
  /** Names a region (design 8.3: a settled island): its RegionState.name, saved. An empty name gives back the chart's. */
  rename(id: RegionId, name: string): void;
  /** Numbers for tests and the console: the last change of focus (ms), the regions held, the regions awake, the session's own work last frame (ms). */
  readonly debug: { focusMs: number; held: number; awake: readonly RegionId[]; frameMs: number; seaOpen: boolean; awakePeople(id: RegionId): Crowd | null };
}

const cornerXZ = (id: RegionId): [number, number] => [gxOf(id) * REGION, gzOf(id) * REGION];

/** Whether a sea position lies in a region (channels included). */
export function regionAt(p: SeaPos): RegionId | null {
  return chartRegionAt(p);
}

/** Seconds the slab's edge takes to wash away when an empire is founded (design 8.1). */
export const REVEAL_S = 4;
/** On a phone, the regions held are worked on every this many frames. */
const PHONE_STRIDE = 3;
/** While the regions held are still being made, the view is told of them every this many frames. */
const FEED_STRIDE = 8;

export function createEmpireSession(host: SessionHost): SessionDriver {
  const { empire, chart } = host.boot;
  const clock = host.clock ?? (() => Date.now());
  const desktop = host.desktop ?? true;
  const view = host.view;
  /** The view's sea (render/sea), when it has one: absent until the seaview owner's view is merged. */
  const sea: SeaView | null = (view as TownView & { sea?: SeaView }).sea ?? null;
  const frames = new Set<(dt: number, real: number) => void>();
  const unsubscribe: (() => void)[] = [];
  let play = empire.state.play;
  /** The calendar runs with play time (both only while the game is visible): it is this far ahead of it. */
  const calendarLead = empire.state.calendar - empire.state.play;
  const calendar = (): number => Math.max(0, play + calendarLead);
  let heldBy: string | null = null;
  let disposed = false;
  const startedAt = clock();
  const regions = createRegions({ chart, state: () => empire.state, ...(host.resolve ? { resolve: host.resolve } : {}) });
  const awake = createAwake({ desktop });
  /** The focus region's newest plans, as the game showed them. */
  let lastShape: ShapePlan = host.game.shape;
  let lastDressing: DressingPlan | null = null;
  let seaOpen = false;
  /** An empire founded before this session began opens on the sea at once; one founded now plays the reveal. */
  const foundedAtStart = empire.state.founded !== undefined;
  let fedRegions = -1;
  let fedInked = '';
  let frameCount = 0;
  let focusMs = 0;
  let frameMs = 0;

  attachEmpire(view.stage, empire);

  const record = (): EmpireState => {
    empire.bank();
    const snap = empire.snapshot();
    snap.play = play;
    snap.calendar = calendar();
    snap.updated = clock();
    return snap;
  };
  const saver = createSaver({ store: host.boot.store, record, onFail: () => host.onSaveFail?.(), id: empire.state.id, tabs: host.tabs ?? null, onTakenOver: () => host.onTakenOver?.() });
  // Any change the empire reports is saved 500 ms later.
  for (const e of ['coins', 'stock', 'earners', 'requests', 'rank', 'keel', 'focus'] as const) unsubscribe.push(empire.on(e, () => saver.changed()));

  const flagshipHere = (): boolean => {
    const flagship = empire.state.ships.find((s) => s.role === 'flagship');
    return flagship !== undefined && regionAt(flagship.at) === empire.state.at;
  };
  const see = (shape: ShapePlan, dressing: DressingPlan | null): void => {
    empire.see({ region: empire.state.at, world: host.game.world, shape, dressing, flagshipHere: flagshipHere() });
  };

  // What is done is done (design 6.6): a raid, a power or a paid mend clears the undo history.
  unsubscribe.push(empire.on('history', () => host.game.forget()));

  const openSea = (reveal: boolean): void => {
    if (!sea || seaOpen) return;
    seaOpen = true;
    const [cx, cz] = cornerXZ(empire.state.at);
    sea.open({ origin: [-cx, -cz], ...(reveal ? { reveal: REVEAL_S } : {}) });
    fedRegions = -1;
    fedInked = '';
  };

  /**
   * Feeds the view's sea what changed: the regions held (while they are still being made, every few
   * frames, not after each one), the inked ones (pushed in place by whoever inks: their count says).
   */
  const feed = (busy = false): void => {
    if (!sea || !seaOpen) return;
    if (regions.version !== fedRegions && (!busy || frameCount % FEED_STRIDE === 0)) {
      fedRegions = regions.version;
      sea.setRegions(regions.sea(empire.state.at));
    }
    const inked = empire.state.inked;
    const key = `${inked.length}|${inked[inked.length - 1] ?? ''}`;
    if (key !== fedInked) {
      fedInked = key;
      sea.setInked(new Set(inked));
    }
  };

  /** Focus follows the player (design 9.5): the point under the eye or the middle of the builder's view, once past a channel's far side. */
  /**
   * The chart never moves the focus (Derek, 2026-12-09): once it has shown, the focus stays where it was until the
   * player is back down in the builder's view over a region (no more than two regions across the screen).
   */
  let chartHold = false;
  let focusHeldBy: string | null = null;
  const follow = (): void => {
    if (!sea || !seaOpen || focusHeldBy !== null || host.gliding?.()) return;
    if (sea.charting) {
      chartHold = true;
      return;
    }
    const eye = view.getEyeCamera();
    if (chartHold) {
      if (!eye) {
        const c = view.canvas;
        const aspect = c.clientWidth / Math.max(1, c.clientHeight);
        // Zoom 1 shows 24 columns either side of the middle up and down, times the aspect across (render/sea/plan.ts).
        if (view.getCamera().zoom < (24 * Math.max(0.2, aspect)) / REGION) return;
      }
      chartHold = false;
    }
    let x: number, z: number;
    if (eye) [x, , z] = eye.eye;
    else [x, , z] = view.getCamera().target;
    if (x >= 0 && z >= 0 && x < REGION && z < REGION) return;
    const p = session.toSea(x, z);
    const to = regionAt(p);
    if (to === null) return;
    const lx = p.sx - gxOf(to) * REGION, lz = p.sz - gzOf(to) * REGION;
    if (lx < CHANNEL || lz < CHANNEL || lx >= REGION - CHANNEL || lz >= REGION - CHANNEL) return;
    session.focus(to);
  };

  const session: SessionDriver = {
    empire,
    focus(id, by) {
      const from = empire.state.at;
      if (id === from) return true;
      if (focusHeldBy !== null && by !== focusHeldBy) return false;
      if (id < 0 || id >= chart.regions.length || !empire.mayLeave()) return false;
      const t0 = performance.now();
      // The region left keeps what it is now; the one coming is opened on its plans (worked out now if they are not yet).
      regions.keep(from, host.game.world, { shape: lastShape, dressing: lastDressing });
      const leaving = lastDressing ? { shape: lastShape, dressing: lastDressing } : null;
      const leavingSeed = host.game.world.seed;
      const next = regions.get(id);
      const plans = regions.plansNow(id);
      // The people: the focus's own go on in the region left; an awake region's come back with the focus.
      const leavingPeople = crowdOf(view.stage);
      carryPeople(view.stage, awake.crowd(id));
      empire.bank();
      empire.focus(id);
      const [fx, fz] = cornerXZ(from);
      const [tx, tz] = cornerXZ(id);
      const delta: [number, number] = [tx - fx, tz - fz];
      awake.focused(id);
      lastShape = plans?.shape ?? host.game.shape;
      lastDressing = null;
      // The old town's life is gone first (what it does as it goes, a bird flying off, still has its town),
      // then everything moves by the difference and the new town is shown on the drawing the sea held.
      host.open({ world: next.world, terrain: next.terrain, ...(plans ? { plans } : {}) }, () => {
        if (sea && seaOpen) sea.refocus(delta);
        else {
          const c = view.getCamera();
          view.setCamera({ target: [c.target[0] - delta[0], c.target[1], c.target[2] - delta[1]] });
        }
        // Moved there from afar (not by the camera crossing over): the builder's view goes to the region too,
        // or it would follow the camera straight back.
        if (!view.getEyeCamera()) {
          const c = view.getCamera();
          if (!(c.target[0] >= 0 && c.target[2] >= 0 && c.target[0] < REGION && c.target[2] < REGION)) view.setCamera({ target: [REGION / 2, c.target[1], REGION / 2] });
        }
      });
      lastShape = host.game.shape;
      // The region left stays awake on its own stage (a desktop), or its people go indoors (a phone).
      awake.left(from, sea && seaOpen ? sea.stageFor(from) : null, leaving, leavingSeed, calendar(), leavingPeople);
      fedRegions = -1;
      feed();
      focusMs = performance.now() - t0;
      return true;
    },
    toRender(p) {
      const [cx, cz] = cornerXZ(empire.state.at);
      return [p.sx - cx, p.sz - cz];
    },
    toSea(x, z) {
      const [cx, cz] = cornerXZ(empire.state.at);
      return { sx: x + cx, sz: z + cz };
    },
    region(id) {
      if (id === empire.state.at) return { world: host.game.world, terrain: host.game.terrain, plans: lastDressing ? { shape: lastShape, dressing: lastDressing } : null };
      const r = regions.get(id);
      return { world: r.world, terrain: r.terrain, plans: r.plans ? { shape: r.plans.shape, dressing: r.plans.dressing } : null };
    },
    onFrame(fn) {
      frames.add(fn);
      return () => void frames.delete(fn);
    },
    holdCamera(by) {
      heldBy = by;
    },
    holdFocus(by) {
      focusHeldBy = by;
    },
    get cameraHeldBy() {
      return heldBy;
    },
    clockStart() {
      return { at: calendar(), winter: empire.region.bounty === 'snow' };
    },
    save() {
      saver.flush();
    },
    changed() {
      saver.changed();
    },
    readOnly: host.boot.readOnly,
    away() {
      const at = host.boot.savedAt;
      if (at === null) return null;
      let coins = 0;
      for (const p of empire.purses()) coins += p.amount;
      return { ms: Math.max(0, startedAt - at), coins: Math.floor(coins) };
    },
    file() {
      const snap = record();
      const name = `${(snap.name || 'empire').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'empire'}.littleempire.json`;
      return { name, blob: new Blob([JSON.stringify(snap)], { type: 'application/json' }) };
    },
    async openFile(text) {
      const read = readEmpireFile(text);
      if (typeof read === 'string') return read;
      const store = host.boot.store ?? (await openEmpireStore().catch(() => null));
      if (!store) return t('Empires cannot be kept in this browser.');
      // This empire first, as it is; then the file's, as the newest, so it is the one that opens.
      saver.dispose();
      disposed = true;
      await saver.settled();
      if (!(await store.save({ ...read, updated: Math.max(read.updated, clock() + 1) }))) return t('Empires cannot be kept in this browser.');
      host.reopen?.();
      return null;
    },
    rename(id, name) {
      if (!(id >= 0 && id < chart.regions.length)) return;
      const clean = name.replace(/\s+/g, ' ').trim().slice(0, 40);
      const st = empire.state as EmpireState;
      const entry = (st.regions[id] ??= newRegionState(id, regionNatural(chart, id)));
      if (clean) entry.name = clean;
      else delete entry.name;
      saver.changed();
    },
    async copyToFree() {
      if (!host.keepTown) return t('My towns cannot be written just now.');
      const world = freeBuildCopy(host.game.world, host.game.terrain);
      const name = empire.state.regions[empire.state.at]?.name ?? t(empire.region.name);
      const ok = await host.keepTown(world, name).catch(() => false);
      return ok ? t('{town} is in My towns now, to build on in Free build.', { town: name }) : t('My towns cannot be written just now.');
    },
    get debug() {
      return { focusMs, held: regions.size, awake: awake.regions, frameMs, seaOpen, awakePeople: (id: RegionId) => awake.crowd(id) };
    },
    shown(shape) {
      lastShape = shape;
      lastDressing = null;
      see(shape, null);
    },
    dressed(ready) {
      lastShape = ready.shape;
      lastDressing = ready.dressing;
      see(ready.shape, ready.dressing);
    },
    frame(dt, real) {
      if (disposed) return;
      const t0 = performance.now();
      play += dt;
      empire.tick(clock(), play);
      if (sea) {
        if (!seaOpen && empire.state.founded !== undefined) openSea(!foundedAtStart);
        // One piece of the neighbours' work a frame at most (fewer on a phone), nearest first.
        const busy = (desktop || frameCount % PHONE_STRIDE === 0) && regions.step(empire.state.at);
        feed(busy);
        follow();
      }
      frameCount++;
      awake.frame(dt);
      frameMs = performance.now() - t0;
      for (const fn of [...frames]) fn(dt, real);
    },
    hidden() {
      saver.flush();
    },
    dispose() {
      if (disposed) return;
      saver.dispose();
      disposed = true;
      for (const off of unsubscribe) off();
      frames.clear();
      awake.dispose();
      if (sea && seaOpen) sea.open(null);
      attachEmpire(view.stage, null);
    },
  };
  empire.tick(clock(), play);
  see(host.game.shape, null);
  if (foundedAtStart) openSea(false);
  return session;
}
