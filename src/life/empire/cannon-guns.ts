// The town's cannons in a raid (design 6.6 and 7; pieces owner): the battery of one stage.
//
// When a raid's longship is within CANNON.range squares of a gun and nothing solid stands between
// them at the gun's height, a resident runs to the gun (a plan on the town's board: briskly to the
// square behind it, then standing ready), the gun swings round to the ship, and it fires every
// CANNON.reload seconds: a flash, a plume of smoke that drifts and clears, the gun jumping back and
// being run out again, a ball in a high arc, and a splash or a hit. A crewed gun's aim is seeded
// (CANNON.hit of its shots hit); each hit is one hit on the longship (cannon-hit.ts). A gun the
// town's people cannot walk to (on a tower, a keep) is served from inside: it fires all the same.
//
// The player can take a gun (the cannon job, src/empire/jobs/cannon.ts): its crew steps aside, it
// turns and rises as the player aims, fires when told, and its ball flies as fired and hits where
// it lands.
//
// At most CANNON.gunsPhone / gunsLaptop / gunsDesktop guns fire at once (the nearest to a ship);
// half the smoke at the governor's rough levels. Pure of the clock: time comes from `step`.

import { CELL_H, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { compose, multiply, rotationY, translation, type Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { CANNON } from '@/style/cannon';
import type { InstanceHandle, LifeStage, SpawnSpec } from '../api';
import { fxOf } from '../fx/fx';
import { spoutMesh } from '../mischief/meshes';
import { place } from '../motion/pose';
import type { Person } from '../people/crowd';
import { lifeLow, phoneSized } from '../quality';
import type { Raid } from '../raid/raid';
import { raidsOf } from '../raid/raids';
import type { Vessel } from '../raid/vessel';
import type { Board, Chain } from '../town/board';
import { canWork } from '../town/hands';
import { aimRingMesh, cannonBallMesh, muzzleFlashMesh } from './cannon-art';
import { aimedAt, aimedLanding, arcAt, clearShot, crewShot, distTo, flightTime, gunsOf, headingTo, inRange, muzzleAt, offHull, type Gun } from './cannon-fire';
import { hitLongship } from './cannon-hit';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const SMOKE: readonly SpawnSpec[] = [0, 1, 2, 3].map((look) => ({ actor: 'puff', variant: 'smoke', params: { look } }) as const);
const DUST: SpawnSpec = { actor: 'puff', variant: 'dust' };
/** The player's own gun: soft see-through smoke, so the view over the barrel is not walled up by drawn puffs. */
const MIST: readonly SpawnSpec[] = [0, 1, 2, 3].map((look) => ({ actor: 'puff', variant: 'mist', params: { look } }) as const);

/** How fast a gun swings round (radians a second) and rises (for the player's aim). */
const SLEW = 1.4;
/** Seconds a gunner is given to reach the gun before another is sent (or it is served from inside). */
const MUSTER_GIVE_UP = 25;
/** Seconds before another gunner is sent to a gun whose gunner ran from the raiders. */
const RETRY_AFTER_FLIGHT = 12;

export interface GunState {
  readonly gun: Gun;
  /** Where it points now and how high, radians. */
  heading: number;
  elevation: number;
  /** Seconds until it can fire again. */
  reload: number;
  /** Shots fired (the seeded aim's counter). */
  shots: number;
  /** The player has it (the cannon job). */
  held: boolean;
  /** Its gunner, on the way or at the gun; and whether somebody is serving it now. */
  crew: Person | null;
  manned: boolean;
  /** Seconds since a gunner was last sent (NaN: none sent yet; below 0 after one was chased off). */
  mustered: number;
  /** The ship it is laid on, if any. */
  target: { raid: Raid; v: Vessel } | null;
  /** Seconds since it fired (the recoil runs on this). */
  since: number;
}

export interface Battery {
  /** Every gun of the town. */
  readonly guns: ReadonlyMap<CellKey, GunState>;
  /** A raid's longship is afloat and in reach of some gun (the job may begin). */
  readonly raidOn: boolean;
  /** The player takes the gun at this cell (its crew steps aside). Null if there is none. */
  take(cell: CellKey): GunState | null;
  /** The player lays it: heading (radians clockwise from north) and elevation (radians). */
  lay(cell: CellKey, heading: number, elevation: number): void;
  /** Fires the gun now if it is loaded; true if it fired. */
  fire(cell: CellKey): boolean;
  /** The player lets it go: the town's crew may serve it again. */
  give(cell: CellKey): void;
  /** Live longships, for the job's view: where each is. */
  ships(): { x: number; z: number }[];
  /** Called when a ball comes down: hit (on a ship) or not, where; the job's feel. */
  onLand: ((hit: boolean, x: number, z: number, byPlayer: boolean) => void) | null;
  /** Where a gun the player holds would put its ball now (the job's aiming ring), or null. */
  landing(cell: CellKey): { x: number; z: number } | null;
}

interface Ball {
  h: InstanceHandle;
  gun: GunState;
  /** Crewed shots: from the muzzle to a point; the player's: by the sums of aimedAt. */
  from: [number, number, number];
  to: [number, number, number];
  t: number;
  dur: number;
  rise: number;
  hit: boolean;
  target: { raid: Raid; v: Vessel } | null;
  /** The player's shot: heading and elevation as fired. */
  aimed: { heading: number; elevation: number } | null;
}

interface Spout {
  h: InstanceHandle;
  age: number;
  x: number;
  z: number;
  size: number;
}

/** Guns firing at once on this device. */
export function gunCap(): number {
  if (phoneSized() || lifeLow()) return CANNON.gunsPhone;
  const w = (globalThis as { innerWidth?: number }).innerWidth;
  return typeof w === 'number' && w < 1600 ? CANNON.gunsLaptop : CANNON.gunsDesktop;
}

/** The plan's owner on the board: the cannon is nobody's chain, so nothing else offers its crew work. */
const CREW_CHAIN: Chain = { id: 'cannon', sync() {}, offer: () => null, keeps: () => true };

export class CannonBattery implements Battery {
  readonly guns = new Map<CellKey, GunState>();
  onLand: Battery['onLand'] = null;
  private shape: ShapePlan | null = null;
  private lifted = new Map<CellKey, { h: InstanceHandle; id: StructureId }>();
  private balls: Ball[] = [];
  private idleBalls: InstanceHandle[] = [];
  private spouts: Spout[] = [];
  private idleSpouts: InstanceHandle[] = [];
  private flashes: { h: InstanceHandle; age: number }[] = [];
  private idleFlashes: InstanceHandle[] = [];
  private live = false;
  /** The aiming ring of a gun the player holds. */
  private ring: InstanceHandle | null = null;
  private m: Mat4 = new Array<number>(16).fill(0);
  private p: [number, number, number] = [0, 0, 0];

  constructor(
    private readonly stage: LifeStage,
    private readonly seed: number,
  ) {}

  get raidOn(): boolean {
    return this.live;
  }

  /** The town changed: the guns read again (a gun keeps its state by its cell); lifted guns are baked back. */
  sync(shape: ShapePlan): void {
    this.shape = shape;
    this.bakeAll();
    const seen = new Set<CellKey>();
    for (const gun of gunsOf(shape)) {
      seen.add(gun.cell);
      const was = this.guns.get(gun.cell);
      this.guns.set(gun.cell, was ? { ...was, gun } : { gun, heading: gun.rest, elevation: 0, reload: 0, shots: 0, held: false, crew: null, manned: false, mustered: NaN, target: null, since: 99 });
    }
    for (const [cell, g] of this.guns) {
      if (seen.has(cell)) continue;
      this.standDown(g);
      this.guns.delete(cell);
    }
  }

  take(cell: CellKey): GunState | null {
    const g = this.guns.get(cell);
    if (!g) return null;
    g.held = true;
    this.standDown(g);
    return g;
  }

  lay(cell: CellKey, heading: number, elevation: number): void {
    const g = this.guns.get(cell);
    if (!g || !g.held) return;
    g.heading = heading;
    g.elevation = Math.max(0, Math.min(0.8, elevation));
  }

  fire(cell: CellKey): boolean {
    const g = this.guns.get(cell);
    if (!g || g.reload > 0) return false;
    this.shoot(g, true);
    return true;
  }

  give(cell: CellKey): void {
    const g = this.guns.get(cell);
    if (g) g.held = false;
  }

  landing(cell: CellKey): { x: number; z: number } | null {
    const g = this.guns.get(cell);
    if (!g || !g.held) return null;
    const l = aimedLanding(g.gun, g.heading, g.elevation);
    return { x: l.x, z: l.z };
  }

  ships(): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = [];
    for (const t of this.targets()) out.push({ x: t.v.x, z: t.v.z });
    return out;
  }

  /** Every frame (the system), with the clamped step. */
  step(dt: number, board: Board | null): void {
    const targets = this.targets();
    this.live = targets.length > 0;
    // Each gun's ship: the nearest in range with a clear shot. The nearest guns fire, up to the cap.
    const laid: GunState[] = [];
    for (const g of this.guns.values()) {
      g.reload = Math.max(0, g.reload - dt);
      g.since += dt;
      g.target = null;
      if (g.held) continue;
      let best = Infinity;
      for (const t of targets) {
        const d = distTo(g.gun, t.v.x, t.v.z);
        if (d < best && inRange(g.gun, t.v.x, t.v.z) && this.shape && clearShot(this.shape, g.gun, t.v.x, t.v.z)) [best, g.target] = [d, t];
      }
      if (g.target) laid.push(g);
    }
    laid.sort((a, b) => distTo(a.gun, a.target!.v.x, a.target!.v.z) - distTo(b.gun, b.target!.v.x, b.target!.v.z));
    const cap = gunCap();
    for (let i = cap; i < laid.length; i++) laid[i]!.target = null;

    let held: GunState | null = null;
    for (const g of this.guns.values()) {
      if (g.held) {
        held = g;
        this.pose(g);
        continue;
      }
      if (!g.target) {
        // Nothing to fire on: back to rest, the gunner let go, the gun baked back once still.
        if (g.crew || g.manned) this.standDown(g);
        g.elevation = 0;
        const done = this.swing(g, g.gun.rest, dt);
        if (done && g.since > CANNON.runOut) this.bake(g.gun.cell);
        else this.pose(g);
        continue;
      }
      this.muster(g, board, dt);
      const want = headingTo(g.gun, g.target.v.x, g.target.v.z);
      const onTarget = this.swing(g, want, dt);
      this.pose(g);
      if (g.manned && onTarget && g.reload <= 0) this.shoot(g, false);
    }
    this.stepBalls(dt);
    this.stepSpouts(dt);
    this.stepFlashes(dt);
    this.drawRing(held);
  }

  /** The ring on the water where the player's ball would come down (only over the sea). */
  private drawRing(g: GunState | null): void {
    const at = g ? this.landing(g.gun.cell) : null;
    const wet = at !== null && this.groundAt(at.x, at.z) <= SEA_Y + 0.01;
    if (!at || !wet) {
      this.ring?.setVisible(false);
      return;
    }
    this.ring ??= this.stage.spawnMesh(aimRingMesh(), HIDDEN);
    this.ring.setMatrix(place(at.x, SEA_Y + 0.06, at.z, 0, 1, 1, 1, this.m));
    this.ring.setVisible(true);
  }

  dispose(): void {
    for (const g of this.guns.values()) this.standDown(g);
    this.bakeAll();
    for (const b of this.balls) b.h.release();
    for (const h of this.idleBalls) h.release();
    for (const s of this.spouts) s.h.release();
    for (const h of this.idleSpouts) h.release();
    for (const f of this.flashes) f.h.release();
    for (const h of this.idleFlashes) h.release();
    this.ring?.release();
    this.ring = null;
    this.balls = [];
    this.idleBalls = [];
    this.spouts = [];
    this.idleSpouts = [];
    this.flashes = [];
    this.idleFlashes = [];
    this.guns.clear();
  }

  // ─────────────────────────────────────────────────────────── targets ──

  private targets(): { raid: Raid; v: Vessel }[] {
    const out: { raid: Raid; v: Vessel }[] = [];
    for (const raid of raidsOf(this.stage).list) {
      const v = raid.ship;
      if (raid.ended || raid.beat === 'done' || !v || v.hurt >= 3 || v.sink > 0.2 || v.edgeCut) continue;
      out.push({ raid, v });
    }
    return out;
  }

  // ────────────────────────────────────────────────────────────── crew ──

  /** A gunner for a laid gun: the nearest working resident who can walk to the square behind it. */
  private muster(g: GunState, board: Board | null, dt: number): void {
    if (g.manned && (!g.crew || this.atGun(g))) return;
    if (g.crew && !this.atGun(g) && !this.onTheWay(g)) {
      // Sent elsewhere (running from raiders): another will come, once they have had time to pass.
      g.crew = null;
      g.manned = false;
      g.mustered = -RETRY_AFTER_FLIGHT;
    }
    if (!Number.isNaN(g.mustered)) g.mustered += dt;
    if (g.crew) {
      if (g.mustered > MUSTER_GIVE_UP) this.standDown(g);
      return;
    }
    if (!Number.isNaN(g.mustered) && g.mustered < CANNON.muster * 2) return;
    g.mustered = 0;
    const post = board ? this.post(g, board) : null;
    if (!board || !post) {
      // Nobody can walk to it (a tower top, a keep): served from inside, after the time it takes to run up.
      g.manned = true;
      g.reload = Math.max(g.reload, CANNON.muster);
      return;
    }
    const who = this.gunner(board, post.cell);
    if (!who) return;
    g.crew = who;
    g.manned = false;
    const face = headingTo(g.gun, g.target!.v.x, g.target!.v.z);
    board.assign(who, {
      chain: CREW_CHAIN,
      at: 0,
      steps: [
        board.stepAt(post.cell, { spot: post.spot, face: Math.PI - face, pose: 'look', linger: 0, brisk: true, tag: 'cannon:run', done: () => {
          g.manned = true;
          g.reload = Math.max(g.reload, 1);
        } }),
        board.stepAt(post.cell, { spot: post.spot, face: Math.PI - face, pose: 'ready', linger: 1e4, tag: 'cannon:crew' }),
      ],
      fail: () => {
        if (g.crew === who) {
          g.crew = null;
          g.manned = false;
        }
      },
    });
  }

  private atGun(g: GunState): boolean {
    return g.crew !== null && (g.crew.goal?.errand?.tag ?? '') === 'cannon:crew';
  }
  private onTheWay(g: GunState): boolean {
    return g.crew !== null && (g.crew.goal?.errand?.tag ?? '').startsWith('cannon:');
  }

  /** Where the gunner stands: the walkable square beside the gun most nearly behind it, at the edge nearest the gun. */
  private post(g: GunState, board: Board): { cell: CellKey; spot: { x: number; z: number } } | null {
    const nav = board.nav;
    if (!nav) return null;
    const x = keyX(g.gun.cell), y = keyY(g.gun.cell), z = keyZ(g.gun.cell);
    const bx = -Math.sin(g.gun.rest), bz = Math.cos(g.gun.rest);
    let best: CellKey | null = null, score = -Infinity, sx = 0, sz = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const c = key(x + dx, y, z + dz);
      if (!nav.nodeAt.has(c)) continue;
      const s = (dx * bx + dz * bz) / Math.hypot(dx, dz);
      if (s > score) [best, score, sx, sz] = [c, s, dx, dz];
    }
    if (best === null) return null;
    const cx = keyX(best) + 0.5, cz = keyZ(best) + 0.5;
    return { cell: best, spot: { x: cx - sx * 0.22, z: cz - sz * 0.22 } };
  }

  private gunner(board: Board, cell: CellKey): Person | null {
    const cx = keyX(cell) + 0.5, cz = keyZ(cell) + 0.5;
    const near: { p: Person; d: number }[] = [];
    for (const p of board.crowd.people) {
      if (!canWork(p) || !p.visible || (p.mode !== 'walk' && p.mode !== 'linger')) continue;
      const tag = p.goal?.errand?.tag ?? '';
      if (tag.startsWith('fire:') || tag.startsWith('flee:') || tag.startsWith('chase:') || tag.startsWith('cannon:')) continue;
      const d = Math.hypot(p.x - cx, p.z - cz);
      if (d < 22) near.push({ p, d });
    }
    near.sort((a, b) => a.d - b.d);
    for (const { p } of near.slice(0, 4)) if (board.walk(p.cell, cell) < 60) return p;
    return null;
  }

  /** The gun's crew stands down: the gunner goes about their day. */
  private standDown(g: GunState): void {
    const p = g.crew;
    g.crew = null;
    g.manned = false;
    g.mustered = NaN;
    const board = raidsOf(this.stage).board;
    if (p && board && (p.goal?.errand?.tag ?? '').startsWith('cannon:')) {
      board.drop(p);
      board.crowd.rethink(p);
    }
  }

  // ────────────────────────────────────────────────────── the gun moves ──

  /** Turns the gun toward a heading at the slew rate; true once it is there. */
  private swing(g: GunState, want: number, dt: number): boolean {
    let d = want - g.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const step = SLEW * dt;
    if (Math.abs(d) <= step) {
      g.heading = want;
      return true;
    }
    g.heading += Math.sign(d) * step;
    return Math.abs(d) < 0.08;
  }

  /** Draws the gun turned, and jumping back after a shot and run out again. */
  private pose(g: GunState): void {
    const turned = Math.abs(Math.atan2(Math.sin(g.heading - g.gun.rest), Math.cos(g.heading - g.gun.rest))) > 1e-3;
    const recoiling = g.since < CANNON.runOut;
    if (!turned && !recoiling && !this.lifted.has(g.gun.cell)) return;
    const h = this.lift(g);
    if (!h) return;
    // The recoil: a jump back at once, then run out again smoothly.
    const k = g.since < 0.08 ? g.since / 0.08 : Math.max(0, 1 - (g.since - 0.08) / (CANNON.runOut - 0.08));
    const back = CANNON.recoil * (g.since < 0.08 ? k : k * k);
    const dx = -Math.sin(g.heading) * back, dz = Math.cos(g.heading) * back;
    const c = g.gun;
    compose(translation(c.x + dx, 0, c.z + dz), rotationY(g.gun.rest - g.heading), translation(-c.x, 0, -c.z)).forEach((v, i) => (this.m[i] = v));
    h.setMatrix(multiply(this.m, h.base));
  }

  private lift(g: GunState): InstanceHandle | null {
    const was = this.lifted.get(g.gun.cell);
    if (was && was.id === g.gun.id) return was.h;
    if (was) was.h.release();
    const h = this.stage.liftStructure(g.gun.id);
    if (!h) return null;
    this.lifted.set(g.gun.cell, { h, id: g.gun.id });
    return h;
  }

  private bake(cell: CellKey): void {
    const was = this.lifted.get(cell);
    if (!was) return;
    was.h.setMatrix(was.h.base);
    was.h.release();
    this.lifted.delete(cell);
  }

  private bakeAll(): void {
    for (const cell of [...this.lifted.keys()]) this.bake(cell);
  }

  // ─────────────────────────────────────────────────────────── firing ──

  private shoot(g: GunState, byPlayer: boolean): void {
    g.reload = byPlayer ? 3 : CANNON.reload;
    g.since = 0;
    const n = g.shots++;
    const [mx, my, mz] = muzzleAt(g.gun, g.heading);
    const lift = byPlayer ? g.elevation : 0.2;
    this.flash(mx, my + Math.sin(lift) * 0.1, mz, g.heading);
    this.smoke(g, mx, my, mz, byPlayer);
    let ball: Ball;
    const h = this.idleBalls.pop() ?? this.stage.spawnMesh(cannonBallMesh(), HIDDEN);
    if (byPlayer) {
      ball = { h, gun: g, from: [mx, my, mz], to: [mx, my, mz], t: 0, dur: Infinity, rise: 0, hit: false, target: null, aimed: { heading: g.heading, elevation: g.elevation } };
    } else {
      const t = g.target!;
      const shot = crewShot(this.seed, g.gun, n);
      const d = distTo(g.gun, t.v.x, t.v.z);
      const ux = Math.sin(g.heading), uz = -Math.cos(g.heading);
      const to: [number, number, number] = shot.hit ? [t.v.x, SEA_Y + 0.35, t.v.z] : [t.v.x + ux * shot.short - uz * shot.wide, SEA_Y, t.v.z + uz * shot.short + ux * shot.wide];
      ball = { h, gun: g, from: [mx, my, mz], to, t: 0, dur: flightTime(d), rise: CANNON.arc * Math.min(1, d / CANNON.range), hit: shot.hit, target: shot.hit ? t : null, aimed: null };
    }
    this.balls.push(ball);
  }

  private stepBalls(dt: number): void {
    let kept = 0;
    for (const b of this.balls) {
      b.t += dt;
      let landed = false;
      if (b.aimed) {
        aimedAt(b.gun.gun, b.aimed.heading, b.aimed.elevation, b.t, this.p);
        if (this.p[1] <= this.groundAt(this.p[0], this.p[2]) || b.t > 6) landed = true;
      } else {
        const k = Math.min(1, b.t / b.dur);
        // A hit follows its ship as it comes down.
        if (b.target) [b.to[0], b.to[2]] = [b.target.v.x, b.target.v.z];
        arcAt(b.from, b.to, k, b.rise, this.p);
        landed = k >= 1;
      }
      if (!landed) {
        b.h.setMatrix(place(this.p[0], this.p[1], this.p[2], 0, 1, 1, 1, this.m));
        b.h.setVisible(true);
        this.balls[kept++] = b;
        continue;
      }
      b.h.setVisible(false);
      this.idleBalls.push(b.h);
      this.land(b, this.p[0], this.p[1], this.p[2]);
    }
    this.balls.length = kept;
  }

  /** The ground's or the deck's height under a point, for the player's balls: the sea, the land, a block. */
  private groundAt(x: number, z: number): number {
    const s = this.shape;
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!s || cx < 0 || cz < 0 || cx >= 48 || cz >= 48) return SEA_Y;
    const h = s.terrain.height[cx + cz * 48]!;
    let top = h > 0 ? h * CELL_H : SEA_Y;
    for (let y = h; y < h + 12; y++) if (s.kinds.has(key(cx, y, cz))) top = (y + 1) * CELL_H;
    return top;
  }

  private land(b: Ball, x: number, y: number, z: number): void {
    const raids = raidsOf(this.stage);
    let hit = false;
    if (b.aimed) {
      // The player's ball: on whichever ship it comes down on.
      for (const t of this.targets()) {
        if (offHull(t.v, x, z) < 0.15) {
          hit = hitLongship(t.raid, t.v) || true;
          break;
        }
      }
    } else if (b.hit && b.target) hit = hitLongship(b.target.raid, b.target.v) || true;
    const fx = fxOf(this.stage);
    if (hit) {
      raids.emit({ type: 'crash', x, z });
      // Splinters and smoke off the hull.
      for (let i = 0; i < 4; i++) {
        const a = rand(this.seed, 'cannon-hit', b.gun.shots, i) * Math.PI * 2;
        fx.play(i % 2 ? DUST : SMOKE[i]!, 1.1, (t, m) => place(x + Math.cos(a) * t * 0.6, y + 0.2 + t * 0.7, z + Math.sin(a) * t * 0.6, 0, 0.3 + t * 0.4, 0.3 + t * 0.4, 0.3 + t * 0.4, m), { smooth: true });
      }
    } else if (y <= SEA_Y + 0.05) {
      raids.emit({ type: 'splash', x, z });
      this.splash(x, z, 0.7);
    } else {
      fx.play(DUST, 0.8, (t, m) => place(x, y + t * 0.3, z, 0, 0.3 + t * 0.5, 0.3 + t * 0.5, 0.3 + t * 0.5, m), { smooth: true });
    }
    this.onLand?.(hit, x, z, b.aimed !== null);
  }

  private flash(x: number, y: number, z: number, heading: number): void {
    const h = this.idleFlashes.pop() ?? this.stage.spawnMesh(muzzleFlashMesh(), HIDDEN);
    h.setMatrix(place(x, y, z, Math.PI - heading, 1, 1, 1, this.m));
    h.setVisible(true);
    this.flashes.push({ h, age: 0 });
  }

  /**
   * The plume: blown out of the muzzle, billowing, rising and drifting off. Seen from afar (a crewed
   * gun) it is the town's white puffs; behind the player's own gun it is soft see-through smoke that
   * thins as it clears, thrown further forward so the eye sees through it to the ball.
   */
  private smoke(g: GunState, x: number, y: number, z: number, own: boolean): void {
    const fx = fxOf(this.stage);
    const n = Math.max(1, Math.round(CANNON.puffs * (lifeLow() || phoneSized() ? 0.5 : 1)));
    const ux = Math.sin(g.heading), uz = -Math.cos(g.heading);
    const life = CANNON.smokeLife;
    for (let i = 0; i < n; i++) {
      const r = (k: string): number => rand(this.seed, 'cannon-smoke', g.gun.cell, g.shots, i, k);
      const out = (own ? 0.8 : 0.3) + r('out') * (own ? 1.8 : 1.1), side = (r('side') - 0.5) * (own ? 1.4 : 0.7), up = 0.25 + r('up') * 0.6;
      const size = (own ? 0.45 : 0.35) + r('size') * 0.35;
      fx.play(
        (own ? MIST : SMOKE)[i % 4]!,
        life * (0.7 + r('life') * 0.5),
        (t, m) => {
          const e = 1 - (1 - t) * (1 - t) * (1 - t);
          const s = size * (0.5 + 1.6 * e);
          place(x + (ux * out - uz * side) * e, y + up * e + t * 0.5, z + (uz * out + ux * side) * e, 0, s, s * 0.9, s, m);
        },
        own ? { smooth: true, delay: i * 0.03, glow: (t) => 0.85 * (1 - t) * (1 - t) } : { smooth: true, delay: i * 0.03 },
      );
    }
  }

  private splash(x: number, z: number, size: number): void {
    const h = this.idleSpouts.pop() ?? this.stage.spawnMesh(spoutMesh(), HIDDEN);
    this.spouts.push({ h, age: 0, x, z, size });
  }

  private stepSpouts(dt: number): void {
    let kept = 0;
    for (const s of this.spouts) {
      s.age += dt;
      if (s.age > 1.2) {
        s.h.setVisible(false);
        this.idleSpouts.push(s.h);
        continue;
      }
      this.spouts[kept++] = s;
      const t = s.age / 1.2;
      // Up fast and falling back into the sea (never shrinking in place: it drops below the surface).
      const hgt = 1.5 * s.size * Math.sin(Math.min(1, t * 1.3) * Math.PI);
      const w = s.size * (0.45 + t * 0.4);
      s.h.setMatrix(compose(translation(s.x, SEA_Y - 0.05, s.z), [w, 0, 0, 0, 0, Math.max(0.01, hgt), 0, 0, 0, 0, w, 0, 0, 0, 0, 1]));
      s.h.setVisible(true);
    }
    this.spouts.length = kept;
  }

  private stepFlashes(dt: number): void {
    let kept = 0;
    for (const f of this.flashes) {
      f.age += dt;
      if (f.age > 0.12) {
        f.h.setVisible(false);
        this.idleFlashes.push(f.h);
        continue;
      }
      this.flashes[kept++] = f;
    }
    this.flashes.length = kept;
  }
}

const batteries = new WeakMap<LifeStage, CannonBattery>();

/** The battery of the town on this stage (made by the cannon system); null where there is none (Free build). */
export function cannonsOf(stage: LifeStage): Battery | null {
  return batteries.get(stage) ?? null;
}
/** The cannon system's own handle. */
export function batteryFor(stage: LifeStage, seed: number): CannonBattery {
  let b = batteries.get(stage);
  if (!b) batteries.set(stage, (b = new CannonBattery(stage, seed)));
  return b;
}
export function dropBattery(stage: LifeStage): void {
  batteries.get(stage)?.dispose();
  batteries.delete(stage);
}
