// The survivor towns of chapter 4 as they are seen (design 10; CONTRACTS Stage 3). Owner: Towns.
//
//   smoke     from the moment chapter 4 begins until the town is met, a thin column of smoke stands over the
//             mist where the town is: soft puffs (the chimneys' own mist, drawn over the light's mist) leaving
//             its roofs one after another, rising, leaning with the wind and thinning away. Once met it is not
//             fed any more: the last puffs rise and are gone
//   banner    on the pier's land end, a pole; once met its banner runs up, in the colour of where the player
//             stands (grey wary, white neutral, green friendly; red and gold later), turned downwind. When
//             the stance changes the old banner is hauled down and the new one run up after it
//   her boat  the trader's cog (the base game's merchant cog), on her route from her town's pier to the
//             player's shore and back, her sails set as she goes and furled when she lies; riding the swell,
//             rings of wake behind her. Crates on her deck: her blocks for sale, the player's goods bought
//   loading   a bought load: the player's people come out, take up a crate each at the producer and carry it
//             to her (the rules told at each stop: the gold comes at the last); with nobody to carry, the
//             crates go along all the same
//   ashore    blocks sold: two of her crew carry the crates ashore to the pile (on the pier beside her plank,
//             else by the fire); each one set down, the Blocks cards fly from it; then they go back aboard
//
// Caps: one boat; smoke puffs 16 a town (9 on a phone, 6 at the rough levels); hands per load 2 (1 rough);
// two crew. Out of view costs nothing: the boat at home and far from the view is not posed, the banners are
// posed only when they change.

