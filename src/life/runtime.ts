// The life runtime (Animation, Stage 3). Runs every discovered system and
// behaviour; the contract is ./api.ts (LifeRuntime, defineBehaviour,
// defineSystem) and docs/swarm/CONTRACTS.md section 11.
//
// WHAT KEEPS STATE ALIVE. A behaviour's state belongs to the place its item
// is attached to, not to the item record:
//
//   item anchored to a socket   state key = category : type @ socket id
//   anything else               state key = category : item id
//
// So when the town is resolved again, anything whose socket id survives
// keeps its state (a windmill's sails keep turning from where they were, a
// lamp stays lit) even if the rule renumbered its items; and items that are
// not on a socket keep theirs for as long as their own id survives.
// `changed` is called when the content hash differs; `dispose` when the
// place is gone. Between an edit and its dressing nothing is torn down.
//
// WHAT KEEPS A POSE. Whenever dressing arrives the renderer puts every item
// back at its resting frame and shows it. A behaviour that poses on twos
// would leave its sails or its boat at rest for a few frames after every
// edit. So a behaviour never holds the renderer's handle: `ctx.instance` is
// a stand-in that remembers the last matrix, visibility and params the
// behaviour set, and the runtime puts them back at once after every sync.
//
// WHAT KEEPS IT CHEAP. Nothing here allocates per frame: one loop over the
// systems, one over the running behaviours. A few hundred behaviours cost a
// few hundred plain function calls. Behaviours pose "on twos" (motion/twos.ts)
// and skip the frames between drawings themselves.
//
// WHAT KEEPS IT STANDING. A behaviour or system that throws is reported once
// and switched off (that item stops moving); the frame loop carries on.

import { hash, rand } from '@/core/rand';
import { leftOut, TINY_SIZE, tinyAt, tinyCullOn, tinyKind } from './tiny';
import { dressingsOf, keptBy } from '@/resolve/parts';
import type { Actor, DressingPlan, Prop } from '@/resolve/plan';
import type {
  Behaviour,
  InstanceHandle,
  LifeContext,
  LifeRuntime,
  LifeStage,
  Signals,
  System,
  SystemContext,
  Town,
} from './api';
import { allBehaviours, allSystems } from './discover';
import { asleepAt, lifeReach } from './focus';
import { newReading } from './seen';
import { lifeFrame, standing, TURN_MOST, waits } from './standing';
import { detail } from '@/render/levels';

/** (Fighting 58) Seconds what is far from her waits for its turn at most. */
const FAR_MOST = 0.4;

export interface LifeOptions {
  /** Defaults to every discovered behaviour and system (tests pass their own). */
  behaviours?: readonly Behaviour[];
  systems?: readonly System[];
  /** Where a failing behaviour or system is reported. Default: console.error. */
  onError?(what: string, error: unknown): void;
}

/** What a system's first update after a sync is taken to cost before one was seen, milliseconds. */
const AFTER_SYNC = 0.3;
/** (Platform 33) Columns the view may move before those that may be awake are listed again, and in how many frames all the others are asked whether they are too small to be seen. */
const STIR = 12, REST_TURNS = 32;
/** Systems up to this order (the landing's, src/life/feedback) are told of a town in the first step of a sync. */
const AT_ONCE = 10;

/** The runtime, with a few numbers for the benchmark and for tests. */
export interface Life extends LifeRuntime {
  /** How many behaviours and systems are running now. */
  readonly counts: { behaviours: number; systems: number };
}

/** The handle a behaviour holds: it outlives the renderer's own, and remembers what was set. */
class Posed implements InstanceHandle {
  real: InstanceHandle;
  private m: number[] | null = null;
  private visible: boolean | null = null;
  private params: [number, number, number, number] | null = null;

  constructor(real: InstanceHandle) {
    this.real = real;
  }
  get base(): InstanceHandle['base'] {
    return this.real.base;
  }
  setMatrix(m: ArrayLike<number>): void {
    const mine = (this.m ??= new Array<number>(16));
    for (let i = 0; i < 16; i++) mine[i] = m[i]!;
    this.real.setMatrix(m);
  }
  setVisible(v: boolean): void {
    this.visible = v;
    if (!this.culled) this.real.setVisible(v);
  }
  setParams(a: number, b = 0, c = 0, d = 0): void {
    this.params = [a, b, c, d];
    this.real.setParams(a, b, c, d);
  }
  release(): void {}
  /**
   * (Platform 31) Too small to be seen (src/life/tiny.ts): hidden on the renderer's instance without forgetting what the
   * behaviour set; awake again, its own visibility put back.
   */
  culled = false;
  cull(tiny: boolean): void {
    if (tiny === this.culled) return;
    this.culled = tiny;
    this.real.setVisible(tiny ? false : (this.visible ?? true));
  }
  /** (Sea 25) Where the behaviour last put it (columns), or NaN before it has posed it. */
  posedAt(): [number, number] {
    return this.m ? [this.m[12]!, this.m[14]!] : [NaN, NaN];
  }
  /** The renderer has a fresh (or reset) instance for the item: put the behaviour's pose back on it. */
  rebind(real: InstanceHandle): void {
    this.real = real;
    if (this.m) real.setMatrix(this.m);
    if (this.visible !== null) real.setVisible(this.visible);
    if (this.params) real.setParams(...this.params);
  }
}

