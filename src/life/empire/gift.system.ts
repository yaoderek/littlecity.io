// The landing and the gift ship (design 6.4).
//
//   the landing  an empire begins with the settlers' cog lying at the pier (or off the beach), its
//                crates on deck. Once the Flag is planted (the region is settled) the crew carry the
//                crates ashore to the flag, and each opens with a puff into a picture of what it held,
//                which flies up to the tray: the starting pieces (giftLanded(0)). Then the cog sails.
//   a rank       reached (the `rank` event, or a gift still due when the town opens): a festival on
//                the square (bunting goes up, the town gathers there and cheers, hats in the air),
//                and a cog comes in from the edge of the map. Alongside a pier its crew hand the
//                crates down onto it; anchored off a beach a rowing boat brings them in one at a time.
//                Two sailors carry them up to the square, where they open the same way, then
//                giftLanded(rank); the crew go back aboard and the cog sails out over the edge.
//
// Nothing pops in or out: the cog sails in and out, the sailors step off and back aboard, the crates
// are carried, and a crate folds away under its puff as its picture rises out of it.
//
// Caps: one gift ship at a time (a second rank waits for the first). Two sailors, three at most on a
// desktop with many crates; at the rough levels no hats, no confetti and one sailor.

import { CELL_H, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { EmpireStage, Rank, StockId } from '@/empire/api';
import { RANKS } from '@/empire/tuning';
import { empireOf } from '@/empire/stage';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { cardMesh, crateMesh, lidMesh, stockPicture, type CardPicture } from '@/parts/empire/art';
import { hatMesh } from '@/parts/people/beach';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { EMPIRE_LOOK as E } from '@/style/empire';
import { PERSON } from '@/style/people';
import { SHIPS } from '@/style/ships';
import { swellAt, type Swell } from '../boats/afloat';
import { fxOf } from '../fx/fx';
import { angleDelta, arc, clamp01, easeInOut, easeOut, pop } from '../motion/ease';
import { fly, place } from '../motion/pose';
import { onTwos } from '../motion/twos';
import type { Person } from '../people/crowd';
import { createRouter } from '../people/route';
import { trackOf } from '../people/track';
import { raidsOf } from '../raid/raids';
import { ShipBody } from '../ships/body';
import { GIFT_LOOK } from '@/parts/actors/ships/paint';
import { Fest } from './festival';
import { phoneSized } from '../quality';
import type { Chain } from '../town/board';
import { flightsOf } from './flights';
import { findBerth, Line, townMiddle, type Berth, type P2 } from './harbour';
import { Porter, type Pt } from './porter';
import { capFor, facingCamera, rough, zoomScale } from './view';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const PUFF = { actor: 'puff', variant: 'dust' } as const;
const POP = { actor: 'puff', variant: 'pop' } as const;
/** A crate's size wherever it is: on deck, in the boat, carried, set down. */
const CRATE_K = 1;
const CARD_M = new Array<number>(16).fill(0);

/** What a rank's gift ship brings, as the pictures its crates open into (the ledger's rank table). */
export function giftPictures(rank: Rank): CardPicture[] {
  const gift = RANKS[rank]?.gift ?? {};
  const out = (Object.keys(gift) as StockId[]).filter((s) => (gift[s] ?? 0) > 0).map((s) => stockPicture(s));
  return out.length ? out : ['star'];
}

type Where = 'deck' | 'boat' | 'air' | 'shore' | 'carried' | 'set' | 'opening' | 'open';

interface Crate {
  pic: CardPicture;
  where: Where;
  h: InstanceHandle | null;
  lid: InstanceHandle | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** In the air: from, to, seconds in. */
  from: Pt;
  to: Pt;
  t: number;
  /** Its spot at the square. */
  spot: number;
  /** Opening: seconds since it began. */
  open: number;
}

interface Boat {
  h: InstanceHandle;
  x: number;
  z: number;
  yaw: number;
  leg: 'side' | 'in' | 'beach' | 'out' | 'aboard';
  t: number;
  load: Crate | null;
  /** The sailors have stepped off. */
  landed: boolean;
}

interface Festival {
  /** The bunting, confetti and hats (festival.ts). */
  fest: Fest;
  watchers: Person[];
  next: number;
  ended: boolean;
  /** Seconds since it began; the next handful of confetti. */
  age: number;
  confetti: number;
  mid: Pt;
}

interface Gift {
  rank: Rank;
  phase: 'wait' | 'sail' | 'swing' | 'unload' | 'open' | 'leave' | 'gone';
  t: number;
  berth: Berth;
  line: Line;
  s: number;
  x: number;
  z: number;
  yaw: number;
  body: ShipBody;
  m: number[];
  swell: Swell;
  drawn: number;
  crates: Crate[];
  porters: Porter[];
  /** Each sailor's job: going for a crate, carrying one, back, done. */
  jobs: ({ crate: Crate | null; leg: 'wait' | 'fetch' | 'carry' | 'back' | 'aboard' | 'gone' })[];
  boat: Boat | null;
  /** Where crates are set down at the square, and the walk there from the shore. */
  spots: Pt[];
  path: Pt[];
  /** Crates waiting on the shore (being handed down: one at a time). */
  handT: number;
  festival: Festival | null;
  nextOpen: number;
  landed: boolean;
  seed: number;
}

interface State {
  stage: LifeStage;
  empire: EmpireStage | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  gift: Gift | null;
  /** Ranks whose ship is still to come. */
  queue: Rank[];
  chain: Chain;
}

/** The gift's own (unlisted) chain: it holds the festival's crowd while they cheer. */
function giftChain(): Chain {
  return { id: 'empire-gift', sync() {}, offer: () => null, keeps: () => true };
}

/** Where the crates go: the biggest plaza's middle, else the flag, else the town's middle (a walkable cell near it). */
export function squareOf(shape: ShapePlan, dressing: DressingPlan | null): CellKey | null {
  const nav = dressing?.nav;
  if (!nav || nav.nodes.length === 0) return null;
  let best: { cells: readonly CellKey[] } | null = null;
  for (const s of shape.structures.values()) if (s.kind === 'plaza' && (!best || s.cells.length > best.cells.length)) best = s;
  let target: P2;
  if (best) {
    let x = 0, z = 0;
    for (const c of best.cells) {
      x += keyX(c) + 0.5;
      z += keyZ(c) + 0.5;
    }
    target = { x: x / best.cells.length, z: z / best.cells.length };
  } else {
    const flag = [...shape.kinds].find(([, k]) => (k as string) === 'flag');
    target = flag ? { x: keyX(flag[0]) + 0.5, z: keyZ(flag[0]) + 0.5 } : townMiddle(shape);
  }
  let cell: CellKey | null = null, bd = Infinity;
  for (const n of nav.nodes) {
    const c = n.cell;
    if (shape.kinds.has(c)) continue;
    const d = Math.hypot(keyX(c) + 0.5 - target.x, keyZ(c) + 0.5 - target.z);
    if (d < bd) {
      bd = d;
      cell = c;
    }
  }
  return cell;
}

/** The walk from the shore to the square (along the town's ways when there is one, else straight). */
export function walkBetween(dressing: DressingPlan | null, from: CellKey, to: CellKey, a: Pt, b: Pt): Pt[] {
  const nav = dressing?.nav;
  const na = nav?.nodeAt.get(from), nb = nav?.nodeAt.get(to);
  if (nav && na !== undefined && nb !== undefined && na !== nb) {
    const route = createRouter(nav).find(na, nb);
    const track = route ? trackOf(nav, [route], false) : null;
    if (track) {
      const out: Pt[] = [];
      for (let i = 0; i < track.x.length; i += 6) out.push({ x: track.x[i]!, y: track.y[i]!, z: track.z[i]! });
      out.push({ x: track.x[track.x.length - 1]!, y: track.y[track.y.length - 1]!, z: track.z[track.z.length - 1]! });
      return [a, ...out, b];
    }
  }
  return [a, b];
}

/** Spots for `n` crates round a cell: a row across it, then a second row. */
function cratePlaces(shape: ShapePlan, cell: CellKey, n: number): Pt[] {
  const y = keyY(cell) * CELL_H + (shape.floorAt.has(cell) ? 0.02 : 0);
  const cx = keyX(cell) + 0.5, cz = keyZ(cell) + 0.5;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 4), k = i % 4;
    out.push({ x: cx - 0.7 + k * 0.47, y, z: cz - 0.25 + row * 0.5 });
  }
  return out;
}

