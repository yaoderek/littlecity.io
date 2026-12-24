// Manning a gun in a raid (design 9 "The cannon: your guns in a raid", 11.3; docs/lights/CONTRACTS.md,
// Stage 3). Owner: Defence.
//
// During a raid a small paper bubble rises over each of the town's Cannons (`createGunBubbles`); a tap on it,
// or on the gun itself, takes the player down to the gun: the view sits low behind the breech, over the
// gunner's shoulder, looking up the barrel at the sea. The pointer aims (sideways turns the gun, up and
// down raises and lowers it; the keys or the stick too), a press fires. The ball flies as fired, in a high
// arc, and lands where it lands (src/life/cannon/guns.ts): a white ring on the water shows where it would
// come down now, so a moving longship must be led. A miss throws up a spout of spray and says which way
// it went (short, over, wide); a hit kicks splinters and smoke off the hull and is called out, and the
// third sends her down. Esc (or Leave) steps back, and so does the end of the raid, a moment after.
//
// The gun's crew steps aside while the player has it, and takes it back after. Built on the base game's
// battery (`cannonsOf(stage)`, run in Empire by src/life/lights/raid/defence.system.ts) and its sums
// (src/life/cannon/fire.ts); the view in the manner of the retired cannon job (./cannon.ts).

import { SEA_Y, type CellKey } from '@/core/grid';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { cannonsOf, type Battery } from '@/life/cannon/guns';
import { aimedLanding, muzzleAt, type Gun } from '@/life/cannon/fire';
import { raidsOf } from '@/life/raid/raids';
import { gunFiredBy } from '@/empire/lights/neighbours/guns';
import { barrelSpan, trunnionAt } from '@/gen/cannon/draw';
import type { TownView } from '@/render/api';
import { CANNON } from '@/style/cannon';
import { el } from './dom';
import type { JobFrame } from './frame';
import type { Job, JobContext, JobInput } from './types';

export interface GunTarget {
  cell: CellKey;
  battery: Battery;
  /** The raid's ships, for the lead and the misses' words (where each is and which way it goes). */
  ships?: () => readonly ShipNow[];
}

/** A longship as the gun sees it: where it is, its heading and hull, and whether it is still afloat. */
export interface ShipNow {
  x: number;
  z: number;
  yaw: number;
  hull: { bow: number; stern: number; halfBeam: number };
}

/** A target for the job: the gun at this cell, if the town has one and a raid's longship is about. */
export function gunTarget(stage: LifeStage, cell: CellKey): GunTarget | null {
  const battery = cannonsOf(stage);
  if (!battery || !battery.raidOn || !battery.guns.has(cell)) return null;
  return { cell, battery, ships: () => liveShips(stage) };
}

/** The raids' longships still afloat. */
export function liveShips(stage: LifeStage): ShipNow[] {
  const out: ShipNow[] = [];
  for (const raid of raidsOf(stage).list) {
    const v = raid.ship;
    if (!v || raid.ended || raid.beat === 'done' || v.hurt >= 3 || v.sink > 0.2) continue;
    out.push({ x: v.x, z: v.z, yaw: v.yaw, hull: v.hull });
  }
  // (Fighting 30: and an attack's from the sea.)
  for (const s of cannonsOf(stage)?.guestsNow?.() ?? []) out.push({ x: s.x, z: s.z, yaw: s.yaw, hull: s.hull });
  return out;
}

// ── the sums ──────────────────────────────────────────────────────────────────────────────────────────

/** Radians of turn and of rise per CSS pixel moved; radians a second with keys or the stick; the barrel's run down and up. */
export const AIM = { turnPerPx: 0.0045, risePerPx: 0.003, turnKeys: 1.1, riseKeys: 0.5, minRise: -0.3, maxRise: 0.75 } as const;

/** The aim after a frame of input: heading turns with the pointer across, elevation rises as it goes up (screen y down). */
export function steer(aim: { heading: number; elevation: number }, input: Pick<JobInput, 'dx' | 'dy' | 'moveX' | 'moveY'>, dt: number): { heading: number; elevation: number } {
  const heading = aim.heading + input.dx * AIM.turnPerPx + input.moveX * AIM.turnKeys * dt;
  const elevation = Math.max(AIM.minRise, Math.min(AIM.maxRise, aim.elevation - input.dy * AIM.risePerPx + input.moveY * AIM.riseKeys * dt));
  return { heading, elevation };
}

