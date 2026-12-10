// The helm (design 8, 9; CONTRACTS Stage 2): sailing the mended boat yourself, a Job for the shared frame
// (./frame.ts). Owner: Voyage. Re-pointed at one world from the lattice build's helm (feat/empire).
//
//   steer       A/D or the arrows, the stick sideways on a phone, or the mouse dragged with its button held
//               (8 pixels before it counts). A plain click does nothing; moving the mouse does nothing
//   sail        W raises one setting, S lowers one (furled, half, full); the stick pushed up or pulled down
//   the eyes    a chase view, above and behind her a little to port, looking at the water 6 columns ahead of
//               her bow, so where she is going is seen beside her. Space (the key only) is the bow's eyes:
//               low over the stem-head, the sail not drawn, and back
//   Sail there  her course set from a find's card: she steers herself until a steering key, a drag or the
//               stick takes the helm back ("You have the helm")
//   Leave       the frame's button or Escape: she is left where she is (beside a find she lies there; near
//               a shore she comes in), and the builder's view comes back over her
//
// The chase eye follows her heading a moment late (a turn is felt), rides the swell a little, pulls back
// as she gathers way, rises over land that would stand between it and her, and near a beacon draws back
// to hold her and its lamp together.

import { CELL_H, SEA_Y } from '@/core/grid';
import { t } from '@/i18n';
import type { SailSetting } from '@/empire/voyage/sailing';
import { HELM, headingOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { Job, JobContext, JobInput } from './types';

export interface HelmTarget {
  voyage: Voyage;
  /** The picture's width to its height (the lens is a little wider on a tall screen). */
  aspect(): number;
  /** The builder's view is kept over her (where Leave glides back to). */
  follow(x: number, z: number): void;
  /** The bow's eyes on or off: her sail is not drawn from there. */
  brail(on: boolean): void;
  /** The land's height at a column (terrain levels, 0 for the sea): the eye keeps her in sight over it. */
  ground?(x: number, z: number): number;
  /** Where a find is (a beacon's lamp is held in view beside her). */
  find?(id: string): { x: number; z: number; kind: string } | null;
  /** A phone: the stick's words instead of the keys'. */
  touch?: boolean;
}

export interface HelmJob extends Job<HelmTarget> {
  /** The other eyes. */
  eyes(): void;
  /** Something found while at the helm: its name held up for a moment (the frame's caption). */
  announce(title: string): void;
  /** For tests and pictures: which eyes, the camera's yaw, the eye's lift over land. */
  debug(): { eyes: 'chase' | 'helm'; yaw: number; lift: number };
}

/** The chase eye: back along her line, up over the water, to port (world units); it looks this far ahead of her bow. */
export const CHASE = { back: 8.5, up: 3.6, port: 1.4, ahead: 3, fov: 54 } as const;
/** The bow's eye: abaft the stem, up, its pitch and lens. */
export const BOW_EYE = { abaft: 0.75, up: 1.0, pitch: -7, fov: 62 } as const;
/** The mouse steers only once dragged this far with its button held (CSS pixels). */
const DRAG = 8;
/** The eye rises at most this much over land between it and her. */
const LIFT = 4;
/** Half the hull's length (world units). */
const HALF = 1.55;

export function helmJob(): HelmJob {
  let ctx: JobContext | null = null;
  let target: HelmTarget | null = null;
  let eyes: 'chase' | 'helm' = 'chase';
  let camYaw = 0;
  let lastY = 0;
  let hinted = '';
  let time = 0;
  let pull = 0;
  let lift = 0;
  let near = 0;
  let dragged = 0;
  let tookBack = 0;
  let offs: (() => void)[] = [];
  const hint = (text: string | null): void => {
    if ((text ?? '') === hinted) return;
    hinted = text ?? '';
    ctx?.hint(text);
  };
  /** Land standing over the line from the eye to her (sampled): how much higher the eye must be. */
  const blocked = (ex: number, ey: number, ez: number, bx: number, bz: number): number => {
    const g = target?.ground;
    if (!g) return 0;
    let need = 0;
    for (let k = 1; k < 12; k++) {
      const u = k / 12;
      const x = ex + (bx - ex) * u, z = ez + (bz - ez) * u;
      const top = g(Math.floor(x), Math.floor(z)) * CELL_H;
      const lineY = ey + (SEA_Y + 0.6 - ey) * u;
      if (top > lineY) need = Math.max(need, (top - lineY) / Math.max(0.1, 1 - u));
    }
    return need;
  };

  const job: HelmJob = {
    id: 'helm',
    start(c, tg) {
      const v = tg.voyage;
      if (!v.repaired || v.relighting || v.launching) return false;
      ctx = c;
      target = tg;
      eyes = 'chase';
      camYaw = v.boat.heading;
      lastY = 0;
      hinted = '';
      time = 0;
      pull = 0;
      lift = 0;
      near = 0;
      dragged = 0;
      tookBack = 0;
      v.takeHelm(true);
      if (!v.helm) return false;
      offs = [v.on('helm', () => (tookBack = 3))];
      tg.brail(false);
      job.step(0, { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0 });
      return true;
    },
    step(dt: number, input: JobInput) {
      if (!target || !ctx) return;
      const v = target.voyage;
      const boat = v.boat;
      time += dt;
      tookBack = Math.max(0, tookBack - dt);
      // Steering: the keys or the stick; the mouse only while dragged with its button held.
      if (input.pressed || !input.held) dragged = 0;
      if (input.held) dragged += Math.abs(input.dx);
      const drag = input.held && dragged >= DRAG ? input.dx * 0.03 : 0;
      v.steer = Math.max(-1, Math.min(1, input.moveX + drag));
      // Sails: one notch on each push of W or S (or the stick past half way).
      const y = input.moveY > 0.6 ? 1 : input.moveY < -0.6 ? -1 : 0;
      if (y !== lastY && y !== 0) v.setSail(Math.max(0, Math.min(2, boat.sail + y)) as SailSetting);
      lastY = y;
      if (input.space) job.eyes();
      // The camera swings round after her, a moment late.
      const d = ((((boat.heading - camYaw) % 360) + 540) % 360) - 180;
      camYaw = (camYaw + d * Math.min(1, dt * 1.6) + 360) % 360;
      const way = Math.max(0, Math.min(1, boat.speed / HELM.top));
      pull += (way - pull) * Math.min(1, dt * 0.8);
      const r = (camYaw * Math.PI) / 180;
      const fx = -Math.sin(r), fz = -Math.cos(r);
      const bob = Math.sin(time * 1.3) * 0.05 + Math.sin(time * 0.71 + 1) * 0.04;
      if (eyes === 'chase') {
        // A beacon near (reached, or her course's end within 16): draw back to hold her and its lamp.
        const id = v.reached?.kind === 'beacon' ? v.reached.id : v.course?.id ?? null;
        const f = id ? target.find?.(id) ?? null : null;
        const lamp = f && f.kind === 'beacon' && Math.hypot(f.x + 0.5 - boat.x, f.z + 0.5 - boat.z) < 16 ? { x: f.x + 0.5, z: f.z + 0.5, y: (target.ground?.(f.x, f.z) ?? 1) * CELL_H + 4.6 } : null;
        near += ((lamp ? 1 : 0) - near) * Math.min(1, dt * 1.5);
        const back = CHASE.back + pull * 1.5 + near * 4;
        const up = CHASE.up + pull * 0.3 + near * 2.2;
        const ex = boat.x - fx * back + fz * CHASE.port;
        const ez = boat.z - fz * back - fx * CHASE.port;
        // Over land between the eye and her it rises until she is clear (and comes down again, slowly).
        const need = blocked(ex, SEA_Y + up + lift, ez, boat.x, boat.z) * 1.2;
        const want = need > 0 ? Math.min(LIFT, lift + need) : blocked(ex, SEA_Y + up, ez, boat.x, boat.z) > 0 ? lift : 0;
        lift += (want - lift) * Math.min(1, dt * (want > lift ? 2.5 : 0.8));
        const ey = SEA_Y + up + lift + bob;
        // It looks at the water ahead of her bow (or between her and the lamp).
        let tx = boat.x + fx * (HALF + CHASE.ahead), tz = boat.z + fz * (HALF + CHASE.ahead), ty = SEA_Y;
        if (lamp) {
          tx += (((boat.x + lamp.x) / 2) - tx) * near;
          tz += (((boat.z + lamp.z) / 2) - tz) * near;
          ty += (lamp.y * 0.45 - ty) * near;
        }
        const yaw = headingOf(tx - ex, tz - ez);
        const pitch = (Math.atan2(ty - ey, Math.hypot(tx - ex, tz - ez)) * 180) / Math.PI;
        ctx.eye({ eye: [ex, ey, ez], yaw, pitch, fov: CHASE.fov + pull * 4 });
      } else {
        const h = (boat.heading * Math.PI) / 180;
        const bx = -Math.sin(h), bz = -Math.cos(h);
        const a = HALF - BOW_EYE.abaft;
        ctx.eye({ eye: [boat.x + bx * a, SEA_Y + BOW_EYE.up + bob, boat.z + bz * a], yaw: boat.heading + v.steer * 3, pitch: BOW_EYE.pitch + bob * 6, fov: BOW_EYE.fov });
      }
      target.follow(boat.x, boat.z);
      // One line at the bottom: what matters now.
      const reached = v.reached;
      if (v.rough > 0.05) hint(t('The sea is too rough out here: she turns back'));
      else if (tookBack > 0) hint(t('You have the helm'));
      else if (v.held > 0.9 && boat.sail > 0 && boat.speed > 0.2) hint(t('Land ahead: steer away'));
      else if (reached?.kind === 'beacon' && !v.isLit(reached.id)) hint(t('The dead beacon: leave the helm here to relight it'));
      else if (v.course) hint(t('She sails there by herself: steer to take her yourself'));
      else if (boat.sail === 0 && boat.speed < 0.2) hint(target.touch ? t('Push the stick up to set the sail') : t('W sets the sail, A and D steer'));
      else if (time < 8) hint(target.touch ? t('The stick steers; push it up or down for more or less sail') : t('A and D steer, W and S set the sail. Space: the view from the bow'));
      else hint(null);
    },
    end() {
      for (const off of offs) off();
      offs = [];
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
    debug: () => ({ eyes, yaw: camYaw, lift }),
  };
  return job;
}