interface Lively {
  category: 'prop' | 'actor';
  item: Prop | Actor;
  behaviour: Behaviour;
  key: string;
}

interface Running {
  /** The last telling of a town it was in. */
  told: number;
  behaviour: Behaviour;
  state: unknown;
  ctx: LifeContext;
  hash: number;
  itemId: string;
  /** Where its item stands (columns; NaN: nowhere in particular, always awake). */
  x: number;
  z: number;
  /** (Fighting 58) Seconds it has let go by, far from her. */
  owed: number;
}

/** Where an instance stands (columns), or NaN for none. */
const placeOf = (h: InstanceHandle): [number, number] => (h === NO_INSTANCE ? [NaN, NaN] : [h.base[12]!, h.base[14]!]);

const NO_INSTANCE: InstanceHandle = {
  base: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  setMatrix() {},
  setVisible() {},
  setParams() {},
  release() {},
};

/**
 * A behaviour's own random numbers. Made here, at the top of the module, and not inside sync: a
 * function made in there keeps everything sync could see alive for as long as the behaviour lives,
 * and that is the whole plan of the edit it was made in (a lamp made a hundred edits ago held that
 * edit's plan, and so on for every edit: about a megabyte a block placed, never given back).
 */
const randOf = (seed: number): LifeContext['rand'] => (...p) => rand(seed, ...p);

/** Items life is told of in one step (LifeRuntime.syncSteps). */
const ITEMS_AT_ONCE = 24;

/** The key a behaviour's state lives under: its socket if it has one, else the item's own id. */
export function stateKey(category: 'prop' | 'actor', item: Prop | Actor): string {
  const at = item.at;
  if (at && 'socket' in at) return `${category}:${item.type}@${at.socket}`;
  return `${category}:${item.id}`;
}