/** The elevation that puts a ball down `dist` squares from the gun along `heading` (the flattest that reaches); null if out of reach. */
export function elevationFor(gun: Gun, heading: number, dist: number): number | null {
  const reach = (e: number): number => {
    const l = aimedLanding(gun, heading, e);
    return Math.hypot(l.x - gun.x, l.z - gun.z);
  };
  let lo: number = AIM.minRise, hi: number = AIM.maxRise;
  if (dist < reach(lo) - 1e-6 || dist > reach(hi) + 1e-6) return null;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (reach(mid) < dist) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The lay that meets a ship going (vx, vz) squares a second: where she will be when the ball comes down.
 * The ball's flight depends on the lay, so it is found again a few times. Null: she will be out of reach.
 */
export function leadFor(gun: Gun, ship: { x: number; z: number; vx: number; vz: number }): { heading: number; elevation: number; x: number; z: number; t: number } | null {
  let x = ship.x, z = ship.z;
  let out: { heading: number; elevation: number; x: number; z: number; t: number } | null = null;
  for (let i = 0; i < 6; i++) {
    const heading = Math.atan2(x - gun.x, -(z - gun.z));
    const e = elevationFor(gun, heading, Math.hypot(x - gun.x, z - gun.z));
    if (e === null) return null;
    const t = aimedLanding(gun, heading, e).t;
    out = { heading, elevation: e, x, z, t };
    x = ship.x + ship.vx * t;
    z = ship.z + ship.vz * t;
  }
  return out;
}

/** How a ball that came down at (x, z) missed the nearest ship, seen from the gun: short, over, or wide; null if none is near. */
export function missOf(gun: Gun, ships: readonly ShipNow[], x: number, z: number): 'short' | 'over' | 'wide' | null {
  let best: ShipNow | null = null, bd = Infinity;
  for (const s of ships) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bd) [bd, best] = [d, s];
  }
  if (!best || bd > 8) return null;
  const ux = best.x - gun.x, uz = best.z - gun.z;
  const l = Math.hypot(ux, uz) || 1;
  const along = ((x - best.x) * ux + (z - best.z) * uz) / l;
  const across = ((x - best.x) * -uz + (z - best.z) * ux) / l;
  if (Math.abs(across) > Math.abs(along)) return 'wide';
  return along < 0 ? 'short' : 'over';
}

// ── the job ───────────────────────────────────────────────────────────────────────────────────────────

/** How far behind the gun's middle the eye sits, how far over the muzzle, and to its right. */
const BACK = 1.5;
const UP = 0.7;
const SIDE = 0.3;
/** The view's height in degrees, and where the breech sits: this share of the way from the middle to the bottom. */
const FOV = 54;
const BREECH = 0.72;
/** Seconds after the raid is over before the view steps back to the town. */
const LINGER = 2.5;

