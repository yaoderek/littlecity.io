// The helm (design 8, 9; CONTRACTS Stage 2): sailing the mended boat yourself, a Job for the shared frame
// (./frame.ts). Owner: Voyage. Re-pointed at one world from the lattice build's helm (feat/empire).
//
//   steer       A/D or the arrows, or the stick sideways on a phone. The mouse never steers
//   look        a drag with either button (or a finger off the stick) turns the view round her, all the way
//               round and up and down within limits; the wheel zooms. After the drag the view holds where it
//               was left for LOOK.hold s, then, if she is under way, eases back behind her over a second; if
//               she lies still it stays. The chase eye's own care (rising over land, holding a beacon in view)
//               gives way to the player's look while they look
//   act         a plain click or tap (under 8 pixels of movement) acts on what is under it, as from the town's
//               view: a find's pill, a find, a town (`target.click`); E or Enter does the nearest thing in reach
//   go          W (or up, or the stick pushed up) held: forward; S (down): slow, stop, then back gently.
//               Nothing held: she glides to a stop. No sail to set: it fills and furls by itself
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
import { HELM, headingOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { EyePose } from '@/render/api';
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
  /** A plain click or tap at the helm (CSS pixels on the canvas) with the eye it was seen through: act on it. */
  click?(x: number, y: number, eye: EyePose): void;
  /** E or Enter: the nearest thing in reach is done. */
  act?(): void;
  /** What is in reach to do now (for the hint), or null. */
  inReach?(): string | null;
}

export interface HelmJob extends Job<HelmTarget> {
  /** The other eyes. */
  eyes(): void;
  /** Something found while at the helm: its name held up for a moment (the frame's caption). */
  announce(title: string): void;
  /** For tests and pictures: which eyes, the camera's yaw, the eye's lift over land. */
  debug(): { eyes: 'chase' | 'helm'; yaw: number; lift: number; look: { yaw: number; elev: number; zoom: number; held: number } };
}

/** The chase eye: back along her line, up over the water, to port (world units); it looks this far ahead of her bow. High
 * enough that the open water she has explored shows round her, not the bank of mist ahead. */