function startGift(st: State, e: EmpireStage, rank: Rank): Gift | null {
  const shape = st.shape;
  if (!shape) return null;
  const nav = st.dressing?.nav;
  const sq0 = squareOf(shape, st.dressing);
  const home = nav && sq0 !== null ? nav.nodeAt.get(sq0) : undefined;
  // A shore whose way joins the square's (else any shore: the crew walk straight up).
  const reach = (cell: number): boolean => {
    const n = nav?.nodeAt.get(cell);
    return home === undefined || (n !== undefined && nav!.part[n] === nav!.part[home]);
  };
  const berth = findBerth(shape, undefined, reach) ?? findBerth(shape);
  if (!berth) return null;
  const seed = hash(shape.world.seed, 'gift', rank, e.state.rank);
  const pics = giftPictures(rank).slice(0, E.crates);
  const line = new Line(berth.way);
  const atBerth = rank === 0;
  const p0 = atBerth ? { x: berth.ship.x, z: berth.ship.z, yaw: berth.ship.yaw } : line.at(0);
  // In the gift livery (gold-and-white striped sails) with a long pennant: a ship bringing presents.
  const body = new ShipBody(st.stage, 'cog', GIFT_LOOK, place(p0.x, SEA_Y, p0.z, p0.yaw), atBerth ? 0 : 1, { pennant: 2.6 });
  const crates: Crate[] = pics.map((pic, i) => ({ pic, where: 'deck', h: st.stage.spawnMesh(crateMesh(), HIDDEN), lid: st.stage.spawnMesh(lidMesh(), HIDDEN), x: 0, y: 0, z: 0, yaw: rand(seed, 'crate', i) * 0.6, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0 }, t: 0, spot: i, open: 0 }));
  const sq = squareOf(shape, st.dressing) ?? berth.shoreCell;
  const spots = cratePlaces(shape, sq, crates.length);
  const middle = spots.reduce((a, p) => ({ x: a.x + p.x / spots.length, y: p.y, z: a.z + p.z / spots.length }), { x: 0, y: 0, z: 0 });
  const path = walkBetween(st.dressing, berth.shoreCell, sq, berth.shore, middle);
  const nPorters = rough() ? 1 : crates.length > 4 && capFor(3, 2, 1) > 2 ? 3 : 2;
  const porters = Array.from({ length: nPorters }, (_, i) => new Porter(st.stage, seed, i));
  const g: Gift = {
    rank,
    phase: atBerth ? 'wait' : 'sail',
    t: 0,
    berth,
    line,
    s: atBerth ? line.length : 0,
    x: p0.x,
    z: p0.z,
    yaw: p0.yaw,
    body,
    m: new Array<number>(16).fill(0),
    swell: { heave: 0, roll: 0, pitch: 0 },
    drawn: NaN,
    crates,
    porters,
    jobs: porters.map(() => ({ crate: null, leg: 'wait' as const })),
    boat: null,
    spots,
    path,
    handT: 0,
    festival: null,
    nextOpen: 0,
    landed: false,
    seed,
  };
  if (!atBerth) g.festival = startFestival(st, g);
  return g;
}