export function createGunJob(): Job<GunTarget> {
  let ctx: JobContext | null = null;
  let target: GunTarget | null = null;
  let heading = 0, elevation = 0.25;
  /** Seconds since the gun fired (the kick), since the raid was last on, since a ball hit (the shake). */
  let kick = 99, quiet = 0, shake = 99;
  /** The ball in the air: followed by eye a little. */
  let flying = 0;
  let wasReady = true;

  const hint = (): void => {
    const g = target?.battery.guns.get(target.cell);
    if (!ctx || !g) return;
    // The words for the device: a finger drags and taps; a mouse aims as it moves (the frame captures it) and clicks.
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    ctx.hint(g.reload > 0 ? t('Reloading…') : touch ? t('Drag to aim, tap to fire') : t('Move the mouse to aim, click to fire'));
  };

  const place = (): void => {
    const g = target?.battery.guns.get(target.cell);
    if (!ctx || !g) return;
    const gun = g.gun;
    // The kick: back and up at once, settling over the run-out; a hit shakes the view a little.
    const k = kick < 0.06 ? kick / 0.06 : Math.max(0, 1 - (kick - 0.06) / 0.9);
    const ease = k * k * (3 - 2 * k);
    const sh = shake < 0.5 ? (1 - shake / 0.5) * 0.35 * Math.sin(shake * 55) : 0;
    const back = BACK + 0.32 * ease;
    const sx = Math.sin(heading), sz = -Math.cos(heading);
    // Over the gunner's right shoulder and above the gun, so the whole barrel reads, breech to muzzle.
    const [, my] = muzzleAt(gun, heading, elevation);
    const ex = gun.x - sx * back + -sz * SIDE, ey = my + UP + 0.12 * ease, ez = gun.z - sz * back + sx * SIDE;
    const [, ty, tz] = trunnionAt();
    const { behind } = barrelSpan();
    const sc = CANNON.scale;
    const bAhead = (tz - behind * Math.cos(elevation)) * sc + back;
    const bY = gun.y + (ty - behind * Math.sin(elevation)) * sc;
    const toBreech = (-Math.atan2(ey - bY, Math.max(0.2, bAhead)) * 180) / Math.PI;
    const follow = Math.min(1, flying / 0.4) * Math.max(0, 1 - (flying - 0.4) / 1.6);
    let pitch = toBreech + (FOV / 2) * BREECH + 3 * ease + 4 * follow + sh;
    const land = target!.battery.landing(target!.cell);
    const reach = land ? Math.hypot(land.x - ex, land.z - ez) : 8;
    const toRing = (-Math.atan2(ey - SEA_Y, reach) * 180) / Math.PI;
    pitch = Math.max(pitch, toRing - FOV / 2 + 6);
    // Turned in a little, so the line of fire runs up the middle of the view.
    const inward = (Math.atan2(SIDE, reach) * 180) / Math.PI;
    ctx.eye({ eye: [ex, ey, ez], yaw: (-heading * 180) / Math.PI + inward + sh * 0.6, pitch, fov: FOV });
  };

  return {
    id: 'cannon',
    start(c, tgt) {
      const g = tgt.battery.take(tgt.cell);
      if (!g) return false;
      ctx = c;
      target = tgt;
      kick = 99;
      quiet = 0;
      shake = 99;
      flying = 0;
      wasReady = true;
      // Laid on the nearest ship to begin with (just short of her: the first shot is the player's), else as it stood.
      heading = g.heading;
      elevation = 0.25;
      let best = Infinity;
      for (const s of tgt.battery.ships()) {
        const d = Math.hypot(s.x - g.gun.x, s.z - g.gun.z);
        if (d >= best) continue;
        best = d;
        heading = Math.atan2(s.x - g.gun.x, -(s.z - g.gun.z));
        elevation = Math.max(AIM.minRise, (elevationFor(g.gun, heading, d) ?? 0.25) - 0.05);
      }
      tgt.battery.lay(tgt.cell, heading, elevation);
      tgt.battery.onLand = (hit, x, z, byPlayer) => {
        if (!byPlayer || !ctx || !target) return;
        flying = 0;
        if (hit) {
          shake = 0;
          // The hull's hits are counted by the raid: a ship no longer afloat a moment on has gone down.
          const sunk = !(target.ships?.() ?? []).some((s) => Math.hypot(s.x - x, s.z - z) < 3);
          ctx.show({ title: sunk ? t('Sunk!') : t('A hit!') }, sunk ? 2.2 : 1.4);
          return;
        }
        const gun = target.battery.guns.get(target.cell)?.gun;
        const miss = gun ? missOf(gun, target.ships?.() ?? [], x, z) : null;
        if (miss) ctx.show({ title: miss === 'short' ? t('Short') : miss === 'over' ? t('Over') : t('Wide') }, 0.9);
      };
      hint();
      place();
      return true;
    },
    step(dt: number, input: JobInput) {
      if (!ctx || !target) return;
      const { battery, cell } = target;
      ({ heading, elevation } = steer({ heading, elevation }, input, dt));
      battery.lay(cell, heading, elevation);
      if (input.pressed && battery.fire(cell)) {
        const g = battery.guns.get(cell)?.gun;
        if (g) gunFiredBy(ctx.empire, g.x, g.z); // (a town in reach of the Cannon cools: Neighbours 02b)
        kick = 0;
        flying = 0.001;
      }
      kick += dt;
      shake += dt;
      if (flying > 0) flying += dt;
      const ready = (battery.guns.get(cell)?.reload ?? 0) <= 0;
      if (ready !== wasReady) {
        wasReady = ready;
        hint();
      }
      // The raid over (the ships sunk, away, or beached and left): a moment to see it, then back to the town.
      quiet = battery.raidOn ? 0 : quiet + dt;
      if (quiet > LINGER) {
        ctx.leave();
        return;
      }
      place();
    },
    end() {
      if (target) {
        target.battery.give(target.cell);
        target.battery.onLand = null;
      }
      ctx?.hint(null);
      ctx = null;
      target = null;
    },
  };
}