import { CELL_H, key as keyOf, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { lifeFocus } from '@/life/focus';
import { easeIn, easeInOut, easeOut, clamp01 } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
/** A frame for where a vessel stands without her bob, heel or sway (bubbles and cards over her stand still: Derek, 2026-12-09). */
const STEADY: number[] = new Array<number>(16).fill(0);

import { Footing } from '@/life/mischief/drops';
import { ShipBody } from '@/life/ships/body';
import { billowSails } from '@/life/lights/ships/billow';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import type { Person } from '@/life/people/crowd';
import { raidsOf } from '@/life/raid/raids';
import type { Board, PlanStep } from '@/life/town/board';
import { reaches } from '@/life/town/hands';
import { flagBannerMesh } from '@/parts/lights/flag';
import { FLAG } from '@/style/flag';
import { BANNER_TOP, crateMesh, plankMesh, POLE_FOOT, townBannerMesh, townPoleMesh, townSmokeMesh, type BannerBand } from '@/parts/lights/towns';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { SHIPS } from '@/style/ships';
import { Keeper, laneOf, type Lane } from '@/empire/voyage/keepoff';
import { SeaRoute } from './trader';
import { hullOf } from '@/empire/voyage/sailing';
import { seaOf } from '../sea/show';
import { coinsFromCell } from '../gold.system';
import { groundY, Paths } from '../paths';
import { capFor, rough } from '../view';
import { Walker } from '../walker';
import { LoadPlay } from './loading';
import { cratesOf } from './crates';
import { releasePierLife, stepPierLife } from './pier-life';
import { townsOf, type LoadToCarry, type TownsShow } from './show';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { TRADER_SHIP, townShipDown } from '../fighting/town-ships/down';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

// ── smoke ──
/** Seconds a puff takes from the roofs to gone; how high it rises (world units); its size at the start and end. */
const PUFF_LIFE = 13;
const PUFF_RISE = 14;
const PUFF_SIZE: readonly [number, number] = [1.3, 3.6];
/** A shell's opacity at its fullest (a puff is three): low, so the puffs overlap into one soft column. */
const SMOKE_THICK = 0.07;

// ── banner ──
/** The banner and its pole are drawn this much bigger than the home Flag's (it reads from the sea). */
const BANNER_SCALE = 1.3;
/** Seconds to haul a banner down, and to run one up. */
const HAUL_DOWN = 1.1;
const RUN_UP = 1.6;

// ── her boat ──
/** She lies with her bow this far short of the shore column (world units). */
export const BOW_OFF = 1.6;
/** Her cog is drawn a little smaller than the base game's merchant cog: a survivor town's trader, not a merchant fleet's. */
const SHIP_SCALE = 0.8;
/** Beyond this from the view's middle, at home, she is not posed. */
const FAR = 70;

interface Puff {
  h: InstanceHandle;
  age: number;
  on: boolean;
  ox: number;
  oz: number;
  turn: number;
  seed: number;
}
interface Smoke {
  puffs: Puff[];
  feeding: boolean;
  next: number;
}
interface Banner {
  pole: InstanceHandle | null;
  /** (Fighting 39) The roof it stands on. */
  foot: Footing;
  /** The banner flying (or being run up), and the one being hauled down. */
  up: { band: BannerBand; h: InstanceHandle; t: number; lift: number } | null;
  down: { h: InstanceHandle; t: number; lift: number } | null;
  yaw: number;
  drawnYaw: number;
  /** The last band asked for. */
  band: BannerBand | null;
}
interface Carry {
  play: LoadPlay;
  hands: Person[];
  /** Crates in hand on the way (drawn by the people themselves). */
}
interface Crew {
  w: Walker;
  /** `post`: (Sea 53) ashore by the plank while she lies there. */
  task: 'aboard' | 'out' | 'back' | 'post';
  crate: boolean;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  paths: Paths;
  show: TownsShow | null;
  smoke: Map<string, Smoke>;
  banners: Map<string, Banner>;
  ship: ShipBody | null;
  swell: Swell;
  yaw: number;
  lastX: number;
  lastZ: number;
  wake: number;
  /** The top of her mast where she is drawn (the bubble over her), or null. */
  drawn: { x: number; y: number; z: number } | null;
  /** (Sea 18) Keeping her off every other hull on her way, and the route it keeps her on. */
  keep: Keeper | null;
  keepRoute: unknown;
  deck: InstanceHandle[];
  carrying: Carry[];
  crew: Crew[];
  /** Crates of blocks still to carry ashore. */
  ashore: number;
  /** Her gangplank: how far slid out (0 in … 1 out), and its instance while out. */
  plank: number;
  plankH: InstanceHandle | null;
  chain: { id: string; sync(): void; offer: () => null; keeps: () => boolean };
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
  /** Tests: loads finished, crates set down by the fire. */
  carried: number;
  landed: number;
  /** (Neighbours 04) Seconds before the next crate may be taken up (her crew set them down one by one). */
  carryWait: number;
}

const states = new WeakMap<LifeStage, State>();

/** Where her mast top is drawn (the bubble over her), or null. */
export function drawnTrader(stage: LifeStage): { x: number; y: number; z: number } | null {
  return states.get(stage)?.drawn ?? null;
}

/** (Fighting 19) Where her cog is drawn now (one object, kept), or null: not drawn, or sunk and gone under. */
const TRADER_AT = { x: 0, z: 0, heading: 0 };
export function traderAt(stage: LifeStage): Readonly<typeof TRADER_AT> | null {
  const st = states.get(stage);
  const k = st?.keep;
  if (!st || !k || !st.ship || !st.show?.trader || (townShipDown(stage, TRADER_SHIP) ?? 0) >= 1) return null;
  TRADER_AT.x = k.x;
  TRADER_AT.z = k.z;
  TRADER_AT.heading = k.heading;
  return TRADER_AT;
}

/** (Sea 53) Nobody of hers is ashore (she waits for them before she casts off). */
export function crewAboard(stage: LifeStage): boolean {
  return !states.get(stage)?.crew.some((c) => c.task !== 'aboard');
}

/** What the towns' life is doing (tests and the pictures). */
export function townsLife(stage: LifeStage): { puffs: number; banners: Record<string, BannerBand | null>; boat: { x: number; z: number; heading: number; state: string } | null; carrying: number; carried: number; crew: number; landed: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  const boat = st.show?.trader;
  let puffs = 0;
  for (const s of st.smoke.values()) puffs += s.puffs.filter((p) => p.on).length;
  const banners: Record<string, BannerBand | null> = {};
  for (const [id, b] of st.banners) banners[id] = b.up?.band ?? null;
  const off = boat?.berth ? 0 : BOW_OFF;
  const at = boat ? boat.route.at(Math.min(boat.route.length - off, boat.boat.p * (boat.route.length - off))) : null;
  // (Sea 18) Where she is drawn (kept off every other hull) and her heading (the helm's degrees: 0 toward −z);
  // before she is first drawn, on her way and along it.
  const k = st.keep && st.ship ? st.keep : null;
  const yaw = Number.isFinite(st.yaw) && st.ship ? st.yaw : at ? at.yaw + (boat!.boat.speed < -0.01 || boat!.boat.state === 'back' ? Math.PI : 0) : 0;
  const heading = k ? k.heading : ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
  // (Fighting 19) Sunk by her guns and under: no hull of hers on the water until her town has another.
  const under = (townShipDown(stage, TRADER_SHIP) ?? 0) >= 1;
  return { puffs, banners, boat: boat && at && !under ? { x: k ? k.x : at.x, z: k ? k.z : at.z, heading, state: boat.boat.state } : null, carrying: st.carrying.length, carried: st.carried, crew: st.crew.length, landed: st.landed };
}

// ───────────────────────────────────────────────────────────────── smoke ──

function stepSmoke(st: State, show: TownsShow, dt: number, signals: Signals): void {
  const max = capFor(16, 9, 6);
  for (const t of show.towns) {
    const want = show.smoke(t.id);
    let s = st.smoke.get(t.id);
    if (!s && !want) continue;
    if (!s) {
      s = { puffs: [], feeding: true, next: 0 };
      st.smoke.set(t.id, s);
    }
    s.feeding = want;
    // A new puff leaves the roofs every PUFF_LIFE / max seconds while it is fed.
    s.next -= dt;
    if (s.feeding && s.next <= 0) {
      s.next = PUFF_LIFE / max;
      let p = s.puffs.find((q) => !q.on);
      if (!p && s.puffs.length < max) {
        p = { h: st.stage.spawnMesh(townSmokeMesh(s.puffs.length), HIDDEN), age: 0, on: false, ox: 0, oz: 0, turn: s.puffs.length * 2.4, seed: (s.puffs.length * 0.37) % 1 };
        s.puffs.push(p);
      }
      if (p) {
        p.on = true;
        p.age = 0;
        p.ox = p.oz = 0;
        p.h.setVisible(true);
      }
    }
    const base = groundY(st.shape, t.x, t.z) + 1.6;
    let live = 0;
    for (const p of s.puffs) {
      if (!p.on) continue;
      p.age += dt / PUFF_LIFE;
      if (p.age >= 1) {
        p.on = false;
        p.h.setVisible(false);
        continue;
      }
      live++;
      const a = p.age;
      const w = signals.wind(t.x + p.ox, t.z + p.oz);
      // It leans off with the wind as it rises, and wanders a little across it.
      const carry = 0.55 * w.strength * dt * (0.3 + 0.7 * easeOut(clamp01(a * 2)));
      const wander = Math.sin(a * 4 + p.turn) * 0.04 * dt;
      p.ox += w.dirX * carry - w.dirZ * wander;
      p.oz += w.dirZ * carry + w.dirX * wander;
      const size = PUFF_SIZE[0] + (PUFF_SIZE[1] - PUFF_SIZE[0]) * easeOut(a);
      // Rising evenly (each puff a little above the last, always overlapping it), round, swelling as it goes.
      place(t.x + p.ox, base + PUFF_RISE * (0.25 * easeOut(a) + 0.75 * a), t.z + p.oz, p.turn + a * 0.6, size, size * 0.95, size, st.m);
      p.h.setMatrix(st.m);
      // In softly as it leaves the roofs, out slowly as it spreads.
      const op = easeOut(clamp01(a / 0.1)) * (1 - easeIn(clamp01((a - 0.35) / 0.65)));
      // (Param c −1: told of over the mist, not gone into it: src/render/shaders/surface.ts.)
      p.h.setParams(SMOKE_THICK * op, p.seed, -1);
    }
    if (!s.feeding && live === 0) {
      for (const p of s.puffs) p.h.release();
      st.smoke.delete(t.id);
    }
  }
}

// ──────────────────────────────────────────────────────────────── banners ──

function stepBanners(st: State, show: TownsShow, dt: number, signals: Signals): void {
  for (const t of show.towns) {
    let b = st.banners.get(t.id);
    if (!b) {
      const pole = st.stage.spawnMesh(townPoleMesh(), place(t.banner.x, t.banner.y, t.banner.z, 0, BANNER_SCALE, BANNER_SCALE, BANNER_SCALE, st.m));
      b = { pole, foot: new Footing(st.stage, [t.banner.x, t.banner.y - 0.25, t.banner.z]), up: null, down: null, yaw: 0, drawnYaw: NaN, band: null };
      st.banners.set(t.id, b);
    }
    const band = show.banner(t.id);
    // (Fighting 39) The roof it stands on gone, pole and banner fall with it; mended, they are put up again.
    const was = b, tall = (y: number): Mat4 => place(t.banner.x, y, t.banner.z, was.yaw, BANNER_SCALE, BANNER_SCALE, BANNER_SCALE, new Array<number>(16).fill(0));
    const stood = b.foot.stands(() => {
      const colour = was.band === 'ally' ? (show.colour?.() ?? null) : null, fly = was.band, own = show.own(t.id), top = t.banner.y + (POLE_FOOT + BANNER_TOP) * BANNER_SCALE;
      const cloth = fly ? [{ mesh: () => (colour !== null ? flagBannerMesh(colour, 0.5) : townBannerMesh(fly, own)), at: tall(top - (colour !== null ? FLAG.hoist * BANNER_SCALE : 0)), cloth: true }] : [];
      return [{ mesh: townPoleMesh, at: tall(t.banner.y) }, ...cloth];
    }, () => {
      was.pole?.release();
      was.up?.h.release();
      was.down?.h.release();
      was.pole = was.up = was.down = was.band = null;
      was.drawnYaw = NaN;
    });
    if (!stood) continue;
    b.pole ??= st.stage.spawnMesh(townPoleMesh(), place(t.banner.x, t.banner.y, t.banner.z, 0, BANNER_SCALE, BANNER_SCALE, BANNER_SCALE, st.m));
    // A change of stance: the flying banner is hauled down, the new one run up after it.
    if (band !== b.band) {
      b.band = band;
      if (b.up) {
        b.down?.h.release();
        b.down = { h: b.up.h, t: 0, lift: b.up.lift };
        b.up = null;
      }
      // (Neighbours 05) Joined, her pole flies the player's own Flag's banner (its hoist built from y = 0 upward:
      // lifted down by its hoist so its top is where her banner's was). No Flag yet: the gold band.
      const colour = band === 'ally' ? (show.colour?.() ?? null) : null;
      if (band) b.up = colour !== null ? { band, h: st.stage.spawnMesh(flagBannerMesh(colour, 0.5), HIDDEN), t: 0, lift: -FLAG.hoist * BANNER_SCALE } : { band, h: st.stage.spawnMesh(townBannerMesh(band, show.own(t.id)), HIDDEN), t: 0, lift: 0 };
    }
    const moving = (b.up && b.up.t < HAUL_DOWN + RUN_UP) || b.down !== null;
    // Turned downwind (slowly, and only when the wind has turned a little).
    const w = signals.wind(t.banner.x, t.banner.z);
    const want = Math.atan2(w.dirZ, w.dirX) * -1;
    let d = want - b.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    b.yaw += d * Math.min(1, dt * 0.6);
    const turned = Math.abs(b.yaw - b.drawnYaw) > 0.03 || Number.isNaN(b.drawnYaw);
    if (!moving && !turned) continue;
    b.drawnYaw = b.yaw;
    const top = t.banner.y + (POLE_FOOT + BANNER_TOP) * BANNER_SCALE;
    const K = BANNER_SCALE;
    if (b.down) {
      b.down.t += dt;
      const k = clamp01(b.down.t / HAUL_DOWN);
      if (k >= 1) {
        b.down.h.release();
        b.down = null;
      } else {
        // Hauled down the pole, and gone in at its foot (scaled away over the last part).
        const y = top - (BANNER_TOP - 0.5) * K * easeInOut(k);
        const s = (k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2) * K;
        b.down.h.setMatrix(place(t.banner.x, y + b.down.lift * (s / K), t.banner.z, b.yaw, s, s, s, st.m));
      }
    }
    if (b.up) {
      b.up.t += dt;
      // Run up after the old one is down (at once if there was none).
      const wait = b.down ? HAUL_DOWN * 0.7 : 0;
      const k = clamp01((b.up.t - wait) / RUN_UP);
      const s = (k < 0.15 ? k / 0.15 : 1) * K;
      const y = top - (BANNER_TOP - 0.5) * K * (1 - easeOut(k));
      b.up.h.setMatrix(k <= 0 ? HIDDEN : place(t.banner.x, y + b.up.lift * (s / K), t.banner.z, b.yaw, s, s, s, st.m));
    }
  }
}

// ─────────────────────────────────────────────────────────────── her boat ──

/** (Sea 53) Her way home from a berth: astern off it along the way she came in, then her bow swung round as she gathers way. */
const ASTERN = 8;
const SWING = 9;
const homeways = new WeakMap<SeaRoute, Lane>();
function asternOff(route: SeaRoute): Lane {
  let lane = homeways.get(route);
  if (!lane) {
    const out = laneOf(route), L = route.length;
    lane = (s) => {
      const p = out(s), k = clamp01((L - s - ASTERN) / SWING);
      return { x: p.x, z: p.z, heading: (p.heading + 180 * easeInOut(k)) % 360 };
    };
    homeways.set(route, lane);
  }
  return lane;
}

function stepBoat(st: State, show: TownsShow, dt: number, signals: Signals): void {
  const tr = show.trader;
  if (!tr) {
    st.drawn = null;
    return;
  }
  const v = seaOf(st.stage)?.voyage;
  // (Sea 19b) Her way laid again round anything built across it since, and her berths where her hull lies clear.
  const [cl, cb] = hullOf('cog');
  const route = SeaRoute.round(tr.route, v?.solid ?? null, cl, cb);
  // (Sea 19c) Built across from shore to shore: her model keeps her at her berth (towns/start.ts hands it on).
  tr.walled = route.walled;
  // (Neighbours 04) At her own berth she lies on her route's end (it is the berth); at the old mooring, short of the shore.
  const L = Math.max(0.5, route.length - (tr.berth ? 0 : BOW_OFF));
  const back = tr.boat.speed < -0.01 || tr.boat.state === 'back';
  // (Sea 18) She keeps off every other hull on her way (keepoff.ts): round it, or waiting clear of it; her model is
  // held back to what she made. Her rectangle is the cog's, as the voyage's list of craft has it.
  const out = laneOf(route), home = tr.berth ? asternOff(route) : laneOf(route, 0, true);
  if (!st.keep) st.keep = new Keeper(cl, cb, back ? home : out, tr.boat.p * L);
  if (st.keepRoute !== route) {
    st.keep.onto(tr.boat.p * L);
    st.keepRoute = route;
  }
  const hulls = v && typeof v.afloat === 'function' ? v.afloat().filter((h) => h.what !== 'trader') : [];
  const kept = st.keep.step(back ? home : out, L, tr.boat.p * L, dt, hulls, v?.solid ?? null, Math.abs(tr.boat.speed) > 0.2 ? 1.6 : 0.6);
  if (kept.held && (tr.boat.state === 'out' || tr.boat.state === 'back')) {
    tr.boat.p = Math.max(0, Math.min(1, kept.s / L));
    tr.boat.speed *= 0.5;
  }
  const at = { x: kept.x, z: kept.z, yaw: ((kept.heading - 180) * Math.PI) / 180 };
  // Out of view and lying at home: not posed (it costs nothing).
  const f = lifeFocus();
  if (st.ship && tr.boat.state === 'home' && f && Math.hypot(f.x - at.x, f.z - at.z) > FAR && !Number.isNaN(st.yaw)) {
    st.drawn = null;
    return;
  }
  if (!st.ship) {
    st.ship = new ShipBody(st.stage, 'cog', 3, HIDDEN, 0, { style: EMPIRE_STYLE.merchant });
    st.yaw = at.yaw;
    st.lastX = at.x;
    st.lastZ = at.z;
  }
  const ship = st.ship;
  // (Fighting 19) Struck to her last by her guns: she settles by the stern and lists over three seconds, then is gone
  // (nothing of her drawn) until her town has another.
  const down = townShipDown(st.stage, TRADER_SHIP);
  if (down !== null && down >= 1) {
    ship.pose(HIDDEN, 0, SHIP_SCALE);
    for (const h of st.deck) h.setMatrix(HIDDEN);
    st.drawn = null;
    return;
  }
  const sk = down === null ? 0 : down * down * (3 - 2 * down);
  // Her heading: along the way, about when she goes home; turned smoothly (the keeper turns her).
  st.yaw = at.yaw;
  const way = Math.min(1, Math.abs(tr.boat.speed) / 2);
  const w = signals.wind(at.x, at.z);
  const sin = Math.sin(st.yaw), cos = Math.cos(st.yaw);
  ship.setAll(tr.boat.state === 'out' || tr.boat.state === 'back' ? 1 : 0);
  ship.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, SHIPS.sailTime);
  swellAt(signals.time.seconds, 0.37, (ship.rig.bow - ship.rig.stern) * 0.35, w.strength * (1 + way), st.swell);
  joltOf(st.stage, at.x, at.z, signals.time.seconds, st.swell); // (Fighting 19) a hit shakes her
  const heel = -0.05 * Math.min(1, w.strength) * ship.canvas * (w.dirX * cos - w.dirZ * sin);
  fly(at.x, SEA_Y + st.swell.heave * 0.6 - sk * sk * 3.2, at.z, st.yaw, st.swell.pitch * 0.5 - way * 0.02 - sk * 0.3, st.swell.roll * 0.5 + heel + sk * 0.5, SHIP_SCALE, st.m);
  ship.pose(st.m, Math.atan2(w.dirX, w.dirZ), SHIP_SCALE);
  // (Look 02) Her canvas fills, breathes and luffs as every ship's of the Empire.
  billowSails(ship, st.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, signals.time.seconds, 5);
  // Over her mast where she lies, without the swell: the bubble and her card stand still while she sways.
  fly(at.x, SEA_Y, at.z, st.yaw, 0, 0, SHIP_SCALE, STEADY);
  const top = mulInto(st.m3, STEADY, place(0, ship.rig.masts[0] ? ship.rig.masts[0].head + 0.4 : 3, 0, 0, 1, 1, 1, st.m2));
  st.drawn = { x: top[12]!, y: top[13]!, z: top[14]! };
  // Crates on her deck, amidships.
  const want2 = Math.min(6, tr.deck);
  while (st.deck.length < want2) st.deck.push(st.stage.spawnMesh(crateMesh(), HIDDEN));
  while (st.deck.length > want2) st.deck.pop()!.release();
  const hull = ship.rig.hull;
  st.deck.forEach((h, i) => {
    const tt = 0.38 + (i % 3) * 0.1;
    const y = hull.deck(tt) + Math.floor(i / 3) * 0.26;
    const x = ((i % 2) - 0.5) * 0.36;
    h.setMatrix(mulInto(st.m3, st.m, place(x, y, hull.z(tt, y), 0.1 * i, 1, 1, 1, st.m2)));
  });
  // Wake: rings behind her as she makes way.
  const moved = Math.hypot(at.x - st.lastX, at.z - st.lastZ);
  st.lastX = at.x;
  st.lastZ = at.z;
  if (!rough() && Math.abs(tr.boat.speed) > 0.3) {
    st.wake += moved;
    if (st.wake >= 1.2 * capFor(1, 2, 2)) {
      st.wake = 0;
      wakeRing(st.stage, at.x - sin * 2, at.z - cos * 2, 0.4 + way * 0.3, 2.8 + way, 2.4);
    }
  }
}

