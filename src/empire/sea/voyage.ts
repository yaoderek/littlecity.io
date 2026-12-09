// The sea as a place to go (design 8.3): the player's flagship on the water, once a frame. Owner: Voyage.
//
// Made by createSea (./index.ts) when an empire is played; runs on session.onFrame. It:
//
//   - keeps the flagship's boat (where she is, her heading, way and sails) and writes it back to the
//     empire's ShipState, so the session knows `flagshipHere` and the save keeps her where she lies;
//   - sails her: from the helm (the helm job sets `steer` and the sail), or by herself toward a point at
//     four times speed ("Sail there"), or not at all (at anchor);
//   - stops her gently at land: every region's land as it now stands (the focus region's world with its
//     docks; other regions as the chart makes them, or as the player left them);
//   - slows her to a crawl outside the waters she is fit for, and says so;
//   - inks what she sees (state.inked) and reports islands found, for the moment (a bell, gulls, the name);
//   - moves the focus to the region she is in once she is past its channel;
//   - offers landfall within 20 squares of a shore: anchored off the nearest beach, or moored at a free dock;
//   - hands the view her and the traders as Vessels.
//
// The empire's state is the ledger's: the flagship's place, inked regions and new ships are written into
// it here (docs/empire/requests/voyage.md asks for methods instead).

import { columnIndex, inColumnBounds, keyX, keyY, keyZ, SEA_Y } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { MAT } from '@/core/world';
import { sampleWind, windFieldAt } from '@/life/signals';
import { islandOf } from '@/terrain/land';
import { CHANNEL, REGION, type Chart, type EmpireState, type Floating, type RegionId, type SeaPos, type ShipState, type StockCount, type StockId, type Vessel } from '../api';
import { cornerOf, middleOf, neighbours, regionAt, regionLand } from '../chart';
import { barrelCoins, bottleRegion, crateStock, REACH, TAKEN_BY_SAILING, thingsOf, type SeaThing } from './floating';
import { directionOf, fitAt, flagshipOf, inkFrom, traderAt } from '../ships';
import { clearAhead, HULL, hullFits, stepBoat, steerToward, type Boat, type SailSetting, type SeaWind } from './sailing';

/** Squares from a landing place (a beach she can anchor off, a free dock) within which Land is offered. */
export const LAND_REACH = 10;

/** What the voyage needs of the running empire (src/empire/session, EmpireSession). */
export interface VoyageSession {
  readonly empire: {
    readonly state: Readonly<EmpireState>;
    readonly chart: Chart;
    mayLeave(): boolean;
    on(e: 'focus', fn: (id: RegionId) => void): () => void;
    pay(coins: number, why: 'barrel', at?: null): void;
  };
  focus(id: RegionId): boolean;
  toRender(p: SeaPos): [number, number];
  toSea(x: number, z: number): SeaPos;
  region(id: RegionId): { world: World; terrain: Terrain };
}

export interface Landing {
  region: RegionId;
  /** Where she lies once landed (sea columns), and the heading she lies at. */
  at: SeaPos;
  heading: number;
  how: 'dock' | 'beach';
  /** The land column she lands at (sea columns). */
  shore: SeaPos;
}

export interface VoyageEvents {
  /** Regions inked just now, nearest first. */
  inked: RegionId[];
  /** An island (not a skerry) came out of the mist. */
  found: RegionId;
  /** She is outside the waters she is fit for (true), or back in them (false). */
  unfit: boolean;
  /** "Sail there" arrived (or was given up: false). */
  arrived: boolean;
  /** Something on the water was taken: what, and what it gave (coins, pieces, a region inked). */
  took: { thing: SeaThing; coins?: number; stock?: StockCount; inked?: RegionId | null };
  /** She lies still by a shoal under gulls: the place to fish from the deck (null: she left it). */
  shoal: SeaThing | null;
}