export function createLife(stage: LifeStage, signals: Signals, opts: LifeOptions = {}): Life {
  const behaviours = new Map<string, Behaviour>();
  for (const b of opts.behaviours ?? allBehaviours()) behaviours.set(`${b.category}:${b.type}`, b);
  /** (Platform 43) A district's things that have a behaviour, each with its key: written once, not for every thing of the world at every change. */
  const lively = (category: 'prop' | 'actor', list: readonly (Prop | Actor)[]): readonly Lively[] => list.flatMap((item) => {
    const behaviour = behaviours.get(`${category}:${item.type}`);
    return behaviour ? [{ category, item, behaviour, key: stateKey(category, item) }] : [];
  });
  const livelyProps = keptBy((d: DressingPlan) => lively('prop', d.props)), livelyActors = keptBy((d: DressingPlan) => lively('actor', d.actors));
  /** How many times the behaviours were told of a town: one not told this time has gone. */
  let tellings = 0;
  let systems = [...(opts.systems ?? allSystems())];
  const systemState = new Map<System, unknown>();
  const running = new Map<string, Running>();
  /** The live ones as a flat list, rebuilt on sync: the per-frame loop touches no Map. */
  let active: Running[] = [];
  let systemCtx: SystemContext | null = null;
  /**
   * (Platform 33) What a system's first update after a sync takes, milliseconds: many only mark there that the town is
   * new and read it again in their next update, so the steps of a sync spread over frames say what they leave to it.
   */
  const after = new Map<System, number>();
  /** Synced since their last update. */
  const synced = new Set<System>();
  /**
   * (Platform 33) The town each system was last told of: what it compares the next with. A sync under way may be left
   * for a newer one; each system then goes from the town it knows to the newest, whoever had got how far.
   */
  const told = new Map<System, Town>();

  /** (Platform 44) The town last told of, and what came late and waits for a frame of its own. */
  let latest: Town | null = null, coming: System[] = [], rests = 0;
  /** One that came late: made, told of the town as it is, and put in its place. (A new list: a sync under way goes on over the old one.) */
  const join = (s: System, ctx: SystemContext): void => {
    const t0 = performance.now();
    try {
      systemState.set(s, s.create(ctx));
    } catch (error) {
      report(`system '${s.id}' (create)`, error);
      return;
    }
    if (latest) {
      try {
        s.sync?.(systemState.get(s), latest, null, ctx);
      } catch (error) {
        report(`system '${s.id}' (sync)`, error);
      }
      told.set(s, latest);
      synced.add(s);
    }
    const o = s.order ?? 0, at = systems.findIndex((x) => (x.order ?? 0) > o || ((x.order ?? 0) === o && x.id > s.id));
    systems = at < 0 ? [...systems, s] : [...systems.slice(0, at), s, ...systems.slice(at)];
    // (One that took long is followed by a few frames without.)
    rests = Math.min(30, Math.floor(performance.now() - t0));
  };

  const reported = new Set<string>();
  const report = (what: string, error: unknown): void => {
    if (reported.has(what)) return;
    reported.add(what);
    if (opts.onError) opts.onError(what, error);
    else console.error(`life: ${what} failed and was switched off`, error);
  };

  const dispose = (r: Running): void => {
    try {
      r.behaviour.hooks.dispose?.(r.state, r.ctx);
    } catch (error) {
      report(`${r.behaviour.category} '${r.behaviour.type}' (dispose)`, error);
    }
  };

  const letGo = (items: ReadonlySet<Prop | Actor>): void => {
    let any = false;
    for (const [k, r] of running) {
      if (!items.has(r.ctx.item)) continue;
      dispose(r);
      running.delete(k);
      any = true;
    }
    if (any) active = [...running.values()];
  };

  /**
   * (Platform 41) Told of the town some at a time: a town's district coming in is a thousand of them (its birds each read it),
   * 55 ms in one frame. Between two steps the ones already made wait for the last: all go into `active` together.
   */
  function* syncItems(next: Town): Generator<number, void> {
    const dressing = next.dressing;
    if (!dressing) return; // keep everything alive until the new dressing arrives
    const now = ++tellings, failed = new Set<string>();
    let ended = false;
    const visit = ({ category, item, behaviour, key }: Lively): void => {
      if (stage.detached?.(item)) return;
      let k = key;
      // Two items of one type on one socket: the second keeps its own state under its own id.
      if (running.get(k)?.told === now || failed.has(k)) k = `${category}:${item.id}`;
      const real = stage.instance(item.id) ?? NO_INSTANCE;
      const old = running.get(k);
      if (old && old.behaviour === behaviour) {
        old.told = now;
        old.ctx.item = item;
        old.ctx.shape = next.shape;
        old.ctx.dressing = dressing;
        (old.ctx.instance as Posed).rebind(real);
        old.itemId = item.id;
        [old.x, old.z] = placeOf(real);
        if (old.hash !== item.hash) {
          old.hash = item.hash;
          try {
            behaviour.hooks.changed?.(old.state, old.ctx);
          } catch (error) {
            report(`${category} '${item.type}' (changed)`, error);
            running.delete(k);
            failed.add(k);
            ended = true;
          }
        }
        return;
      }
      if (old) {
        dispose(old);
        running.delete(k);
        ended = true;
      }
      const seed = hash(next.shape.world.seed, item.id);
      const ctx: LifeContext = {
        item,
        seed,
        rand: randOf(seed),
        shape: next.shape,
        dressing,
        instance: new Posed(real),
        stage,
      };
      try {
        const [x, z] = placeOf(real);
        running.set(k, { behaviour, state: behaviour.hooks.create(item, ctx), ctx, hash: item.hash, itemId: item.id, x, z, told: now, owed: 0 });
      } catch (error) {
        running.delete(k);
        failed.add(k);
        report(`${category} '${item.type}' (create)`, error);
      }
    };
    let n = 0;
    for (const lively of [livelyProps, livelyActors]) {
      for (const d of dressingsOf(dressing)) for (const it of lively(d)) {
        visit(it);
        if (++n % ITEMS_AT_ONCE !== 0) continue;
        // (One that has just been let go is not stepped again meanwhile.)
        if (ended) active = active.filter((r) => running.get(stateKey(r.behaviour.category, r.ctx.item)) === r || running.get(`${r.behaviour.category}:${r.itemId}`) === r);
        ended = false;
        yield 0;
      }
    }
    for (const [k, r] of running) {
      if (r.told === now) continue;
      dispose(r);
      running.delete(k);
    }
    active = [...running.values()];
  }

  /** (Platform 36) Frames gone by, and the seconds each system that takes turns has waited (./standing.ts). */
  let round = 0;
  const waited = new Map<System, number>();
  /**
   * (Platform 33) Those of `active` that may be awake: what roams, and what stood within the view's reach and STIR columns
   * more when they were last listed. The view (or its reach) must have changed by STIR before another could wake: only then
   * are they listed again. (Every frame went through all that stand in the world, thousands, to find the hundred awake.)
   * `rest`: the others of a kind that is hidden when tiny; those are asked a few a frame.
   */
  let near: Running[] = [], rest: Running[] = [], listed: Running[] | null = null, turn = 0;
  const was = { x: 0, z: 0, reach: Infinity }, now = { x: 0, z: 0, reach: Infinity };
  const relist = (): void => {
    lifeReach(now);
    if (listed === active && (now.reach === Infinity ? was.reach === Infinity : Math.hypot(now.x - was.x, now.z - was.z) + Math.abs(now.reach - was.reach) <= STIR)) return;
    listed = active;
    [was.x, was.z, was.reach] = [now.x, now.z, now.reach];
    rest = [];
    if (now.reach === Infinity) {
      near = active;
      return;
    }
    near = [];
    const far = (now.reach + STIR) ** 2;
    for (const r of active) {
      const dx = r.x - now.x, dz = r.z - now.z;
      if (r.ctx.item.at === null || !(dx * dx + dz * dz > far)) near.push(r);
      else if (TINY_SIZE[r.behaviour.type] !== undefined) rest.push(r);
    }
  };
  const kinds = new Map<string, boolean | null>();
  /** (Platform 31) Whether it is too small to be seen now, and then hidden. `asked`: what each kind was found to be this frame. */
  const tooSmall = (r: Running, asked: Map<string, boolean | null>): boolean => {
    if (leftOut(r.behaviour.type, r.ctx.seed)) {
      if (r.ctx.instance instanceof Posed) r.ctx.instance.cull(true);
      return true;
    }
    const size = TINY_SIZE[r.behaviour.type];
    if (size === undefined) {
      if (r.ctx.instance instanceof Posed) r.ctx.instance.cull(false);
      return false;
    }
    let tiny = asked.get(r.behaviour.type);
    if (tiny === undefined) asked.set(r.behaviour.type, (tiny = tinyKind(stage, size)));
    if (tiny === null) {
      const inst = r.ctx.instance as Posed;
      const [px, pz] = r.ctx.item.at === null && inst instanceof Posed ? inst.posedAt() : [r.x, r.z];
      tiny = Number.isFinite(px) && tinyAt(stage, size, px, 1, pz);
    }
    if (r.ctx.instance instanceof Posed) r.ctx.instance.cull(tiny);
    return tiny;
  };

  const posed = (): void => {
    for (const r of active) (r.ctx.instance as Posed).rebind((r.ctx.instance as Posed).real);
  };

  /** One system's sync a step (see LifeRuntime.syncSteps). */
  function* syncSteps(next: Town, standing = false): Generator<number, void> {
    latest = next;
    if (!systemCtx) {
      systemCtx = { stage, signals, seed: next.shape.world.seed, letGo };
      const ok: System[] = [];
      for (const s of systems) {
        try {
          systemState.set(s, s.create(systemCtx));
          ok.push(s);
        } catch (error) {
          report(`system '${s.id}' (create)`, error);
        }
      }
      systems = ok;
    }
    // (Platform 33) What stands was put back at its resting frame by the renderer where the dressing drew it anew: its
    // pose is given back now, not when the items' own turn comes, frames later.
    if (next.dressing && !standing) posed();
    let owed = 0;
    for (const s of systems) {
      try {
        s.sync?.(systemState.get(s), next, told.get(s) ?? null, systemCtx);
      } catch (error) {
        report(`system '${s.id}' (sync)`, error);
      }
      told.set(s, next);
      synced.add(s);
      owed += after.get(s) ?? AFTER_SYNC;
      // (The landing and what comes before it in the first step: a piece placed falls from its first frame on.)
      if ((s.order ?? 0) <= AT_ONCE) continue;
      yield owed;
      owed = 0;
    }
    yield* syncItems(next);
  }
  return {
    get counts() {
      return { behaviours: active.length, systems: systems.length };
    },
    sync(next) {
      const steps = syncSteps(next);
      while (!steps.next().done);
    },
    syncSteps,
    posed,
    add(more) {
      const here = new Set([...systems, ...coming].map((s) => s.id));
      coming.push(...more.filter((s) => !here.has(s.id)));
    },
    update(frame) {
      const dt = frame;
      newReading();
      lifeFrame();
      // (Platform 31) The frame census (tools/frame-census.mjs): only when the page set `__lcCensus`, each system's
      // update is timed. Nothing is done otherwise.
      const census = (globalThis as { __lcCensus?: { sys(id: string, ms: number): void } }).__lcCensus;
      if (systemCtx) {
        if (coming.length > 0 && rests-- <= 0) join(coming.shift()!, systemCtx);
        const turns = detail()?.turns ?? 1, slow = (detail()?.far ?? 1) > 1;
        round++;
        for (let i = 0; i < systems.length; i++) {
          const s = systems[i]!;
          // (Platform 36) What stands still takes turns at the lower levels, with all the time since its last.
          let owed = 0;
          if (standing(s.id)) {
            owed = waited.get(s) ?? 0;
            if (turns > 1 && (round + i) % turns !== 0 && owed + frame < TURN_MOST && !synced.has(s)) {
              waited.set(s, owed + frame);
              continue;
            }
            if (owed > 0) waited.set(s, 0);
          }
          // (Fighting 58) And what has all it moves far from her.
          if (s.where) {
            owed = waited.get(s) ?? 0;
            const at = slow && owed + frame < FAR_MOST && !synced.has(s) ? s.where(systemState.get(s)) : null;
            if (at && waits(at.x, at.z, i)) {
              waited.set(s, owed + frame);
              continue;
            }
            if (owed > 0) waited.set(s, 0);
          }
          const dt = frame + owed;
          try {
            if (census || synced.delete(s)) {
              const t0 = performance.now();
              s.update(systemState.get(s), dt, signals, systemCtx);
              const ms = performance.now() - t0;
              if (census) census.sys(s.id, ms);
              else after.set(s, ((after.get(s) ?? ms) + ms) / 2);
            } else s.update(systemState.get(s), dt, signals, systemCtx);
          } catch (error) {
            report(`system '${s.id}' (update)`, error);
            systems = systems.filter((x) => x !== s);
            i--;
          }
        }
      }
      let broken = false;
      // (Platform 31) Each kind too small to be seen sleeps hidden: one check a kind in the builder's view.
      const tinyNow = tinyCullOn() ? kinds : null;
      kinds.clear();
      relist();
      if (tinyNow && rest.length > 0) for (let n = Math.ceil(rest.length / REST_TURNS); n > 0; n--) tooSmall(rest[(turn = (turn + 1) % rest.length)]!, tinyNow);
      for (let i = 0; i < near.length; i++) {
        const r = near[i]!;
        if (tinyNow && tooSmall(r, tinyNow)) continue;
        // Empire: far from the view it sleeps (src/life/focus.ts); it takes up where it was when the view comes near.
        // (Sea 25) A free-roaming actor (a gull, a swift: its item stands nowhere, its instance at the world's origin)
        // sleeps by where its behaviour last put it: by its item's place every gull of a far town slept for good, frozen
        // in the air over it, while the windmills beside it turned.
        let px = r.x, pz = r.z;
        if (r.ctx.item.at === null) [px, pz] = (r.ctx.instance as Posed).posedAt();
        if (asleepAt(px, pz)) continue;
        // (Fighting 58) Where the machine cannot keep up, what is far from her takes turns, with all the time since its last.
        if (r.owed + frame < FAR_MOST && waits(px, pz, i)) {
          r.owed += frame;
          continue;
        }
        const dt = frame + r.owed;
        r.owed = 0;
        try {
          if (census) {
            const t0 = performance.now();
            r.behaviour.hooks.update(r.state, dt, signals, r.ctx);
            census.sys(`each ${r.behaviour.type}`, performance.now() - t0);
          } else r.behaviour.hooks.update(r.state, dt, signals, r.ctx);
        } catch (error) {
          report(`${r.behaviour.category} '${r.behaviour.type}' (update)`, error);
          for (const [k, v] of running) if (v === r) running.delete(k);
          broken = true;
        }
      }
      if (broken) active = [...running.values()];
    },
    dispose() {
      for (const r of running.values()) dispose(r);
      running.clear();
      active = [];
      if (systemCtx) {
        for (const s of systems) {
          try {
            s.dispose?.(systemState.get(s), systemCtx);
          } catch (error) {
            report(`system '${s.id}' (dispose)`, error);
          }
        }
      }
      near = rest = [];
      listed = null;
      systemState.clear();
      systemCtx = null;
      told.clear();
      coming = [];
      latest = null;
    },
  };
}