// ─────────────────────────────────────────────────────── loads and blocks ──

/** Walkable cells to stand at for a cell: itself, then beside it, nearest first (as ripe.system's). */
function standCells(board: Board, c: CellKey): CellKey[] {
  const nav = board.nav;
  if (!nav) return [];
  const ok = (k: CellKey): boolean => nav.nodeAt.has(k) && !board.shape?.kinds.has(k);
  const out: CellKey[] = [];
  if (ok(c)) out.push(c);
  const x = keyX(c), z = keyZ(c), y = keyY(c);
  for (let r = 1; r <= 3; r++) {
    for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]] as const) {
      for (const dy of [0, 1, -1]) {
        if (y + dy < 0) continue;
        const k = keyOf(x + dx, y + dy, z + dz);
        if (ok(k) && !out.includes(k)) out.push(k);
      }
    }
  }
  return out;
}

/** Who can be called to carry: a grown-up out and about or at home, not held by a chain of their own. */
function handy(board: Board, p: Person): boolean {
  if (p.child || p.raider || p.shutIn || p.leaving || p.mode === 'gone' || p.scuffle) return false;
  if (!(p.visible || p.mode === 'home') || board.claimedBy(p) !== null) return false;
  const plan = board.plans.get(p);
  return !plan || (!plan.chain.id.startsWith('lights') && plan.chain.id !== 'raid' && plan.chain.id !== 'wedding');
}