// ── the bubbles ───────────────────────────────────────────────────────────────────────────────────────

/** A paper bubble with its tail down and a gun's sight in it, in the game's ink (as the jobs' hands, ./hand.ts). */
const SIGHT_SVG =
  `<svg viewBox="0 0 24 26" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">` +
  `<path class="lc-job-hand-paper" d="M7 2.2h10.2c3 0 4.8 1.9 4.8 4.8v6.4c0 2.9-1.8 4.8-4.8 4.8h-2.6L12 23.6l-2.4-5.4H7c-3 0-4.8-1.9-4.8-4.8V7c0-2.9 1.8-4.8 4.8-4.8z" stroke="currentColor" stroke-width="1.5"/>` +
  `<g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="10.2" r="4.2"/><path d="M12 4.4v2.4M12 13.6v2.4M6.2 10.2h2.4M15.4 10.2h2.4"/></g></svg>`;

/** Over a gun, world units (a gun is about 0.4 tall, its gunner 0.42). */
const ABOVE = 0.75;

export interface GunBubbles {
  /** Once a frame. */
  frame(): void;
  /** Mans the gun at `cell` as its bubble would; false when there is no raid or another job runs. */
  man(cell: CellKey): boolean;
  dispose(): void;
}

/**
 * The bubbles over the town's guns while a raid's longship is about (never while a job runs or the eye is
 * elsewhere, never with the interface put away), and the taps on the guns themselves: either mans the gun.
 */
export function createGunBubbles(host: { view: TownView; frame: JobFrame; parent: HTMLElement; hidden?: () => boolean; onTap?: (fn: (cell: CellKey) => void) => () => void }): GunBubbles {
  const stage = host.view.stage;
  const layer = el('div', { class: 'lc-job-hands lc-gun-bubbles', attrs: { 'data-ui': 'gun-bubbles' } });
  host.parent.appendChild(layer);
  const buttons: { b: HTMLButtonElement; cell: CellKey | null }[] = [];
  const man = (cell: CellKey): boolean => {
    const tgt = gunTarget(stage, cell);
    return tgt !== null && host.frame.start('cannon', tgt);
  };
  const offTap = host.onTap?.((cell) => void man(cell)) ?? (() => {});
  const button = (i: number): { b: HTMLButtonElement; cell: CellKey | null } => {
    let slot = buttons[i];
    if (slot) return slot;
    const label = t('Man this gun yourself');
    const b = el('button', { class: 'lc-job-hand lc-job-hand-asked', attrs: { type: 'button', 'data-ui': 'gun-bubble', 'aria-label': label, title: label, hidden: '' } });
    b.innerHTML = SIGHT_SVG;
    slot = { b, cell: null };
    const s = slot;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (s.cell !== null) man(s.cell);
    });
    layer.appendChild(b);
    buttons.push(slot);
    return slot;
  };
  const hideFrom = (n: number): void => {
    for (let i = n; i < buttons.length; i++) {
      buttons[i]!.b.hidden = true;
      buttons[i]!.cell = null;
    }
  };
  return {
    frame() {
      const battery = cannonsOf(stage);
      const away = !battery || !battery.raidOn || host.frame.active !== null || host.view.getEyeCamera() !== null || host.hidden?.() === true;
      if (away) return hideFrom(0);
      const r = host.view.canvas.getBoundingClientRect();
      const w = r.width || window.innerWidth, h = r.height || window.innerHeight;
      let n = 0;
      for (const g of battery.guns.values()) {
        if (g.held) continue;
        const [x, y] = host.view.worldToScreen([g.gun.x, g.gun.y + ABOVE, g.gun.z]);
        if (!(x > 8 && y > 40 && x < w - 8 && y < h - 8)) continue;
        const s = button(n++);
        s.cell = g.gun.cell;
        s.b.hidden = false;
        s.b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      }
      hideFrom(n);
    },
    man,
    dispose() {
      offTap();
      layer.remove();
      buttons.length = 0;
    },
  };
}

export default createGunJob;