export interface Voyage {
  /** The flagship's boat, or null with no flagship. */
  readonly boat: Boat | null;
  readonly flagship: ShipState | null;
  /** The player is at the helm. */
  readonly helm: boolean;
  /** "Sail there": where she is sailing herself to, or null; and the way still ahead (sea columns). */
  readonly course: RegionId | null;
  readonly way: readonly SeaPos[];
  /** How hard a shore holds her (0 free, 1 at rest against it). */
  readonly held: number;
  /** She is outside the waters she is fit for. */
  readonly unfit: boolean;
  /** The flagship lies in the focus region. */
  flagshipHere(): boolean;
  /** A one-off line may be shown: true (and counted) the first `times` times in this empire. */
  hintOnce(key: string, times: number): boolean;
  takeHelm(on: boolean): void;
  /** −1 … 1, read each frame while at the helm. */
  steer: number;
  /** The helm's own eyes: her sails are drawn brailed up to the yards' height, so the helmsman sees under them. */
  brailed: boolean;
  /**
   * "Sail there" with the player watching her (the view follows her, and the focus with it). False once the
   * player has looked elsewhere: she sails on by herself and the island under the view stays the focus.
   */
  watched: boolean;
  setSail(s: SailSetting): void;
  /** "Sail there" (design 8.3): she sails herself to that island at four times speed. False: she cannot. */
  sailTo(region: RegionId): boolean;
  /** The landing within reach, if any. */
  landing(): Landing | null;
  /** Lands: she lies at the landing, the focus moves there. False: nothing in reach. */
  land(): Landing | null;
  /** Her place in render space, and her heading. */
  renderPose(): { x: number; z: number; heading: number } | null;
  /** The vessels to draw: hers and the traders'. */
  vessels(): Vessel[];
  /** What is solid to a hull at a sea column. */
  solid(sx: number, sz: number): boolean;
  /** The wind where she is. */
  wind(): SeaWind;
  /** Things on the water near the focus region, in render space, not yet taken. */
  floating(): Floating[];
  /** The flagship was replaced or given (a new ship joined): pick her up. */
  refresh(): void;
  on<E extends keyof VoyageEvents>(e: E, fn: (v: VoyageEvents[E]) => void): () => void;
  /** Once a frame (session.onFrame). */
  frame(dt: number): void;
  dispose(): void;
}

interface Held {
  world: World | null;
  terrain: Terrain;
  /** 1 where a hull cannot go: land, or a block at the water's level. */
  mask: Uint8Array;
}

/**
 * "Sail there"'s way (design 8.3): out to the nearest corner of the channels of the region she is in, along
 * the channels (open water by the chart's promise) to the corner of the island's region nearest her, then in
 * to the island. Straight in when she is already in its region.
 */
export function channelRoute(from: SeaPos, to: RegionId): SeaPos[] {
  const mid = middleOf(to);
  const r0 = regionAt(from);
  if (r0 === null || r0 === to) return [mid];
  const corners = (id: RegionId): SeaPos[] => {
    const c = cornerOf(id);
    return [c, { sx: c.sx + REGION, sz: c.sz }, { sx: c.sx, sz: c.sz + REGION }, { sx: c.sx + REGION, sz: c.sz + REGION }];
  };
  const dist = (a: SeaPos, b: SeaPos): number => Math.hypot(a.sx - b.sx, a.sz - b.sz);
  const pick = (list: SeaPos[], score: (p: SeaPos) => number): SeaPos => list.reduce((a, b) => (score(b) < score(a) ? b : a));
  const c0 = pick(corners(r0), (p) => dist(from, p) + dist(p, mid));
  const c1 = pick(corners(to), (p) => dist(c0, p) + dist(p, mid) * 0.5);
  const way: SeaPos[] = [c0];
  // Along the channels: across, then down (each leg follows one channel).
  if (c0.sx !== c1.sx && c0.sz !== c1.sz) way.push({ sx: c1.sx, sz: c0.sz });
  if (c0.sx !== c1.sx || c0.sz !== c1.sz) way.push(c1);
  way.push(mid);
  return way;
}

/** Writes into the empire's state (the ledger's record): see the header. */
const mutable = (s: Readonly<EmpireState>): EmpireState => s as EmpireState;

