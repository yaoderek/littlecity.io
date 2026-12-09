// The cannon job (design 10; pieces owner): tapping a cannon during a raid puts the player behind
// it. Drag to aim (sideways turns the gun, up and down raises and lowers it), press to fire, three
// seconds to reload. The player's shots hit where they land: a white ring on the water shows where
// the ball will come down, and the ball flies as fired (src/life/empire/cannon-guns.ts).
//
// It should feel good: the view sits low behind the breech looking over the barrel, kicks back and
// up when the gun fires and settles as the gun is run out again; the smoke rolls out in front and
// clears; the ball's arc is followed by eye until it lands; a hit is called out.
//
// Registered with the jobs owner's frame (src/empire/jobs/frame.ts, branch empire/jobs) as a
// `Job<CannonTarget>`; started with a target from `cannonTarget(stage, cell)`.

import { SEA_Y, type CellKey } from '@/core/grid';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { cannonsOf, type Battery } from '@/life/empire/cannon-guns';
import { muzzleAt } from '@/life/empire/cannon-fire';
import { barrelSpan, trunnionAt } from '@/gen/cannon/draw';
import { CANNON } from '@/style/cannon';
import type { Job, JobContext, JobInput } from '../api';

export interface CannonTarget {
  cell: CellKey;
  battery: Battery;
}

/** A target for the job: the gun at this cell, if the town has one and a raid's longship is about. */
export function cannonTarget(stage: LifeStage, cell: CellKey): CannonTarget | null {
  const battery = cannonsOf(stage);
  if (!battery || !battery.raidOn || !battery.guns.has(cell)) return null;
  return { cell, battery };
}

/** Radians of turn and of rise per CSS pixel dragged; radians a second with keys or the stick. */
/** minRise below 0: the barrel can be run down, so a longship beached a few squares off is not under the shot (the flattest shot otherwise falls six squares out). */
export const AIM = { turnPerPx: 0.0045, risePerPx: 0.003, turnKeys: 1.1, riseKeys: 0.5, minRise: -0.3, maxRise: 0.75 } as const;

/** How far behind the gun's middle the eye sits, how far over the muzzle, and to its right. */
const BACK = 1.5;
const UP = 0.7;
const SIDE = 0.3;
/** The view's height in degrees, and where the breech sits: this share of the way from the middle to the bottom. */
const FOV = 54;
const BREECH = 0.72;

export function createCannonJob(): Job<CannonTarget> {
  let ctx: JobContext | null = null;
  let target: CannonTarget | null = null;
  let heading = 0, elevation = 0.25;
  /** Seconds since the gun fired (the kick), and since the raid was last on (leave when it is over). */
  let kick = 99, quiet = 0;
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
    // The kick: back and up at once, settling over the run-out.
    const k = kick < 0.06 ? kick / 0.06 : Math.max(0, 1 - (kick - 0.06) / 0.9);
    const ease = k * k * (3 - 2 * k);
    // The eye kicks back further than the gun jumps, so the shot is felt.
    const back = BACK + 0.32 * ease;
    const sx = Math.sin(heading), sz = -Math.cos(heading);
    // Over the gunner's right shoulder and above the gun, so the whole barrel reads, breech to muzzle.
    const [, my] = muzzleAt(gun, heading, elevation);
    const ex = gun.x - sx * back + -sz * SIDE, ey = my + UP + 0.12 * ease, ez = gun.z - sz * back + sx * SIDE;
    // The breech sits low in the frame (BREECH of the way from the middle to the bottom edge), so the barrel
    // and the top of the carriage run up into the view toward the ship; while a ball is up the gaze lifts a
    // little after it. The landing ring stays in view however high the gun is laid.
    const [, ty, tz] = trunnionAt();
    const { behind } = barrelSpan();
    const sc = CANNON.scale;
    const bAhead = (tz - behind * Math.cos(elevation)) * sc + back;
    const bY = gun.y + (ty - behind * Math.sin(elevation)) * sc;
    const toBreech = (-Math.atan2(ey - bY, Math.max(0.2, bAhead)) * 180) / Math.PI;
    const follow = Math.min(1, flying / 0.4) * Math.max(0, 1 - (flying - 0.4) / 1.6);
    let pitch = toBreech + (FOV / 2) * BREECH + 3 * ease + 4 * follow;
    const land = target!.battery.landing(target!.cell);
    const reach = land ? Math.hypot(land.x - ex, land.z - ez) : 8;
    const toRing = (-Math.atan2(ey - SEA_Y, reach) * 180) / Math.PI;
    pitch = Math.max(pitch, toRing - FOV / 2 + 6);
    // Turned in a little, so the line of fire runs up the middle of the view.
    const inward = (Math.atan2(SIDE, reach) * 180) / Math.PI;
    ctx.eye({ eye: [ex, ey, ez], yaw: (-heading * 180) / Math.PI + inward, pitch, fov: FOV });
  };

  return {
    id: 'cannon',
    start(c, tgt) {
      const g = tgt.battery.take(tgt.cell);
      if (!g) return false;
      ctx = c;
      target = tgt;
      // Laid on the nearest ship to begin with, if there is one; otherwise as it stood.
      const ships = tgt.battery.ships();
      let best = Infinity;
      heading = g.heading;
      for (const s of ships) {
        const d = Math.hypot(s.x - g.gun.x, s.z - g.gun.z);
        if (d < best) [best, heading] = [d, Math.atan2(s.x - g.gun.x, -(s.z - g.gun.z))];
      }
      elevation = 0.25;
      kick = 99;
      quiet = 0;
      flying = 0;
      wasReady = true;
      tgt.battery.lay(tgt.cell, heading, elevation);
      tgt.battery.onLand = (hit, _x, _z, byPlayer) => {
        if (!byPlayer || !ctx) return;
        flying = 0;
        if (hit) ctx.show({ title: t('A hit!') }, 1.4);
      };
      hint();
      place();
      return true;
    },
    step(dt: number, input: JobInput) {
      if (!ctx || !target) return;
      const { battery, cell } = target;
      heading += input.dx * AIM.turnPerPx + input.moveX * AIM.turnKeys * dt;
      elevation -= input.dy * AIM.risePerPx - input.moveY * AIM.riseKeys * dt;
      elevation = Math.max(AIM.minRise, Math.min(AIM.maxRise, elevation));
      battery.lay(cell, heading, elevation);
      if (input.pressed && battery.fire(cell)) {
        kick = 0;
        flying = 0.001;
      }
      kick += dt;
      if (flying > 0) flying += dt;
      const ready = (battery.guns.get(cell)?.reload ?? 0) <= 0;
      if (ready !== wasReady) {
        wasReady = ready;
        hint();
      }
      // The raid over (the ship sunk, away or beached and left): a moment to see it, then back to the town.
      quiet = battery.raidOn ? 0 : quiet + dt;
      if (quiet > 2.5) {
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

export default createCannonJob;
