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
import type { TownView } from '@/render/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { REGION, SEA_REGIONS, type Chart, type Empire, type RegionId, type SeaPos, type StockId } from '../api';
import { makeChart, regionStart } from '../chart';
import { attachEmpire } from '../stage';
import type { EmpireAsk } from './mode';
import { createStandInEmpire, standInState } from './stand-in';

export { empireAsk, type EmpireAsk } from './mode';

/** The running empire, as everybody else sees it (CONTRACTS 3.2). */
export interface EmpireSession {
  readonly empire: Empire;
  /** Moves the focus to another region now. False while empire.mayLeave() is false. */
  focus(id: RegionId): boolean;
  /** Sea position ⇄ render space (columns from the focus region's corner). */
  toRender(p: SeaPos): [x: number, z: number];
  toSea(x: number, z: number): SeaPos;
  /** Any region as it now stands: the player's, or as the chart makes it. Plans are null until worked out. */
  region(id: RegionId): { world: World; terrain: Terrain; plans: { shape: ShapePlan; dressing: DressingPlan } | null };
  /** Runs once a frame before life: `dt` the town's clamped step, `real` wall seconds. Returns the unsubscribe. */
  onFrame(fn: (dt: number, real: number) => void): () => void;
  /** The builder's camera is the player's again, or held by somebody (a job, the helm, a glide). */
  holdCamera(by: string | null): void;
  save(): void;
}

/** What main.ts opens the game on in Empire. */
export interface EmpireBoot {
  readonly empire: Empire;
  readonly chart: Chart;
  /** The focus region's land and world. */
  readonly start: { world: World; terrain: Terrain };
  /** `?empire=new`: kept in memory only, never saved. */
  readonly memoryOnly: boolean;
}

/** The empire the address asks for, ready to open: the saved one, or a new one. */
export async function bootEmpire(ask: EmpireAsk, now: number): Promise<EmpireBoot> {
  const seed = ask.kind === 'new' ? ask.seed : hash(now | 0, 'empire') | 0;
  const id = ask.kind === 'new' ? `new-${seed}` : `e${(hash(now | 0, 'empire', 'id') >>> 0).toString(36)}`;
  const state = standInState(seed, now, id);
  if (ask.kind === 'new') {
    if (ask.rank !== undefined) state.rank = ask.rank;
    if (ask.coins !== undefined) state.coins = ask.coins;
    if (ask.stock !== undefined) for (const s of Object.keys(state.owned) as StockId[]) state.owned[s] = ask.stock;
    if (ask.play !== undefined) state.play = ask.play;
    if (ask.raid) state.raids.nextAt = state.play;
  }
  const chart = makeChart(state.seed);
  const empire = createStandInEmpire({ state, chart });
  return { empire, chart, start: regionStart(chart, state.at), memoryOnly: ask.kind === 'new' };
}

/** What the session needs of main.ts. */
export interface SessionHost {
  boot: EmpireBoot;
  view: TownView;
  /** The town being played (src/app/game.ts). */
  game: { readonly world: World; readonly terrain: Terrain; readonly shape: ShapePlan; forget(): void };
  /** main.ts's open(next): the town becomes this one (signals, life and the game start over on it). */
  open(start: { world: World; terrain: Terrain }): void;
  /** Clock ms (Date.now). */
  clock?(): number;
}

/** The session, with what only main.ts calls. */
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
}

const regionCorner = (id: RegionId): [number, number] => [(id % SEA_REGIONS) * REGION, Math.floor(id / SEA_REGIONS) * REGION];

/** Whether a sea position lies in a region (channels included). */
export function regionAt(p: SeaPos): RegionId | null {
  const gx = Math.floor(p.sx / REGION);
  const gz = Math.floor(p.sz / REGION);
  if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) return null;
  return gx + gz * SEA_REGIONS;
}

export function createEmpireSession(host: SessionHost): SessionDriver {
  const { empire } = host.boot;
  const clock = host.clock ?? (() => Date.now());
  const frames = new Set<(dt: number, real: number) => void>();
  const unsubscribe: (() => void)[] = [];
  let play = empire.state.play;
  /** The calendar runs with play time (both only while the game is visible): it is this far ahead of it. */
  const calendarLead = empire.state.calendar - empire.state.play;
  const calendar = (): number => Math.max(0, play + calendarLead);
  let heldBy: string | null = null;
  let disposed = false;

  attachEmpire(host.view.stage, empire);

  const flagshipHere = (): boolean => {
    const flagship = empire.state.ships.find((s) => s.role === 'flagship');
    return flagship !== undefined && regionAt(flagship.at) === empire.state.at;
  };
  const see = (shape: ShapePlan, dressing: DressingPlan | null): void => {
    empire.see({ region: empire.state.at, world: host.game.world, shape, dressing, flagshipHere: flagshipHere() });
  };

  // What is done is done (design 6.6): a raid, a power or a paid mend clears the undo history.
  unsubscribe.push(empire.on('history', () => host.game.forget()));

  const session: SessionDriver = {
    empire,
    focus(id) {
      if (id === empire.state.at) return true;
      if (!empire.mayLeave()) return false;
      // The giant map (gate 2) makes this cheap and seamless; for now it opens the region outright.
      empire.bank();
      empire.focus(id);
      host.open(session.region(id));
      return true;
    },
    toRender(p) {
      const [cx, cz] = regionCorner(empire.state.at);
      return [p.sx - cx, p.sz - cz];
    },
    toSea(x, z) {
      const [cx, cz] = regionCorner(empire.state.at);
      return { sx: x + cx, sz: z + cz };
    },
    region(id) {
      if (id === empire.state.at) return { world: host.game.world, terrain: host.game.terrain, plans: null };
      const start = regionStart(host.boot.chart, id);
      return { world: start.world, terrain: start.terrain, plans: null };
    },
    onFrame(fn) {
      frames.add(fn);
      return () => void frames.delete(fn);
    },
    holdCamera(by) {
      heldBy = by;
    },
    get cameraHeldBy() {
      return heldBy;
    },
    clockStart() {
      return { at: calendar(), winter: empire.region.bounty === 'snow' };
    },
    save() {
      // Saving (the ledger's store) comes in the next unit.
    },
    shown(shape) {
      see(shape, null);
    },
    dressed(ready) {
      see(ready.shape, ready.dressing);
    },
    frame(dt, real) {
      if (disposed) return;
      play += dt;
      empire.tick(clock(), play);
      for (const fn of [...frames]) fn(dt, real);
    },
    hidden() {
      session.save();
    },
    dispose() {
      if (disposed) return;
      session.save();
      disposed = true;
      for (const off of unsubscribe) off();
      frames.clear();
      attachEmpire(host.view.stage, null);
    },
  };
  empire.tick(clock(), play);
  see(host.game.shape, null);
  return session;
}