// ─────────────────────────────────────────────────────────── the festival ──

function startFestival(st: State, g: Gift): Festival {
  const shape = st.shape!, board = raidsOf(st.stage).board;
  const mid = g.spots[0]!;
  const f: Festival = { fest: new Fest(st.stage, shape, mid, g.seed), watchers: [], next: 1, ended: false, age: 0, confetti: 0.3, mid };
  if (!board?.nav) return f;
  const want = capFor(12, 7, 4);
  const cells: CellKey[] = [];
  const sq = board.nav.nodeAt;
  // Places round the square: walkable cells near its middle, nearest first.
  const around = [...sq.keys()].filter((c) => !shape.kinds.has(c)).map((c) => ({ c, d: Math.hypot(keyX(c) + 0.5 - mid.x, keyZ(c) + 0.5 - mid.z) })).filter((q) => q.d >= 1.2 && q.d < 5).sort((a, b) => a.d - b.d || a.c - b.c);
  for (const q of around) cells.push(q.c);
  const people = board.crowd.people.filter((p) => !p.shutIn && !p.leaving && p.mode !== 'gone' && !p.raider && !board.busy(p) && !p.scuffle && !p.load && p.visible).sort((a, b) => Math.hypot(a.x - mid.x, a.z - mid.z) - Math.hypot(b.x - mid.x, b.z - mid.z) || a.index - b.index);
  let k = 0;
  for (const p of people) {
    if (f.watchers.length >= want) break;
    const cell = cells[k * 2] ?? cells[k];
    if (cell === undefined) break;
    k++;
    const c = board.centre(cell);
    const step = board.stepAt(cell, { spot: { x: c.x + (rand(p.seed, 'fest-x') - 0.5) * 0.4, z: c.z + (rand(p.seed, 'fest-z') - 0.5) * 0.4 }, face: Math.atan2(mid.x - c.x, mid.z - c.z), pose: p.child ? 'hop' : 'cheer', linger: 1e6, tag: 'empire:festival' });
    const home = board.homeStep(p, { tag: 'empire:festival-home', linger: 0.4 });
    board.claim(p, st.chain);
    board.assign(p, { chain: st.chain, at: 0, steps: home ? [step, home] : [step] });
    p.party = true;
    p.timer = Math.min(p.timer, (k % 6) * 0.3);
    f.watchers.push(p);
  }
  return f;
}