/** The shore column she lies off (at her berth, the pier's land end), as a cell on the ground. */
function shoreCell(st: State, show: TownsShow): CellKey {
  const s = show.trader!.landAt ?? show.trader!.shore;
  const y = Math.round(s.y / CELL_H);
  return keyOf(Math.floor(s.x), y, Math.floor(s.z));
}

function startLoad(st: State, show: TownsShow, l: LoadToCarry): void {
  const tr = show.trader!;
  const play = new LoadPlay(l.g, { x: keyX(l.from) + 0.5, z: keyZ(l.from) + 0.5 }, tr.landAt ?? tr.shore, (id, stop) => show.carried(id, stop));
  const carry: Carry = { play, hands: [] };
  st.carrying.push(carry);
  const board = raidsOf(st.stage).board;
  if (!board?.nav) return;
  const free = board.crowd.people.filter((p) => handy(board, p));
  const c0 = board.centre(l.from);
  free.sort((a, b) => Math.hypot(a.x - c0.x, a.z - c0.z) - Math.hypot(b.x - c0.x, b.z - c0.z) || a.index - b.index);
  const near = free.slice(0, 10);
  const pick = standCells(board, l.from).find((k) => near.some((p) => reaches(board, p, k))) ?? null;
  if (pick === null) return;
  const hands = near.filter((p) => reaches(board, p, pick)).slice(0, rough() ? 1 : Math.min(2, Math.max(1, l.g.crew ?? 2)));
  const shore = shoreCell(st, show);
  hands.forEach((p, i) => {
    const drop = standCells(board, shore).find((k) => reaches(board, p, k)) ?? null;
    const steps: PlanStep[] = [];
    steps.push(board.stepAt(pick, { pose: 'tend', linger: 1.2, load: null, brisk: true, tag: 'lights:load', done: () => void (i === 0 && play.reached(0)) }));
    if (drop !== null)
      steps.push(board.stepAt(drop, { load: 'crate', linger: 0.8, pose: 'tend', brisk: true, tag: 'lights:aboard', done: (q) => {
        q.load = null;
        play.crateAboard();
        tr.deck++;
        if (i === 0 && !play.done) {
          play.reached(1);
          if (l.g.gold > 0) coinsFromCell(st.stage, l.g.stops[l.g.stops.length - 1]!, shore);
        }
      } }));
    const home = board.homeStep(p, { tag: 'lights:load-home', linger: 0.3, load: null });
    if (home) steps.push(home);
    board.claim(p, st.chain);
    board.assign(p, { chain: st.chain, at: 0, steps, fail: () => void (i === 0 && play.finish()) });
  });
  carry.hands = hands;
}

