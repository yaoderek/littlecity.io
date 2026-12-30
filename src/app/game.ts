// The town being played: the world, its terrain, undo history and the
// staged resolver, behind one small object. Owner: Interface.
//
// It has no DOM and no renderer in it. Whoever creates it says what
// "showing a town" means (main.ts: view.setTown, life.sync, the landing
// signal, autosave), so tests drive it with nothing but a callback.
//
// Every edit goes through canApply first (the world module decides what is
// legal; nothing here or in the UI does) and is one undo step, unless it is
// made between begin() and end(): a Shift-drag run undoes as one.

import type { CellKey } from '@/core/grid';
import type { Edit, EditResult, Terrain, World } from '@/core/world';
import type { District } from '@/resolve/district-work';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import { createStagedResolver, type ReadyPlans, type StagedResolver } from '@/resolve/staged';
import { createDistrictResolver } from '@/resolve/districts';
import { MAP_DEFAULT, SIZE_X } from '@/core/grid';
import type { ResolveOptions } from '@/resolve/index';

/** One world: a map wider than the island is resolved district by district (src/resolve/districts.ts). */
const resolverFor = (t: Terrain, opts: ResolveOptions, plans?: ReadyPlans): StagedResolver =>
  SIZE_X > MAP_DEFAULT ? createDistrictResolver(t, opts) : createStagedResolver(t, opts, plans);
import { gather, noteSpan, untouched, type Touched } from '@/world/delta';
import { canRedo, canUndo, createHistory, pushHistory, redo, replacePresent, undo, type History } from '@/world/history';
import { islandOf } from '@/terrain/land';
import { applyEdit, applyEdits, canApply } from '@/world/world';

export interface GameStart {
  world: World;
  /** The island the world was made on (generated or hand-made); the world's reshaped columns are laid over it. */
  terrain: Terrain;
  /** Passed to every resolve (a scenario's own rules). */
  resolve?: ResolveOptions;
  /**
   * Added by Empire: the world's plans, already worked out with these resolve options (a region of the
   * sea that was drawn as a neighbour). The game opens on them without resolving again.
   */
  plans?: ReadyPlans;
}

export interface GameEvents {
  /**
   * The town to draw changed. `landed` is the edit that changed it (null for
   * undo, redo, a new island or a restyle, or several placed as one: those are in `more`); `more`, the others of a run that
   * landed with it. Called once at creation too.
   */
  show(shape: ShapePlan, landed: Edit | null, more?: readonly Edit[]): void;
  /** The world or the history changed: refresh buttons, schedule a save. */
  changed?(): void;
  /** (Platform 33) A change of the town is done with, resolved, shown and told: milliseconds, all of it. */
  took?(ms: number): void;
  /**
   * (Platform 14d) The same world's shape grew: far districts worked out after the start (src/resolve/districts.ts,
   * lazyShapes) are in it now. Draw it; its dressing is the one poll() hands on with it.
   */
  grew?(shape: ShapePlan): void;
}

export interface Game {
  readonly world: World;
  /** The island as it stands now, reshaped land included. */
  readonly terrain: Terrain;
  /** The shape of the world as shown. */
  readonly shape: ShapePlan;
  /** Would this edit be legal now? */
  can(e: Edit): EditResult;
  /** Applies the edit if it is legal and shows the result. */
  edit(e: Edit): EditResult;
  /**
   * Applies every legal edit of a list in order and shows the result once
   * (no landing: a whole town at a time). One undo step unless a batch is
   * open. Returns how many were applied.
   */
  editAll(edits: readonly Edit[]): number;
  /**
   * Applies every legal edit of a list in order and shows the result once,
   * each of them landing (a town growing on a slow device, several pieces at
   * a time: working the town out costs the same for one as for ten).
   */
  editRun(edits: readonly Edit[]): number;
  /** Opens a batch: the edits until end() are one undo step. */
  begin(): void;
  end(): void;
  /** A batch is open. */
  readonly batching: boolean;
  /**
   * Closes the open batch without recording it: the town goes back to how it
   * was when the batch began (mischief: undo in the middle of a fire).
   * False if no batch was open.
   */
  abort(): boolean;
  /**
   * Applies every legal edit of a list and shows the result, as part of
   * whatever undo step is current: inside a batch it joins the batch,
   * otherwise it changes the present step instead of making a new one (the
   * town mending itself). Returns how many were applied.
   */
  amend(edits: readonly Edit[]): number;
  /**
   * (Fighting 40) `amend`, and the same to every town an undo or a redo can go back to where the very same blocks stand (a
   * gun of hers grown a step, paid for with gold): going back takes nothing she paid for away.
   */
  amendThrough(edits: readonly (Edit & { cell: CellKey })[]): number;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  undo(): boolean;
  /** (Home 40) Applies the edits as an undo does: they are no new step, and a redo brings back what they took. */
  goBack?(edits: readonly Edit[]): boolean;
  redo(): boolean;
  /** The world an undo or a redo would go to now, or null (none, or a batch is open). Changes nothing. */
  peek?(way: 'undo' | 'redo'): World | null;
  /** A what-if shape for the ghost preview. Changes nothing. */
  preview(world: World): ShapePlan;
  /** (Platform 33) The same a step at a time, on a big world: a frame does as many as it has time for. */
  previewSteps?(world: World): Generator<void, ShapePlan>;
  /** (Platform 33) What `editAll` or `amend` of these edits will have to work out, a step at a time, on a big world. Changes nothing. */
  aheadSteps?(edits: readonly Edit[]): Generator<void, ShapePlan>;
  /** Once per frame: the dressing for the newest world when it is ready, else null. */
  poll(): { shape: ShapePlan; dressing: DressingPlan } | null;
  /** (Platform 33) A big world's: the district a structure of the present shape stands in. */
  districtOf(id: StructureId): District | null;
  /** A different town altogether (new island, a loaded town): history starts over. */
  restart(start: GameStart): void;
  /** Resolves and shows the same world again (style values changed). */
  refresh(): void;
  /**
   * Added by Empire: what is done is done (a raid, a power, a paid mend began). The undo history is
   * cleared; inside a batch, the batch too ends as the history's only step, with nothing to go back to.
   */
  forget(): void;
}