function stepFestival(st: State, g: Gift, dt: number): void {
  const f = g.festival;
  if (!f) return;
  const board = raidsOf(st.stage).board;
  f.age += dt;
  // Confetti thrown up over the roofs from the square, in handfuls, while the town is out.
  f.confetti -= dt;
  if (!f.ended && f.confetti <= 0 && !rough()) {
    f.confetti = 0.55;
    const live = f.watchers.filter((p) => p.mode === 'linger' && p.visible);
    const from = live.length ? live[Math.floor(rand(g.seed, 'conf', Math.floor(f.age * 4)) * live.length)]! : null;
    const at = from ? { x: from.x, y: from.y + PERSON.height, z: from.z } : f.mid;
    f.fest.confetti(at.x, at.y, at.z, phoneSized() ? 10 : 18);
  }
  f.next -= dt;
  if (!f.ended && f.next <= 0 && board) {
    f.next = 1.6;
    let thrown = 0;
    for (const p of f.watchers) {
      if (board.plans.get(p)?.chain !== st.chain || p.mode !== 'linger') continue;
      const beat = Math.floor(g.t / 1.6 + rand(p.seed, 'fest-beat') * 3) % 3;
      p.pose = p.child ? 'hop' : beat === 0 ? 'cheer' : beat === 1 ? 'wave' : 'clap';
      p.poseTime = rand(p.seed, 'fest-pt', Math.floor(g.t));
      if (!rough() && thrown < 3 && !p.child && rand(p.seed, 'fest-hat', Math.floor(f.age)) < 0.4) {
        thrown++;
        const colors = PERSON.hats;
        f.fest.hat(st.stage.spawnMesh(hatMesh(colors[p.look % colors.length]!, '#4b4a55'), place(p.x, p.y + PERSON.height, p.z)), p.x, p.y + PERSON.height, p.z, rand(p.seed, 'fest-spin', Math.floor(f.age)) * 8 - 4);
      }
    }
  }
  f.fest.update(dt);
}

/** The crowd goes home (the bunting stays up until the crates are open). */
function endFestival(st: State, g: Gift): void {
  const f = g.festival;
  if (!f || f.ended) return;
  f.ended = true;
  const board = raidsOf(st.stage).board;
  for (const p of f.watchers) {
    p.party = false;
    if (!board) continue;
    const plan = board.plans.get(p);
    // Cheering on the square (the plan is at its step home): on home now; still on the way: the errand ends.
    if (plan?.chain === st.chain) {
      if (plan.at >= 1) board.crowd.rethink(p);
      else board.drop(p);
    }
    board.unclaim(p);
  }
  f.watchers = [];
}

function foldBunting(_st: State, g: Gift): void {
  g.festival?.fest.fold();
}

// ─────────────────────────────────────────────────────────────── the ship ──

/** Deck spots for the crates (ship frame), and where a sailor stands at the rail nearest the shore. */
const DECK: [number, number, number][] = [
  // Stacked: a bottom layer of six, two on top, the presents piled where everybody can see them.
  [-0.2, 0.42, -0.42], [0.2, 0.42, -0.42], [-0.2, 0.42, 0.0], [0.2, 0.42, 0.0], [-0.2, 0.42, 0.42], [0.2, 0.42, 0.42],
  [0, 0.71, -0.2], [0, 0.71, 0.22],
];

function toWorld(m: readonly number[], p: readonly [number, number, number]): Pt {
  return { x: m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y: m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, z: m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! };
}

