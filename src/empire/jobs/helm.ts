// The helm (design 8.3, 10): sailing the flagship yourself, a Job for the jobs owner's frame. Owner: Voyage.
//
//   steer       A/D or the arrows, or the stick's sideways (a finger's drag too)
//   sails       W raises one setting, S lowers one (furled, half, full); the stick pushed up or pulled down
//               does the same; the sail button below goes round them
//   the eyes    the chase view, a little above and behind her; Space, a tap or the eye button below is
//               the helm's own eyes, at the wheel, and back
//   Land        the button appears within 20 squares of a shore; she anchors off the beach or moors at
//               a dock and the builder's view comes back over that island
//
// The camera follows her heading softly (it swings round after her a moment late), so a turn is felt.
// Leaving the helm leaves her where she is, letting her sheets go.

import { SEA_Y } from '@/core/grid';
import { flyFov } from '@/fly/lens';
import { t } from '@/i18n';
import type { Job, JobContext, JobInput } from '../api';
import type { SailSetting } from '../sea/sailing';
import type { Voyage } from '../sea/voyage';

/** What the helm is started with: the voyage, and the buttons it shows while it runs (src/ui/empire/sea). */
export interface HelmTarget {
  voyage: Voyage;
  /** The picture's width to its height, for the lens. */
  aspect(): number;
  /** Shown while at the helm; told the sail setting, the eyes, and whether Land is offered. */
  bar?: { show(on: boolean): void; update(s: { sail: SailSetting; eyes: 'chase' | 'helm'; land: boolean }): void };
}

export interface HelmJob extends Job<HelmTarget> {
  /** The bar's buttons: one setting more or less sail (round from full to furled), the other eyes, Land. */
  sail(): void;
  eyes(): void;
  land(): boolean;
}

/**
 * The chase eye: back along her line, up over the water (columns, world units), and its pitch: low and
 * close, so she has weight and the islands rise over the horizon past her.
 */
const CHASE = { skiff: [4.6, 1.25, -7], cog: [7.5, 2.1, -8], galleon: [9.5, 2.7, -8] } as const;
/**
 * Where a helmsman stands (aft of her middle, up, to starboard), from the hulls' own measures: the skiff's
 * stern sheets, the cog's stern castle, the galleon's poop. With the helm's eyes her sails are drawn brailed
 * up (Voyage.brailed), so the bow and the horizon show under their feet at every setting.
 */
const HELM_EYE = { skiff: [0.45, 0.62, 0.22], cog: [1.55, 1.55, 0.5], galleon: [2.65, 2.25, 0.7] } as const;

export function helmJob(): HelmJob {
  let ctx: JobContext | null = null;
  let target: HelmTarget | null = null;
  let eyes: 'chase' | 'helm' = 'chase';
  let camYaw = 0;
  let lastY = 0;
  let hinted = '';
  let wasNear = false;
  let landHint = false;
  const hint = (text: string | null): void => {
    if ((text ?? '') === hinted) return;
    hinted = text ?? '';
    ctx?.hint(text);
  };

  const job: HelmJob = {
    id: 'helm',
    start(c, tg) {
      const v = tg.voyage;
      if (!v.boat || !v.flagship || !v.flagshipHere()) return false;
      ctx = c;
      target = tg;
      eyes = 'chase';
      camYaw = v.boat.heading;
      lastY = 0;
      hinted = '';
      wasNear = false;
      landHint = false;
      v.takeHelm(true);
      tg.bar?.show(true);
      hint(t('A and D steer, W and S set the sails'));
      return true;
    },
    step(dt: number, input: JobInput) {
      if (!target || !ctx) return;
      const v = target.voyage;
      const boat = v.boat;
      if (!boat || !v.flagship) return ctx.leave();
      // Steering: the keys or the stick, and a finger's drag for a moment's push.
      v.steer = Math.max(-1, Math.min(1, input.moveX + input.dx * 0.03));
      // Sails: one notch on each push of W or S (or the stick past half way).
      const y = input.moveY > 0.6 ? 1 : input.moveY < -0.6 ? -1 : 0;
      if (y !== lastY && y !== 0) v.setSail(Math.max(0, Math.min(2, boat.sail + y)) as SailSetting);
      lastY = y;
      if (input.pressed) job.eyes();
      v.brailed = eyes === 'helm';
      // The camera swings round after her.
      const d = ((((boat.heading - camYaw) % 360) + 540) % 360) - 180;
      camYaw = (camYaw + d * Math.min(1, dt * 2.2) + 360) % 360;
      const pose = v.renderPose()!;
      const kind = v.flagship.kind;
      const r = (camYaw * Math.PI) / 180;
      const fx = -Math.sin(r), fz = -Math.cos(r);
      const fov = flyFov(target.aspect());
      if (eyes === 'chase') {
        const [back, up, pitch] = CHASE[kind];
        ctx.eye({ eye: [pose.x - fx * back, SEA_Y + up, pose.z - fz * back], yaw: camYaw, pitch, fov });
      } else {
        // At the wheel, a step to starboard of her middle line, so the mast and the sail stand to one side.
        const [aft, up, side] = HELM_EYE[kind];
        const h = (boat.heading * Math.PI) / 180;
        ctx.eye({ eye: [pose.x + Math.sin(h) * aft + Math.cos(h) * side, SEA_Y + up, pose.z + Math.cos(h) * aft - Math.sin(h) * side], yaw: boat.heading + 3, pitch: -6, fov });
      }
      const landing = v.landing();
      // "Land is near" is said the first three times in an empire, each time a landing comes in reach.
      if (landing && !wasNear) landHint = v.hintOnce('land', 3);
      if (!landing) landHint = false;
      wasNear = landing !== null;
      target.bar?.update({ sail: boat.sail, eyes, land: landing !== null });
      // One line at the bottom: what matters now.
      if (v.unfit) hint(t('Your crew point home: these waters are too rough for this ship'));
      else if (landing && landHint) hint(t('Land is near: go ashore'));
      else if (boat.sail === 0 && boat.speed < 0.2) hint(t('W sets the sails'));
      else if (v.held > 0.9) hint(t('Land ahead: steer away'));
      else hint(null);
    },
    end() {
      if (target) target.voyage.brailed = false;
      target?.voyage.takeHelm(false);
      target?.bar?.show(false);
      ctx?.hint(null);
      ctx = null;
      target = null;
    },
    sail() {
      const b = target?.voyage.boat;
      if (b) target!.voyage.setSail(((b.sail + 1) % 3) as SailSetting);
    },
    eyes() {
      eyes = eyes === 'chase' ? 'helm' : 'chase';
    },
    land() {
      const v = target?.voyage;
      if (!v || !ctx) return false;
      const l = v.land();
      if (!l) return false;
      ctx.leave();
      return true;
    },
  };
  return job;
}
