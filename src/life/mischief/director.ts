// The mischief director (design section 13b): one per stage, shared by the
// interface (which tools call), the app (which applies its edits to the
// game) and the mischief system (which steps the engine and draws it).
// Owner: Mischief.
//
//   const m = mischiefOf(view.stage);
//   m.connect({ begin, apply, end, abort, edit });   // the app: how edits reach the game
//   m.ignite(cell); m.dropBomb(point); m.knock(cell); m.mend(cell, all)
//   m.flush();                                       // the app, once a frame after life.update
//   m.cancel();                                      // undo in the middle of it
//
// An "act" is everything one click of mischief causes: it opens a batch in
// the game on the click and closes it when the town is quiet again (no
// flames, no fuse, nothing in the air), so one act is one undo step. Undo in
// the middle cancels the act: the fire is out, the bomb gone, and the game
// puts back the town as it was before the click.

import type { CellKey } from '@/core/grid';
import type { Edit } from '@/core/world';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { BLAST } from '@/style/damage';
import { isLongBurnt, MEND_STEPS } from '@/world/damage';
import { carried, footingCounts, isDown } from '@/world/stands';
import { rand } from '@/core/rand';

/** The town mending itself: seconds of quiet after a building was hurt, a spread on top, seconds a step, a crew's speed, and the most cells a tick repairs. */
export const MEND = { quiet: 6, stagger: 4, step: 2.8, crew: 2.2, cellsPerTick: 96 };

/**
 * The nuke: its fall and fuse (seconds), its power against a bomb's, how near the middle chunks fly, the crater's radius.
 * No fuse: it goes off the instant it hits the ground (Derek, 2026-11-21; it used to sit there 1.1 s first).
 */
export const NUKE = { fall: 2.4, fuse: 0, power: 7, fly: 2.2, crater: 2.6 };

/** A click of the Mend tool: a quarter of the way. */
const MEND_CLICK = MEND_STEPS / 4;
import type { LifeStage } from '../api';
import type { Brigade, PumpCart } from './response';
import { createMischiefEngine, type BlastEvent, type Env, type Hit, type MischiefEngine } from './engine';
import { waveRadius, waveTime } from './nuke-timing';
import { mischiefDrawn } from './owned';
import { harbourOf } from '../ships/visit';
import { boatNear } from './boatwreck';
import { SIZE_X } from '@/core/grid';
import { damagedCells } from '@/resolve/ruins';

/** Seconds between the batches of hits a shockwave does on its way out. */
const WAVE_BATCH = 0.2;
/** (Fighting 36) The missile's great one: a few whole buildings at a time (`least`, or its share of `batches`), the next once the town shows the last. */
const GREAT = { least: 3, batches: 12 } as const;

export interface MischiefHost {
  /** Opens a batch: what follows is one undo step. */
  begin(): void;
  /** Applies edits inside the open batch. */
  apply(edits: readonly Edit[]): void;
  /** Closes the batch. */
  end(): void;
  /** Closes the batch without keeping it: the town as it was. */
  abort(): void;
  /** Applies edits as one undo step of their own (a mend outside an act). */
  edit(edits: readonly Edit[]): void;
  /** Applies edits without an undo step of their own (the town mending itself: undo goes back past the damage). */
  amend(edits: readonly Edit[]): void;
  /** (Platform 33) Whether these may be written now, or their town is still being worked out (a slice a frame): then they are asked again. */
  ready?(edits: readonly Edit[]): boolean;
}

/**
 * The Lightning tool's strike (the owner: "it summons a little storm cloud and then strikes it with
 * lightning"): a cloud gathers over the building, the bolt comes down at `STRIKE.at` seconds and the block
 * catches then (if it can; a stone one only flashes), and the cloud thins and drifts off.
 */
export interface Strike {
  id: number;
  cell: CellKey;
  /** Where the bolt lands (where the building was clicked). */
  point: [number, number, number];
  age: number;
  /** It will catch. */
  ok: boolean;
  /** The bolt has come down. */
  struck: boolean;
}

/** The strike's clock: the cloud gathers, the bolt at `at`, the cloud gone by `gone` (seconds from the click). */
export const STRIKE = { at: 0.6, flash: 0.22, bolt: 0.28, linger: 1.4, gone: 4.2, height: 3.2 } as const;

export interface Bomb {
  id: number;
  point: [number, number, number];
  /** Seconds since it was dropped. */
  age: number;
  /** Seconds it falls before it lands. */
  fall: number;
  /** The big one (design section 13b, the owner's nuke): a far bigger blast, a mushroom cloud, a crater. */
  nuke?: boolean;
}