function moveShip(g: Gift, dt: number, signals: Signals): void {
  const wind = signals.wind(g.x, g.z);
  if (g.phase === 'sail') {
    const left = g.line.length - g.s;
    g.s = Math.min(g.line.length, g.s + E.cogSail * (0.3 + 0.7 * clamp01(left / 6)) * dt);
    const q = g.line.at(g.s);
    g.x = q.x;
    g.z = q.z;
    g.yaw = q.yaw;
    g.body.setAll(left > 2.5 ? 1 : 0.6);
    if (g.s >= g.line.length - 1e-6) {
      g.phase = 'swing';
      g.t = 0;
    }
  } else if (g.phase === 'swing') {
    const d = angleDelta(g.yaw, g.berth.ship.yaw);
    const step = 0.5 * dt;
    g.yaw += Math.abs(d) <= step ? d : Math.sign(d) * step;
    g.x += (g.berth.ship.x - g.x) * Math.min(1, dt * 1.5);
    g.z += (g.berth.ship.z - g.z) * Math.min(1, dt * 1.5);
    // Its striped sails stay half set while it lies here: the gift ship reads as itself from afar.
    g.body.setAll(0.6);
    if (Math.abs(d) <= step && Math.hypot(g.berth.ship.x - g.x, g.berth.ship.z - g.z) < 0.05) {
      g.phase = 'unload';
      g.t = 0;
    }
  } else if (g.phase === 'leave') {
    // First it swings about where it lies (as a ship warps off), then out the way it came, beyond the edge.
    const out = g.line.at(g.s).yaw + Math.PI;
    const d = angleDelta(g.yaw, out);
    if (Math.abs(d) > 0.02 && g.s >= g.line.length - 1e-6) {
      const step = 0.45 * dt;
      g.yaw += Math.abs(d) <= step ? d : Math.sign(d) * step;
      g.body.setAll(0.4);
    } else {
      g.s = Math.max(0, g.s - E.cogSail * (0.4 + 0.6 * clamp01((g.line.length - g.s) / 6)) * dt);
      const q = g.line.at(g.s);
      g.x += (q.x - g.x) * Math.min(1, dt * 4);
      g.z += (q.z - g.z) * Math.min(1, dt * 4);
      g.yaw += angleDelta(g.yaw, q.yaw + Math.PI) * Math.min(1, dt * 2);
      g.body.setAll(1);
    }
  }
  // The hull: swell on twos, everything placed every frame.
  const now = onTwos(signals.time.seconds, (g.seed % 12) / 12);
  if (now !== g.drawn) {
    const step = Number.isNaN(g.drawn) ? 1 / 12 : Math.max(0, now - g.drawn);
    g.drawn = now;
    swellAt(now, (g.seed % 97) / 97, 1.2, wind.strength, g.swell);
    const sx = Math.sin(g.yaw), cz = Math.cos(g.yaw);
    g.body.trim(step, { lee: wind.dirX * cz - wind.dirZ * sx, along: wind.dirX * sx + wind.dirZ * cz, strength: wind.strength }, SHIPS.sailTime);
  }
  const calm = g.phase === 'unload' || g.phase === 'wait' || g.phase === 'open' ? 0.35 : 0.6;
  fly(g.x, SEA_Y + g.swell.heave * calm, g.z, g.yaw, g.swell.pitch * calm * 0.6, g.swell.roll * calm * 0.6, 1, g.m);
  const edge = Math.max(Math.abs(g.x - 24) - 24, Math.abs(g.z - 24) - 24);
  g.body.setCut(edge > -3);
  g.body.pose(g.m, Math.atan2(wind.dirX, wind.dirZ));
}

// ──────────────────────────────────────────────────── crates and sailors ──

function crateAt(c: Crate, x: number, y: number, z: number, yaw: number): void {
  c.x = x;
  c.y = y;
  c.z = z;
  c.h?.setMatrix(place(x, y, z, yaw, CRATE_K, CRATE_K, CRATE_K));
  c.lid?.setMatrix(place(x, y + 0.28 * CRATE_K, z, yaw, CRATE_K, CRATE_K, CRATE_K));
}

/** Throws a crate from where it is to a place, on an arc (handed down, lifted into a boat). */
function toss(c: Crate, to: Pt): void {
  c.from = { x: c.x, y: c.y, z: c.z };
  c.to = to;
  c.t = 0;
  c.where = 'air';
}

function stepUnload(st: State, g: Gift, dt: number): void {
  const shore = g.berth.shore;
  const yawShip = g.yaw;
  // Crates on deck ride with the ship.
  g.crates.forEach((c, i) => {
    if (c.where === 'deck') {
      const p = toWorld(g.m, DECK[i % DECK.length]!);
      crateAt(c, p.x, p.y, p.z, yawShip + c.yaw);
    }
  });
  // In the air: handed down or lifted, on an arc.
  for (const c of g.crates) {
    if (c.where !== 'air') continue;
    c.t += dt / 0.9;
    const u = easeInOut(clamp01(c.t));
    crateAt(c, c.from.x + (c.to.x - c.from.x) * u, c.from.y + (c.to.y - c.from.y) * u + arc(u) * 0.5, c.from.z + (c.to.z - c.from.z) * u, c.yaw + u * 0.8);
    if (c.t >= 1) {
      fxOf(st.stage).play(PUFF, 0.4, (t, out) => place(c.x, c.y + 0.04, c.z, 0, 0.3 + t * 0.4, 0.3 + t * 0.4, 0.3 + t * 0.4, out));
      c.where = g.boat && g.boat.load === c ? 'boat' : 'shore';
    }
  }
  const onShore = g.crates.filter((c) => c.where === 'shore').length;
  const waiting = g.crates.filter((c) => c.where === 'deck');
  if (g.phase !== 'unload') return;
  if (g.berth.alongside) {
    // Handed down onto the pier head, one at a time, while there is room there.
    g.handT -= dt;
    if (waiting.length > 0 && onShore < 2 && g.handT <= 0 && !g.crates.some((c) => c.where === 'air')) {
      const c = waiting[0]!;
      const k = g.crates.filter((x) => x.where === 'shore' || x.where === 'carried' || x.where === 'set').length;
      toss(c, { x: shore.x + (k % 2 ? 0.22 : -0.22), y: shore.y, z: shore.z + (k % 2 ? -0.15 : 0.15) });
      g.handT = 1.4;
    }
    // The sailors step off onto the pier.
    g.porters.forEach((p, i) => {
      if (!p.shown) {
        const rail = toWorld(g.m, [0, 0.42, -0.2 + i * 0.35]);
        p.at(rail, Math.atan2(shore.x - rail.x, shore.z - rail.z));
        p.walk([{ x: shore.x + (i - 0.5) * 0.3, y: shore.y, z: shore.z - 0.3 }]);
      }
    });
  } else stepBoat(st, g, dt, waiting);
  stepPorters(st, g);
}

