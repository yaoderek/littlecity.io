// The mischief engine (design section 13b, "Built as"): a seeded, fixed-step
// simulation of fire, blasts, knocks and repairs, with no people and no
// drawing in it. Owner: Mischief.
//
// It reads the town (`sync`) and answers with ordinary edits (`takeEdits`):
// setRuin as things scorch, burn, crack and fall, repair as they are mended.
// The app applies them through the same path as the player's, batched so
// that one act of mischief is one undo step. Flames, heat, smoke and chunks
// in the air are never saved: only the damage they leave is.
//
//   ignite(cell)                  set a block alight
//   blast([x, y, z], power)       a bang: rubble, wrecks, cracks, maybe fire
//   applyDamage(cell, cause, n)   knock a block n stages worse
//   repair(cell, n | 'all')       mend it n stages (scaffolding first), or at once
//   douse(cell, amount)           water on a fire (bucket chains, a spout, rain)
//   step(dt, env)                 advance; any dt, run in fixed steps
//
// Same town, same calls at the same steps, same seed: the same fire.

import { CELL_H, columnIndex, DIR4, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y, type CellKey, type Dir4 } from '@/core/grid';
import type { Kind, StructureKind } from '@/core/kinds';
import { rand } from '@/core/rand';
import type { Edit, World } from '@/core/world';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { structureStyle } from '@/resolve/structures';
import { BLAST, FIRE } from '@/style/damage';
import { styleVersion } from '@/core/style';
import { fallSeconds } from '@/gen/damage/fall';
import { SHAFT_KINDS } from '@/world/rubble';
import { fellTo, undermined, WHOLE_KINDS } from '@/world/stands';
import { isLifted, LIFTED, MEND_STEPS, packRuin, ruinCause, ruinMending, ruinSettling, ruinStage, unpackRuin, type DamageCause, type DamageStage } from '@/world/damage';

/** Fixed simulation step, seconds. */
export const STEP = 0.1;

/** How readily each kind of block catches and burns (0 = never). */
const CATCH: Record<Kind, number> = {
  house: 0.7,
  windmill: 0.9,
  stall: 1,
  fence: 0.95,
  tree: 0.85,
  dock: 0.55,
  arch: 0.04,
  stairs: 0.05,
  tower: 0.08,
  lighthouse: 0.08,
  marble: 0.02,
  pillar: 0.02,
  wall: 0.02,
  fountain: 0,
  // Empire's two kinds (never in a Free build town). A cannon's carriage is
  // oak and smoulders; a Flag never burns or breaks (design 7: an island is settled while one stands).
  cannon: 0.3,
  // (Fighting 40) Stone, iron and bronze; the great gun's powder house is the wood of it.
  longgun: 0.12,
  greatgun: 0.2,
  mortar: 0.1,
  greatmortar: 0.08,
  flag: 0,
  // EMPIRE-REQUEST(pieces, Stage 4): the Monument is marble: it scorches, it never catches.
  monument: 0,
  goldblock: 0,
  // (Home 19) Brick, slate and glass: they scorch.
  brickworks: 0.06,
  factory: 0.06,
  // (Home 19b) A timber shed full of logs burns; cut stone does not.
  sawpit: 0.9,
  boatyard: 0.8,
  quarry: 0.04,
  marketpost: 0.3,
  greatmarket: 0.06,
  drydock: 0.06,
  seafort: 0.02,
  // (Home 38) The Fish market is timber; the rest brick and stone.
  fishmarket: 0.6,
  countinghouse: 0.12,
  glassworks: 0.08,
  exchange: 0.03,
  mint: 0.02,
  rocketworks: 0.4,
  charthouse: 0.15,
  // (Fighting 48) Boards and canvas on stone.
  runway: 0.3,
};
/** Kinds that only ever scorch. */
const STONE = new Set<Kind>(['arch', 'stairs', 'tower', 'lighthouse', 'marble', 'pillar', 'wall', 'fountain', 'monument', 'goldblock', 'brickworks', 'factory', 'quarry', 'greatmarket', 'drydock', 'seafort', 'countinghouse', 'glassworks', 'exchange', 'mint', 'charthouse']);
/** House styles (style.houses) built of timber and thatch burn like kindling; stone-faced ones less. */
const STYLE_CATCH: Record<number, number> = { 1: 0.65, 2: 1, 3: 1, 4: 0.55, 5: 0.95, 6: 0.5 };

interface Fire {
  cell: CellKey;
  heat: number;
  burning: boolean;
  intensity: number;
  /** Fuel burnt, 0–1. */
  burnt: number;
  /** Seconds since it caught. */
  age: number;
  /** Burnt out, or put out: it will not catch again in this act. */
  done: boolean;
}

export interface Burning {
  cell: CellKey;
  structure: StructureId | undefined;
  /** 0–1: how fiercely. */
  intensity: number;
  /** Fuel burnt so far, 0–1. */
  burnt: number;
}

export interface BlastEvent {
  point: [number, number, number];
  power: number;
  /** In water: a spout, no damage, fires near it soaked. */
  water: boolean;
  /** Blocks that took damage, with their new stage. */
  hit: { cell: CellKey; stage: DamageStage }[];
  /** Blocks that caught fire from it. */
  lit: CellKey[];
}