function stepLoads(st: State, show: TownsShow, dt: number): void {
  // A load waits for her to be in (crates go aboard her, not into the sea).
  while (show.loads.length && show.trader && show.trader.boat.state === 'moored') startLoad(st, show, show.loads.shift()!);
  const board = raidsOf(st.stage).board;
  for (const c of [...st.carrying]) {
    const going = c.hands.some((p) => board?.plans.get(p)?.chain === st.chain && p.mode !== 'gone');
    const alone = c.hands.length === 0;
    const was = c.play.done;
    c.play.step(dt, alone);
    if (alone && c.play.done && !was && show.trader) {
      show.trader.deck++;
      if (c.play.g.gold > 0) coinsFromCell(st.stage, c.play.g.stops[c.play.g.stops.length - 1]!, shoreCell(st, show));
    }
    // The hands are home (or were called away): anything not told is told now.
    if (!alone && !going && !c.play.done) c.play.finish();
    if (c.play.done && (!going || alone)) {
      for (const p of c.hands) board?.unclaim(p);
      st.carrying.splice(st.carrying.indexOf(c), 1);
      st.carried++;
    }
  }
}

/** (Neighbours 04) Her crew's pace carrying crates (brisk: the Blocks tile waits for each crate's cards). */
const CARRY_PACE = 1.8;
/** (Neighbours 04) Seconds between one crew member taking up a crate and the next (one by one, the count rising). */
const CARRY_APART = 1.4;