/** The rowing boat: alongside the cog it takes a crate, rows in, sets it on the beach, rows back. */
function stepBoat(st: State, g: Gift, dt: number, waiting: Crate[]): void {
  const side = toWorld(g.m, [0.95, 0, 0]);
  if (!g.boat) {
    g.boat = { h: st.stage.spawn({ actor: 'rower', params: { look: g.seed % 5 } }, place(side.x, SEA_Y, side.z, g.yaw)), x: side.x, z: side.z, yaw: g.yaw, leg: 'side', t: 0, load: null, landed: false };
  }
  const b = g.boat, to = g.berth.boatTo;
  const go = (tx: number, tz: number): boolean => {
    const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    const step = E.rowBoat * dt;
    if (d > 0.05) b.yaw += angleDelta(b.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3);
    if (d <= step) {
      b.x = tx;
      b.z = tz;
      return true;
    }
    b.x += (dx / d) * step;
    b.z += (dz / d) * step;
    return false;
  };
  const bob = Math.sin(onTwos(st.empire!.play) * 2.2 + g.seed) * 0.012;
  switch (b.leg) {
    case 'side':
      b.x = side.x;
      b.z = side.z;
      if (!b.load && waiting.length > 0 && !g.crates.some((c) => c.where === 'air')) {
        b.load = waiting[0]!;
        toss(b.load, { x: b.x, y: SEA_Y + 0.05, z: b.z });
      }
      if (b.load?.where === 'boat' || (!b.load && waiting.length === 0 && !b.landed)) {
        b.leg = 'in';
      }
      if (g.phase === 'leave') b.leg = 'aboard';
      break;
    case 'in':
      if (go(to.x, to.z)) {
        b.leg = 'beach';
        b.t = 0;
      }
      break;
    case 'beach':
      b.t += dt;
      if (!b.landed) {
        b.landed = true;
        g.porters.forEach((p, i) => {
          p.at({ x: b.x, y: SEA_Y + 0.05, z: b.z }, b.yaw);
          p.walk([{ x: g.berth.shore.x + (i - 0.5) * 0.35, y: g.berth.shore.y, z: g.berth.shore.z }]);
        });
      }
      if (b.load && b.t > 0.4 && b.load.where === 'boat') {
        const k = g.crates.filter((x) => x.where === 'shore').length;
        toss(b.load, { x: g.berth.shore.x + (k % 2 ? 0.25 : -0.25), y: g.berth.shore.y, z: g.berth.shore.z + 0.2 });
      }
      if ((!b.load || b.load.where === 'shore') && b.t > 1.2) {
        b.load = null;
        b.leg = 'out';
      }
      break;
    case 'out':
      if (go(side.x, side.z)) b.leg = 'side';
      break;
    case 'aboard':
      // Back alongside and hoisted in with the crew (it goes with the ship).
      if (go(side.x, side.z)) b.h.setVisible(false);
      break;
  }
  if (b.load && b.load.where === 'boat') crateAt(b.load, b.x - Math.sin(b.yaw) * 0.12, SEA_Y + 0.05, b.z - Math.cos(b.yaw) * 0.12, b.yaw);
  b.h.setMatrix(fly(b.x, SEA_Y + bob, b.z, b.yaw, 0, bob * 2, 1));
}