/** (Platform 37) `lasting`, Empire: what `amend` did stays done, whatever town an undo or a redo goes to. */
export interface GameOptions {
  lasting?: boolean;
}

export function createGame(start: GameStart, events: GameEvents, { lasting = false }: GameOptions = {}): Game {
  let terrain = start.terrain;
  let resolver: StagedResolver = resolverFor(terrain, start.resolve ?? {});
  let history: History = createHistory(start.world);
  let world = start.world;
  let shape: ShapePlan;
  /** The world when the open batch began, or null. */
  let batch: World | null = null;
  /** forget() was called while a batch was open: when it ends, nothing before it can be gone back to. */
  let sealed = false;
  /**
   * (Platform 37) `lasting`: every amended edit with the number of the block it was done to, oldest first (`before` of them let
   * go), and how many there had been when a world was made. A town gone back to is given those since: her shell on a tower, a
   * fire, a mend she paid for are no steps of hers, and an undo took them back.
   */
  let done: { e: Edit; seq: number | undefined }[] = [];
  let before = 0;
  const made = new WeakMap<World, number>();
  const seqIn = (w: World, e: Edit): number | undefined => ('cell' in e ? w.blocks.get(e.cell)?.seq : undefined);
  const note = (edits: readonly Edit[]): void => {
    for (const e of edits) done.push({ e, seq: seqIn(world, e) });
    if (done.length < 4096) return;
    const oldest = Math.min(...[...history.past, history.present, ...history.future, batch ?? world].map((w) => made.get(w) ?? before));
    done.splice(0, oldest - before);
    before = oldest;
  };
  let known: { of: World; at: number; is: World } | null = null;
  const since = (to: World): World => {
    const at = before + done.length, from = made.get(to) ?? at;
    if (from >= at) return to;
    if (known?.of === to && known.at === at) return known.is;
    let is = to, run: Edit[] = [];
    const lay = (): void => {
      if (run.length) is = applyEdits(is, terrain, run).world;
      run = [];
    };
    for (const { e, seq } of done.slice(from - before)) {
      // (Damage and mending change no block's number, so they go in one.)
      const alone = e.type !== 'setRuin' && e.type !== 'repair';
      if (alone) lay();
      if (seqIn(is, e) !== seq) continue;
      run.push(e);
      if (alone) lay();
    }
    lay();
    known = { of: to, at, is };
    return is;
  };

  /** (Home 43) What the open batch has touched, up to the world on show (null: not known any more): its two ends know of each other (@/world/delta). */
  let touched: Touched | null = null;
  const batchSpans = (): void => {
    if (batch && touched) noteSpan(batch, world, touched);
    touched = null;
  };

  const show = (next: World, landed: Edit | null, more?: readonly Edit[]): void => {
    const t = events.took ? performance.now() : 0;
    if (touched && !gather(world, next, touched)) touched = null;
    world = next;
    if (lasting) made.set(next, before + done.length);
    shape = resolver.update(world);
    if (more) events.show(shape, landed, more);
    else events.show(shape, landed);
    events.changed?.();
    events.took?.(performance.now() - t);
  };

  const closeBatch = (): void => {
    if (batch === null) return;
    batchSpans();
    batch = null;
    if (sealed) {
      sealed = false;
      history = createHistory(world);
      events.changed?.();
    } else if (world !== history.present) {
      history = pushHistory(history, world);
      events.changed?.();
    }
  };

  const step = (next: History): boolean => {
    if (next === history) return false;
    history = lasting ? { ...next, present: since(next.present) } : next;
    show(history.present, null, []);
    return true;
  };

  if (lasting) made.set(world, 0);
  shape = resolver.update(world);
  events.show(shape, null);
  events.changed?.();

  return {
    get world() {
      return world;
    },
    get terrain() {
      // The island as the player has shaped it (World.terrainEdits over the start's island).
      return islandOf(world, terrain);
    },
    get shape() {
      return shape;
    },
    can: (e) => canApply(world, terrain, e),
    edit(e) {
      const verdict = canApply(world, terrain, e);
      if (!verdict.ok) return verdict;
      const next = applyEdit(world, terrain, e);
      if (batch === null) history = pushHistory(history, next);
      show(next, e);
      return verdict;
    },
    editAll(edits) {
      const { world: next, applied: n } = applyEdits(world, terrain, edits);
      if (n === 0) return 0;
      if (batch === null) history = pushHistory(history, next);
      show(next, null, edits);
      return n;
    },
    editRun(edits) {
      let next = world;
      const done: Edit[] = [], run = untouched();
      let known = true;
      for (const e of edits) {
        if (!canApply(next, terrain, e).ok) continue;
        const was = next;
        next = applyEdit(next, terrain, e);
        known &&= gather(was, next, run);
        done.push(e);
      }
      if (done.length === 0) return 0;
      if (known) noteSpan(world, next, run);
      if (batch === null) history = pushHistory(history, next);
      show(next, done[0]!, done.slice(1));
      return done.length;
    },
    begin() {
      closeBatch();
      batch = world;
      touched = untouched();
    },
    end: closeBatch,
    get batching() {
      return batch !== null;
    },
    abort() {
      if (batch === null) return false;
      if (sealed) {
        closeBatch();
        return true;
      }
      const before = batch;
      batchSpans();
      batch = null;
      if (world !== before) show(before, null);
      else events.changed?.();
      return true;
    },
    amend(edits) {
      const { world: next, applied: n } = applyEdits(world, terrain, edits);
      if (n === 0) return 0;
      if (lasting) note(edits);
      if (batch === null) history = lasting ? { ...history, present: next } : replacePresent(history, next);
      show(next, null);
      return n;
    },
    amendThrough(edits) {
      if (lasting) return this.amend(edits);
      const was = world, { world: next, applied: n } = applyEdits(world, terrain, edits);
      if (n === 0) return 0;
      const seqOf = (w: World, c: CellKey): number | undefined => w.blocks.get(c)?.seq;
      const along = (w: World): World => {
        const mine = edits.filter((e) => seqOf(w, e.cell) !== undefined && seqOf(w, e.cell) === seqOf(was, e.cell));
        return mine.length ? applyEdits(w, terrain, mine).world : w;
      };
      if (batch === null) history = { past: history.past.map(along), present: next, future: history.future.map(along) };
      show(next, null);
      return n;
    },
    get canUndo() {
      return batch === null && canUndo(history);
    },
    get canRedo() {
      return batch === null && canRedo(history);
    },
    goBack(edits) {
      if (batch !== null) return false;
      const { world: next, applied: n } = applyEdits(world, terrain, edits);
      return n > 0 && step({ past: history.past, present: next, future: [history.present, ...history.future] });
    },
    undo: () => batch === null && canUndo(history) && step(undo(history)),
    redo: () => batch === null && canRedo(history) && step(redo(history)),
    peek(way) {
      const to = batch !== null ? undefined : way === 'undo' ? history.past[history.past.length - 1] : history.future[0];
      return to ? (lasting ? since(to) : to) : null;
    },
    preview: (w) => resolver.preview(w),
    ...(resolver.previewSteps ? { previewSteps: (w: World) => resolver.previewSteps!(w), aheadSteps: (edits: readonly Edit[]) => resolver.previewSteps!(applyEdits(world, terrain, edits).world, true) } : {}),
    districtOf: (id) => resolver.districtOf?.(id) ?? null,
    poll() {
      const r = resolver.poll();
      if (r && r.shape !== shape && r.shape.world === world) {
        shape = r.shape;
        events.grew?.(shape);
      }
      return r;
    },
    restart(next) {
      batch = touched = null;
      sealed = false;
      done = [];
      before = 0;
      known = null;
      terrain = next.terrain;
      resolver = resolverFor(terrain, next.resolve ?? {}, next.plans);
      history = createHistory(next.world);
      show(next.world, null);
    },
    refresh() {
      show(world, null);
    },
    forget() {
      if (batch !== null) sealed = true;
      history = createHistory(world);
      events.changed?.();
    },
  };
}