export type MischiefEvent =
  | { type: 'lit'; cell: CellKey }
  | { type: 'drop'; bomb: Bomb }
  /** A storm cloud gathering over a building (the bolt comes down STRIKE.at later). */
  | { type: 'cloud'; strike: Strike }
  /** The bolt comes down (the building catches now, if it can). */
  | { type: 'strike'; strike: Strike }
  | { type: 'blast'; bomb: number; blast: BlastEvent; nuke?: boolean; /** (Fighting 36) How many times the nuke's size. */ size?: number; /** (Fighting 41) Its dust and smoke are drawn by whoever set it off. */ drawn?: boolean }
  | { type: 'knock'; structure: StructureId; cell: CellKey }
  | { type: 'mend'; structure: StructureId; cell: CellKey }
  /** (Fighting 39) What they stood on went: these come down with it. */
  | { type: 'under'; structures: readonly StructureId[] }
  /** Everything going on was called off (undo mid-act, or a different town): drop whatever is still showing. */
  | { type: 'reset' }
  /** The player pressed undo (after any act was over): a show tied to nothing in the town (a nuke over the sea) ends. */
  | { type: 'undo' };

/**
 * How long a fire's damage waits between writes into the town (ms), for what one write costs there (ms): a
 * small town every frame, as before; a big one so that writing takes about a sixth of the time at most, and
 * never more than half a second between steps of charring (well under one stage of a burning block).
 */
export function mischiefGap(costMs: number): number {
  return costMs < 4 ? 0 : Math.min(500, costMs * 5);
}

export class Director {
  readonly engine: MischiefEngine;
  /** The stage it was made for (by mischiefOf). */
  stage: LifeStage | null = null;
  private host: MischiefHost | null = null;
  /** (Platform 33) What will fly off a town about to be shown, worked out a step at a time (the mischief system's; the app runs it). */
  piecesAhead: ((next: ShapePlan) => Generator<void, void>) | null = null;
  private shape: ShapePlan | null = null;
  private act = false;
  readonly bombs: Bomb[] = [];
  private nextBomb = 1;
  private listeners: ((e: MischiefEvent) => void)[] = [];
  /** The fire brigades at work (set by the fire chain, src/life/mischief/response.ts; drawn by brigade.system.ts). */
  brigades: ReadonlyMap<StructureId, Brigade> | null = null;
  /** The town's pump cart (set by the fire chain; drawn by brigade.system.ts), or null if it has none. */
  pump: PumpCart | null = null;
  /** The town mends its own damage when things are quiet (the menu's Rebuild switch). */
  rebuild = true;
  /**
   * Lights: buildings the town leaves as they are, never mending them by itself (the old empire's ruins
   * until the player mends them: src/life/lights/finds). Free build never sets it.
   */
  keep: (sid: StructureId) => boolean = () => false;
  /**
   * Empire only (src/life/lights/raid, design 11.2 "Nothing rebuilds by itself"): the town never begins mending
   * a building by itself; it finishes what the player paid to mend (its scaffolding is up), and trees grow
   * back. False in Free build, where everything damaged mends.
   */
  paidMending = false;
  /**
   * Empire only (src/life/lights/raid): asked before Lightning, the Bomb, the Big One and Mend act (a power is
   * spent, a mend paid for); a reason refuses it. Null in Free build.
   */
  gate: ((tool: 'torch' | 'bomb' | 'nuke' | 'mend', cell: CellKey | null) => string | null) | null = null;
  /**
   * Empire only (src/life/lights/fighting/tools): where a bolt, a bomb or the Big One sent to `point` comes down: on the
   * ship under the pointer, or ahead of one under way. Null (and always in Free build): where it was sent.
   */
  aim: ((tool: 'torch' | 'bomb' | 'nuke', point: readonly [number, number, number]) => [number, number, number] | null) | null = null;
  /** Where the reader looks from (degrees; the app sets it each frame): flames are drawn turned toward them. */
  camera = { yaw: 45, pitch: 35 };

  constructor(seed: number) {
    this.engine = createMischiefEngine(seed);
  }

  connect(host: MischiefHost | null): void {
    this.host = host;
  }

  /** Something is happening (an act is open): undo cancels it. */
  get active(): boolean {
    return this.act;
  }

  /** Burning, a fuse fizzing, chunks in the air, or something long that holds the act open (a raid). */
  get busy(): boolean {
    return this.engine.busy || this.bombs.length > 0 || this.waves.length > 0 || this.strikes.length > 0 || this.holds.size > 0;
  }