/** Seconds her gangplank takes to slide out (or in). */
const PLANK_TIME = 0.8;

/** A point of her hull's frame (bow +Z) in the world, where she is drawn now. */
function onHull(st: State, p: readonly [number, number, number]): { x: number; y: number; z: number } {
  const m = st.m;
  return { x: m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y: m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, z: m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! };
}

/** Where her plank leaves her rail: the gangway on her side nearest the shore, or her bow. */
function plankTop(st: State, ship: ShipBody, shore: { x: number; z: number }): { x: number; y: number; z: number } {
  const g = ship.rig.gangway;
  const deck = ship.rig.hull.deck(0.9);
  const tries = [onHull(st, [g[0], g[1], g[2]]), onHull(st, [-g[0], g[1], g[2]]), onHull(st, [0, deck + 0.05, ship.rig.bow * 0.82])];
  return tries.sort((a, b) => Math.hypot(a.x - shore.x, a.z - shore.z) - Math.hypot(b.x - shore.x, b.z - shore.z))[0]!;
}

/** Lays the plank from `a` (her rail) toward `b` (the shore), slid out `k` (0 in … 1 out). */
function poseLink(h: InstanceHandle, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, k: number, m: Mat4): void {
  const ex = (b.x - a.x) * k, ey = (b.y - a.y) * k, ez = (b.z - a.z) * k;
  const len = Math.max(0.01, Math.hypot(ex, ey, ez));
  const fx = ex / len, fy = ey / len, fz = ez / len;
  // Across it: level, at right angles to it; up: along × across (so across, up, along turn as x, y, z do).
  let rx = fz, rz = -fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ux = rz * fy, uy = rx * fz - rz * fx, uz = -rx * fy;
  m[0] = rx; m[1] = 0; m[2] = rz; m[3] = 0;
  m[4] = ux; m[5] = uy; m[6] = uz; m[7] = 0;
  m[8] = fx * len; m[9] = fy * len; m[10] = fz * len; m[11] = 0;
  m[12] = a.x + ex / 2; m[13] = a.y + ey / 2; m[14] = a.z + ez / 2; m[15] = 1;
  h.setMatrix(m);
}

