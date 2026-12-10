// The helm (design 8, 9; CONTRACTS Stage 2): sailing the mended boat yourself, a Job for the shared frame
// (./frame.ts). Owner: Voyage. Re-pointed at one world from the lattice build's helm (feat/empire).
//
//   steer       A/D or the arrows, a drag of the mouse or a finger, or the stick sideways (on a phone)
//   sail        W raises one setting, S lowers one (furled, half, full); the stick pushed up or pulled down
//   the eyes    a chase view, low behind her and a little above, by default; Space (or a click, or a tap
//               off the stick) is the helm's own eyes at the tiller, with her sail brailed up so the bow
//               and the horizon show under it, and back
//   Leave       the frame's button or Escape: she is left where she is (or comes in to the beach or dock
//               she is near), and the builder's view comes back over her
//
// The chase eye follows her heading a moment late (a turn is felt), rides the swell a little, and pulls
// back and widens as she gathers way. While at the helm the builder's view is kept over her, so leaving
// glides back up to it there.

import { SEA_Y } from '@/core/grid';
import { t } from '@/i18n';
import type { SailSetting } from '@/empire/voyage/sailing';
import { HELM } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { Job, JobContext, JobInput } from './types';

export interface HelmTarget {
  voyage: Voyage;
  /** The picture's width to its height (the lens is a little wider on a tall screen). */
  aspect(): number;
  /** The builder's view is kept over her (where Leave glides back to). */
  follow(x: number, z: number): void;
  /** The helm's own eyes on or off: her sail is drawn brailed up. */
  brail(on: boolean): void;
  /** A phone: the stick's words instead of the keys'. */
  touch?: boolean;
}

export interface HelmJob extends Job<HelmTarget> {
  /** The other eyes. */
  eyes(): void;
  /** Something found while at the helm: its name held up for a moment (the frame's caption). */
  announce(title: string): void;
  /** For tests and pictures: which eyes, the camera's yaw. */
  debug(): { eyes: 'chase' | 'helm'; yaw: number };
}

/** The chase eye: back along her line, up over the water (world units), its pitch (degrees). */
export const CHASE = { back: 7.2, up: 2.4, pitch: -9, fov: 52 } as const;
/** The helmsman's eye: aft of her middle at the tiller, up, a step to starboard. */
export const HELM_EYE = { aft: 1.05, up: 1.1, side: 0.5, pitch: -5, fov: 60 } as const;

export function helmJob(): HelmJob {
  let ctx: JobContext | null = null;
  let target: HelmTarget | null = null;
  let eyes: 'chase' | 'helm' = 'chase';
  let camYaw = 0;
  let lastY = 0;
  let hinted = '';
  let time = 0;
  let pull = 0;
  const hint = (text: string | null): void => {
    if ((text ?? '') === hinted) return;
    hinted = text ?? '';
    ctx?.hint(text);
  };

  const job: HelmJob = {
    id: 'helm',
    start(c, tg) {
      const v = tg.voyage;
      if (!v.repaired || v.relighting) return false;
      ctx = c;
      target = tg;
      eyes = 'chase';
      camYaw = v.boat.heading;
      lastY = 0;
      hinted = '';
      time = 0;
      pull = 0;
      v.takeHelm(true);
      if (!v.helm) return false;
      tg.brail(false);
      job.step(0, { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 });
      return true;
    },
    step(dt: number, input: JobInput) {
      if (!target || !ctx) return;
      const v = target.voyage;
      const boat = v.boat;
      time += dt;
      // Steering: the keys or the stick, and a drag for a moment's push.
      v.steer = Math.max(-1, Math.min(1, input.moveX + input.dx * 0.03));
      // Sails: one notch on each push of W or S (or the stick past half way).
      const y = input.moveY > 0.6 ? 1 : input.moveY < -0.6 ? -1 : 0;
      if (y !== lastY && y !== 0) v.setSail(Math.max(0, Math.min(2, boat.sail + y)) as SailSetting);
      lastY = y;
      if (input.pressed) job.eyes();
      // The camera swings round after her, a moment late.
      const d = ((((boat.heading - camYaw) % 360) + 540) % 360) - 180;
      camYaw = (camYaw + d * Math.min(1, dt * 1.6) + 360) % 360;
      const way = Math.max(0, Math.min(1, boat.speed / HELM.top));
      pull += (way - pull) * Math.min(1, dt * 0.8);
      const r = (camYaw * Math.PI) / 180;
      const fx = -Math.sin(r), fz = -Math.cos(r);
      const bob = Math.sin(time * 1.3) * 0.05 + Math.sin(time * 0.71 + 1) * 0.04;
      if (eyes === 'chase') {
        const back = CHASE.back + pull * 1.6;
        ctx.eye({ eye: [boat.x - fx * back, SEA_Y + CHASE.up + pull * 0.3 + bob, boat.z - fz * back], yaw: camYaw, pitch: CHASE.pitch, fov: CHASE.fov + pull * 5 });
      } else {
        const h = (boat.heading * Math.PI) / 180;
        const bx = -Math.sin(h), bz = -Math.cos(h);
        const ex = boat.x - bx * HELM_EYE.aft - bz * HELM_EYE.side, ez = boat.z - bz * HELM_EYE.aft + bx * HELM_EYE.side;
        ctx.eye({ eye: [ex, SEA_Y + HELM_EYE.up + bob * 1.5, ez], yaw: boat.heading + 3 + v.steer * 4, pitch: HELM_EYE.pitch + bob * 8, fov: HELM_EYE.fov + pull * 4 });
      }
      target.follow(boat.x, boat.z);
      // One line at the bottom: what matters now.
      const reached = v.reached;
      if (v.rough > 0.05) hint(t('The sea is too rough out here: she turns back'));
      else if (v.held > 0.9 && boat.sail > 0) hint(t('Land ahead: steer away'));
      else if (reached?.kind === 'beacon') hint(t('The dead beacon: leave the helm here to relight it'));
      else if (v.course) hint(t('She sails there by herself: steer to take her yourself'));
      else if (boat.sail === 0 && boat.speed < 0.2) hint(target.touch ? t('Push the stick up to set the sail') : t('W sets the sail, A and D steer'));
      else if (time < 8) hint(target.touch ? t('The stick steers; push it up or down for more or less sail') : t('A and D steer, W and S set the sail. Space: the helm’s own eyes'));
      else hint(null);
    },
    end() {
      target?.brail(false);
      target?.voyage.takeHelm(false);
      ctx?.hint(null);
      ctx = null;
      target = null;
    },
    eyes() {
      eyes = eyes === 'chase' ? 'helm' : 'chase';
      target?.brail(eyes === 'helm');
    },
    announce(title) {
      ctx?.show({ title }, 2.6);
    },
    debug: () => ({ eyes, yaw: camYaw }),
  };
  return job;
}
