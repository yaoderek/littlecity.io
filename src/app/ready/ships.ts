// Prepared scenes of Stage 4's ships (docs/lights/HOW-TO-WORK.md, "Prepared scenes"). Owner: Ships.
//
//   shipyard-town  (was `shipyard` till Sea 34, whose `ready=shipyard` is a first yard of four Docks:
//             ../../life/lights/ships/scenes/shipyard.scene.ts) chapter 5: the town of `ready=town` played on through chapter 4 (the raid scene's way: her deals, a
//             gift, the raid seen off and reported as the defence reports it), a shipyard built on the shore by
//             real edits (a dock three wide running six out, a warehouse at its land end for the timber); 1,500
//             gold; nothing on the slip. The camera on the slip: tap it and build.
//   launch    the same, a cog paid for (the rules' `buildShip`) and played on until ten seconds from her launch
//   route     the same, two cogs built and launched one after the other; then both survivor towns made friendly by
//             gifts over town days (clear of the drift); the first cog sent to the second town (`sendTrader`) and
//             plying; the second idle at the quay; the first town friendly with no route: send her there
//
// Reached from src/app/lights-ready.ts (one marked line in SCENES and one in readyScene). Made the honest way: the
// Stage's builder with the light's gate on, the rules' own calls. WRITTEN (named where written): gold in hand; the
// ships' clock moved with the save's (their `startedAt` is clock ms; the save's clock is set to the page's); where
// the idle cog lies (`state.ships.lying`, the shell's own save of where she was left).

import { columnIndex, key, keyX, keyY, keyZ } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { hullOf } from '@/empire/voyage/sailing';
import { sweep } from '@/empire/voyage/voyage';
import { landingFor } from '@/life/lights/towns/landing';
import { SHIP_SIGHT } from '@/life/lights/ships/start';
import { traderWay } from '@/world/big/towns';
import { setBuildGate } from '@/world/world';
import type { Ready, Scene, Stage } from '../lights-ready';
import { raidFrom } from '../lights-ready';

export type ShipSceneId = 'shipyard-town' | 'launch' | 'route';

export const SHIP_SCENES: readonly (Scene & { id: ShipSceneId })[] = [
  { id: 'shipyard-town', name: 'The shipyard in a chapter 5 town', sees: 'Chapter 5: the town with a shipyard of four pieces on the shore (slip, quay, timber shed, sail loft), nothing on the slip, 1,500 gold: click it and build a ship.' },
  { id: 'launch', name: 'A launch', sees: 'A cog finished on the slip, the yard’s people by her: in ten seconds she slides down the ways with a splash and lies off the yard.' },
  { id: 'route', name: 'A cog’s route', sees: 'One cog setting out on her route to a friendly town (a dotted line on the map); a second lying idle at the quay: tap her and send her to the other.' },
];

/** Where the shipyard was built: its dock's land end and the way out to sea (columns), the warehouse's cells. */
export interface YardSite {
  /** The middle of the slip's land end, and the way out to sea. */
  x: number;
  z: number;
  dx: number;
  dz: number;
  n: number;
}

const DIRS: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * A shipyard by real edits on the landing's shore, nearest the fire: a dock 3 wide running `n` out from the shore
 * (its land end against level land, open water along its sides and past its end), and a warehouse of two storeys
 * (3 × 2) a column back from its land end. Tried at each fitting place in turn until the rules see a shipyard.
 */