export const CHASE = { back: 9, up: 5, port: 1.4, ahead: 3, fov: 56 } as const;
/** The player's look: the eye's height over her (degrees) at most and at least, and the zoom's limits. */
export const LOOK = { minElev: 8, maxElev: 72, minZoom: 0.55, maxZoom: 2.8, hold: 3, ease: 1 } as const;
/** The bow's eye: abaft the stem, up, its pitch and lens. */
export const BOW_EYE = { abaft: 0.5, up: 1.1, pitch: -4, fov: 62 } as const;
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
  let hinted = '';
  let time = 0;
  let pull = 0;
  let lift = 0;
  let near = 0;
  let dragged = 0;
  let tookBack = 0;
  let userYaw = 0;
  let userElev = 0;
  let zoom = 1;
  let held = 0;
  let auto = 1;
  let lastEye: EyePose | null = null;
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
    freePointer: true,
    start(c, tg) {
      const v = tg.voyage;
      if (!v.repaired || v.relighting || v.launching) return false;
      ctx = c;
      target = tg;
      eyes = 'chase';
      camYaw = v.boat.heading;
      hinted = '';
      time = 0;
      pull = 0;
      lift = 0;
      near = 0;
      dragged = 0;
      tookBack = 0;
      userYaw = userElev = 0;
      zoom = 1;
      held = 0;
      auto = 1;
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
      // Steering: the keys or the stick only. A drag (either button, 8 pixels before it counts) looks round.
      if (input.pressed || !input.held) dragged = 0;
      if (input.held) dragged += Math.abs(input.dx) + Math.abs(input.dy);
      const looking = input.held && dragged >= DRAG;
      if (looking) {
        userYaw = (userYaw - input.dx * 0.3 + 540) % 360 - 180;
        userElev += input.dy * 0.2;
        held = LOOK.hold;
      } else held = Math.max(0, held - dt);
      if (input.wheel) {
        zoom = Math.max(LOOK.minZoom, Math.min(LOOK.maxZoom, zoom * Math.exp(input.wheel * 0.0012)));
        held = LOOK.hold;
      }
      v.steer = Math.max(-1, Math.min(1, input.moveX));
      // W forward, S back (the stick up and down): held, not notched.
      v.throttle = Math.max(-1, Math.min(1, input.moveY));
      if (input.space) job.eyes();
      if (input.click && lastEye) target.click?.(input.click.x, input.click.y, lastEye);
      if (input.act) target.act?.();
      // Back behind her: only once the player has let the view be a while, and only while she is under way.
      const moving = Math.abs(boat.speed) > 0.3 || Math.abs(v.steer) > 0.1;
      if (held <= 0 && moving) {
        const k = Math.min(1, dt * (2.5 / LOOK.ease));
        userYaw -= userYaw * k;
        userElev -= userElev * k;
      }
      auto += ((held > 0 || Math.abs(userYaw) > 8 ? 0 : 1) - auto) * Math.min(1, dt * 2);
      // The camera swings round after her, a moment late.
      const d = ((((boat.heading - camYaw) % 360) + 540) % 360) - 180;
      camYaw = (camYaw + d * Math.min(1, dt * 3.2) + 360) % 360;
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
        const nearA = near * auto;
        const back = CHASE.back + pull * 1.5 + nearA * 4;
        const up = CHASE.up + pull * 0.4 + nearA * 2.2;
        // Round her: the chase line turned by the player's look, its height and distance theirs within limits.
        const D = Math.hypot(back, up) * zoom;
        const elev = Math.max(LOOK.minElev, Math.min(LOOK.maxElev, (Math.atan2(up, back) * 180) / Math.PI + userElev));
        userElev = elev - (Math.atan2(up, back) * 180) / Math.PI;
        const yr = ((camYaw + userYaw) * Math.PI) / 180;
        const lx = -Math.sin(yr), lz = -Math.cos(yr);
        const hd = D * Math.cos((elev * Math.PI) / 180);
        const port = CHASE.port * auto;
        const ex = boat.x - lx * hd + lz * port;
        const ez = boat.z - lz * hd - lx * port;
        // Over land between the eye and her it rises until she is clear (not while the player looks).
        const base = SEA_Y + D * Math.sin((elev * Math.PI) / 180);
        const need = blocked(ex, base + lift, ez, boat.x, boat.z) * 1.2 * auto;
        const want = need > 0 ? Math.min(LIFT, lift + need) : auto > 0.5 && blocked(ex, base, ez, boat.x, boat.z) > 0 ? lift : 0;
        lift += (want - lift) * Math.min(1, dt * (want > lift ? 2.5 : 0.8));
        const ey = base + lift + bob;
        // It looks at the water ahead of her bow (or between her and the lamp); while the player looks, at her.
        let tx = boat.x + fx * (HALF + CHASE.ahead), tz = boat.z + fz * (HALF + CHASE.ahead), ty = SEA_Y;
        if (lamp) {
          tx += (((boat.x + lamp.x) / 2) - tx) * nearA;
          tz += (((boat.z + lamp.z) / 2) - tz) * nearA;
          ty += (lamp.y * 0.45 - ty) * nearA;
        }
        tx += (boat.x - tx) * (1 - auto);
        tz += (boat.z - tz) * (1 - auto);
        ty += (SEA_Y + 0.6 - ty) * (1 - auto);
        const yaw = headingOf(tx - ex, tz - ez);
        const pitch = (Math.atan2(ty - ey, Math.hypot(tx - ex, tz - ez)) * 180) / Math.PI;
        lastEye = { eye: [ex, ey, ez], yaw, pitch, fov: CHASE.fov + pull * 4 };
        ctx.eye(lastEye);
      } else {
        const h = (boat.heading * Math.PI) / 180;
        const bx = -Math.sin(h), bz = -Math.cos(h);
        const a = HALF - BOW_EYE.abaft;
        lastEye = { eye: [boat.x + bx * a, SEA_Y + BOW_EYE.up + bob, boat.z + bz * a], yaw: boat.heading + v.steer * 3 + userYaw, pitch: BOW_EYE.pitch + bob * 6, fov: BOW_EYE.fov };
        ctx.eye(lastEye);
      }
      target.follow(boat.x, boat.z);
      // One line at the bottom: what matters now.
      const reached = v.reached;
      if (v.rough > 0.05) hint(t('The sea is too rough out here: she turns back'));
      else if (tookBack > 0) hint(t('You have the helm'));
      else if (v.held > 0.9 && v.throttle > 0 && boat.speed > 0.2) hint(t('Land ahead: steer away'));
      else if (target.inReach?.()) hint(target.touch ? t('Within reach: tap it') : t('Within reach: click it, or press E'));
      else if (reached?.kind === 'beacon' && !v.isLit(reached.id)) hint(t('Let her lie still to relight the beacon'));
      else if (v.course) hint(t('She sails there by herself: steer to take her yourself'));
      else if (time < 10 || Math.abs(boat.speed) < 0.15) hint(target.touch ? t('The stick: up forward, down back, sideways to steer. Drag to look round.') : t('W and S: forward and back. A and D: steer. Drag to look round.'));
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
    debug: () => ({ eyes, yaw: camYaw, lift, look: { yaw: userYaw, elev: userElev, zoom, held } }),
  };
  return job;
}
