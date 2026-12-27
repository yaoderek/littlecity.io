// The built wonders come down (Fighting 38). Owner: World.
//
// A blast among a wonder's blocks breaks them as it does any building's (the missile's nuke). Here what those held up
// (./loose.ts) is broken into lumps (./stones.ts), drawn in its place while the town takes the blocks out, and falls as the
// great lighthouses do (../../lighthouses/fall). When its time has come and the rest of the wonder stands again
// (../mending) it goes back up, lump by lump, and is the wonder's blocks once more.

import { below, CELL_H, DIR4, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { noseOf } from '@/life/lights/sea/missile/flight';
import { missileOn, insideGiant, spared } from '@/life/lights/sea/missile/pilot';
import { giantOn, posedParts, type GiantBody } from '@/life/lights/fighting/wonder-fights/colossus/felled';
import { PLACE } from '@/life/lights/fighting/wonder-fights/colossus/place';
import { mischiefOf } from '@/life/mischief/director';
import { dropReady } from '@/gen/damage/damage';
import { workTill } from '@/render/frame-work';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { SLOTS, slotBox } from '@/world/big/chart';
import { ruinStage } from '@/world/damage';
import { insideTerrain } from '@/world/world';
import { Falling } from '../../lighthouses/fall/falling';
import { takeBursts, tellDown, type Burst } from '../../lighthouses/fall/falls';
import { crushOn, landFrom } from '../../lighthouses/fall/land';
import monuments, { type Monuments } from '../mending/monuments.rules';
import { looseAfter, type Loose } from './loose';
import { drawingOf, lumpsOf, type Mass } from './stones';
import { treeOn } from '../world-tree/body';

/** Seconds from the blocks' going to the fall, and the longest it waits for them to go. */
const WAIT = { crack: 0.12, most: 3 } as const;
/** A mass smaller than this (cells) is no sight of its own: the view does not follow it. */
const SIGHT = 60;
/** How near a blast must be to the Colossus's bones to fell it; its joints as it goes over (world heights: shins, thighs, trunk, head and arms); how far its stones burst. */
const GIANT = {
  near: 6.5,
  stages: [[0, 15, 8], [15, 27, 7], [27, 40, 5], [40, 54, 4]].map(([y0, y1, r], i) => ({ name: `${i}`, y0: y0!, y1: y1!, rings: 0, round: 0, r: r!, wall: 1 })),
  burst: 5.5,
} as const;
/** The lowest it breaks at: over its feet (as ../../lighthouses/fall has it for a foot). */
const ANKLE = 15 * 0.45;

interface Coming {
  id: string;
  fall: Falling;
  loose: Loose[];
  masses: Mass[];
  cells: CellKey[];
  /** What the blast broke, of the world's own. */
  broke: CellKey[];
  dir: readonly [number, number];
  foot: { x: number; y: number; z: number; yaw: number };
  tall: number;
  top: number;
  /** cut: its lumps are made; out: the town takes its blocks out; down; back: it stands, and the town puts its blocks back. */
  phase: 'cut' | 'out' | 'down' | 'back';
  t: number;
  age: number;
  /** Seconds the town has been without its blocks. */
  gone: number;
  /** The Colossus itself, and the blow it was felled by. */
  giant: { body: GiantBody; blow: Parameters<Falling['blow']>[0] } | null;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  coming: Coming[];
  n: number;
  /** The wonder being flown at: its buildings still to be drawn for the fall. */
  aimed: { id: string; left: StructureId[]; now: ReturnType<typeof drawingOf> | null } | null;
  /** (Platform 38) Blasts of the frame before, and the town they struck: the blast's own frame has enough to do. */
  struck: { b: Burst; shape: ShapePlan }[];
}

/** While a missile flies at a wonder, its buildings' drawings are made ready, a few ms a frame. */
function makeReady(st: State): void {
  const o = missileOn(st.stage), shape = st.shape!;
  if (!o || (o.phase !== 'breath' && o.phase !== 'flight')) return void (st.aimed = null);
  const [nx, , nz] = noseOf({ heading: o.f.heading, pitch: 0 });
  let best: (typeof SLOTS)[number] | null = null, near = 220;
  for (const s of SLOTS) {
    const dx = s.x - o.f.x, dz = s.z - o.f.z, along = dx * nx + dz * nz;
    if (along > -s.across / 2 && along < near && Math.abs(dx * nz - dz * nx) < s.across / 2) [best, near] = [s, along];
  }
  if (!best) return;
  if (st.aimed?.id !== best.id) {
    const [x0, z0, x1, z1] = slotBox(best), ids = new Set<StructureId>();
    for (const c of shape.world.blocks.keys()) if (keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1) {
      const id = shape.structureAt.get(c);
      if (id !== undefined) ids.add(id);
    }
    // (From the top down: what is high falls.)
    st.aimed = { id: best.id, left: [...ids].sort((a, b) => keyY(shape.structures.get(a)!.cells[0]!) - keyY(shape.structures.get(b)!.cells[0]!)), now: null };
    return;
  }
  const a = st.aimed;
  for (const till = workTill('fall', 3, 3); (a.now || a.left.length) && performance.now() < till; ) if ((a.now ??= drawingOf(shape, a.left.pop()!)).next().done) a.now = null;
}

function begin(st: State, b: Burst, shape: ShapePlan, own: Monuments): void {
  const slot = SLOTS.find((s) => {
    const [x0, z0, x1, z1] = slotBox(s);
    return b.x >= x0 - 8 && b.x < x1 + 8 && b.z >= z0 - 8 && b.z < z1 + 8;
  });
  if (!slot) return;
  const gone = new Set<CellKey>();
  for (const h of b.hit) {
    if (h.stage < 3) continue;
    const id = shape.structureAt.get(h.cell);
    // (What stood on it in the same building goes with it, as the engine has it.)
    for (const c of id === undefined ? [h.cell] : shape.structures.get(id)!.cells) if (c === h.cell || (keyX(c) === keyX(h.cell) && keyZ(c) === keyZ(h.cell) && keyY(c) > keyY(h.cell))) gone.add(c);
  }
  const giant = slot.id === 'colossus' ? struckGiant(st, b) : null, bones = giant ? [...insideGiant()].filter((c) => (keyY(c) + 0.5) * CELL_H > Math.max(ANKLE, b.y)) : [];
  for (const c of bones) gone.add(c);
  if (!gone.size) return;
  const asked = new Map<StructureId, boolean>();
  const hers = (id: StructureId): boolean => {
    let h = asked.get(id);
    if (h === undefined) asked.set(id, (h = isHers(id)));
    return h;
  };
  const isHers = (id: StructureId): boolean => shape.structures.get(id)!.cells.some((c) => (!giant && spared(c)) || !own.worlds(shape.world.blocks.get(c)!.seq));
  const broken = [...gone].filter((c) => !spared(c) && own.worlds(shape.world.blocks.get(c)?.seq ?? -1));
  const loose = looseAfter(shape, slotBox(slot), gone, b, b.dir, hers, new Set(b.hit.filter((h) => !gone.has(h.cell)).map((h) => h.cell)));
  if (!loose.length && !giant) return;
  if (giant) return void fellGiant(st, slot.id, giant, b, loose, bones, broken, own);
  const cells = loose.flatMap((l) => l.cells), top = Math.max(...cells.map((c) => keyY(c) + 1)) * CELL_H;
  const main = loose[0]!, mid = main.neck ?? { x: b.x, z: b.z }, ground = shape.terrain.height[Math.floor(mid.x) + Math.floor(mid.z) * shape.terrain.height.length ** 0.5] ?? 0;
  const foot = { x: mid.x, y: ground * CELL_H, z: mid.z, yaw: 0 }, tree = slot.id === 'world-tree' ? treeOn(st.stage) : null;
  // (The World Tree falls as it is drawn: its bones are not to be seen.)
  const masses = loose.map((l): Mass => {
    const own = new Set(l.cells);
    return tree ? { stones: [], ids: l.ids.filter((id) => !tree.isBone(shape.structures.get(id)!.cells[0]!)), cells: own, drawn: tree.falls(own), grow: 1.55 } : { stones: [], ids: l.ids, cells: own };
  });
  tree?.lose([...cells, ...gone]);
  const r = main.neck?.r ?? 4, low = main.neck?.y ?? 0, tall = top - foot.y;
  // (Its joints: a mass breaks every so many units of its height as it goes over.)
  const step = 12, stages = Array.from({ length: Math.max(1, Math.ceil(tall / step)) }, (_, i) => ({ name: `${i}`, y0: i * step, y1: (i + 1) * step, rings: 0, round: 0, r: Math.max(5, r), wall: 1 }));
  own.hold(cells, true);
  mischiefOf(st.stage).claim(cells);
  const fall = new Falling(st.stage, lumpsOf(shape, masses, [foot.x, foot.y, foot.z], st.n), { stages, scale: 1 }, foot, landFrom(shape, foot), st.n, (x, z, q) => st.shape && crushOn(st.stage, st.shape, x, z, q));
  st.coming.push({ id: `wonder:${slot.id}:${st.n++}`, fall, loose, masses, cells, broke: broken, dir: b.dir, foot, tall, top: low, phase: 'cut', t: 0, age: 0, gone: 0, giant: null });
}

type Fell = NonNullable<Coming['giant']>;
/** The blast is on the Colossus: it is to come down (null: it is not, or it is down and breaks again, or has a fight to give and is only hurt). */
function struckGiant(st: State, b: Burst): Fell | null {
  const body = giantOn(st.stage), blow = { x: b.x, y: b.y, z: b.z, dir: b.dir, reach: GIANT.burst };
  if (!body) return null;
  const down = st.coming.find((c) => c.giant);
  if (down) {
    if (down.phase === 'down') down.fall.blow(blow);
    return null;
  }
  let near = Infinity;
  for (const c of insideGiant()) near = Math.min(near, Math.hypot(keyX(c) + 0.5 - b.x, (keyY(c) + 0.5) * CELL_H - b.y, keyZ(c) + 0.5 - b.z));
  if (near > GIANT.near || body.down !== 'no') return null;
  if (body.free) return { body, blow };
  body.hurt.push({ x: b.x, y: b.y, z: b.z, dir: b.dir });
  return null;
}
/** The Colossus comes down as a tower does, its lighthouse in its hand with it; what else the blast cut loose just falls. */
function fellGiant(st: State, id: string, giant: Fell, b: Burst, loose: Loose[], bones: CellKey[], broke: CellKey[], own: Monuments): void {
  const shape = st.shape!, foot = { x: PLACE.middle.x, y: 0, z: PLACE.middle.z, yaw: 0 }, cells = [...loose.flatMap((l) => l.cells), ...bones];
  const masses = [{ stones: [], ids: [], cells: new Set<CellKey>(), drawn: posedParts(giant.body) }, ...loose.map((l): Mass => ({ stones: [], ids: l.ids, cells: new Set(l.cells) }))];
  own.hold(cells, true);
  mischiefOf(st.stage).claim(cells);
  giant.body.down = 'still';
  const fall = new Falling(st.stage, lumpsOf(shape, masses, [foot.x, foot.y, foot.z], st.n), { stages: GIANT.stages, scale: 1 }, foot, landFrom(shape, foot), st.n, (x, z, q) => st.shape && crushOn(st.stage, st.shape, x, z, q));
  st.coming.push({ id: `wonder:${id}:${st.n++}`, fall, loose, masses, cells, broke, dir: b.dir, foot, tall: GIANT.stages[3]!.y1, top: Math.max(ANKLE, b.y), phase: 'cut', t: 0, age: 0, gone: 0, giant });
}

/** The town as it stands now has these blocks (as `up`), and shows it. */
const shown = (shape: ShapePlan, cells: readonly CellKey[], up: boolean, was: (c: CellKey) => number): boolean => cells.every((c) => {
  const b = shape.world.blocks.get(c);
  return !b || (up ? ruinStage(b.ruin) <= ruinStage(was(c)) : ruinStage(b.ruin) === 3);
});

/** The stubs of broken blocks that would be left in the air: nothing that stays stands under or beside them. */
function hanging(shape: ShapePlan, c: Coming): CellKey[] {
  const go = new Set([...c.cells, ...c.broke]);
  const stays = (q: CellKey): boolean => insideTerrain(shape.terrain, q) || (!go.has(q) && shape.world.blocks.has(q) && ruinStage(shape.world.blocks.get(q)!.ruin) < 3);
  return c.broke.filter((q) => {
    const u = below(q);
    return u !== NO_CELL && !stays(u) && DIR4.every(([dx, dz]) => !inColumnBounds(keyX(q) + dx, keyZ(q) + dz) || !stays(key(keyX(q) + dx, keyY(q), keyZ(q) + dz)));
  });
}

function step(st: State, c: Coming, own: Monuments, dt: number): boolean {
  c.t += dt;
  c.age += dt;
  const tree = c.id.startsWith('wonder:world-tree') ? treeOn(st.stage) : null;
  const d = mischiefOf(st.stage), f = c.fall, flying = missileOn(st.stage);
  if (c.phase === 'cut') {
    f.step(dt, false);
    if (f.cutUp && (!tree || tree.cut)) {
      f.show();
      tree?.commit();
      if (c.giant) c.giant.body.down = 'gone';
      d.liftOut([...c.cells, ...hanging(st.shape!, c)]);
      [c.phase, c.t] = ['out', 0];
    }
  } else if (c.phase === 'out') {
    f.step(dt, false);
    if (shown(st.shape!, c.cells, false, () => 0)) c.gone += dt;
    if (c.gone > WAIT.crack || c.t >= WAIT.most) {
      if (c.giant) f.blow(c.giant.blow);
      c.loose.forEach((l, k) => {
        // (The giant's own mass is the first; what it holds up goes with it.)
        const i = c.giant ? k + 1 : k;
        if (c.giant && l.cells.some((q) => keyY(q) * CELL_H > c.giant!.blow.y)) return;
        const n = c.giant ? null : l.neck, at = n ? n.y - c.foot.y : Math.min(...l.cells.map(keyY)) * CELL_H - c.foot.y;
        const x = l.cells.reduce((a, q) => a + keyX(q) + 0.5, 0) / l.cells.length, z = l.cells.reduce((a, q) => a + keyZ(q) + 0.5, 0) / l.cells.length;
        f.topple({ stones: c.masses[i]!.stones, at, mid: n ? [n.x - c.foot.x, n.z - c.foot.z] : [x - c.foot.x, z - c.foot.z], r: n?.r ?? 0, drop: !n }, c.dir);
      });
      tree?.give(c.broke);
      [c.phase, c.t] = ['down', 0];
    }
  } else if (c.phase === 'down') {
    // (Up with the rest of its wonder: all that is under it stands.)
    if (f.step(dt, !flying && own.due(c.cells[0]!))) {
      d.mendSoon([]);
      tree?.give(c.cells);
      [c.phase, c.t] = ['back', 0];
    }
  } else {
    f.step(0, false);
    if (shown(st.shape!, c.cells, true, (q) => own.was(q) ?? 0) && (!tree || tree.settled)) {
      if (c.t > 0.5) {
        own.hold(c.cells, false);
        f.release();
        if (c.giant) c.giant.body.down = 'no';
        tellDown(st.stage, c.id, null);
        return false;
      }
    } else {
      c.t = 0;
      if (!d.blowing) d.mendSoon(c.cells.map((q) => [q, own.was(q) ?? 0] as const));
    }
  }
  if (c.cells.length >= SIGHT && c.phase !== 'back') {
    const going = c.phase === 'cut' || c.phase === 'out';
    tellDown(st.stage, c.id, { id: c.id, foot: c.foot, tall: c.tall, broke: c.top, dir: c.dir, since: going ? c.age : f.since, middle: going ? [c.foot.x, c.foot.y + c.tall * 0.6, c.foot.z] : f.middle, shake: f.shake });
  }
  return true;
}

export default defineSystem<State>({
  id: 'lights.wonders.falling',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, shape: null, coming: [], n: 1, aimed: null, struck: [] }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as unknown as Empire | null, own = e && contentOf(e, monuments);
    if (!own || !st.shape) return;
    makeReady(st);
    for (const { b, shape } of st.struck.splice(0)) begin(st, b, shape, own);
    for (const b of takeBursts(st.stage)) st.struck.push({ b, shape: st.shape });
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.falling !== st) lc.falling = st;
    const falling = st.coming.length;
    st.coming = st.coming.filter((c) => step(st, c, own, dt));
    // (All up again: the drawings made ready are let go.)
    if (falling && !st.coming.length) dropReady();
  },
  dispose(st) {
    for (const c of st.coming) {
      c.fall.release();
      if (c.giant) c.giant.body.down = 'no';
      tellDown(st.stage, c.id, null);
    }
    st.coming = [];
  },
});