/**
 * Her crew: two of them stand on her deck wherever she is drawn. Lying in, her gangplank slides out to the pier
 * or the sand; blocks sold, they carry the crates down it to the pile (on the pier, else by the fire), one each a trip, and come back
 * up it. Cast off, the plank is drawn in.
 */
function stepCrew(st: State, show: TownsShow, dt: number): void {
  const tr = show.trader;
  for (const lot of show.sold.splice(0)) st.ashore += cratesOf(lot.blocks);
  st.carryWait = Math.max(0, st.carryWait - dt);
  const ship = st.ship;
  if (!tr || !ship || !st.drawn) return;
  // The crew on deck (made with her: they never appear from nowhere).
  const spots = ship.rig.crew.length >= 2 ? ship.rig.crew : [[0.2, ship.rig.hull.deck(0.4), ship.rig.hull.z(0.4, 0.3)] as const, [-0.2, ship.rig.hull.deck(0.6), ship.rig.hull.z(0.6, 0.3)] as const];
  while (st.crew.length < 2) {
    const w = new Walker(st.stage, 0x7a0de, st.crew.length + 11);
    w.pace = 1.05;
    st.crew.push({ w, task: 'aboard', crate: false });
  }
  const moored = tr.boat.state === 'moored';
  const ashoreNow = st.crew.some((c) => c.task !== 'aboard');
  st.plank = Math.max(0, Math.min(1, st.plank + (moored || ashoreNow ? dt : -dt) / PLANK_TIME));
  const shore = tr.shore;
  const top = plankTop(st, ship, shore);
  if (st.plank > 0) {
    st.plankH ??= st.stage.spawnMesh(plankMesh(), HIDDEN);
    poseLink(st.plankH, top, shore, easeInOut(st.plank), st.m2);
  } else if (st.plankH) {
    st.plankH.release();
    st.plankH = null;
  }
  const pile = show.pile;
  const down = { x: shore.x, y: shore.y, z: shore.z };
  // (Sea 53) Made fast, one of them comes down to stand by the plank while she lies there, facing the way the player's people come.
  const staying = moored && tr.boat.lie === 0;
  const px = pile.x - shore.x, pz = pile.z - shore.z, pl = Math.hypot(px, pz) || 1, by = Math.min(0.8, pl * 0.6);
  const post = { x: shore.x + (px / pl) * by, z: shore.z + (pz / pl) * by };
  // (Neighbours 04) A wary town's trader comes with no crew on deck: they come up only to carry the crates bought.
  const onDeck = show.pierLife?.()?.crew ?? true;
  st.crew.forEach((c, i) => {
    if (c.task === 'aboard') {
      // On deck at her spot, turned as she is (carried with her).
      const p = spots[i % spots.length]!;
      const on = onHull(st, [p[0], p[1], p[2]]);
      // A crate to carry and the plank out: down it, along to the pile.
      if (st.ashore > 0 && moored && st.plank >= 1 && !c.w.left && st.carryWait <= 0) {
        st.ashore--;
        st.carryWait = CARRY_APART;
        c.crate = true;
        c.w.load = 'crate';
        c.task = 'out';
        // Side by side along the pier's deck (never off its edge), or by the fire.
        const spot = pile.along ? { x: pile.x + pile.along.x * (0.5 - i) * 0.6, z: pile.z + pile.along.z * (0.5 - i) * 0.6 } : { x: pile.x + (i - 0.5) * 0.7, z: pile.z + 0.6 };
        c.w.at(on, st.yaw);
        c.w.pace = CARRY_PACE;
        c.w.walk([top, down, ...st.paths.way(down, spot)]);
      } else if (i === 1 && onDeck && staying && st.ashore === 0 && st.plank >= 1 && !c.w.left) {
        c.task = 'post';
        c.w.at(on, st.yaw);
        c.w.walk([top, down, { ...post, y: shore.y }]);
      } else if (!onDeck) c.w.hide();
      else if (c.w.left <= 0.01) c.w.at(on, st.yaw);
    } else if (c.task === 'out' && c.w.arrived) {
      // Set down at the pile: its cards rise to the Blocks tile (start.ts, `landed`).
      c.crate = false;
      c.w.load = null;
      c.task = 'back';
      st.landed++;
      if (tr.deck > 0) tr.deck--;
      show.landed?.(1);
      const p = spots[i % spots.length]!;
      c.w.walk([...st.paths.way({ x: c.w.x, z: c.w.z }, down), down, top, onHull(st, [p[0], p[1], p[2]])]);
    } else if (c.task === 'post') {
      if (!staying || st.ashore > 0) {
        c.task = 'back';
        const p = spots[i % spots.length]!;
        c.w.walk([down, top, onHull(st, [p[0], p[1], p[2]])]);
      } else if (c.w.arrived) c.w.face(pile.x + px, pile.z + pz);
    } else if (c.task === 'back' && c.w.arrived) c.task = 'aboard';
    c.w.update(dt);
  });
}