function stepPorters(st: State, g: Gift): void {
  const shore = g.berth.shore;
  g.porters.forEach((p, i) => {
    const job = g.jobs[i]!;
    if (!p.shown || !p.arrived) return;
    switch (job.leg) {
      case 'wait': {
        const c = g.crates.find((x) => x.where === 'shore');
        if (c) {
          job.crate = c;
          job.leg = 'fetch';
          p.walk([{ x: c.x - 0.18, y: c.y, z: c.z - 0.18 }]);
        } else if (!g.crates.some((x) => x.where === 'deck' || x.where === 'boat' || x.where === 'air' || x.where === 'shore') && g.crates.every((x) => x.where !== 'carried')) {
          job.leg = 'aboard';
        }
        break;
      }
      case 'fetch': {
        const c = job.crate!;
        if (c.where !== 'shore') {
          job.leg = 'wait';
          break;
        }
        c.where = 'carried';
        p.item = c.h;
        c.h = null;
        c.lid?.setMatrix(HIDDEN);
        p.still = 'stand';
        const to = g.spots[c.spot]!;
        p.walk([...g.path.slice(1, -1), { x: to.x - 0.25, y: to.y, z: to.z - 0.25 }]);
        job.leg = 'carry';
        break;
      }
      case 'carry': {
        const c = job.crate!;
        const to = g.spots[c.spot]!;
        c.h = p.item;
        p.item = null;
        c.where = 'set';
        crateAt(c, to.x, to.y, to.z, c.yaw);
        fxOf(st.stage).play(PUFF, 0.45, (t, out) => place(to.x, to.y + 0.04, to.z, 0, 0.35 + t * 0.5, 0.35 + t * 0.5, 0.35 + t * 0.5, out));
        job.crate = null;
        job.leg = 'back';
        p.walk([...[...g.path].reverse().slice(1, -1), { x: shore.x + (i - 0.5) * 0.3, y: shore.y, z: shore.z - 0.25 }]);
        break;
      }
      case 'back':
        job.leg = 'wait';
        break;
      case 'aboard': {
        // Back aboard: up onto the deck, or into the boat.
        const to = g.berth.alongside ? toWorld(g.m, [0, 0.42, 0]) : { x: g.boat?.x ?? shore.x, y: SEA_Y + 0.05, z: g.boat?.z ?? shore.z };
        p.walk([to]);
        job.leg = 'gone';
        break;
      }
      case 'gone':
        p.hide();
        break;
    }
  });
}

/** The crates at the square open one after another: the lid jumps off, a puff, the picture rises and flies up. */
function stepOpening(st: State, g: Gift, dt: number): boolean {
  const k = zoomScale(1.3, 3);
  g.nextOpen -= dt;
  const set = g.crates.filter((c) => c.where === 'set');
  if (set.length > 0 && g.nextOpen <= 0 && g.crates.every((c) => c.where === 'set' || c.where === 'opening' || c.where === 'open')) {
    const c = set[0]!;
    c.where = 'opening';
    c.open = 0;
    g.nextOpen = 0.9;
  }
  for (const c of g.crates) {
    if (c.where !== 'opening') continue;
    c.open += dt;
    const lidT = clamp01(c.open / 0.35);
    // The lid jumps up and off to the side, and lands there.
    const side = (hash(g.seed, 'lid', c.spot) % 2 ? 1 : -1) * 0.32;
    if (c.open < E.crateOpen) c.lid?.setMatrix(fly(c.x + side * lidT, c.y + 0.28 * CRATE_K + arc(lidT) * 0.35, c.z, c.yaw, 0, side * 3 * lidT, CRATE_K));
    if (c.open >= E.crateOpen && c.h) {
      // The puff: the crate and its lid fold away under it, the picture rises out of it.
      fxOf(st.stage).play(POP, 0.5, (t, out) => place(c.x, c.y + 0.18, c.z, 0, 0.5 + t * 0.9, 0.5 + t * 0.9, 0.5 + t * 0.9, out), { smooth: true });
      fxOf(st.stage).play(PUFF, 0.7, (t, out) => place(c.x, c.y + 0.1, c.z, 0, 0.6 + t * 0.8, 0.6 + t * 0.8, 0.6 + t * 0.8, out));
      c.h.release();
      c.h = null;
      c.lid?.release();
      c.lid = null;
    }
    const u = c.open - E.crateOpen;
    if (u >= 0 && u < E.pictureShow) {
      const rise = easeOut(clamp01(u / 0.5)) * 0.55;
      const s = k * (u < 0.3 ? pop(u / 0.3) : 1);
      cards(st).draw(c.pic, facingCamera(c.x, c.y + 0.25 + rise * (c.spot % 2 ? 1.7 : 1) + Math.sin(u * 3) * 0.02, c.z, s, CARD_M) as number[]);
    }
    if (u >= E.pictureShow) {
      c.where = 'open';
      flightsOf(st.stage).card(c.pic, c.x, c.y + 0.8, c.z, hash(g.seed, 'fly', c.spot));
    }
  }
  return g.crates.every((c) => c.where === 'open');
}

// ─────────────────────────────────────────── the cards' drawing (pooled) ──

interface Cards {
  pool: Map<string, InstanceHandle[]>;
  used: Map<string, number>;
  draw(pic: CardPicture, m: number[]): void;
  begin(): void;
  end(): void;
  release(): void;
}
const cardsBy = new WeakMap<LifeStage, Cards>();
function cards(st: State): Cards {
  let c = cardsBy.get(st.stage);
  if (!c) {
    const pool = new Map<string, InstanceHandle[]>(), used = new Map<string, number>();
    let was = new Map<string, number>();
    c = {
      pool,
      used,
      draw(pic, m) {
        let list = pool.get(pic);
        if (!list) pool.set(pic, (list = []));
        const i = used.get(pic) ?? 0;
        used.set(pic, i + 1);
        let h = list[i];
        if (!h) list.push((h = st.stage.spawnMesh(cardMesh(pic), m)));
        h.setVisible(true);
        h.setMatrix(m);
      },
      begin() {
        was = new Map(used);
        used.clear();
      },
      end() {
        for (const [k, n] of was) for (let i = used.get(k) ?? 0; i < n; i++) pool.get(k)![i]?.setVisible(false);
      },
      release() {
        for (const l of pool.values()) for (const h of l) h.release();
        pool.clear();
      },
    };
    cardsBy.set(st.stage, c);
  }
  return c;
}