  /** (Fighting 38) As `busy`, but a fire burning on somewhere, or a raid, does not count: what stands up again need not wait for those. */
  get blowing(): boolean {
    return this.engine.flying || this.engine.undermining || this.bombs.length > 0 || this.waves.length > 0 || this.strikes.length > 0;
  }

  /**
   * Something that lasts minutes and has many causes (a raid, src/life/raid) holds the act open while it is on:
   * all it does is one undo step, and undo while it is on calls it off (the 'reset' event). Opens the act.
   */
  hold(key: string, on: boolean): void {
    if (on) {
      this.open();
      this.holds.add(key);
    } else this.holds.delete(key);
  }
  private holds = new Set<string>();

  /** Where raiders are ashore now (set by the raid each frame): the town's scenes keep clear of them. */
  threats: readonly { x: number; z: number }[] = [];
  /** Other vessels the Lightning tool can strike (the raid's longships and boats): the middle of one under (x, z). */
  extraVessels: ((x: number, z: number) => [number, number] | null) | null = null;

  on(fn: (e: MischiefEvent) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((f) => f !== fn);
    };
  }

  private emit(e: MischiefEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  sync(shape: ShapePlan): void {
    this.shape = shape;
    this.engine.sync(shape);
  }

  get town(): ShapePlan | null {
    return this.shape;
  }

  private open(): void {
    if (this.act) return;
    this.act = true;
    this.host?.begin();
  }

  /** The cells of the structure in a cell (just the cell if it has none). */
  cellsOf(cell: CellKey): CellKey[] {
    const s = this.shape;
    const sid = s?.structureAt.get(cell);
    const st = sid === undefined ? undefined : s!.structures.get(sid);
    return st ? [...st.cells] : [cell];
  }

  ignite(cell: CellKey): boolean {
    if (!this.shape?.world.blocks.has(cell)) return false;
    this.open();
    const ok = this.engine.ignite(cell);
    if (ok) this.emit({ type: 'lit', cell });
    else this.settleSoon();
    return ok;
  }

  /** Lightning: a storm cloud over the building and, a moment later, a bolt that sets it alight. True if it will catch. */
  strike(cell: CellKey, point: readonly [number, number, number]): boolean {
    if (!this.shape?.world.blocks.has(cell)) return false;
    this.open();
    const ok = this.engine.canLight(cell);
    const s: Strike = { id: this.nextBomb++, cell, point: [point[0], point[1], point[2]], age: 0, ok, struck: false };
    this.strikes.push(s);
    this.emit({ type: 'cloud', strike: s });
    return ok;
  }

  /**
   * Lightning on a ship or a boat (no block): the same cloud and bolt at `point`; when it comes down the
   * vessel's sails catch (shipwreck.system hears the strike: `cell` is -1).
   */
  strikeVessel(point: readonly [number, number, number]): void {
    this.open();
    const s: Strike = { id: this.nextBomb++, cell: -1 as CellKey, point: [point[0], point[1], point[2]], age: 0, ok: false, struck: false };
    this.strikes.push(s);
    this.emit({ type: 'cloud', strike: s });
  }

  /** The ship or boat under (x, z), if any (the Lightning tool can strike one): its middle. */
  vesselAt(x: number, z: number): [number, number] | null {
    if (!this.stage) return null;
    const h = harbourOf(this.stage);
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (const s of h?.ships ?? []) {
      if (s.phase === 'idle' || s.phase === 'sinking' || !s.body) continue;
      const sin = Math.sin(s.pose.yaw), cos = Math.cos(s.pose.yaw);
      const along = Math.max(s.hull.stern, Math.min(s.hull.bow, (x - s.pose.x) * sin + (z - s.pose.z) * cos));
      const cx = s.pose.x + sin * along, cz = s.pose.z + cos * along;
      const d = Math.hypot(x - cx, z - cz) - s.hull.halfBeam;
      if (d < 0.6 && d < bestD) {
        bestD = d;
        best = [cx, cz];
      }
    }
    if (best) return best;
    const raid = this.extraVessels?.(x, z);
    if (raid) return raid;
    const b = boatNear(this.stage, x, z, 0.8, this.clock);
    return b ? [b.x, b.z] : null;
  }

  /** The signals' clock, as the mischief systems last saw it (for the small boats' registry). */
  clock = 0;

  /** Strikes on their way (a cloud gathering, the bolt not yet down). */
  readonly strikes: Strike[] = [];

  dropBomb(point: readonly [number, number, number], fall = 0.7): Bomb {
    this.open();
    const bomb: Bomb = { id: this.nextBomb++, point: [point[0], point[1], point[2]], age: 0, fall };
    this.bombs.push(bomb);
    this.emit({ type: 'drop', bomb });
    return bomb;
  }

  /** The nuke: a longer fall with a whistle, a beat of silence, and the big one. */
  dropNuke(point: readonly [number, number, number]): Bomb {
    this.open();
    const bomb: Bomb = { id: this.nextBomb++, point: [point[0], point[1], point[2]], age: 0, fall: NUKE.fall, nuke: true };
    this.bombs.push(bomb);
    this.emit({ type: 'drop', bomb });
    return bomb;
  }

  /**
   * A bomb's blast now, with no bomb falling first (Empire's cannonballs, which come down on blocks: Slice 02).
   * The same blast as a bomb's (`power` its size: a bomb is 1), drawn and heard the same. Free never calls it.
   */
  blastNow(point: readonly [number, number, number], power = 1, drawn = false): BlastEvent {
    this.open();
    const blast = this.engine.blast(point, power);
    this.emit({ type: 'blast', bomb: this.nextBomb++, blast, ...(drawn ? { drawn } : {}) });
    this.tellFallen();
    for (const cell of blast.lit) this.emit({ type: 'lit', cell });
    return blast;
  }

  private tellFallen(): void {
    const structures = this.engine.takeFallen();
    if (structures.length > 0) this.emit({ type: 'under', structures });
  }

  /**
   * The big one: decided now, done block by block as the shockwave reaches each (./nuke-timing.ts).
   * It does not matter that it landed in a river, a pond or the sea: the town round it goes all the
   * same (a nuke on water used to plan no hits at all: the cloud rose and nothing was touched).
   * The crater (`crater`) takes the land round the point; columns that are water already are left as they are.
   */
  private goNuke(id: number, point: readonly [number, number, number], spare?: (cell: CellKey) => boolean, size = 1): BlastEvent {
    // (A bigger one's cracked glass goes little further than its wreckage: thousands of buildings lose no window.)
    const plan = this.engine.blastPlan(point, NUKE.power * size, { fly: NUKE.fly * size, rim: true, wet: true, ...(size > 1 ? { reach: BLAST.wreck * NUKE.power * size * 1.1 } : {}) });
    const hits = spare ? plan.hits.filter((h) => !spare(h.cell)) : plan.hits;
    if (size > 1) this.unhurried = this.striking = true;
    // (Platform 38: a great one's first buildings go two frames after its flash. All of it in one was the longest of the whole blast.)
    this.waves.push({ t: 0, hits: size > 1 ? this.wholeFirst(hits) : hits, next: 0, size, ...(size > 1 ? { wait: 2 } : {}) });
    const blast: BlastEvent = { point: [...point] as [number, number, number], power: NUKE.power * size, water: plan.water, hit: hits.map((h) => ({ cell: h.cell, stage: h.stage })), lit: [] };
    this.emit({ type: 'blast', bomb: id, blast, nuke: true, size });
    return blast;
  }

  /**
   * (Fighting 36) The nuke now, where it is, nothing falling first: the submersible's missile. `spare`: cells it leaves as
   * they are (the wonders). `size`: how many times the nuke's own. No crater. Free never calls it.
   */
  nukeNow(point: readonly [number, number, number], spare?: (cell: CellKey) => boolean, size = 1): BlastEvent {
    this.open();
    return this.goNuke(this.nextBomb++, point, spare, size);
  }

  /** (Fighting 38) What a falling tower lands on: these cells are rubble, a few buildings at a time, no bang. Free never calls it. */
  crushNow(cells: readonly CellKey[]): void {
    const at = this.shape?.world.blocks, hits = cells.filter((c) => at?.has(c)).map((cell): Hit => ({ cell, d: 0, stage: 3, fly: false, fall: 0, light: false }));
    if (!hits.length) return;
    this.open();
    this.unhurried = true;
    this.waves.push({ t: 0, hits: this.wholeFirst(hits), next: 0, size: 2 });
  }

  /** (Fighting 36) The hits building by building, the nearest building first: each falls in one go, its shape worked out once. */
  private wholeFirst(hits: readonly Hit[]): Hit[] {
    const by = new Map<StructureId | CellKey, Hit[]>();
    for (const h of hits) {
      const id = this.buildingOf(h), l = by.get(id);
      if (l) l.push(h);
      else by.set(id, [h]);
    }
    return [...by.values()].flat();
  }
  private buildingOf(h: Hit): StructureId | CellKey {
    return this.shape?.structureAt.get(h.cell) ?? -1 - h.cell;
  }
  /** (Fighting 36) A great wave is on its way, a few buildings at a time: the town may be worked out unhurried. */
  unhurried = false;
  /**
   * (Platform 35) A great wave has struck and the town does not show it yet: the few buildings where it struck are written by
   * themselves and at once, the rest of the wave and all that stood on it after. (They waited for the whole of it: a second.)
   */
  striking = false;
  /** What the town was last asked to be made ready for: written as it was asked, though a fire has changed more since. */
  private asked: readonly Edit[] | null = null;
  /** Shockwaves on their way out, and the hits still ahead of each. */
  private waves: { t: number; hits: Hit[]; next: number; size: number; wait?: number }[] = [];
  /** Edits the director makes itself (the crater), handed to the game with the engine's on the next flush. */
  private extra: Edit[] = [];

  /** A crater: the ground goes down a level round the point, two at the middle (never below the sea, never at the map's edge). */
  private crater(point: readonly [number, number, number]): void {
    const shape = this.shape;
    if (!shape) return;
    const cx = point[0], cz = point[2];
    for (const [r, pass] of [[NUKE.crater, 0], [NUKE.crater * 0.5, 1]] as const) {
      const down: number[] = [];
      for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
          if (x < 1 || z < 1 || x > 46 || z > 46) continue;
          // A rough bowl: the rim wanders a little by the column.
          const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) * (0.85 + rand(x, z, pass, 'rim') * 0.3);
          if (d > r) continue;
          if (shape.terrain.height[x + z * SIZE_X]! - pass <= 0) continue;
          down.push(x + z * SIZE_X);
        }
      }
      if (down.length > 0) this.extra.push({ type: 'land', up: [], down });
    }
  }

  /** The mallet: the whole building a stage worse. */
  knock(cell: CellKey): boolean {
    const s = this.shape;
    if (!s?.world.blocks.has(cell)) return false;
    this.open();
    let any = false;
    for (const c of this.cellsOf(cell)) any = this.engine.applyDamage(c, 'blast', 1) || any;
    const sid = s.structureAt.get(cell);
    if (any && sid !== undefined) this.emit({ type: 'knock', structure: sid, cell });
    this.tellFallen();
    return any;
  }

  /** The trowel: the whole building a stage better (scaffolding first), or all at once. */
  mend(cell: CellKey, all = false): boolean {
    const s = this.shape;
    if (!s?.world.blocks.has(cell)) return false;
    let any = false;
    for (const c of this.cellsOf(cell)) any = this.engine.repair(c, all ? 'all' : MEND_CLICK) || any;
    if (!any) return false;
    const sid = s.structureAt.get(cell);
    if (sid !== undefined) this.emit({ type: 'mend', structure: sid, cell });
    if (!this.act) {
      this.host?.edit(this.engine.takeEdits());
    }
    return true;
  }

  /** The town's builders: one step of mending on a whole building, no undo step of its own. */
  autoMend(cell: CellKey): boolean {
    let any = false;
    for (const c of this.cellsOf(cell)) any = this.engine.repair(c, 1) || any;
    if (!any) return false;
    const edits = this.engine.takeEdits();
    if (this.act) this.host?.apply(edits);
    else this.host?.amend(edits);
    return true;
  }

  /**
   * (Fighting 38) These blocks stand again as they did (each with its ruin then; 0: sound), written with the next flush, the town worked out unhurried a
   * slice at a time. False: the last are not written yet. No undo step of its own.
   */
  mendSoon(cells: readonly (readonly [CellKey, number])[]): boolean {
    if (this.asked || this.mending) return false;
    for (const [cell, ruin] of cells) this.mending = this.engine.stand(cell, ruin) || this.mending;
    this.unhurried = this.mending;
    return true;
  }

  /** (Fighting 38) These blocks are gone from where they stood, with no pieces and no noise of their own: they are drawn falling (lights/wonders/falling). Free never calls it. */
  liftOut(cells: readonly CellKey[]): void {
    if (!this.engine.lift(cells)) return;
    this.open();
    this.unhurried = true;
    this.lifting = true;
  }
  /** These are about to be lifted out: till then nothing brings them down block by block. */
  claim(cells: readonly CellKey[]): void {
    this.engine.claim(cells);
  }
  private lifting = false;

  private quietFrames = 0;
  private settleSoon(): void {
    this.quietFrames = 0;
  }

  update(dt: number, env: Env): void {
    // Lightning: the bolt comes down, and the block catches.
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i]!;
      s.age += dt;
      if (s.age < STRIKE.at) continue;
      this.strikes.splice(i, 1);
      s.struck = true;
      this.emit({ type: 'strike', strike: s });
      if (s.ok && this.engine.ignite(s.cell)) this.emit({ type: 'lit', cell: s.cell });
      else this.settleSoon();
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i]!;
      b.age += dt;
      if (b.age >= b.fall + (b.nuke ? NUKE.fuse : BLAST.fuse)) {
        this.bombs.splice(i, 1);
        if (b.nuke) {
          this.crater(b.point);
          this.goNuke(b.id, b.point);
          continue;
        }
        const blast = this.engine.blast(b.point, 1);
        this.emit({ type: 'blast', bomb: b.id, blast });
        for (const cell of blast.lit) this.emit({ type: 'lit', cell });
      }
    }
    // Shockwaves on their way: each block is hit as the ring reaches it (in a few batches, not every
    // frame, so the town is redrawn a handful of times as the ring crosses it, not sixty).
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i]!;
      const was = w.t;
      w.t += dt;
      if (w.wait && w.wait--) continue;
      if (w.size > 1) {
        this.greatWave(w);
        if (w.next >= w.hits.length) this.waves.splice(i, 1);
        continue;
      }
      if (Math.floor(w.t / WAVE_BATCH) === Math.floor(was / WAVE_BATCH) && w.t < waveTime(w.size)) continue;
      const r = w.t >= waveTime(w.size) ? Infinity : waveRadius(w.t, w.size);
      while (w.next < w.hits.length && w.hits[w.next]!.d <= r) {
        const h = w.hits[w.next++]!;
        this.engine.hit(h);
        if (h.light) this.emit({ type: 'lit', cell: h.cell });
      }
      if (w.next >= w.hits.length) this.waves.splice(i, 1);
    }
    this.engine.step(dt, env);
    this.tellFallen();
    this.mendClock += dt;
    if (this.mendClock >= 0.5 && !this.holdEdits) {
      this.mendTick(this.mendClock);
      this.mendClock = 0;
    }
  }

  /** (Fighting 36) The next few buildings of a great wave its ring has reached, unless the town has yet to show the last few. */
  private greatWave(w: { t: number; hits: Hit[]; next: number; size: number; few?: number }): void {
    if (this.asked) return;
    w.few ??= Math.max(GREAT.least, Math.ceil(new Set(w.hits.map((h) => this.buildingOf(h))).size / GREAT.batches));
    const r = w.t >= waveTime(w.size) ? Infinity : waveRadius(w.t, w.size);
    let n = 0, id: StructureId | CellKey | null = null;
    for (; w.next < w.hits.length; w.next++) {
      const h = w.hits[w.next]!, of = this.buildingOf(h);
      if (of !== id) {
        if (h.d > r || n++ >= (this.striking ? GREAT.least : w.few)) return;
        id = of;
      }
      this.engine.hit(h);
      if (h.light) this.emit({ type: 'lit', cell: h.cell });
    }
  }

  /** Structures with a crew at work on them now (set by the rebuild chain): they mend faster. */
  crewed: ReadonlySet<StructureId> = new Set();
  /** Structures being mended that no crew can stand near (set by the rebuild chain): they mend at a crew's pace. */
  remote: ReadonlySet<StructureId> = new Set();
  private mendClock = 0;
  /** Seconds of mending owed per structure. */
  private mendOwed = new Map<StructureId, number>();
  /** The last structure a mend tick served: the next tick starts after it, so every building gets its turn. */
  private mendFrom = -1;

  /**
   * The town mends its own damage (design section 13b): every damaged building that is not burning starts
   * mending a short while after it was last hurt (staggered by the building, so a bombed street does not
   * tick in unison) and goes on a step at a time, faster with a crew on it. No undo step of its own.
   */
  /** Seconds the mending has gone on: the beat the Empire's woods share (below). */
  private mendBeat = 0;
  private mendTick(dt: number): void {
    this.mendBeat = (this.mendBeat + dt) % MEND.step;
    const shape = this.shape;
    if (!this.rebuild || !shape) return;
    const burning = new Set<StructureId | undefined>(this.engine.burning().map((b) => b.structure));
    const bySid = new Map<StructureId, CellKey[]>();
    for (const cell of damagedCells(shape.world)) {
      const sid = shape.structureAt.get(cell);
      if (sid === undefined || burning.has(sid)) continue;
      let l = bySid.get(sid);
      if (!l) bySid.set(sid, (l = []));
      l.push(cell);
    }
    for (const sid of [...this.mendOwed.keys()]) if (!bySid.has(sid)) this.mendOwed.delete(sid);
    // Every building due a repair this tick, in structure order; the cap serves them in turn from the cursor.
    const due: { sid: StructureId; cells: CellKey[]; steps: number; rate: number }[] = [];
    for (const [sid, cells] of [...bySid].sort((a, b) => a[0] - b[0])) {
      const ruins = cells.map((c) => shape.world.blocks.get(c)!.ruin!);
      // What the town keeps as it is (the old empire's ruins) waits, unless its mending was paid for (Empire:
      // scaffolding up is the player's own Mend, and the builders see it through). (Home 16: asked first, before the
      // hits are looked up: the Empire's world is thousands of kept ruins, and either way they wait.)
      if (this.keep(sid) && !(this.paidMending && ruins.some((r) => (r & 8) !== 0))) {
        this.mendOwed.delete(sid);
        continue;
      }
      // (Fighting 52: a hill burnt long ago says so itself. `keep` knows it only once the finds are told of the new shape: one that
      // came in by distance began to grow back in between, and had the town written again for a minute and a half.)
      if (this.paidMending && ruins.some(isLongBurnt)) continue;
      let since = Infinity;
      for (const c of cells) since = Math.min(since, this.engine.sinceHit(c));
      const wait = MEND.quiet + rand(sid, 'mend-wait') * MEND.stagger;
      if (since < wait) {
        this.mendOwed.delete(sid);
        continue;
      }
      if (ruins.some((r) => (r & 16) !== 0)) continue; // chunks still in the air
      // Empire: only what was paid for (scaffolding up), and trees; and a Flag, which takes no harm but what fell under it.
      const kind = shape.structures.get(sid)?.kind;
      if (this.paidMending && !ruins.some((r) => (r & 8) !== 0) && kind !== 'tree' && kind !== 'flag') continue;
      // (Fighting 39) Nothing is built on what is down: it waits for what it stands on.
      if (footingCounts() && cells.some((c) => !carried(shape.world, shape.terrain, c, (n) => isDown(shape.world, n) && shape.structureAt.get(n) !== sid))) continue;
      const owed = this.mendOwed.get(sid);
      const rate = this.crewed.has(sid) || this.remote.has(sid) ? MEND.crew : 1;
      // First the scaffolding goes up (one repair); then a step each time the owed seconds reach MEND.step.
      const scaffold = owed === undefined || !ruins.every((r) => (r & 8) !== 0);
      const steps = scaffold ? 1 : Math.floor((owed + dt * rate) / MEND.step);
      if (steps === 0) this.mendOwed.set(sid, owed! + dt * rate);
      else due.push({ sid, cells, steps, rate });
    }
    // Round-robin: those after the cursor first. The first is always served, however big; then while they fit.
    const turn = [...due.filter((u) => u.sid > this.mendFrom), ...due.filter((u) => u.sid <= this.mendFrom)];
    let any = false;
    let used = 0;
    let full = false;
    for (const u of turn) {
      const cost = u.cells.length * u.steps;
      const owed = this.mendOwed.get(u.sid);
      if (full || (used > 0 && used + cost > MEND.cellsPerTick)) {
        // Strictly in turn: the tick ends here, and this building leads the next one. It keeps what it is owed, but no more than one step.
        full = true;
        if (owed !== undefined) this.mendOwed.set(u.sid, Math.min(owed + dt * u.rate, MEND.step));
        continue;
      }
      used += cost;
      this.mendFrom = u.sid;
      if (owed === undefined || !u.cells.every((c) => (shape.world.blocks.get(c)!.ruin! & 8) !== 0)) {
        for (const c of u.cells) any = this.engine.repair(c, 1) || any;
        // (Fighting 52: in Empire a relit beacon's trees grow on one beat. Each on its own, sixty of them had the whole town
        // written again every half second for a minute and a half.)
        const wood = this.paidMending && shape.structures.get(u.sid)?.kind === 'tree';
        this.mendOwed.set(u.sid, wood ? this.mendBeat : rand(u.sid, 'mend-phase') * MEND.step);
        continue;
      }
      let left = owed + dt * u.rate;
      while (left >= MEND.step) {
        left -= MEND.step;
        for (const c of u.cells) any = this.engine.repair(c, 1) || any;
      }
      this.mendOwed.set(u.sid, left);
    }
    if (!any) return;
    const edits = this.engine.takeEdits();
    if (edits.length === 0) return;
    // (Platform 33) Written by `flush`, once their town is worked out.
    if (this.host?.ready) {
      this.mending = true;
      return;
    }
    // (The engine's edits are all of them: a fire's waiting ones go with the mending, and the gap starts again.)
    this.lastWrite = this.now();
    if (this.act) this.host?.apply(edits);
    else this.host?.amend(edits);
  }

  /**
   * The app sets this in a frame that dressed the town (a ~20 ms job): the mischief edits wait for the next
   * frame (flush does nothing and the mend clock keeps counting, so the mending is owed, not lost).
   */
  holdEdits = false;

  /**
   * Milliseconds a fire's damage may wait before it is written into the town (the app sets it from what one
   * write costs in this town; 0, every frame). Every write works the whole town out again and redraws what
   * changed: tens of milliseconds in a big town, and a big fire changes some block nearly every frame. The
   * flames, smoke and glow are drawn every frame regardless; only the charring and falling in come in steps.
   * A blast's (the shockwave's batches, a crater) never waits.
   */
  editGap = 0;
  /** The clock `editGap` is measured by, in milliseconds. */
  now: () => number = () => performance.now();
  private lastWrite = -Infinity;
  /** The mending has edits to write. */
  private mending = false;
  private writeDue(): boolean {
    return this.editGap <= 0 || this.lifting || this.extra.length > 0 || this.waves.length > 0 || this.now() - this.lastWrite >= this.editGap;
  }

  /** The app, once a frame: hands the engine's edits to the game, and closes the act when all is quiet. */
  flush(): void {
    if (this.holdEdits || (this.engine.undermining && !this.striking) || !(this.mending || this.writeDue())) return;
    // (Platform 35: asked for as they were, in every blast. One that spreads had another block to add in most frames, and its
    // town was begun again each time and at last worked out in one. What was hit since comes with the next.)
    const edits = this.asked ? [...this.asked] : [...this.engine.takeEdits(), ...this.extra];
    // (The engine's stay its own until the town holds them: asked for again, they are the same, and what was hit since.)
    if (edits.length > 0 && this.host?.ready?.(edits) === false) return void (this.asked = edits);
    this.asked = null;
    if (this.unhurried && !this.waves.some((w) => w.size > 1)) this.unhurried = false;
    this.lifting = false;
    this.extra = this.extra.filter((e) => !edits.includes(e));
    if (edits.length > 0) {
      this.striking = false;
      this.lastWrite = this.now();
      if (this.act) this.host?.apply(edits);
      else if (this.mending) this.host?.amend(edits);
      else this.host?.edit(edits);
    }
    this.mending = false;
    if (this.act && !this.busy && edits.length === 0) {
      // Wait a couple of frames so the last edits have come back through sync.
      if (++this.quietFrames > 2) {
        this.act = false;
        this.quietFrames = 0;
        this.host?.end();
      }
    } else this.quietFrames = 0;
  }

  /** Undo while it is happening: everything stops, and the town goes back to before the click. */
  cancel(): void {
    this.reset();
    if (this.act) {
      this.act = false;
      this.host?.abort();
    }
  }

  /** The player is undoing (nothing of mischief is going on): see the 'undo' event. */
  undoing(): void {
    this.emit({ type: 'undo' });
  }

  /** How many things the mischief systems have drawn and not given back (the debug handle, browser tests). */
  drawn(): number {
    return this.stage ? mischiefDrawn(this.stage) : 0;
  }

  /** Forgets everything (a new town); does not touch the game. */
  reset(): void {
    this.emit({ type: 'reset' });
    this.holds.clear();
    this.threats = [];
    this.extra = [];
    this.waves = [];
    this.asked = null;
    this.unhurried = this.striking = false;
    this.mending = false;
    this.engine.cancel();
    this.mendOwed.clear();
    this.mendFrom = -1;
    this.bombs.length = 0;
    this.strikes.length = 0;
    this.quietFrames = 0;
  }

  /** The town is leaving: drop the act without touching the game (it starts over anyway). */
  detach(): void {
    this.reset();
    this.act = false;
  }
}

const byStage = new WeakMap<LifeStage, Director>();

/** The director of a stage (made on first use). */
export function mischiefOf(stage: LifeStage, seed = 0x6d15c): Director {
  let d = byStage.get(stage);
  if (!d) {
    byStage.set(stage, (d = new Director(seed)));
    d.stage = stage;
  }
  return d;
}