// ───────────────────────────────────────────────────────────────── system ──

function release(st: State): void {
  for (const s of st.smoke.values()) for (const p of s.puffs) p.h.release();
  st.smoke.clear();
  for (const b of st.banners.values()) {
    b.pole?.release();
    b.foot.release();
    b.up?.h.release();
    b.down?.h.release();
  }
  st.banners.clear();
  st.ship?.release();
  st.ship = null;
  for (const h of st.deck) h.release();
  st.deck = [];
  for (const c of st.crew) c.w.release();
  st.crew = [];
  releasePierLife(st.stage);
  st.plankH?.release();
  st.plankH = null;
  st.plank = 0;
  for (const c of st.carrying) c.play.finish();
  st.carrying = [];
  st.drawn = null;
}

export default defineSystem<State>({
  id: 'lights.towns',
  order: 43,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, paths: new Paths(), show: null, smoke: new Map(), banners: new Map(), ship: null,
      swell: { heave: 0, roll: 0, pitch: 0 }, yaw: NaN, lastX: 0, lastZ: 0, wake: 0, drawn: null, keep: null, keepRoute: null, deck: [], carrying: [], crew: [], ashore: 0, plank: 0, plankH: null,
      chain: { id: 'lights-trade', sync() {}, offer: () => null, keeps: () => true },
      m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0), carried: 0, landed: 0, carryWait: 0,
    };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    st.paths.sync(next.shape, next.dressing);
  },
  update(st, dt, signals, ctx) {
    const show = townsOf(ctx.stage);
    if (show !== st.show) {
      release(st);
      st.show = show;
    }
    if (!show) return;
    stepSmoke(st, show, dt, signals);
    stepBanners(st, show, dt, signals);
    stepBoat(st, show, dt, signals);
    stepLoads(st, show, dt);
    stepCrew(st, show, dt);
    stepPierLife(st.stage, show, dt, signals);
  },
  dispose(st) {
    release(st);
    states.delete(st.stage);
  },
});