/** One block's part in a blast, decided at the bang and done when the shockwave reaches it. */
export interface Hit {
  cell: CellKey;
  /** Distance from the blast, cells. */
  d: number;
  stage: DamageStage;
  /** Its chunks fly (near the middle). */
  fly: boolean;
  /** For a tree: falls away from the blast (1–4 = N, E, S, W + 1), else 0. */
  fall: number;
  /** It catches fire. */
  light: boolean;
  /** Out from the blast's middle (what stood on it goes over that way). */
  out?: readonly [number, number];
}

export interface Env {
  wind(x: number, z: number): { dirX: number; dirZ: number; strength: number };
  /** 0–1: rain (when weather exists). */
  rain?: number;
}

export interface MischiefEngine {
  /** The town changed (or first appeared). */
  sync(shape: ShapePlan): void;
  ignite(cell: CellKey): boolean;
  /** Would `ignite` catch (decided now, done a moment later by a lightning strike)? Changes nothing. */
  canLight(cell: CellKey): boolean;
  /**
   * A bang. `fly`: blocks further than this from the point change state without chunks in the air (a
   * big blast flies only what is near its middle). `rim`: fires start round the edge rather than near.
   */
  blast(point: readonly [number, number, number], power?: number, opts?: { fly?: number; rim?: boolean }): BlastEvent;
  /** The same blast, decided but not done: every block's hit, nearest first (a shockwave does them as it passes). */
  /** `wet`: a landing in water still hits what stands round it (the nuke); without it a water landing plans nothing (a bomb's spout). */
  blastPlan(point: readonly [number, number, number], power?: number, opts?: { fly?: number; rim?: boolean; wet?: boolean; /** Nothing further than this is hit (cells). */ reach?: number }): { water: boolean; hits: Hit[] };
  /** Does one planned hit. True if the block was damaged. */
  hit(h: Hit): boolean;
  applyDamage(cell: CellKey, cause: DamageCause, amount?: number): boolean;
  repair(cell: CellKey, amount?: number | 'all'): boolean;
  /** (Fighting 38) A block as it stood before (its ruin then; 0: sound), any fire on it out. */
  stand(cell: CellKey, ruin: number): boolean;
  /** (Fighting 38) These go from where they stood without a piece or a sound: they are drawn falling elsewhere. What stood on them and is not of them comes down. */
  lift(cells: readonly CellKey[]): boolean;
  /** (Fighting 38) Theirs to lift soon: what is under them may go, and they wait. */
  claim(cells: readonly CellKey[]): void;
  /** What the last blow left without a footing is still being asked for (its edits are not all there yet). */
  readonly undermining: boolean;
  douse(cell: CellKey, amount: number): void;
  step(dt: number, env: Env): void;
  /** The edits since the last call, one per changed block, in cell order. */
  takeEdits(): Edit[];
  /** (Fighting 39) The buildings that lost what they stood on since the last call, and are coming down. */
  takeFallen(): StructureId[];
  /** Something is burning, or chunks are still in the air. */
  readonly busy: boolean;
  /** Chunks are still in the air. */
  readonly flying: boolean;
  burning(): Burning[];
  /** Fires out and forgotten, nothing pending: undo is taking it all back. */
  cancel(): void;
  /** Simulation steps so far. */
  readonly tick: number;
  /** Seconds since this block was last hurt (by fire or blast), Infinity if never in this session. */
  sinceHit(cell: CellKey): number;
}