// ──────────────────────────────────────────────────────────── the system ──

function releaseGift(st: State, g: Gift): void {
  endFestival(st, g);
  foldBunting(st, g);
  g.festival?.fest.release();
  g.body.release();
  g.boat?.h.release();
  for (const p of g.porters) p.release();
  for (const c of g.crates) {
    c.h?.release();
    c.lid?.release();
  }
}

function attach(st: State, e: EmpireStage | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  if (st.gift) releaseGift(st, st.gift);
  st.gift = null;
  st.queue = [];
  st.empire = e;
  if (!e) return;
  st.offs.push(
    e.on('rank', (r) => {
      if (!st.queue.includes(r) && st.gift?.rank !== r) st.queue.push(r);
    }),
  );
  // A gift still due when the town opens (a reload before its crates were opened): it comes now.
  const due = e.state.giftDue;
  if (due !== null) st.queue.push(due);
  // Not founded yet: the settlers' cog lies at the pier, waiting for the Flag.
  else if (e.state.rank === 0 && (e.state as { founded?: number }).founded === undefined) st.queue.push(0);
}

/** The gift ship's progress, for tests and the pictures. */
export function giftOn(stage: LifeStage): { rank: Rank; phase: string; crates: string[] } | null {
  const g = gifts.get(stage);
  return g ? { rank: g.rank, phase: g.phase, crates: g.crates.map((c) => c.where) } : null;
}
const gifts = new WeakMap<LifeStage, Gift>();

export default defineSystem<State>({
  id: 'empire.gift',
  order: 41,
  create(ctx) {
    return { stage: ctx.stage, empire: null, offs: [], shape: null, dressing: null, gift: null, queue: [], chain: giftChain() };
  },
  sync(st, next) {
    st.shape = next.shape;
    if (next.dressing) st.dressing = next.dressing;
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage);
    if (e !== st.empire) attach(st, e);
    if (!e) return;
    const c = cards(st);
    c.begin();
    if (!st.gift && st.queue.length > 0 && st.shape && st.dressing) {
      const rank = st.queue[0]!;
      const g = startGift(st, e, rank);
      st.queue.shift();
      if (g) {
        st.gift = g;
        gifts.set(ctx.stage, g);
      } else e.giftLanded(rank);
    }
    const g = st.gift;
    if (g) {
      g.t += dt;
      if (g.phase === 'wait' && (e.settled || e.state.giftDue === 0) && (e.state as { founded?: number }).founded !== undefined) {
        g.phase = 'unload';
        g.t = 0;
      }
      moveShip(g, dt, signals);
      stepFestival(st, g, dt);
      if (g.phase === 'unload' || g.phase === 'wait') stepUnload(st, g, dt);
      // The town stays out on the square a good while (the crates come to them there).
      if (g.festival && !g.festival.ended && (g.phase === 'unload' || g.phase === 'open') && g.festival.age > E.festival) endFestival(st, g);
      for (const p of g.porters) p.update(dt);
      if (g.phase === 'unload' && g.crates.every((x) => x.where === 'set' || x.where === 'opening' || x.where === 'open')) {
        g.phase = 'open';
        g.t = 0;
      }
      if (g.phase === 'open') {
        stepPorters(st, g);
        if (!g.berth.alongside && g.boat) stepBoat(st, g, dt, []);
        if (stepOpening(st, g, dt) && !g.landed) {
          g.landed = true;
          foldBunting(st, g);
          e.giftLanded(g.rank);
        }
        if (g.landed && g.porters.every((p) => !p.shown) && g.t > 2) {
          g.phase = 'leave';
          g.t = 0;
          if (g.boat) g.boat.leg = 'aboard';
        }
      }
      if (g.phase === 'leave') {
        if (g.boat) stepBoat(st, g, dt, []);
        if (g.s <= 0 && Math.hypot(g.x - g.line.pts[0]!.x, g.z - g.line.pts[0]!.z) < 0.5) {
          releaseGift(st, g);
          st.gift = null;
          gifts.delete(ctx.stage);
        }
      }
    }
    c.end();
  },
  dispose(st) {
    attach(st, null);
    cardsBy.get(st.stage)?.release();
    cardsBy.delete(st.stage);
  },
});