export function createVoyage(session: VoyageSession): Voyage {
  const { empire } = session;
  const chart = empire.chart;
  const state = (): EmpireState => mutable(empire.state);
  const listeners = new Map<string, Set<(v: never) => void>>();
  const emit = <E extends keyof VoyageEvents>(e: E, v: VoyageEvents[E]): void => {
    for (const fn of listeners.get(e) ?? []) (fn as (v: VoyageEvents[E]) => void)(v);
  };
  const held = new Map<RegionId, Held>();

  let ship: ShipState | null = null;
  let boat: Boat | null = null;
  let atHelm = false;
  let course: RegionId | null = null;
  let courseTo: SeaPos | null = null;
  /** "Sail there"'s way: corners of the channels (always open water), then the island. */
  let waypoints: SeaPos[] = [];
  /** Where she is being warped to, clear of what was built round her. */
  let nudgeTo: SeaPos | null = null;
  /** The nearest place her whole hull fits at this heading, rings outward. */
  const clearNear = (p: SeaPos, heading: number, kind: ShipState['kind']): SeaPos | null => {
    for (let r = 0.5; r <= 12; r += 0.5) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const q = { sx: p.sx + Math.cos(a) * r, sz: p.sz + Math.sin(a) * r };
        if (hullFits(solid, kind, q, heading)) return q;
      }
    }
    return null;
  };
  /** Seconds "Sail there" has made no way. */
  let stuck = 0;
  let holding = 0;
  let unfit = false;
  let lastRegion: RegionId | null = null;
  const offFocus = empire.on('focus', (id) => {
    // The region left may have changed under the player's hand: its mask is made again when next needed.
    for (const k of [...held.keys()]) if (k !== id && held.get(k)!.world) held.delete(k);
  });

  const pickUp = (): void => {
    ship = flagshipOf(state());
    boat = ship ? { pos: { ...ship.at }, heading: ship.heading, speed: 0, sail: 0 } : null;
  };
  pickUp();

  /** A region's hull mask: land (with the player's reshaping) and anything at the water's level. */
  const maskOf = (id: RegionId): Uint8Array => {
    const focus = id === empire.state.at;
    const saved = state().regions[id]?.world;
    let h = held.get(id);
    if (focus || saved) {
      const r = session.region(id);
      if (h && h.world === r.world) return h.mask;
      const land = islandOf(r.world, r.terrain);
      const mask = new Uint8Array(REGION * REGION);
      for (let i = 0; i < mask.length; i++) mask[i] = land.height[i]! > 0 ? 1 : 0;
      for (const cell of r.world.blocks.keys()) if (keyY(cell) === 0) mask[columnIndex(keyX(cell), keyZ(cell))] = 1;
      h = { world: r.world, terrain: land, mask };
      held.set(id, h);
      return mask;
    }
    if (h) return h.mask;
    const land = regionLand(chart, id);
    const mask = new Uint8Array(REGION * REGION);
    for (let i = 0; i < mask.length; i++) mask[i] = land.height[i]! > 0 ? 1 : 0;
    held.set(id, { world: null, terrain: land, mask });
    return mask;
  };

  const solid = (sx: number, sz: number): boolean => {
    const id = regionAt({ sx, sz });
    if (id === null) return true; // the edge of the sea is a shore nobody passes
    const c = cornerOf(id);
    const x = Math.floor(sx - c.sx), z = Math.floor(sz - c.sz);
    if (x < CHANNEL || z < CHANNEL || x >= REGION - CHANNEL || z >= REGION - CHANNEL) return false;
    return maskOf(id)[columnIndex(x, z)] === 1;
  };

  const wind = (): SeaWind => {
    if (!boat) return { dirX: 1, dirZ: 0, strength: 0.5 };
    const [x, z] = session.toRender(boat.pos);
    const seed = session.region(empire.state.at).world.seed;
    const w = sampleWind(windFieldAt(seed, empire.state.calendar), x, z);
    return { dirX: w.dirX, dirZ: w.dirZ, strength: w.strength };
  };

  /** The nearest place to land in the region she is in, within reach: a free dock, else a beach. */
  const landing = (): Landing | null => {
    if (!boat) return null;
    const id = regionAt(boat.pos);
    if (id === null) return null;
    const c = cornerOf(id);
    const mask = maskOf(id);
    const terrain = held.get(id)!.terrain;
    const world = held.get(id)!.world;
    const bx = boat.pos.sx - c.sx, bz = boat.pos.sz - c.sz;
    let best = null as Landing | null;
    let bestD = LAND_REACH;
    const kind = ship?.kind ?? 'cog';
    const [L, B] = HULL[kind];
    /** A place she may lie: her middle (region columns, fractional) and heading, her whole hull clear. */
    const consider = (x: number, z: number, heading: number, how: 'dock' | 'beach', shoreX: number, shoreZ: number): void => {
      const d = Math.hypot(x - bx, z - bz);
      // A dock is better than a beach at the same distance.
      const score = d - (how === 'dock' ? 4 : 0);
      if (score >= bestD) return;
      const at = { sx: c.sx + x, sz: c.sz + z };
      const h = ((heading % 360) + 360) % 360;
      if (!hullFits(solid, kind, at, h)) return;
      bestD = score;
      best = { region: id, at, heading: h, how, shore: { sx: c.sx + shoreX + 0.5, sz: c.sz + shoreZ + 0.5 } };
    };
    const headingOf = (dx: number, dz: number): number => (Math.atan2(-dx, -dz) * 180) / Math.PI;
    // Docks of the region's world: she lies alongside, parallel to the dock's open side, a hand's breadth off.
    if (world) {
      for (const [cell, b] of world.blocks) {
        if (b.kind !== 'dock' || keyY(cell) !== 0) continue;
        const x = keyX(cell), z = keyZ(cell);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (!inColumnBounds(x + dx, z + dz) || mask[columnIndex(x + dx, z + dz)]) continue;
          const off = 0.5 + B / 2 + 0.15;
          for (const side of [1, -1]) consider(x + 0.5 + dx * off, z + 0.5 + dz * off, headingOf(-dz * side, dx * side), 'dock', x, z);
        }
      }
    }
    // Beaches: land at level 1 beside open water; she lies bow to the shore, her bow a little off the sand.
    for (let z = CHANNEL; z < REGION - CHANNEL; z++) {
      for (let x = CHANNEL; x < REGION - CHANNEL; x++) {
        const i = columnIndex(x, z);
        if (terrain.height[i] !== 1 || mask[i] !== 1) continue;
        const sand = terrain.material[i] === MAT.sand;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (!inColumnBounds(x + dx, z + dz) || mask[columnIndex(x + dx, z + dz)]) continue;
          for (const out of [0.5 + L / 2 + 0.3, 0.5 + L / 2 + 1.3]) {
            const px = x + 0.5 + dx * out, pz = z + 0.5 + dz * out;
            if (Math.hypot(px - bx, pz - bz) + (sand ? 0 : 2) >= bestD) continue;
            consider(px, pz, headingOf(-dx, -dz), 'beach', x, z);
          }
        }
      }
    }
    return best;
  };

  const writeBack = (): void => {
    if (!ship || !boat) return;
    ship.at = { sx: boat.pos.sx, sz: boat.pos.sz };
    ship.heading = boat.heading;
  };

  const inkHere = (): void => {
    if (!ship || !boat) return;
    const fresh = inkFrom(state(), ship.kind, boat.pos);
    if (!fresh.length) return;
    emit('inked', fresh);
    for (const id of fresh) if (chart.regions[id]!.bounty !== 'skerry') emit('found', id);
  };

  /** Past the channel of the region she is in: the focus follows her there. */
  const follow = (): void => {
    if (!boat) return;
    const id = regionAt(boat.pos);
    if (id === null || id === empire.state.at) return;
    const c = cornerOf(id);
    const x = boat.pos.sx - c.sx, z = boat.pos.sz - c.sz;
    if (x < CHANNEL || z < CHANNEL || x > REGION - CHANNEL || z > REGION - CHANNEL) return;
    if (!empire.mayLeave()) return;
    session.focus(id);
  };

  // ── the raiders' longships on their beach ──
  const beached = new Map<RegionId, { at: SeaPos; heading: number }[]>();
  const longshipsOf = (id: RegionId): { at: SeaPos; heading: number }[] => {
    let list = beached.get(id);
    if (list) return list;
    list = [];
    const r = session.region(id);
    const t = r.terrain;
    const c = cornerOf(id);
    // The camp: the middle of its walls.
    let wx = 0, wz = 0, n = 0;
    for (const [cell, b] of r.world.blocks) if (b.kind === 'wall' || b.kind === 'tower') { wx += keyX(cell); wz += keyZ(cell); n++; }
    const mx = n ? wx / n : REGION / 2, mz = n ? wz / n : REGION / 2;
    const spots: { x: number; z: number; d: number; dx: number; dz: number }[] = [];
    for (let z = CHANNEL + 1; z < REGION - CHANNEL - 1; z++) {
      for (let x = CHANNEL + 1; x < REGION - CHANNEL - 1; x++) {
        if (t.height[columnIndex(x, z)] !== 0) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const j = columnIndex(x + dx, z + dz);
          if (t.height[j] !== 1 || t.material[j] !== MAT.sand) continue;
          spots.push({ x, z, d: Math.hypot(x - mx, z - mz), dx, dz });
        }
      }
    }
    spots.sort((a, b) => a.d - b.d);
    for (const p of spots) {
      if (list.length >= 3) break;
      if (list.some((l) => Math.hypot(l.at.sx - (c.sx + p.x), l.at.sz - (c.sz + p.z)) < 3)) continue;
      // Her bow run up onto the sand.
      list.push({ at: { sx: c.sx + p.x + 0.5 + p.dx * 0.45, sz: c.sz + p.z + 0.5 + p.dz * 0.45 }, heading: ((Math.atan2(-p.dx, -p.dz) * 180) / Math.PI + 360) % 360 });
    }
    beached.set(id, list);
    return list;
  };

  // ── things on the water ──
  const things = new Map<RegionId, SeaThing[]>();
  const thingsIn = (id: RegionId): SeaThing[] => {
    let list = things.get(id);
    if (!list) {
      maskOf(id);
      list = thingsOf(chart, id, held.get(id)?.terrain ?? regionLand(chart, id));
      things.set(id, list);
    }
    return list;
  };
  const isTaken = (key: string): boolean => (state().taken ?? []).includes(key);
  let shoal: SeaThing | null = null;
  const take = (t: SeaThing): void => {
    const s = state();
    (s.taken ??= []).push(t.key);
    if (t.kind === 'barrel') {
      const coins = barrelCoins(chart, t);
      empire.pay(coins, 'barrel', null);
      emit('took', { thing: t, coins });
    } else if (t.kind === 'crate') {
      const stock = crateStock(chart, t);
      for (const [k, n] of Object.entries(stock) as [StockId, number][]) s.owned[k] = (s.owned[k] ?? 0) + n;
      emit('took', { thing: t, stock });
    } else if (t.kind === 'bottle') {
      const to = bottleRegion(chart, t, new Set(s.inked));
      if (to !== null) s.inked.push(to);
      emit('took', { thing: t, inked: to });
      if (to !== null) emit('found', to);
    }
  };
  /** What lies round her: taken as she sails over it; a rock takes her way; a shoal is offered when she lies still. */
  const waterAround = (dt: number): void => {
    if (!boat) return;
    const here = regionAt(boat.pos);
    if (here === null) return;
    let still: SeaThing | null = null;
    for (const id of [here, ...neighbours(here)]) {
      for (const t of thingsIn(id)) {
        const d = Math.hypot(t.at.sx - boat.pos.sx, t.at.sz - boat.pos.sz);
        if (d > 5) continue;
        if (TAKEN_BY_SAILING.has(t.kind) && d < REACH && !isTaken(t.key)) take(t);
        else if (t.kind === 'rock' && d < REACH) boat.speed *= Math.max(0, 1 - 1.6 * dt);
        else if (t.kind === 'gulls' && d < 5 && boat.speed < 0.6) still = t;
      }
    }
    if (still !== shoal) {
      shoal = still;
      emit('shoal', shoal);
    }
  };

  const v: Voyage = {
    get boat() {
      return boat;
    },
    get flagship() {
      return ship;
    },
    get helm() {
      return atHelm;
    },
    get course() {
      return course;
    },
    get way() {
      return waypoints;
    },
    get held() {
      return holding;
    },
    get unfit() {
      return unfit;
    },
    steer: 0,
    brailed: false,
    watched: true,
    hintOnce(key, times) {
      const h = (state().hints ??= {});
      if ((h[key] ?? 0) >= times) return false;
      h[key] = (h[key] ?? 0) + 1;
      return true;
    },
    flagshipHere() {
      return !!boat && regionAt(boat.pos) === empire.state.at;
    },
    takeHelm(on) {
      atHelm = on;
      // Taking the helm ends "Sail there": she is yours to steer.
      if (on) {
        course = null;
        courseTo = null;
        waypoints = [];
      }
      v.steer = 0;
      if (on && boat && boat.sail === 0 && !course) boat.sail = 1;
    },
    setSail(s) {
      if (boat) boat.sail = s;
    },
    sailTo(region) {
      if (!boat || !ship) return false;
      if (!state().inked.includes(region)) return false;
      if (!empire.mayLeave() && region !== empire.state.at) return false;
      course = region;
      // Aim at the island's middle; she stops off its shore, where the Land button is.
      courseTo = middleOf(region);
      waypoints = channelRoute(boat.pos, region);
      boat.sail = 2;
      return true;
    },
    landing,
    land() {
      const l = landing();
      if (!l || !boat) return null;
      course = null;
      courseTo = null;
      boat.pos = { ...l.at };
      boat.heading = l.heading;
      boat.speed = 0;
      boat.sail = 0;
      writeBack();
      if (l.region !== empire.state.at) session.focus(l.region);
      return l;
    },
    renderPose() {
      if (!boat) return null;
      const [x, z] = session.toRender(boat.pos);
      return { x, z, heading: boat.heading };
    },
    vessels() {
      const out: Vessel[] = [];
      for (const s of state().ships) {
        const mine = s === ship && boat;
        const p = mine ? { at: boat!.pos, heading: boat!.heading, sailing: boat!.speed > 0.05 } : traderAt(s);
        const [x, z] = session.toRender(p.at);
        const speed = mine ? boat!.speed : p.sailing ? 8 : 0;
        const set = mine ? [0, 0.5, 1][boat!.sail]! : p.sailing ? 1 : 0;
        const sail = mine && v.brailed ? Math.min(set, 0.12) : set;
        out.push({ id: s.id, kind: s.kind, x, z, heading: p.heading, sail, speed });
      }
      // The raiders' longships, drawn up on their nest's beach, near the focus.
      const at = empire.state.at;
      for (const id of [at, ...neighbours(at, 2)]) {
        if (chart.regions[id]!.bounty !== 'nest') continue;
        longshipsOf(id).forEach((l, k) => {
          const [x, z] = session.toRender(l.at);
          out.push({ id: 100000 + id * 4 + k, kind: 'longship', x, z, heading: l.heading, sail: 0, speed: 0 });
        });
      }
      return out;
    },
    solid,
    wind,
    floating() {
      const out: Floating[] = [];
      const at = empire.state.at;
      for (const id of [at, ...neighbours(at, 2)]) {
        thingsIn(id).forEach((t, n) => {
          if (TAKEN_BY_SAILING.has(t.kind) && isTaken(t.key)) return;
          const [x, z] = session.toRender(t.at);
          // Stable while it floats: the view keeps each thing's drawing by its id.
          out.push({ id: id * 64 + n + 1, kind: t.kind, x, z });
        });
      }
      return out;
    },
    refresh() {
      const was = ship;
      pickUp();
      if (was !== ship) {
        course = null;
        atHelm = false;
      }
    },
    on(e, fn) {
      let set = listeners.get(e);
      if (!set) listeners.set(e, (set = new Set()));
      set.add(fn as (v: never) => void);
      return () => void set!.delete(fn as (v: never) => void);
    },
    frame(dt) {
      if (flagshipOf(state()) !== ship) v.refresh();
      if (!boat || !ship) return;
      const fit = fitAt(ship.kind, boat.pos);
      if (fit === unfit) {
        unfit = !fit;
        emit('unfit', unfit);
      }
      if (course !== null && courseTo) {
        // Along the channels to the island, slowing at each corner to make the turn.
        while (waypoints.length > 1 && Math.hypot(waypoints[0]!.sx - boat.pos.sx, waypoints[0]!.sz - boat.pos.sz) < 5) waypoints.shift();
        const next = waypoints[0] ?? courseTo;
        const d = Math.hypot(next.sx - boat.pos.sx, next.sz - boat.pos.sz);
        const cap = waypoints.length > 1 ? 4 + d * 1.2 : Infinity;
        const steer = steerToward(boat, next, solid);
        holding = stepBoat(boat, ship.kind, { steer }, wind(), solid, dt, { fit, auto: true, cap });
        // Held against a shore for a while: she backs off to the clearer side and tries again from there.
        stuck = boat.speed < 0.6 ? stuck + dt : 0;
        if (stuck > 1.5) {
          stuck = 0;
          let best: SeaPos | null = null, bestClear = -1;
          for (const off of [100, -100, 150, -150, 60, -60]) {
            const clear = clearAhead(solid, boat.pos, boat.heading + off, 12);
            if (clear > bestClear) {
              bestClear = clear;
              const [dx, dz] = directionOf(boat.heading + off);
              best = { sx: boat.pos.sx + dx * Math.min(10, clear - 1), sz: boat.pos.sz + dz * Math.min(10, clear - 1) };
            }
          }
          if (best) waypoints.unshift(best);
        }
        const there = regionAt(boat.pos) === course && landing() !== null && (holding > 0.95 || Math.hypot(boat.pos.sx - courseTo.sx, boat.pos.sz - courseTo.sz) < 16);
        if (there) {
          boat.sail = 0;
          boat.speed = Math.min(boat.speed, 2);
          course = null;
          courseTo = null;
          waypoints = [];
          emit('arrived', true);
        }
      } else if (atHelm) {
        holding = stepBoat(boat, ship.kind, { steer: v.steer }, wind(), solid, dt, { fit });
      } else if (boat.speed > 0) {
        // Left to herself she lets go her sheets and drifts to a stop.
        boat.sail = 0;
        holding = stepBoat(boat, ship.kind, { steer: 0 }, wind(), solid, dt, { fit });
      }
      // The town built over where she lies (a quay, a dock run out under her): she is warped to the nearest
      // water her whole hull fits in, as the harbour's own ships are nudged aside, never left in it.
      if (!course && !atHelm && boat.speed < 0.05) {
        if (!hullFits(solid, ship.kind, boat.pos, boat.heading)) nudgeTo ??= clearNear(boat.pos, boat.heading, ship.kind);
        if (nudgeTo) {
          const dx = nudgeTo.sx - boat.pos.sx, dz = nudgeTo.sz - boat.pos.sz, d = Math.hypot(dx, dz);
          const step = Math.min(d, 1.5 * dt);
          boat.pos = d > 1e-6 ? { sx: boat.pos.sx + (dx / d) * step, sz: boat.pos.sz + (dz / d) * step } : nudgeTo;
          if (d <= step) nudgeTo = null;
        }
      } else nudgeTo = null;
      waterAround(dt);
      writeBack();
      const here = regionAt(boat.pos);
      if (here !== lastRegion) {
        lastRegion = here;
        inkHere();
      }
      if (atHelm || (course !== null && v.watched)) follow();
    },
    dispose() {
      offFocus();
      listeners.clear();
      held.clear();
      things.clear();
    },
  };
  // What she sees where she lies is inked from the start.
  const first = v.boat;
  if (first) {
    lastRegion = regionAt(first.pos);
    inkHere();
  }
  return v;
}

/** The water's level, for the eye and the painter. */
export const WATER_Y = SEA_Y;