export function createMischiefEngine(seed: number): MischiefEngine {
  let shape: ShapePlan | null = null;
  let world: World | null = null;
  const fires = new Map<CellKey, Fire>();
  /** Ruin values decided but not yet taken as edits (and so not yet in the world). */
  const pending = new Map<CellKey, number>();
  /** Blocks whose chunks are in the air, and the tick they land. */
  const settling = new Map<CellKey, number>();
  let tick = 0;
  let acc = 0;

  const ruinOf = (cell: CellKey): number => pending.get(cell) ?? world?.blocks.get(cell)?.ruin ?? 0;
  const setRuin = (cell: CellKey, ruin: number): void => {
    if (!world?.blocks.has(cell)) return;
    if ((world.blocks.get(cell)!.ruin ?? 0) === ruin) pending.delete(cell);
    else pending.set(cell, ruin);
  };
  const kindOf = (cell: CellKey): Kind | undefined => shape?.kinds.get(cell);
  /** How readily each block catches, worked out once per town (a fire asks it of every block round every flame, every step). */
  const catches = new Map<CellKey, number>();
  const catchOf = (cell: CellKey): number => {
    let c = catches.get(cell);
    if (c === undefined) catches.set(cell, (c = catchOfNow(cell)));
    return c;
  };
  const catchOfNow = (cell: CellKey): number => {
    const k = kindOf(cell);
    if (!k) return 0;
    if (k === 'house' && shape) {
      const sid = shape.structureAt.get(cell);
      const s = sid === undefined ? undefined : shape.structures.get(sid);
      const style = s ? structureStyle(shape.world, s) : 0;
      return STYLE_CATCH[style] ?? CATCH.house;
    }
    return CATCH[k] ?? 0;
  };
  /** Standing on stilts over the water: a dock's deck, or something built on one (it goes over in a blast). */
  const afloatAt = (cell: CellKey): boolean => kindOf(cell) === 'dock' || (keyY(cell) > 0 && kindOf(cell - 4096) === 'dock');
  /** The way a thing a blast knocks over falls, away from the blast (1–4 = N, E, S, W + 1), or 0. */
  const fallFrom = (cell: CellKey, ox: number, oz: number): number =>
    kindOf(cell) === 'tree' || afloatAt(cell) ? (Math.abs(ox) > Math.abs(oz) ? (ox > 0 ? 2 : 4) : oz > 0 ? 3 : 1) : 0;
  const stoneAt = (cell: CellKey): boolean => {
    const k = kindOf(cell);
    return k !== undefined && STONE.has(k);
  };

  /** Raises a block's damage to at least `stage` (never lowers it); new damage takes down any scaffolding. */
  /** The step each block was last hurt at. */
  const hitAt = new Map<CellKey, number>();
  const worsen = (cell: CellKey, cause: DamageCause, stage: DamageStage, settle = false, fall = 0, under = false): boolean => {
    // A Flag takes no damage (design 7), but goes with what it stands on (Fighting 39). Free build has none.
    if (kindOf(cell) === 'flag' && !under) return false;
    hitAt.set(cell, tick);
    const now = ruinOf(cell);
    const cur = ruinStage(now);
    // A fire in a building being mended does not undo the mending (it stays a building site, lifeless: no
    // lights, cat or signs coming back while it burns); a blast does (it is a heap again).
    const burnsSite = cause === 'fire' && ruinMending(now);
    if (stage <= cur && !(ruinMending(now) && stage > 0 && !burnsSite)) return false;
    const s = Math.max(stage, cur) as DamageStage;
    const keepCause = stage <= cur ? ruinCause(now) : cause;
    const d = unpackRuin(now);
    if (s === 3) downs.push(cell);
    setRuin(cell, packRuin({ stage: s, cause: keepCause, settling: settle || ruinSettling(now), fall, mending: burnsSite, progress: burnsSite ? d.progress : 0 }));
    if (settle) {
      settling.set(cell, tick + Math.round(BLAST.settle / STEP));
      const sid = shape?.structureAt.get(cell);
      if (sid !== undefined) dropped.add(sid);
    }
    return true;
  };

  const claimed = new Set<CellKey>();
  /** Put up again by the world itself (`stand`): no mend of the player's, so it asks no light of theirs. */
  const stood = new Set<CellKey>();
  /** Blocks gone down whose loads have not been asked about yet, and the buildings that came down with them. */
  let downs: CellKey[] = [];
  const fallen = new Set<StructureId>();
  /** Downs whose loads are still to be asked about, about MANY falling a step of the page. */
  const later: { cells: CellKey[]; fly: boolean; out: (c: CellKey) => readonly [number, number] }[] = [];
  /** What has fallen, or been asked about, since the queue was last empty: none of it falls twice. */
  let asked = new Set<CellKey>();
  const MANY = 80;
  /**
   * (Fighting 39) What stood on the blocks that just went, or hung from them, comes down with them: another building, a
   * flag, a tree, a cannon. `out`: the way the blast blew (it goes over that way); `fly`: its pieces are seen to fall.
   */
  const undermine = (fly: boolean, out: (c: CellKey) => readonly [number, number], now = false): void => {
    if (downs.length === 0 || !world || !shape) return;
    const from = downs;
    downs = [];
    // (Behind what waits already: each is asked about in its turn.)
    if (later.length > 0 && !now) return void later.push({ cells: from, fly, out });
    if (later.length === 0 && !now) asked = new Set();
    const w = world;
    const rest = undermined(w, shape.terrain, from, (c) => ruinStage(ruinOf(c)) === 3, (c, by) => {
      // (Fighting 38) Falls, or lies, as part of a great mass (lights/wonders/falling).
      if (claimed.has(c) || isLifted(ruinOf(c))) return;
      const same = shape!.structureAt.get(c) === shape!.structureAt.get(by);
      const lay = ruinStage(ruinOf(c)) === 3;
      if (lay && (same || !fly)) return;
      const [ox, oz] = out(c);
      const k = kindOf(c);
      const way = Math.abs(ox) > Math.abs(oz) ? (ox > 0 ? 2 : 4) : oz > 0 ? 3 : 1;
      const fall = WHOLE_KINDS.has(k ?? '') || k === 'pillar' || afloatAt(c) ? way : leanFrom(c, ox, oz, true) || unpackRuin(ruinOf(by)).fall || 0;
      if (lay) {
        // Its rubble lay on what went: it falls on from where it lies.
        setRuin(c, packRuin({ stage: 3, cause: 'blast', settling: true, fall: unpackRuin(ruinOf(c)).fall ?? 0 }));
        settling.set(c, tick + Math.round(BLAST.settle / STEP));
        const id = shape!.structureAt.get(c);
        if (id !== undefined) dropped.add(id);
      } else {
        if (!worsen(c, 'blast', 3, fly, fall, true)) return;
        collapse(c, 'blast', fly, fall);
      }
      const sid = shape!.structureAt.get(c);
      if (sid !== undefined && fly) fallen.add(sid);
      const f = fires.get(c);
      if (f) {
        f.burning = false;
        f.done = true;
        f.intensity = 0;
      }
    }, MANY, asked);
    downs = [];
    // (A wonder's whole wall gone at once: the rest in the frames to come, the same in the end whatever the order.)
    if (rest.length) later.unshift({ cells: rest, fly, out });
  };

  /** Buildings with new pieces in the air, until `timeFalls` has said for how long. */
  const dropped = new Set<StructureId>();
  const under = (c: CellKey): number => (world && shape ? fellTo(world, shape.terrain, c, (n) => ruinStage(ruinOf(n)) === 3) : -1);
  /**
   * A building's pieces all land together: its rubble stays back until the last of them is down (a tall tower takes
   * longer to come down than a cottage).
   */
  const timeFalls = (): void => {
    if (!shape || dropped.size === 0) return;
    for (const sid of dropped) {
      const s = shape.structures.get(sid);
      if (!s) continue;
      // (A flag or a tree goes over as a tower does.)
      const one = WHOLE_KINDS.has(s.kind) && settling.has(s.cells[0]!) && under(s.cells[0]!) >= 0;
      const whole = !SHAFT_KINDS.has(s.kind) && !one;
      let low = Infinity, top = 0, foot = Infinity, deep = 0;
      for (const c of s.cells) {
        const y = keyY(c);
        foot = Math.min(foot, y);
        if (ruinStage(ruinOf(c)) !== 3) continue;
        low = Math.min(low, y);
        top = Math.max(top, y + 1);
        // (Fighting 39) With nothing under it, it goes further: to the first thing below that stands.
        const to = shape.structureAt.get(c - 4096) === sid ? -1 : under(c);
        if (to >= 0) deep = Math.max(deep, y - to);
      }
      if (low === Infinity) continue;
      const ground = Math.min(...DIR4.map(([dx, dz]) => shape!.terrain.height[columnIndex(keyX(s.cells[0]!) + dx, keyZ(s.cells[0]!) + dz)] ?? foot));
      const at = tick + Math.ceil(fallSeconds(!whole, (top - low + (whole ? deep : 0)) * CELL_H + (s.kind === 'flag' ? 3 : 1), Math.max(0, low - Math.min(foot, ground)) * CELL_H) / STEP);
      for (const c of s.cells) if (settling.has(c)) settling.set(c, Math.max(settling.get(c)!, at));
    }
    dropped.clear();
  };

  /**
   * The way a tower goes over (1–4 = N, E, S, W + 1): toward the side it was hit on, or, with no open ground there,
   * the nearest side that has some; 0 if it is walled in all round (it comes down in its own foot). `away`: a
   * shockwave lays it down the way it blows.
   */
  const leanFrom = (cell: CellKey, ox: number, oz: number, away: boolean): number => {
    const k = kindOf(cell);
    const s = shape?.structureAt.get(cell);
    if (!shape || s === undefined || !k || !SHAFT_KINDS.has(k as StructureKind)) return 0;
    const g = away ? 1 : -1;
    const foot = Math.min(...shape.structures.get(s)!.cells.map((c) => keyY(c)));
    const x = keyX(cell), z = keyZ(cell);
    const open = (d: number): boolean => {
      const [dx, dz] = DIR4[d]!;
      if (!inColumnBounds(x + dx, z + dz)) return false;
      const h = shape!.terrain.height[columnIndex(x + dx, z + dz)]!;
      if (h > foot) return false;
      for (let y = h; y <= foot; y++) if (shape!.kinds.has(key(x + dx, y, z + dz))) return false;
      return true;
    };
    const sides = [0, 1, 2, 3].map((d) => ({ d, on: DIR4[d]![0] * ox * g + DIR4[d]![1] * oz * g })).sort((a, b) => b.on - a.on || a.d - b.d);
    return (sides.find((q) => open(q.d))?.d ?? -1) + 1;
  };

  /** A destroyed block brings down what stands on it in the same building. */
  const collapse = (cell: CellKey, cause: DamageCause, settle: boolean, fall = 0): void => {
    if (!shape) return;
    const sid = shape.structureAt.get(cell);
    for (let y = keyY(cell) + 1; ; y++) {
      const up = key(keyX(cell), y, keyZ(cell));
      if (y >= SIZE_Y || shape.structureAt.get(up) !== sid || sid === undefined) break;
      worsen(up, cause, 3, settle, fall);
    }
  };

  const fireAt = (cell: CellKey): Fire => {
    let f = fires.get(cell);
    if (!f) fires.set(cell, (f = { cell, heat: 0, burning: false, intensity: 0, burnt: 0, age: 0, done: false }));
    return f;
  };

  const light = (cell: CellKey): boolean => {
    if (!world?.blocks.has(cell)) return false;
    const c = catchOf(cell);
    if (c <= 0) return false;
    const f = fireAt(cell);
    if (f.burning || f.done) return false;
    // A block already burnt out has nothing left to burn.
    const ruin = ruinOf(cell);
    if (ruinStage(ruin) === 3 && ruinCause(ruin) === 'fire') return false;
    f.burning = true;
    f.heat = 1;
    f.intensity = Math.max(f.intensity, 0.18);
    f.age = 0;
    // A block that was already scorched has less left in it.
    f.burnt = Math.max(f.burnt, ruinCause(ruin) === 'fire' ? [0, FIRE.scorchedAt, FIRE.halfAt, FIRE.outAt][ruinStage(ruin)]! : 0);
    // A building site catching: still a site (mending kept, so it stays lifeless), now burnt as well.
    if (ruinMending(ruin)) setRuin(cell, packRuin({ stage: Math.max(1, ruinStage(ruin)) as DamageStage, cause: 'fire', mending: true, progress: unpackRuin(ruin).progress }));
    return true;
  };

  /** Is there a wall (edge piece) or a stone block between two side-by-side or nearly side-by-side cells? */
  const blocked = (a: CellKey, b: CellKey): boolean => {
    if (!world) return false;
    const ax = keyX(a), az = keyZ(a), bx = keyX(b), bz = keyZ(b);
    const dx = bx - ax, dz = bz - az;
    if (Math.abs(dx) + Math.abs(dz) === 1) {
      const d = DIR4.findIndex(([x, z]) => x === dx && z === dz) as Dir4;
      for (const y of [keyY(a), keyY(b)]) {
        const e = edgeOf(key(ax, y, az), d);
        if (e !== NO_CELL && world.edges.get(e) === 'wall') return true;
      }
      return false;
    }
    // Further apart: a stone block or a wall piece in the cell between stops it.
    const mx = ax + Math.round(dx / 2), mz = az + Math.round(dz / 2);
    if ((mx === ax && mz === az) || (mx === bx && mz === bz)) return false;
    const mid = key(mx, keyY(a), mz);
    return stoneAt(mid) || blocked(a, mid);
  };

  /**
   * What a flame in a cell can heat, worked out once: every block within reach (the most any wind gives, WIND_MAX)
   * that can catch, with what of the sum does not depend on the wind. The town's layout decides it, not its
   * damage, so it holds until a block, a wall or a kind changes (sync); and a block that catches or burns
   * out leaves the list for good (nothing in this act lights it again). Same blocks, same order, same sums
   * as looking round the flame every step, at a fraction of the cost in a big fire.
   */
  interface Near {
    t: CellKey;
    dx: number;
    dy: number;
    dz: number;
    d: number;
    catchT: number;
    /** The rate within one building (no wind in it), or -1: across, by the wind. */
    rate: number;
  }
  const nears = new Map<CellKey, Near[]>();
  /** The strongest wind the lists allow for (a storm's gusts reach 1.2: src/life/signals.ts). */
  const WIND_MAX = 1.5;
  let nearStyle = -1;
  const nearOf = (c: CellKey): Near[] => {
    let list = nears.get(c);
    if (list) return list;
    list = [];
    nears.set(c, list);
    if (!shape || !world) return list;
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    const sid = shape.structureAt.get(c);
    const reach = FIRE.reach + FIRE.windReach * WIND_MAX;
    const r = Math.ceil(reach);
    for (let dy = -1; dy <= 2; dy++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx === 0 && dz === 0 && dy === 0) continue;
          const tx = x + dx, ty = y + dy, tz = z + dz;
          if (!inColumnBounds(tx, tz) || ty < 0 || ty >= SIZE_Y) continue;
          const d = Math.hypot(dx, dz);
          if (d > 1 && (dy > 1 || d > reach)) continue;
          const t = key(tx, ty, tz);
          if (!world.blocks.has(t)) continue;
          const catchT = catchOf(t);
          if (catchT <= 0) continue;
          const same = sid !== undefined && shape.structureAt.get(t) === sid;
          let rate = -1;
          if (same && dx === 0 && dz === 0) rate = dy > 0 ? (dy === 1 ? FIRE.climb : 0) : FIRE.within * 0.3;
          else if (same && d <= 1 && dy === 0) rate = FIRE.within;
          else if (same && d <= 1) rate = FIRE.within * 0.4;
          else if (dy > 1 || blocked(c, t)) continue;
          list.push({ t, dx, dy, dz, d, catchT, rate });
        }
      }
    }
    return list;
  };

  const spread = (f: Fire, env: Env, dt: number): void => {
    if (!shape || !world) return;
    if (nearStyle !== styleVersion()) {
      nears.clear();
      nearStyle = styleVersion();
    }
    const c = f.cell;
    const list = nearOf(c);
    let wind: { dirX: number; dirZ: number; strength: number } | null = null;
    let keep = 0;
    for (let i = 0; i < list.length; i++) {
      const n = list[i]!;
      const other = fires.get(n.t);
      // Alight or burnt out: never heated again in this act.
      if (other?.burning || other?.done) continue;
      list[keep++] = n;
      let rate = n.rate;
      if (rate < 0) {
        // Downwind it reaches further and catches faster; upwind, hardly at all.
        wind ??= env.wind(keyX(c) + 0.5, keyZ(c) + 0.5);
        const d = n.d;
        const cos = d > 0 ? (n.dx * wind.dirX + n.dz * wind.dirZ) / d : 0;
        const along = Math.max(0, cos) * wind.strength;
        const limit = FIRE.reach + FIRE.windReach * along;
        if (d > limit) continue;
        const fall = d <= 1 ? 1 : Math.max(0, 1 - (d - 1) / Math.max(0.05, limit - 1 + 0.35));
        rate = FIRE.across * fall * (1 + 1.6 * along - 0.6 * Math.max(0, -cos) * wind.strength) * (n.dy === 0 ? 1 : 0.6);
        if (rate <= 0) continue;
      }
      const g = other ?? fireAt(n.t);
      g.heat += rate * f.intensity * n.catchT * dt;
    }
    list.length = keep;
  };

  const stageFor = (burnt: number): DamageStage =>
    burnt >= FIRE.outAt ? 3 : burnt >= FIRE.halfAt ? 2 : burnt >= FIRE.scorchedAt ? 1 : 0;

  const fixedStep = (env: Env): void => {
    const dt = STEP;
    tick++;
    // Land what is in the air.
    for (const [cell, at] of settling) {
      if (tick < at) continue;
      settling.delete(cell);
      const r = ruinOf(cell);
      if (ruinSettling(r)) setRuin(cell, r & ~16);
    }
    const list = [...fires.values()];
    // Heat first (from this step's fires), then burning.
    for (const f of list) if (f.burning) spread(f, env, dt);
    for (const f of list) {
      if (!f.burning) {
        if (f.done) continue;
        if (f.heat >= 1) {
          light(f.cell);
          continue;
        }
        f.heat = Math.max(0, f.heat - FIRE.cool * dt);
        if (f.heat === 0) fires.delete(f.cell);
        continue;
      }
      f.age += dt;
      const c = catchOf(f.cell);
      const stone = stoneAt(f.cell);
      const cap = stone ? FIRE.scorchedAt + 0.04 : 1;
      const target = stone ? 0.35 : f.burnt < 0.7 ? 1 : Math.max(0, (1 - f.burnt) / 0.3);
      f.intensity += (target - f.intensity) * Math.min(1, FIRE.growth * (0.4 + c) * dt * (target > f.intensity ? 1 : 2.5));
      f.intensity -= (env.rain ?? 0) * FIRE.rain * dt;
      f.burnt = Math.min(cap, f.burnt + FIRE.burn * Math.max(0, f.intensity) * (0.6 + 0.6 * c) * dt);
      const stage = stageFor(f.burnt);
      if (stage > 0 && worsen(f.cell, 'fire', stage) && stage === 3) {
        collapse(f.cell, 'fire', false);
        undermine(true, () => [0, 0]);
        timeFalls();
      }
      if (f.intensity <= 0.02 && f.age > 1) {
        f.burning = false;
        f.intensity = 0;
        f.done = true;
      }
      if (stone && f.burnt >= cap) {
        f.burning = false;
        f.intensity = 0;
        f.done = true;
      }
    }
  };

  const engine: MischiefEngine = {
    sync(next) {
      // The flames' neighbours and how readily blocks catch hold while only damage changes (the same
      // kinds and structures: src/resolve/ruins.ts); anything else, and they are worked out again.
      if (!shape || next.kinds !== shape.kinds || next.structureAt !== shape.structureAt || next.world.edges !== shape.world.edges) {
        catches.clear();
        nears.clear();
      }
      shape = next;
      world = next.world;
      // Pending values the world now holds are done; blocks that are gone take their fires along.
      for (const [cell, v] of pending) if ((world.blocks.get(cell)?.ruin ?? 0) === v || !world.blocks.has(cell)) {
        pending.delete(cell);
        stood.delete(cell);
      }
      for (const cell of fires.keys()) if (!world.blocks.has(cell)) fires.delete(cell);
    },
    ignite(cell) {
      return light(cell);
    },
    canLight(cell) {
      if (!world?.blocks.has(cell) || catchOf(cell) <= 0) return false;
      const f = fires.get(cell);
      if (f && (f.burning || f.done)) return false;
      const ruin = ruinOf(cell);
      return !(ruinStage(ruin) === 3 && ruinCause(ruin) === 'fire');
    },
    blast(point, power = 1, opts = {}) {
      const ev: BlastEvent = { point: [point[0], point[1], point[2]], power, water: false, hit: [], lit: [] };
      if (!world || !shape) return ev;
      const px = Math.floor(point[0]), pz = Math.floor(point[2]);
      const groundH = inColumnBounds(px, pz) ? shape.terrain.height[columnIndex(px, pz)]! : 0;
      const atCell = key(px, Math.max(0, Math.floor(point[1] / CELL_H)), pz);
      ev.water = groundH === 0 && !world.blocks.has(atCell) && !world.blocks.has(key(px, 0, pz));
      const shake = BLAST.shake * power;
      const r = Math.ceil(shake) + 1;
      const cells: { cell: CellKey; d: number }[] = [];
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const x = px + dx, z = pz + dz;
        if (!inColumnBounds(x, z)) continue;
        for (let y = 0; y < SIZE_Y; y++) {
          const c = key(x, y, z);
          if (!world.blocks.has(c)) continue;
          const d = Math.hypot(x + 0.5 - point[0], (y + 0.5) * CELL_H - point[1], z + 0.5 - point[2]);
          if (d <= shake) cells.push({ cell: c, d });
        }
      }
      cells.sort((a, b) => a.cell - b.cell);
      if (ev.water) {
        // A spout: everything near gets soaked (fires out); what stands in the water beside it (a pier, a
        // boathouse on piles) takes the blast all the same, at a little less.
        for (const { cell } of cells) engine.douse(cell, 1);
      }
      for (const { cell, d } of cells) {
        const k = stoneAt(cell) ? BLAST.stone : 1;
        const w = ev.water ? 0.8 : 1;
        if (ev.water && !afloatAt(cell)) continue;
        const stage: DamageStage = d <= BLAST.rubble * power * k * w ? 3 : d <= BLAST.wreck * power * k * w ? 2 : 1;
        // Something on stilts that goes over always falls in the open (it is one piece, drawn going over).
        const fly = stage >= 2 && (d <= (opts.fly ?? Infinity) || afloatAt(cell));
        const ox = keyX(cell) + 0.5 - point[0], oz = keyZ(cell) + 0.5 - point[2];
        const fall = fallFrom(cell, ox, oz) || (stage === 3 ? leanFrom(cell, ox, oz, false) : 0);
        if (worsen(cell, 'blast', stage, fly, fall)) {
          ev.hit.push({ cell, stage });
          if (stage === 3) collapse(cell, 'blast', fly, fall);
        }
        // A blast puts out what it flattens.
        const f = fires.get(cell);
        if (f && stage === 3) {
          f.burning = false;
          f.done = true;
          f.intensity = 0;
        }
      }
      for (const { cell, d } of cells) {
        if (opts.rim && (d < BLAST.rubble * power || d > BLAST.wreck * power * 1.15)) continue;
        if (!opts.rim && d > BLAST.ignite * power) continue;
        if (catchOf(cell) < 0.5 || ruinStage(ruinOf(cell)) >= 3) continue;
        if (rand(seed, 'blast-fire', cell, tick) < BLAST.igniteChance && light(cell)) ev.lit.push(cell);
      }
      const [bx, , bz] = point;
      undermine(true, (c) => [keyX(c) + 0.5 - bx, keyZ(c) + 0.5 - bz]);
      timeFalls();
      return ev;
    },
    blastPlan(point, power = 1, opts = {}) {
      const out: { water: boolean; hits: Hit[] } = { water: false, hits: [] };
      if (!world || !shape) return out;
      const px = Math.floor(point[0]), pz = Math.floor(point[2]);
      const groundH = inColumnBounds(px, pz) ? shape.terrain.height[columnIndex(px, pz)]! : 0;
      const atCell = key(px, Math.max(0, Math.floor(point[1] / CELL_H)), pz);
      out.water = groundH === 0 && !world.blocks.has(atCell) && !world.blocks.has(key(px, 0, pz));
      if (out.water && !opts.wet) return out;
      const shake = Math.min(opts.reach ?? Infinity, BLAST.shake * power);
      const r = Math.ceil(shake) + 1;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const x = px + dx, z = pz + dz;
        if (!inColumnBounds(x, z)) continue;
        for (let y = 0; y < SIZE_Y; y++) {
          const ox = x + 0.5 - point[0], oz = z + 0.5 - point[2];
          const d = Math.hypot(ox, (y + 0.5) * CELL_H - point[1], oz);
          if (d > shake) continue;
          const cell = key(x, y, z);
          if (!world.blocks.has(cell)) continue;
          const k = stoneAt(cell) ? BLAST.stone : 1;
          const stage: DamageStage = d <= BLAST.rubble * power * k ? 3 : d <= BLAST.wreck * power * k ? 2 : 1;
          const fall = fallFrom(cell, ox, oz) || (stage === 3 ? leanFrom(cell, ox, oz, true) : 0);
          const inRim = opts.rim ? d >= BLAST.rubble * power && d <= BLAST.wreck * power * 1.15 : d <= BLAST.ignite * power;
          const light = inRim && catchOf(cell) >= 0.5 && stage < 3 && rand(seed, 'blast-fire', cell, tick) < BLAST.igniteChance;
          out.hits.push({ cell, d, stage, fly: stage >= 2 && (d <= (opts.fly ?? Infinity) || afloatAt(cell)), fall, light, out: [ox, oz] });
        }
      }
      out.hits.sort((a, b) => a.d - b.d || a.cell - b.cell);
      return out;
    },
    hit(h) {
      if (!world?.blocks.has(h.cell)) return false;
      const done = worsen(h.cell, 'blast', h.stage, h.fly, h.fall);
      if (done && h.stage === 3) collapse(h.cell, 'blast', h.fly, h.fall);
      undermine(h.fly, () => h.out ?? [0, 0]);
      timeFalls();
      const f = fires.get(h.cell);
      if (f && h.stage === 3) {
        f.burning = false;
        f.done = true;
        f.intensity = 0;
      }
      if (h.light) light(h.cell);
      return done;
    },
    applyDamage(cell, cause, amount = 1) {
      if (!world?.blocks.has(cell)) return false;
      const now = ruinOf(cell);
      const cur = ruinMending(now) ? 0 : ruinStage(now);
      const cap = cause === 'fire' && stoneAt(cell) ? 1 : 3;
      const stage = Math.min(cap, cur + amount) as DamageStage;
      const done = worsen(cell, cause, stage, cause === 'blast' && stage >= 2);
      if (done && stage === 3) collapse(cell, cause, cause === 'blast');
      undermine(true, () => [0, 0]);
      timeFalls();
      return done;
    },
    repair(cell, amount = 1) {
      if (!world?.blocks.has(cell)) return false;
      const f = fires.get(cell);
      if (f?.burning) {
        f.burning = false;
        f.done = true;
        f.intensity = 0;
      }
      const now = ruinOf(cell);
      if (!now) return false;
      settling.delete(cell);
      if (amount === 'all') {
        setRuin(cell, 0);
        return true;
      }
      // Mending goes in MEND_STEPS steps (the first puts the scaffolding up); the step after the last makes it sound.
      const d = unpackRuin(now);
      const progress = d.mending ? d.progress + amount : amount - 1;
      if (progress >= MEND_STEPS) {
        setRuin(cell, 0);
        return true;
      }
      setRuin(cell, packRuin({ ...d, stage: d.stage, mending: true, settling: false, progress }));
      return true;
    },
    stand(cell, ruin) {
      if (!world?.blocks.has(cell) || ruinOf(cell) === ruin) return false;
      fires.delete(cell);
      settling.delete(cell);
      setRuin(cell, ruin);
      stood.add(cell);
      return true;
    },
    claim(cells) {
      for (const c of cells) claimed.add(c);
    },
    lift(cells) {
      let any = false;
      for (const c of cells) {
        claimed.delete(c);
        if (!world?.blocks.has(c)) continue;
        fires.delete(c);
        settling.delete(c);
        setRuin(c, LIFTED);
        downs.push(c);
        any = true;
      }
      undermine(true, () => [0, 0]);
      timeFalls();
      return any;
    },
    douse(cell, amount) {
      const f = fires.get(cell);
      if (!f) return;
      if (f.burning) {
        f.intensity -= amount;
        if (f.intensity <= 0.02) {
          f.burning = false;
          f.intensity = 0;
          f.done = true;
        }
      } else f.heat = Math.max(0, f.heat - amount);
    },
    get undermining() {
      return later.length > 0;
    },
    step(dt, env) {
      if (later.length > 0) {
        for (let left = MANY * 4; left > 0 && later.length > 0; ) {
          const l = later.shift()!, had = asked.size, waits = later.length;
          left -= Math.min(l.cells.length, MANY);
          downs.push(...l.cells);
          undermine(l.fly, l.out, true);
          left -= asked.size - had;
          if (later.length > waits) break;
        }
        timeFalls();
      }
      acc += dt;
      while (acc >= STEP - 1e-9) {
        acc -= STEP;
        fixedStep(env);
      }
    },
    takeEdits() {
      if (!world) return [];
      const out: Edit[] = [];
      for (const cell of [...pending.keys()].sort((a, b) => a - b)) {
        const v = pending.get(cell)!;
        const b = world.blocks.get(cell);
        if (!b || (b.ruin ?? 0) === v) continue;
        out.push(v === 0 && !stood.has(cell) ? { type: 'repair', cell } : { type: 'setRuin', cell, ruin: v });
      }
      return out;
    },
    takeFallen() {
      if (fallen.size === 0) return [];
      const out = [...fallen];
      fallen.clear();
      return out;
    },
    get flying() {
      return settling.size > 0;
    },
    get busy() {
      if (settling.size > 0) return true;
      for (const f of fires.values()) if (f.burning) return true;
      return false;
    },
    burning() {
      const out: Burning[] = [];
      for (const f of fires.values()) {
        if (!f.burning) continue;
        out.push({ cell: f.cell, structure: shape?.structureAt.get(f.cell), intensity: f.intensity, burnt: f.burnt });
      }
      return out;
    },
    sinceHit(cell) {
      const at = hitAt.get(cell);
      const f = fires.get(cell);
      if (f?.burning) return 0;
      return at === undefined ? Infinity : (tick - at) * STEP;
    },
    cancel() {
      hitAt.clear();
      fires.clear();
      nears.clear();
      pending.clear();
      settling.clear();
      dropped.clear();
      downs = [];
      claimed.clear();
      stood.clear();
      later.length = 0;
      fallen.clear();
      acc = 0;
    },
    get tick() {
      return tick;
    },
  };
  return engine;
}