export function buildYard(st: Stage, n = 6): YardSite | null {
  const size = st.g.plan.size;
  const H = (x: number, z: number): number => (x < 1 || z < 1 || x >= size - 1 || z >= size - 1 ? -1 : (st.g.terrain.height[columnIndex(x, z)] ?? -1));
  const taken = (x: number, z: number): boolean => {
    for (let y = 0; y <= 6; y++) if (st.b.world.blocks.has(key(x, y, z))) return true;
    return false;
  };
  const sites: (YardSite & { d: number; level: number })[] = [];
  const f = st.fire;
  for (let z = f.z - 26; z <= f.z + 26; z++)
    for (let x = f.x - 26; x <= f.x + 26; x++)
      for (const [dx, dz] of DIRS) {
        // (x, z): the middle of the land end; across: (-dz, dx).
        const ax = -dz, az = dx;
        let ok = true;
        let level = -1;
        for (let k = -1; k <= 1 && ok; k++) {
          const lx = x + ax * k - dx, lz = z + az * k - dz;
          const h = H(lx, lz);
          if (h <= 0 || (level >= 0 && h !== level)) ok = false;
          level = h;
        }
        for (let i = 0; i < n + 2 && ok; i++)
          for (let k = -2; k <= 2 && ok; k++) {
            const cx = x + dx * i + ax * k, cz = z + dz * i + az * k;
            // The dock (|k| ≤ 1, i < n) on clear water, and water beside it and past its end.
            if (Math.abs(k) === 2 && i === 0) continue;
            if (H(cx, cz) !== 0 || taken(cx, cz)) ok = false;
            // The dock itself within the light (the mist's gate refuses it otherwise).
            if (ok && Math.abs(k) <= 1 && i < n && !st.field.clear(cx, cz)) ok = false;
          }
        // The warehouse: 3 × 2 on the same level, one column back from the land end.
        for (let b = 2; b <= 3 && ok; b++)
          for (let k = -1; k <= 1 && ok; k++) {
            const hx = x - dx * b + ax * k, hz = z - dz * b + az * k;
            if (H(hx, hz) !== level || taken(hx, hz)) ok = false;
          }
        // Rather where the water past the slip's end is in the light too (she is launched into it and lies by it).
        let lit = 0;
        for (let i = n; ok && i < n + 6; i++) if (H(x + dx * i, z + dz * i) === 0 && st.field.clear(x + dx * i, z + dz * i)) lit++;
        if (ok) sites.push({ x, z, dx, dz, n, d: Math.hypot(x - f.x, z - f.z) - lit * 4, level });
      }
  sites.sort((a, b) => a.d - b.d);
  setBuildGate((edit) => mayBuild(st.field, edit));
  try {
    for (const s of sites.slice(0, 12)) {
      const was = st.b.world;
      const ax = -s.dz, az = s.dx;
      try {
        for (let i = 0; i < n; i++) for (let k = -1; k <= 1; k++) st.b.block('dock', s.x + s.dx * i + ax * k, 0, s.z + s.dz * i + az * k);
        for (let b = 2; b <= 3; b++)
          for (let k = -1; k <= 1; k++) for (let fl = 0; fl < 2; fl++) st.b.block('house', s.x - s.dx * b + ax * k, s.level + fl, s.z - s.dz * b + az * k, { color: 7 });
      } catch {
        st.b.world = was;
        continue;
      }
      st.look();
      if (st.e.yards().length > 0) return { x: s.x, z: s.z, dx: s.dx, dz: s.dz, n };
      st.b.world = was;
      st.look();
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

/**
 * The shipyard of four pieces (Sea 06) by real edits on the landing's shore, nearest the fire: a slip two wide
 * running six out from the shore, a quay two wide and four long along the shore beside the slip's head, and behind
 * them on level land a timber shed (2 × 2, one storey) behind the slip and a sail loft (2 × 2, two storeys) behind
 * the quay. Tried at each fitting place in turn until the rules see a shipyard.
 */
export function buildPieces(st: Stage, n = 6): YardSite | null {
  const size = st.g.plan.size;
  const H = (x: number, z: number): number => (x < 1 || z < 1 || x >= size - 1 || z >= size - 1 ? -1 : (st.g.terrain.height[columnIndex(x, z)] ?? -1));
  const taken = (x: number, z: number): boolean => {
    for (let y = 0; y <= 6; y++) if (st.b.world.blocks.has(key(x, y, z))) return true;
    return false;
  };
  const sites: (YardSite & { d: number; level: number; ax: number; az: number })[] = [];
  const f = st.fire;
  for (let z = f.z - 26; z <= f.z + 26; z++)
    for (let x = f.x - 26; x <= f.x + 26; x++)
      for (const [dx, dz] of DIRS)
        for (const side of [1, -1]) {
          const ax = -dz * side, az = dx * side;
          const at = (i: number, k: number): [number, number] => [x + dx * i + ax * k, z + dz * i + az * k];
          let ok = true;
          const level = H(...at(-1, 0));
          if (level <= 0) continue;
          // The houses' 2 × 4 behind the slip and the quay, level and free; the land behind the rest of the quay.
          for (let i = -2; i <= -1 && ok; i++) for (let k = 0; k <= 3 && ok; k++) if (H(...at(i, k)) !== level || taken(...at(i, k))) ok = false;
          for (let k = 4; k <= 5 && ok; k++) if (H(...at(-1, k)) <= 0) ok = false;
          // The slip (k 0–1, i 0…n−1) and the quay (k 2–5, i 0–1) on clear, lit water; open water beside the slip and past it.
          for (let i = 0; i < n + 2 && ok; i++)
            for (let k = -1; k <= 6 && ok; k++) {
              const dock = (k <= 1 && k >= 0 && i < n) || (k >= 2 && k <= 5 && i <= 1);
              const beside = (k === -1 || k === 2) && i >= 2;
              if (!dock && !beside && !(i >= n && k >= 0 && k <= 1)) continue;
              if (H(...at(i, k)) !== 0 || taken(...at(i, k))) ok = false;
              if (ok && dock && !st.field.clear(...at(i, k))) ok = false;
            }
          let lit = 0;
          for (let i = n; ok && i < n + 6; i++) if (H(...at(i, 0)) === 0 && st.field.clear(...at(i, 0))) lit++;
          if (ok) sites.push({ x, z, dx, dz, n, ax, az, d: Math.hypot(x - f.x, z - f.z) - lit * 4, level });
        }
  sites.sort((a, b) => a.d - b.d);
  // The water as the shell tells the rules it (src/app/lights.ts: `setWater`): the slip and the quay are read by it.
  st.e.setWater((x, z) => H(x, z) === 0);
  setBuildGate((edit) => mayBuild(st.field, edit));
  try {
    for (const s of sites.slice(0, 12)) {
      const was = st.b.world;
      const at = (i: number, k: number): [number, number] => [s.x + s.dx * i + s.ax * k, s.z + s.dz * i + s.az * k];
      try {
        for (let i = 0; i < n; i++) for (let k = 0; k <= 1; k++) st.b.block('dock', at(i, k)[0], 0, at(i, k)[1]);
        for (let i = 0; i <= 1; i++) for (let k = 2; k <= 5; k++) st.b.block('dock', at(i, k)[0], 0, at(i, k)[1]);
        for (let i = -2; i <= -1; i++)
          for (let k = 0; k <= 3; k++) for (let fl = 0; fl < (k >= 2 ? 2 : 1); fl++) st.b.block('house', at(i, k)[0], s.level + fl, at(i, k)[1], { color: k >= 2 ? 0 : 7 });
      } catch {
        st.b.world = was;
        continue;
      }
      st.look();
      const before = st.e.yards().length;
      if (before > 0) {
        // The slip's middle line runs between its two columns.
        return { x: s.x + s.ax * 0.5, z: s.z + s.az * 0.5, dx: s.dx, dz: s.dz, n };
      }
      st.b.world = was;
      st.look();
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

/** Chapter 5 from the raid scene: the raid seen off (reported as the defence reports it), the yard built. */
export function chapter5(st: Stage, pieces = false): YardSite | null {
  raidFrom(st, 4);
  for (let i = 0; i < 4 * 60 && st.e.raiding === null; i++) st.tick(0.25);
  const id = st.e.raiding;
  if (id !== null) st.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
  st.tick(1);
  // WRITTEN: what the town earned meanwhile (the yard's warehouse is two storeys of blocks; the fire built up to
  // its top, its light out over the water the yard is built on).
  st.grant({ blocks: 40, gold: 400 });
  st.feedFire();
  const site = pieces ? buildPieces(st) : buildYard(st);
  st.look();
  st.tick(1);
  return site;
}

/**
 * The raid due next, played to and seen off (reported as the defence reports it), the game touched as a player
 * touches it: so a scene that played on for many minutes does not open on raiders (the next comes 12 minutes on).
 */
function seeOffNextRaid(st: Stage): void {
  for (let i = 0; i < 4 * 800 && st.e.raiding === null; i++) {
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
  }
  const id = st.e.raiding;
  if (id !== null) st.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
  st.tick(1);
}

/**
 * Her route explored as she has sailed it (the fleet's sweep along it, SHIP_SIGHT either side): the quay the
 * towns' trader lands at, the way over open water to the town's pier. A road of open water on the sea and the map.
 */
function exploreRoute(st: Stage, town: string): boolean {
  const plan = st.g.plan;
  const size = plan.size;
  const t = plan.towns?.find((x) => x.id === town);
  if (!t) return false;
  const atSea = new Set<number>();
  const docks = new Set<number>();
  for (const [c, b] of st.b.world.blocks) {
    if (keyY(c) !== 0) continue;
    atSea.add(keyX(c) + keyZ(c) * size);
    if (b.kind === 'dock' && !(plan.towns ?? []).some((o) => Math.hypot(keyX(c) - o.x, keyZ(c) - o.z) <= 14)) docks.add(keyX(c) + keyZ(c) * size);
  }
  const q = landingFor(plan, st.g.terrain.height, atSea, (x, z) => st.field.clear(x, z), docks);
  if (!q) return false;
  const way = traderWay(st.g.terrain.height, size, atSea, q.open, Math.floor(t.berth.x) + Math.floor(t.berth.z) * size);
  if (!way) return false;
  let last: { x: number; z: number } | null = null;
  for (const c of [q.water, ...way]) {
    const p = { x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 };
    sweep(st.field, last, p, SHIP_SIGHT);
    last = p;
  }
  return true;
}

/** The middle of the slip (where the camera looks), from its site. */
function slipMiddle(s: YardSite): { x: number; z: number } {
  return { x: s.x + 0.5 + s.dx * s.n * 0.5, z: s.z + 0.5 + s.dz * s.n * 0.5 };
}

/** Plays on until the ship on the slip is launched (the rules' clock). */
function launchOn(st: Stage, yard: string): number | null {
  const was = new Set(st.e.ships().map((s) => s.id));
  if (!st.e.buildShip(yard, 'cog')) return null;
  const id = st.e.ships().find((s) => !was.has(s.id))!.id;
  for (let i = 0; i < 4 * 400 && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
  return id;
}

/** How far over friendly the befriended towns are left: a day or two of what lowers standing. */
const FRIENDLY_CLEAR = 8;

/**
 * Survivor towns met and made friendly together: seen (as the boat would see it), then each one's standing written
 * clear of friendly by FRIENDLY_CLEAR (standing falls on its own: a quiet day's drift, a deal left empty, a gun
 * fired near her; Neighbours 02), so they are still friendly when the scene opens. Answers their ids.
 */
function befriend(st: Stage, ...which: number[]): (string | null)[] {
  const ids = which.map((i) => st.g.plan.towns?.[i]?.id ?? null);
  for (const i of which) {
    const t = st.g.plan.towns?.[i];
    if (!t) continue;
    st.field.look(Math.round(t.x), Math.round(t.z));
    st.e.meet(t.id);
  }
  // WRITTEN: each town's standing, friendly and FRIENDLY_CLEAR over: what the deeds of the days the scene skips give
  // her (her hail +5, her wants carried +8 each, her trader's deals +4 each; Neighbours 02). The rules' snapshot is
  // made again with it.
  const snap = st.e.snapshot() as { towns: Record<string, { standing: number }> };
  let wrote = false;
  for (const id of ids) {
    const t = id ? snap.towns[id] : undefined;
    if (!t || t.standing >= STANDING.friendly + FRIENDLY_CLEAR) continue;
    t.standing = STANDING.friendly + FRIENDLY_CLEAR;
    wrote = true;
  }
  if (wrote) {
    st.e = st.fresh(snap);
    st.look();
  }
  return ids.map((id) => (id && st.e.towns().find((x) => x.id === id)?.stance === 'friendly' ? id : null));
}

/** Makes a ships' scene on the Stage; answers the camera and what moves the ships' clock with the save's. */
export function shipScene(id: ShipSceneId, st: Stage, state: Record<string, unknown>): { look: Ready['look']; clock?: (snapshot: Record<string, unknown>, now: number, clock: number) => void } {
  const site = chapter5(st, id === 'shipyard-town');
  const yard = st.e.yards()[0];
  const mid = site ? slipMiddle(site) : { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  // WRITTEN (all three): the ships' `startedAt` is the rules' clock (ms); the save's clock becomes the page's.
  const clock = (snapshot: Record<string, unknown>, now: number, at: number): void => {
    const ships = snapshot.ships as { startedAt: number }[] | undefined;
    for (const s of ships ?? []) s.startedAt += now - at;
  };
  if (id === 'shipyard-town' || !yard) {
    st.grant({ setGold: 1500 });
    return { look: { ...mid, zoom: 3.2 }, clock };
  }
  if (id === 'launch') {
    st.grant({ setGold: 700, setBlocks: 60 });
    st.e.buildShip(yard.key, 'cog');
    // Ten seconds from her launch: her time on the slip less ten (SHIPS: 30 s since 2026-12-14, was 4 minutes).
    st.tick(SHIPS.cog.minutes * 60 - 10);
    st.grant({ setGold: 400 });
    return { look: { ...mid, zoom: 3.4 }, clock };
  }
  // route: two cogs, the next raid seen off, then two friendly towns (made last: standing falls while the cogs are
  // on the slip and the raid is waited for, an empty deal and a quiet day each), one sent.
  st.grant({ setGold: 1300, setBlocks: 80 });
  const a = launchOn(st, yard.key);
  const b = launchOn(st, yard.key);
  seeOffNextRaid(st);
  const [, other] = befriend(st, 0, 1);
  if (a !== null && other && st.e.sendTrader(a, other)) {
    // She has plied it before the scene opens: her whole route is open water (the seen mask, saved).
    exploreRoute(st, other);
  }
  st.tick(2);
  st.grant({ setGold: 600 });
  if (b !== null) state.ships = { lying: { [b]: 'quay' } };
  const pier = st.e.producers().find((p) => p.kind === 'pier');
  const at = pier ? { x: keyX(pier.at) + 0.5, z: keyZ(pier.at) + 0.5 } : mid;
  return { look: { ...at, zoom: 2.4 }, clock };
}

// ── (Sea 16d) the walled route and the quay, seen: ./walled.scene.ts, ./quay.scene.ts ──

/** The cog on a route (the route scene's first) and the town she plies to, or null. */
export function plying(st: Stage): { id: number; town: string } | null {
  const s = st.e.ships().find((x) => x.state === 'route' && x.route);
  return s && s.route ? { id: s.id, town: s.route } : null;
}

/**
 * (Sea 16d) Her route's far end built across by the player's own Docks: a ring of Docks on the water WALL_RING columns
 * round the town's berth (room inside for her to lie at it), but for one column. The trader's way still finds that gap (a column wide), so she has a
 * route; no hull fits through it, and nowhere else on the sea is there a way in: her route is walled off. Answers the
 * Docks laid (none: null).
 */
const WALL_RING = 5;
export function wallRoute(st: Stage, town: string): number | null {
  const t = st.g.plan.towns?.find((x) => x.id === town);
  if (!t) return null;
  const size = st.g.plan.size;
  const h = st.g.terrain.height;
  const bx = Math.floor(t.berth.x), bz = Math.floor(t.berth.z);
  const taken = (x: number, z: number): boolean => {
    for (let y = 0; y <= 6; y++) if (st.b.world.blocks.has(key(x, y, z))) return true;
    return false;
  };
  const ring: [number, number][] = [];
  for (let dz = -WALL_RING; dz <= WALL_RING; dz++)
    for (let dx = -WALL_RING; dx <= WALL_RING; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== WALL_RING) continue;
      const x = bx + dx, z = bz + dz;
      if (x < 1 || z < 1 || x >= size - 1 || z >= size - 1 || h[columnIndex(x, z)] !== 0 || taken(x, z)) continue;
      ring.push([x, z]);
    }
  if (ring.length === 0) return null;
  // The gap: the ring's column farthest from the town (out toward the sea), not at a corner (a hull could slip it diagonally).
  const side = ring.filter(([x, z]) => Math.abs(x - bx) !== Math.abs(z - bz));
  side.sort((a, b) => Math.hypot(b[0] - t.x, b[1] - t.z) - Math.hypot(a[0] - t.x, a[1] - t.z));
  const gap = side[0] ?? ring[0]!;
  let laid = 0;
  for (const [x, z] of ring) {
    if (x === gap[0] && z === gap[1]) continue;
    try {
      st.b.block('dock', x, 0, z);
      laid++;
    } catch {
      // (A column the world refuses: left as water.)
    }
  }
  st.look();
  return laid;
}

/**
 * (Sea 16d) Where an idle cog lies at the quay (fleet.system.ts `quayMooring`, the first idle place: OFF and one
 * length out from the quay's water toward open water), from the shell's quay (`landingFor`, as `exploreRoute`).
 */
export function quayPlace(st: Stage): { x: number; z: number; dx: number; dz: number } | null {
  const plan = st.g.plan;
  const size = plan.size;
  const atSea = new Set<number>();
  const docks = new Set<number>();
  for (const [c, b] of st.b.world.blocks) {
    if (keyY(c) !== 0) continue;
    atSea.add(keyX(c) + keyZ(c) * size);
    if (b.kind === 'dock' && !(plan.towns ?? []).some((o) => Math.hypot(keyX(c) - o.x, keyZ(c) - o.z) <= 14)) docks.add(keyX(c) + keyZ(c) * size);
  }
  const q = landingFor(plan, st.g.terrain.height, atSea, (x, z) => st.field.clear(x, z), docks);
  if (!q) return null;
  const wx = (q.water % size) + 0.5, wz = Math.floor(q.water / size) + 0.5;
  const ox = (q.open % size) + 0.5, oz = Math.floor(q.open / size) + 0.5;
  const d = Math.hypot(ox - wx, oz - wz) || 1;
  const dx = (ox - wx) / d, dz = (oz - wz) / d;
  const out = 1.6 + hullOf('cog')[0] + 1;
  return { x: wx + dx * out, z: wz + dz * out, dx, dz };
}
