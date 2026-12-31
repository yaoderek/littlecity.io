// The helm (design 8, 9; CONTRACTS Stage 2): sailing the mended boat yourself, a Job for the shared frame
// (./frame.ts). Owner: Voyage. Re-pointed at one world from the lattice build's helm (feat/empire).
//
//   steer       A/D or the arrows turn her, W sails, S backs; on a phone the stick. The mouse never steers: it looks
//               and aims (Derek 2026-12-23, having tried it: "i dont like how moving cursor causes boat to turn")
//   look        on a phone a finger off the stick drags the view round her, all the way round and up and down
//               within limits; the wheel zooms. After the drag the view holds where it was left for LOOK.hold s,
//               then, if she is under way, eases back behind her over a second; if she lies still it stays. The
//               chase eye's own care (rising over land, holding a beacon in view) gives way to the player's look
//               while they look. With a mouse there is no drag (Fighting 10d): its movement turns the view round her
//               at once, all the way round, and tilts it a little (TILT); a still mouse is a still view, and the
//               view keeps its way on the water as she turns under it. The gun aims at the view's middle.
//               (Sea 27, Derek 2026-12-16: "whatever you look at should be your cursor movement. There should not be a
//               dead zone") Every movement of the mouse turns the view; the crosshair stands at the screen's aim point
//               (`cursor`, the view's middle), and the gun aims through it. (Fighting 17's crosshair box is undone.)
//   target      (Fighting 17) T: the enemy ship nearest the crosshair is her fleet's target (`target.pick`)
//   act         a plain click or tap (under 8 pixels of movement) acts on what is under it, as from the town's
//               view: a find's pill, a find, a town (`target.click`); E or Enter does the nearest thing in reach
//   go          W (or up, or the stick pushed up) held: forward; S (or down, or the stick pulled down): slow, stop,
//               then back gently (off a pier). Nothing held: she glides to a stop. No sail to set: it fills and furls by
//               itself
//   leave       (Sea 31, Derek 2026-12-16: "S should not be the exit. Exit should always be Escape. S could be reverse
//               on the boat.") Escape: the helm is left at once (the frame's, ./frame.ts), the mouse let go; she glides
//               on to a stop by herself. With keys there is no Leave button (a phone keeps it)
//   the eyes    a chase view, above and behind her a little to port, looking at the water 6 columns ahead of
//               her bow, so where she is going is seen beside her. (Third person only: there are no bow's eyes.)
//               (Sea 27) With a mouse she sits about the lower third of the picture with the sea ahead over her (FRAME)
//   taking it   the frame's glide (./glide.ts): from the builder's view down and round to behind her, one eased move
//   Sail there  her course set from a find's card: she steers herself until a steering key, a drag or the
//               stick takes the helm back ("You have the helm")
//   the craft   (Lighthouses 08b) any ship of hers lying whole, the galleon too: the one the target names (her first
//               boat lost, the ship the duel's `next()` names), else the one she was last at the helm of, else her
//               first boat (`takeHerHelm`); (08c) a ship asked for by her tag at the pier first (`askHelm`)
//   Leave       Escape or the frame's button (a phone): she is left where she is (Sea 35: anywhere, any distance from
//               home; she glides to a stop and lies there, nothing brings her in), and the builder's view comes back
//               over her (`follow` keeps it over her every frame at the helm; the frame's glide out ends there)
//
// The chase eye follows her heading a moment late (a turn is felt), rides the swell a little, pulls back
// as she gathers way, rises over land that would stand between it and her, and near a beacon draws back
// to hold her and its lamp together. It never draws back for a wonder by itself (Derek, 2026-12-15: the view stays
// his, above all in a fight). A wonder's look round: the first time she comes into a wonder's waters, and whenever
// its name is asked for (`showWonder`, the name's tag at the sea), the eye swings out and slowly round the whole of
// it, its name held up, then back to her; a fresh steering key, a click, E or the name again ends it early. A light
// she lights is shown the same way (`showLight`): drawn back once to take in its tower and the sea round it, then back.

import { CELL_H, SEA_Y } from '@/core/grid';
import { t } from '@/i18n';
import { HELM, HULL, headingOf, hullOf, mastheadOf } from '@/empire/voyage/sailing';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { Voyage } from '@/empire/voyage/voyage';
import type { EyePose } from '@/render/api';
import type { Job, JobContext, JobInput } from './types';
import { eyeBetween, glideSeconds } from './glide';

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
  /**
   * The standing wonder nearest her within `WONDER.reach` of its edge: its id, its name (through t()), its middle,
   * its top's height over the sea and its width (world units), or null. Its look round is shown from there.
   */
  wonder?(x: number, z: number): HelmWonder | null;
  /** True the first time she comes into a wonder's waters (and from then on false: kept with the save). */
  firstVisit?(id: string): boolean;
  /** The world is on the screen (the loading drawing gone): a first visit waits for it. */
  drawn?(): boolean;
  /** Where a find is (a beacon's lamp is held in view beside her). */
  find?(id: string): { x: number; z: number; kind: string } | null;
  /** A phone: the stick's words instead of the keys'. */
  touch?: boolean;
  /**
   * A plain click or tap at the helm (CSS pixels on the canvas) with the eye it was seen through: act on it.
   * (Fighting 10d) `at`: the click as the frame gave it, with whether the cursor was free.
   */
  click?(x: number, y: number, eye: EyePose, at: HelmClick): void;
  /** (Fighting 10d) With a mouse, its movement turns the view (the sea's own helm; not the flagship's, which aims by the cursor). */
  mouseLook?: boolean;
  /** E or Enter: the nearest thing in reach is done. */
  act?(): void;
  /** (Fighting 17) The screen's size (CSS pixels): the crosshair's box is a share of it. Not given: no crosshair, the view's middle. */
  screen?(): { w: number; h: number };
  /** (Fighting 17) T at the helm: the enemy ship nearest the crosshair (CSS pixels on the canvas) is her fleet's target. */
  pick?(x: number, y: number): void;
  /** (Sea 36) 0 to 1: how far she is carried along by dolphins: the view widens a touch. */
  rush?(): number;
  /** (Sea 44) In a race the view stays behind her by itself, low, and draws back and widens with her pace (0 to 1 of it, and over); null: no race. A look round with the mouse eases back. */
  chase?(): number | null;
  /** (Sea 44) In a race: how low the eye must keep to pass under what spans the water between it (`ex`, `ez`) and her, and how much so (0 to 1), and the share of its way off it may stand and be clear of rock; null: open sky. */
  roof?(ex: number, ez: number, x: number, z: number): { y: number; k: number; near: number } | null;
  /** (Sea 55) Something tall stands near her: how many degrees lower the eye stands for it, looking so much higher (its `TALL` ease is the helm's); 0: nothing. */
  tall?(x: number, z: number): number;
  /** (Fighting 60) She is up in the air (a giant has her in its hand): how high over the water, and the share of its way off her the eye at (ex, ez) may stand and be clear of it; `top`: a giant stands over her, and the eye keeps under this height. Null: open sky, and she is afloat. The view never turns for it. */
  aloft?(ex: number, ez: number, x: number, z: number): { y: number; near: number; top?: number } | null;
  /** (Fighting 27b) A blow felt in the view: degrees off its rest now (yaw, pitch), over in half a second; null: at rest. */
  shake?(dt: number): readonly [number, number] | null;
  /**
   * (Fighting 36) Something she sent flies by the player's hand (the submersible's missile): it is given the hands and the
   * eye as shown, and gives back its own eye; null: nothing flies, the helm is hers. As it ends the view glides home to her.
   */
  pilot?(dt: number, input: JobInput, shown: EyePose | null): EyePose | null;
  /** (Fighting 44) While it flies her ship keeps the way she has on. */
  keepsWay?(): boolean;
  /** What is in reach to do now (for the hint), or null. */
  inReach?(): string | null;
  /**
   * (Lighthouses 08b) Which craft she takes: a ship of hers by its id (her first boat lost: the ship the duel's `next()`
   * names), true her first boat, null none. Not given, or undefined: the craft she was last at the helm of (a ship of
   * hers she took, or picked at her pier: `Voyage.craft`), else her first boat.
   */
  craft?(): true | number | null | undefined;
}

/**
 * (Lighthouses 08b) Takes the helm of the craft she sails: `pick` if given (a ship's id, or true for the first boat),
 * else the ship she was last at the helm of if she still has it, else her first boat. False: none could be taken.
 */
export function takeHerHelm(v: Voyage, pick: true | number | null | undefined): boolean {
  if (pick === null) return false;
  if (pick !== undefined) return v.takeHelm(pick);
  const last = v.craft.ship;
  if (last !== null && v.takeHelm(last)) return true;
  return v.takeHelm(true);
}

/** (Lighthouses 08c) The ship a tag at her pier asked for, taken as the helm job starts next (`askHelm`). */
const asked = new WeakMap<Voyage, number>();
/**
 * (Lighthouses 08c) A ship of hers at her pier asked for ("Take the helm" over her): the next helm job takes that
 * ship's helm, whatever the target names. False: she is at a helm now (nothing asked).
 */
export function askHelm(v: Voyage, ship: number): boolean {
  if (v.helm) return false;
  asked.set(v, ship);
  return true;
}

/**
 * (Fighting 10d) A click at the helm as the job frame gives it (src/empire/jobs/frame.ts): where (CSS pixels on the
 * canvas), whether the cursor was free there (not held by the page: the point is where the cursor stood; held, it
 * means nothing and the view's middle is aimed at), and whether the click took a freed mouse back (it does nothing else).
 */
export interface HelmClick {
  x: number;
  y: number;
  free?: boolean;
  retake?: boolean;
}

/** A wonder near her, as the helm's eye sees it (see `HelmTarget.wonder`). */
export interface HelmWonder {
  id: string;
  name: string;
  x: number;
  z: number;
  top: number;
  across: number;
}

/** A light as it is lit, for the eye to be drawn back to: its foot, how wide a sea round it to take in, the lamp's height, and how long. */
export interface HelmLight {
  x: number;
  z: number;
  /** The lamp's height over the sea (world units). */
  top: number;
  /** How wide a view (columns). */
  across: number;
  seconds: number;
}

export interface HelmJob extends Job<HelmTarget> {
  /** Draws the eye back to a light being lit for its seconds, and back to her; null: back now. False: no helm. */
  showLight(light: HelmLight | null): boolean;
  /** The look round the wonder in reach (its name's tag): true if one began; asked again while it shows, it ends. */
  showWonder(): boolean;
  /** The wonder whose look round shows now (also while the eye swings back), or null. */
  showing(): string | null;
  /** Something found while at the helm: its name held up for a moment (the frame's caption). */
  announce(title: string): void;
  /** (Fighting 17; Sea 27) Where the crosshair stands, the screen's aim point (CSS pixels on the canvas: the view's middle, and nearer her as the mouse comes down, NEAR_AIM), or null: none (a phone, or no screen told). */
  cursor(): { x: number; y: number } | null;
  /** (Sea 44) She was set down somewhere at once, on this heading: the view swings over behind her. */
  behind(heading: number): void;
  /** (Lighthouses 11) The view lifted this far at the least (degrees): a film of a wonder too tall for it flies home onto it. */
  lookUp(degrees: number): void;
  /** For tests and pictures: which eyes, the camera's yaw, the eye's lift over land. */
  debug(): { eyes: 'chase' | 'helm'; yaw: number; lift: number; look: { yaw: number; elev: number; zoom: number; held: number; tilt: number } };
}

/** The chase eye: back along her line, up over the water, to port (world units); it looks this far ahead of her bow. High
 * enough that the open water she has explored shows round her, not the bank of mist ahead. */
export const CHASE = { back: 9, up: 5, port: 1.4, ahead: 3, fov: 56 } as const;
/** (Sea 36) Degrees the view widens as dolphins carry her along. */
const RUSH_FOV = 6;
/** The player's look: the eye's height over her (degrees) at most and at least, how long a look holds, its ease back. */
export const LOOK = { minElev: 8, maxElev: 72, hold: 3, ease: 1 } as const;
/**
 * (Fighting 10b, 10d) The helm's look and zoom, one object that may be set while playing (the playtest panel's,
 * src/ui/lights/debug.ts): `look` degrees the view turns round her for each pixel the mouse moves across (the tilt
 * up and down is half that, within TILT), `drag` and `lift` degrees a pixel of a finger's drag across and up (a
 * phone), and the wheel's zoom limits (1: the chase eye's own distance).
 */
export const HELM_VIEW = { look: 0.15, drag: 0.3, lift: 0.2, minZoom: 0.55, maxZoom: 2.8 };

/**
 * (Fighting 10d; Sea 39) The mouse up and down swings the eye lower or higher round her, at most `up` degrees lower (the
 * middle, where the gun aims, then lies farther out over the water) and `down` higher (the middle by her bow); she keeps
 * her place in the picture. All the way up the middle is far out near the horizon, on any ship of hers in sight. `per`: the swing for a degree of the turn, so the aim moves gently.
 */
export const TILT = { up: 34, down: 14, per: 0.5 } as const;

/**
 * (Fighting 35, Derek 2026-12-24: "I can't even reach some of the cannons on the Iron Fleet because they're literally too
 * high up") Close under a wall its guns stand high in the picture, and no tilt brings the middle up to them. So as the mouse
 * goes on up past the lowest the eye swings, `more` degrees of tilt, the view stays and the crosshair climbs the picture,
 * from the middle to `share` of the way to its top.
 */
export const HIGH_AIM = { more: 24, share: 0.86 } as const;

/**
 * (Sea 27, Derek 2026-12-16: "Have the boat be higher on my screen, it's a bit too low") How the view a mouse turns
 * frames her: the eye stands `elev` degrees up round her (and `rise` more for each unit of her size past 1, BIG), and
 * looks so that her middle sits `low` of the half height under the picture's middle (0.33: about the lower third), the
 * sea ahead and its horizon above her. The view's middle (the crosshair, where the gun aims) is then the water some way
 * past her bow, never nearer to it than `clear` columns.
 */
// (Fighting 23, Derek 2026-12-19: the ship sat too high on his screen, near its middle; the eye a little higher, not
// lower. So the eye 30 degrees up, not 27, and her middle half way down the lower half, not a third.)
// (Sea 39, Derek 2026-12-23: "pov is still too low want to be more top down".) The eye 52 degrees up, `far` times as far
// off, so the sea all round her is seen as from above.
/**
 * (2026-12-25, Derek: "I can only aim on that very outside of my range and I cannot aim on the inside") From so high up the
 * view's middle is far out ahead of her, and no tilt brings it in to her side. So as the mouse comes down past the view's
 * rest the crosshair comes down the picture with the tilt, from the middle to this share of the way to her own middle.
 */
export const NEAR_AIM = 0.88;

export const FRAME = { elev: 52, rise: 2, far: 1.35, low: 0.5, clear: 2 } as const;

/**
 * (Sea 55) The eye's rest beside something tall (`HelmTarget.tall`): `ease` a second it goes over to it, twice eased so it neither
 * starts nor stops at once. Only the rest moves: the mouse's tilt is laid over it and reaches just as far up and down as ever.
 */
export const TALL = { ease: 1.3 } as const;
/** (Fighting 60) How fast the view goes up and down with a ship lifted out of the water (a second). */
const ALOFT = 7;

/** (Sea 27) Seconds the view takes to carry across to another ship of hers when the helm passes to her (more for a turn). */
export const CARRY_SECONDS = 1.0;

/**
 * A wonder's look round: its waters reach `reach` columns past its edge. The eye swings out to it and back at
 * `ease` a second (never a snap), stands off it so the whole of it shows with `room` to spare, at `rise` of its
 * height, looking at `aim` of its height, and goes round it `spin` degrees a second (the mouse turns it too, at the
 * helm's own rate); it ends by itself after `hold` seconds.
 */
export const WONDER = { reach: 90, ease: 1.1, room: 1.25, rise: 0.62, aim: 0.42, spin: 7, hold: 10 } as const;

/** The eye's swing for the mouse's tilt from a rest lowered by `low`: the same ends (TILT) as from the plain rest, and no dead stretch between. */
export const tiltFrom = (low: number, tilt: number): number =>
  tilt >= 0 ? low + (Math.min(TILT.up, tilt) * (TILT.up - low)) / TILT.up : low + (tilt * (TILT.down + low)) / TILT.down;

/** The mouse steers only once dragged this far with its button held (CSS pixels). */
const DRAG = 8;
/** (Sea 44) The race's eye: its height round her (degrees), how far off for the chase's own, both at rest and how much more at full pace; how soon it follows her round, comes in and goes out; how much farther ahead of her it looks. */
export const RACE_EYE = { elev: 24, far: 0.56, back: 0.3, wide: 11, turn: 3.4, ease: 1.6, look: 0.7, ahead: 5 } as const;
/** The eye rises at most this much over land between it and her. */
const LIFT = 4;
/** Half the hull's length (world units). */
const HALF = 1.55;

/**
 * (Sea 22c) The chase eye for a ship. `size`: how much farther off it stands, the larger of her hull's length
 * (`hullOf`) over the first boat's, times `long`, and her tallest masthead over `top` columns (a tall mast wants
 * more room than her length alone gives); `rise`: degrees higher round her for each unit of size past 1. So her
 * whole hull and masts sit in the lower third of the picture with her sea and her lit water's edge ahead, while the
 * view's middle (where the gun aims) stays as far past her bow as on the first boat, inside the long gun's reach.
 * The boats (the first boat, the dinghy) are 1: the chase eye's own. The wheel's zoom is a share of the size, so
 * its range scales with her.
 */
export const BIG = { long: 1.3, top: 2.2, rise: 15 } as const;

const sizes = new Map<CraftKind, { size: number; half: number }>();
/** (Sea 22c) A craft's chase-eye size (see BIG) and half her hull's length (columns, never under the first boat's). */
export function helmSize(kind: CraftKind): { size: number; half: number } {
  let got = sizes.get(kind);
  if (!got) {
    const long = hullOf(kind)[0];
    const top = mastheadOf(kind);
    got = { size: top === null ? 1 : Math.max(1, (long / HULL[0]) * BIG.long, top / BIG.top), half: Math.max(HALF, long / 2) };
    sizes.set(kind, got);
  }
  return got;
}

/** 0 below 0, 1 above 1, eased between. */
const smooth = (t: number): number => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/**
 * The eye at a wonder's look round: `around` degrees round it (as a heading from its middle), stood off so the whole
 * of it shows, looking at its middle a little under half way up.
 */
export function aroundEye(w: Pick<HelmWonder, 'x' | 'z' | 'top' | 'across'>, around: number, aspect: number): { eye: [number, number, number]; at: [number, number, number] } {
  const tanV = Math.tan((CHASE.fov * Math.PI) / 360);
  const half = w.across / 2;
  const off = WONDER.room * Math.max(w.top / 2 / tanV, half / (tanV * Math.max(0.3, aspect))) + half * 0.5;
  const r = (around * Math.PI) / 180;
  return { eye: [w.x - Math.sin(r) * off, SEA_Y + w.top * WONDER.rise, w.z - Math.cos(r) * off], at: [w.x, w.top * WONDER.aim, w.z] };
}

/**
 * The eye at a light being lit: `aside` degrees round from her side of it, turning `spin` degrees a second, drawn back
 * so its `across` fits the picture, `up` of that high over the water (the mist rolling back is seen from above), the
 * lamp in the upper part of the picture.
 */
export const LIGHT_EYE = { ease: 1.7, aside: 24, spin: 2.2, room: 0.72, up: 0.34, aim: 0.62 } as const;
export function lightEye(l: HelmLight, around: number, aspect: number): { eye: [number, number, number]; at: [number, number, number] } {
  const tanV = Math.tan((CHASE.fov * Math.PI) / 360);
  const off = Math.max((l.across / 2 / (tanV * Math.max(0.6, aspect))) * LIGHT_EYE.room, (l.top * 0.9) / tanV) + 2;
  const r = (around * Math.PI) / 180;
  return { eye: [l.x - Math.sin(r) * off, l.top * 0.55 + off * LIGHT_EYE.up, l.z - Math.cos(r) * off], at: [l.x, l.top * LIGHT_EYE.aim, l.z] };
}

export function helmJob(): HelmJob {
  let ctx: JobContext | null = null;
  let target: HelmTarget | null = null;
  let camYaw = 0;
  let hinted = '';
  let time = 0;
  let pull = 0;
  /** (Sea 44) 0 to 1 in a race's eye, and her pace in it, both eased. */
  let race = 0, quick = 0, raced = false;
  let lift = 0;
  /** (Sea 44) How far the eye keeps down under an arch (0 to 1), how low, and how near her (a share of its way off). */
  let duck = 0, under = 0, nigh = 1, aloft = 0, stoop = 0, low = 0;
  let near = 0;
  /** How far the eye is out at a wonder's look round (0: her own view; 1: round the wonder). */
  let wonderK = 0;
  /** The look round showing now (`around`: degrees round it from its middle; `armed`: the keys were let go since). */
  let look: { w: HelmWonder; t: number; around: number; armed: boolean; light?: HelmLight } | null = null;
  /** The wonder the eye is out at or swinging back from. */
  let lastWonder: HelmWonder | null = null;
  /** ... was a light being lit (its own framing), not a wonder's look round. */
  let lastLight: HelmLight | null = null;
  /** The wonder she was last in the waters of (a first visit is asked once, on coming in). */
  let inWaters: string | null = null;
  let dragged = 0;
  let tookBack = 0;
  let userYaw = 0;
  let userElev = 0;
  let zoom = 1;
  /** (Sea 22c) The eye's size and her half length for her craft (`helmSize`), eased when the craft at the helm changes. */
  let size = 1;
  let half = HALF;
  let held = 0;
  let auto = 1;
  /** (Fighting 10d) With a mouse: the view's way on the water (degrees, as a heading) and its tilt. */
  let mouseYaw = 0;
  let tilt = 0;
  /** (Sea 55) Degrees the eye's rest is lowered now for something tall, and what that is on its way to. */
  let lowered = 0;
  let lowering = 0;
  let lastEye: EyePose | null = null;
  /** (Sea 27) The craft at the helm (her kind and ship), and the carry across from the eye on the last one when it changes. */
  let craftKey = '';
  /** The eye shown last frame. */
  let shown: EyePose | null = null;
  let carry: { from: EyePose; t: number; home?: number } | null = null;
  /** (Fighting 36) The view was away with what she sent, last frame. */
  let away = false;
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

  /** Where the look round was last (held while the eye swings back to her). */
  let lastAround = 0;
  /** A wonder's look round begins: from her side of it, its name held up. */
  const begin = (w: HelmWonder, bx: number, bz: number): void => {
    const around = (headingOf(bx - w.x, bz - w.z) + 360) % 360;
    look = { w, t: 0, around, armed: false };
    lastAround = around;
    ctx?.show({ title: w.name }, 2.6);
  };

  const job: HelmJob = {
    id: 'helm',
    freePointer: true,
    keyLeaves: true,
    start(c, tg) {
      const v = tg.voyage;
      if (!v.repaired) return false;
      ctx = c;
      target = tg;
      shown = null;
      camYaw = v.boat.heading;
      hinted = '';
      time = 0;
      pull = race = quick = 0;
      raced = false;
      lift = 0;
      near = 0;
      wonderK = 0;
      look = null;
      lastWonder = lastLight = null;
      inWaters = null;
      dragged = 0;
      tookBack = 0;
      userYaw = userElev = 0;
      zoom = 1;
      held = 0;
      auto = 1;
      mouseYaw = v.boat.heading;
      tilt = 0;
      // (08c) A ship asked for at her pier first.
      const pick = asked.get(v);
      asked.delete(v);
      if (pick === undefined || !takeHerHelm(v, pick)) takeHerHelm(v, tg.craft?.());
      if (!v.helm) return false;
      ({ size, half } = helmSize(v.craft.kind));
      craftKey = `${v.craft.kind}:${v.craft.ship ?? ''}`;
      lowered = lowering = tg.tall?.(v.boat.x, v.boat.z) ?? 0;
      carry = null;
      away = false;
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
      const flown = target.pilot?.(dt, input, shown) ?? null;
      if (flown) {
        v.steer = 0;
        if (!target.keepsWay?.()) v.throttle = 0;
        shown = flown;
        away = true;
        ctx.eye(flown);
        hint(null);
        return;
      }
      tookBack = Math.max(0, tookBack - dt);
      // Steering: the keys or the stick only. On a phone a drag (8 pixels before it counts) looks round; with a
      // mouse its movement does, held or not (Fighting 10d, below).
      if (input.pressed || !input.held) dragged = 0;
      if (input.held) dragged += Math.abs(input.dx) + Math.abs(input.dy);
      const looking = !!target.touch && input.held && dragged >= DRAG;
      if (looking) {
        userYaw = (userYaw - input.dx * HELM_VIEW.drag + 540) % 360 - 180;
        userElev += input.dy * HELM_VIEW.lift;
        held = LOOK.hold;
      } else held = Math.max(0, held - dt);
      // (Fighting 10d) With a mouse its movement turns the view round her, at once (the frame gives none while the
      // cursor is freed): the view's way is kept on the water, so it stays where it was left as she turns under it.
      const pace = target.chase?.() ?? null, racing = pace !== null;
      if (raced && !racing) [mouseYaw, tilt] = [(((camYaw + userYaw) % 360) + 360) % 360, 0];
      raced = racing;
      race += ((racing ? 1 : 0) - race) * Math.min(1, dt * RACE_EYE.ease);
      quick += ((racing ? Math.min(1.5, pace) : 0) - quick) * Math.min(1, dt * 1.8);
      const ml = !target.touch && !!target.mouseLook && !racing;
      if (racing && !target.touch && !look && Math.abs(input.dx) + Math.abs(input.dy) > 0.5) {
        userYaw = Math.max(-150, Math.min(150, userYaw - input.dx * HELM_VIEW.look));
        userElev += input.dy * HELM_VIEW.look * TILT.per;
        held = RACE_EYE.look;
      }
      // A wonder's look round: the mouse (or a finger's drag) turns it round the wonder, not her view.
      if (look) look.around = (look.around - input.dx * (target.touch ? HELM_VIEW.drag : HELM_VIEW.look) + 360) % 360;
      else if (ml) {
        // (Sea 27, Derek 2026-12-16: "Your view should always be locked to the cursor no matter where you're at… There
        // should not be a dead zone.") Every movement turns and tilts the view at once; the crosshair stays at the aim
        // point (`cursor`), so wherever the view points is where the gun aims. (Fighting 17's box is gone.)
        mouseYaw = (((mouseYaw - input.dx * HELM_VIEW.look) % 360) + 360) % 360;
        tilt = Math.max(-TILT.down, Math.min(TILT.up + HIGH_AIM.more, tilt - input.dy * HELM_VIEW.look * TILT.per));
      }
      // (Fighting 17) T: her fleet's target, the enemy ship nearest the crosshair (or the view's middle).
      if (input.target && target.pick) {
        const at = job.cursor();
        const sc = target.screen?.();
        if (at) target.pick(at.x, at.y);
        else if (sc) target.pick(sc.w / 2, sc.h / 2);
      }
      if (input.wheel && !look) {
        zoom = Math.max(HELM_VIEW.minZoom, Math.min(HELM_VIEW.maxZoom, zoom * Math.exp(input.wheel * 0.0012)));
        held = LOOK.hold;
      }
      v.steer = Math.max(-1, Math.min(1, input.moveX));
      // W forward, S or the down arrow back (the stick up and down): held, not notched. (Sea 31: Escape leaves.)
      v.throttle = Math.max(-1, Math.min(1, input.moveY));
      // A wonder's look round ends on a fresh steering key, a click or E (which then do nothing else), or by itself.
      const found = target.wonder?.(boat.x, boat.z) ?? null;
      if (input.look) job.showWonder();
      if (found?.id !== inWaters && (target.drawn?.() ?? true)) {
        inWaters = found?.id ?? null;
        if (found && target.firstVisit?.(found.id)) begin(found, boat.x, boat.z);
      }
      if (look) {
        const keys = Math.abs(input.moveX) > 0.1 || Math.abs(input.moveY) > 0.1;
        look.t += dt;
        if (!keys) look.armed = true;
        if ((keys && look.armed) || input.click || input.act || look.t >= (look.light?.seconds ?? WONDER.hold) || (!look.light && found?.id !== look.w.id)) look = null;
      } else {
        if (input.click && lastEye) target.click?.(input.click.x, input.click.y, lastEye, input.click as HelmClick);
        if (input.act) target.act?.();
      }
      // Back behind her: only once the player has let the view be a while, and only while she is under way.
      const moving = Math.abs(boat.speed) > 0.3 || Math.abs(v.steer) > 0.1;
      if (!ml && held <= 0 && moving) {
        const k = Math.min(1, dt * (2.5 / LOOK.ease));
        userYaw -= userYaw * k;
        userElev -= userElev * k;
      }
      auto += ((!ml && (held > 0 || Math.abs(userYaw) > 8) ? 0 : 1) - auto) * Math.min(1, dt * 2);
      // The camera swings round after her, a moment late (with a mouse the view's way is the mouse's: see above).
      const d = ((((boat.heading - camYaw) % 360) + 540) % 360) - 180;
      camYaw = (camYaw + d * Math.min(1, dt * (racing ? RACE_EYE.turn : 3.2)) + 360) % 360;
      // (A mouse: the chase line turned to the mouse's way, so her own turn takes nothing from it.)
      if (ml) {
        userYaw = ((((mouseYaw - camYaw) % 360) + 540) % 360) - 180;
        // (Sea 27: the elevation is FRAME's, set below once her own is known.)
      }
      const way = Math.max(0, Math.min(1, boat.speed / HELM.top));
      pull += (way - pull) * Math.min(1, dt * 0.8);
      const r = (camYaw * Math.PI) / 180;
      const fx = -Math.sin(r), fz = -Math.cos(r);
      const bob = Math.sin(time * 1.3) * 0.05 + Math.sin(time * 0.71 + 1) * 0.04;
      // A beacon near (reached, or her course's end within 16): draw back to hold her and its lamp.
      const id = v.reached?.kind === 'beacon' ? v.reached.id : v.course?.id ?? null;
      const f = id ? target.find?.(id) ?? null : null;
      const lamp = f && f.kind === 'beacon' && Math.hypot(f.x + 0.5 - boat.x, f.z + 0.5 - boat.z) < 16 ? { x: f.x + 0.5, z: f.z + 0.5, y: (target.ground?.(f.x, f.z) ?? 1) * CELL_H + 6.4 } : null;
      near += ((lamp ? 1 : 0) - near) * Math.min(1, dt * 1.5);
      const nearA = near * auto;
      // (Sea 22c) Her size: eased, so a change of craft (her dinghy after a foundering) never snaps the view.
      const big = helmSize(v.craft.kind);
      size += (big.size - size) * Math.min(1, dt * 2);
      half += (big.half - half) * Math.min(1, dt * 2);
      const back = CHASE.back + pull * 1.5 + nearA * 4;
      const up = CHASE.up + pull * 0.4 + nearA * 2.2;
      // Round her: the chase line turned by the player's look, its height and distance theirs within limits.
      const mouse = !target.touch && !!target.mouseLook;
      const D = Math.hypot(back, up) * zoom * size * ((mouse ? FRAME.far : 1) * (1 - race) + RACE_EYE.far * (1 + RACE_EYE.back * quick) * race);
      const tall = Math.min(1, dt * TALL.ease);
      lowering += ((target.tall?.(boat.x, boat.z) ?? 0) - lowering) * tall;
      lowered += (lowering - lowered) * tall;
      const own = ((Math.atan2(up, back) * 180) / Math.PI + (size - 1) * BIG.rise - lowered) * (1 - race) + RACE_EYE.elev * race;
      // (Sea 27) With a mouse the eye stands at FRAME's height round her.
      if (ml) userElev = (FRAME.elev + (size - 1) * FRAME.rise - tiltFrom(lowered, tilt)) * (1 - race) + RACE_EYE.elev * race - own;
      const elev = Math.max(LOOK.minElev, Math.min(LOOK.maxElev, own + userElev));
      userElev = elev - own;
      const yr = ((camYaw + userYaw) * Math.PI) / 180;
      const lx = -Math.sin(yr), lz = -Math.cos(yr);
      const eyeElev = elev;
      const hd = D * Math.cos((eyeElev * Math.PI) / 180);
      // (Sea 39: with a mouse straight behind her, so she sails up the middle of the picture, at the crosshair.)
      const port = ml ? 0 : CHASE.port * auto * size * (1 - race);
      let ex = boat.x - lx * hd + lz * port;
      let ez = boat.z - lz * hd - lx * port;
      // Over land between the eye and her it rises until she is clear (not while the player looks).
      const base = SEA_Y + D * Math.sin((eyeElev * Math.PI) / 180);
      const need = blocked(ex, base + lift, ez, boat.x, boat.z) * 1.2 * auto;
      const want = need > 0 ? Math.min(LIFT, lift + need) : auto > 0.5 && blocked(ex, base, ez, boat.x, boat.z) > 0 ? lift : 0;
      lift += (want - lift) * Math.min(1, dt * (want > lift ? 2.5 : 0.8));
      // (Sea 44) Under an arch with her, never over it.
      const roof = racing ? target.roof?.(ex, ez, boat.x, boat.z) ?? null : null;
      if (roof) under = roof.y;
      const air = target.aloft?.(ex, ez, boat.x, boat.z) ?? null, room = Math.min(1, roof?.near ?? 1, air?.near ?? 1);
      aloft += ((air?.y ?? 0) - aloft) * Math.min(1, dt * ALOFT);
      if (air?.top !== undefined) stoop = air.top;
      low += ((air?.top !== undefined ? 1 : 0) - low) * Math.min(1, dt * 3);
      nigh += (room - nigh) * Math.min(1, dt * (room < nigh ? (air ? 4 : 12) : 2));
      ex = boat.x + (ex - boat.x) * nigh;
      ez = boat.z + (ez - boat.z) * nigh;
      duck += ((roof?.k ?? 0) - duck) * Math.min(1, dt * 7);
      const open = base + lift + bob + aloft, ey = open + Math.min(0, under - open) * duck + Math.min(0, stoop - open) * low;
      // It looks at the water ahead of her bow (or between her and the lamp); while the player looks, at her. (With a
      // mouse: at the water ahead of her along the view's way, the chase eye turned round her whole.)
      const ax = ml ? lx : fx, az = ml ? lz : fz;
      // (Sea 22c: past her own bow, the chase eye's scaled with her.) (Sea 27) With a mouse: as far out as puts her middle
      // FRAME.low under the picture's middle, never nearer her bow than FRAME.clear.
      const fov = CHASE.fov + pull * 4 + RUSH_FOV * (target.rush?.() ?? 0) + RACE_EYE.wide * quick;
      const high = base + lift - SEA_Y;
      const below = Math.atan2(high, hd) - Math.atan(FRAME.low * Math.tan((fov * Math.PI) / 360));
      const plain = half + CHASE.ahead * size;
      const ahead = mouse ? Math.max(half + FRAME.clear, below > 0.02 ? high / Math.tan(below) - hd : 0) * (1 - race) + (plain + RACE_EYE.ahead) * race : plain + RACE_EYE.ahead * race;
      let tx = boat.x + ax * ahead, tz = boat.z + az * ahead, ty = SEA_Y + aloft;
      if (lamp) {
        tx += (((boat.x + lamp.x) / 2) - tx) * nearA;
        tz += (((boat.z + lamp.z) / 2) - tz) * nearA;
        ty += (lamp.y * 0.45 - ty) * nearA;
      }
      tx += (boat.x - tx) * (1 - auto);
      tz += (boat.z - tz) * (1 - auto);
      // (Over her masthead, not at her hull: the horizon and what stands above the mist stay in the picture.)
      ty += (SEA_Y + aloft + 2.6 * size - ty) * (1 - auto);
      // A wonder's look round: the eye out at it, eased from her own view and back (the same eye, so never a snap).
      wonderK += ((look ? 1 : 0) - wonderK) * Math.min(1, dt * (lastLight ? LIGHT_EYE.ease : WONDER.ease));
      if (look) [lastWonder, lastLight] = [look.w, look.light ?? null];
      else if (wonderK < 0.002) lastWonder = lastLight = null;
      const wk = lastWonder ? smooth(wonderK) : 0;
      let px = ex, py = ey, pz = ez;
      if (lastWonder && wk > 0) {
        const o = lastLight ? lightEye(lastLight, look?.around ?? lastAround, target.aspect()) : aroundEye(lastWonder, look?.around ?? lastAround, target.aspect());
        lastAround = look?.around ?? lastAround;
        px += (o.eye[0] - px) * wk;
        py += (o.eye[1] - py) * wk;
        pz += (o.eye[2] - pz) * wk;
        tx += (o.at[0] - tx) * wk;
        ty += (o.at[1] - ty) * wk;
        tz += (o.at[2] - tz) * wk;
      }
      if (look) look.around = (look.around + (look.light ? LIGHT_EYE.spin : WONDER.spin) * dt) % 360;
      const yaw = headingOf(tx - px, tz - pz);
      const pitch = (Math.atan2(ty - py, Math.hypot(tx - px, tz - pz)) * 180) / Math.PI;
      lastEye = { eye: [px, py, pz], yaw, pitch, fov: fov + (CHASE.fov - fov) * wk };
      // (Sea 27) The helm passed to another ship of hers (Fighting 19's command passing, the duel's next ship): the view
      // carries across from where it was to behind her in one eased move (./glide.ts eyeBetween), never a cut.
      const key = `${v.craft.kind}:${v.craft.ship ?? ''}`;
      if (key !== craftKey) {
        if (shown) carry = { from: shown, t: 0 };
        craftKey = key;
      }
      if (away) {
        // (From however far it flew: longer the further, and the world loads round her, not along the way.)
        away = false;
        if (shown) carry = { from: shown, t: 0, home: 1.5 + Math.min(1.1, Math.hypot(shown.eye[0] - boat.x, shown.eye[2] - boat.z) / 350) };
      }
      if (carry) {
        carry.t = Math.min(1, carry.t + dt / glideSeconds(carry.home ?? CARRY_SECONDS, carry.from.yaw, lastEye.yaw));
        lastEye = eyeBetween(carry.from, lastEye, smooth(carry.t));
        if (carry.home !== undefined && carry.t < 1) lastEye = { ...lastEye, stream: [boat.x, boat.z, 0] };
        if (carry.t >= 1) carry = null;
      }
      shown = lastEye;
      const jolt = target.shake?.(dt) ?? null;
      ctx.eye(jolt ? { ...lastEye, yaw: lastEye.yaw + jolt[0], pitch: lastEye.pitch + jolt[1] } : lastEye);
      target.follow(boat.x, boat.z);
      // One line at the bottom: what matters now.
      if (look) hint(null);
      else if (tookBack > 0) hint(t('You have the helm'));
      else if (target.inReach?.()) hint(target.touch ? t('Within reach: tap it') : t('Within reach: click it, or press E'));
      else if (v.course) hint(v.course.says ?? t('She sails there by herself: steer to take her yourself'));
      // (Sea, order 03: nothing stands over the sea. The keys are shown once, on a save's first cast-off, by the
      // sea's own layer, src/life/lights/sea/start.ts; against a shore she slides, so there is no line for it.)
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
    announce(title) {
      ctx?.show({ title }, 2.6);
    },
    showWonder() {
      if (!target) return false;
      if (look) {
        look = null;
        return false;
      }
      const w = target.wonder?.(target.voyage.boat.x, target.voyage.boat.z) ?? null;
      if (!w) return false;
      begin(w, target.voyage.boat.x, target.voyage.boat.z);
      return true;
    },
    showLight(light) {
      if (!target) return false;
      if (!light) {
        if (look?.light) look = null;
        return true;
      }
      const { x, z } = target.voyage.boat;
      // From her side of it, a little round to one hand, so she and the tower both stand in the picture.
      const around = (headingOf(x - light.x, z - light.z) + LIGHT_EYE.aside + 360) % 360;
      look = { w: { id: '', name: '', x: light.x, z: light.z, top: light.top, across: light.across }, t: 0, around, armed: false, light };
      lastAround = around;
      return true;
    },
    showing: () => lastWonder?.id || null,
    cursor() {
      const sc = target?.screen?.();
      if (!target || target.touch || !target.mouseLook || !sc || !(sc.w > 0)) return null;
      const down = tilt < 0 ? Math.min(1, -tilt / TILT.down) : 0;
      const high = tilt > TILT.up ? (tilt - TILT.up) / HIGH_AIM.more : 0;
      return { x: sc.w / 2, y: (sc.h / 2) * (1 + FRAME.low * NEAR_AIM * down - HIGH_AIM.share * high) };
    },
    behind(heading) {
      camYaw = mouseYaw = ((heading % 360) + 360) % 360;
      userYaw = userElev = tilt = held = 0;
      if (lastEye) carry = { from: lastEye, t: 0 };
    },
    lookUp(degrees) {
      const up = Math.min(TILT.up, degrees);
      if (target?.touch) {
        userElev = Math.min(userElev, -up);
        held = LOOK.hold;
      } else tilt = Math.max(tilt, up);
    },
    debug: () => ({ eyes: 'chase' as const, yaw: camYaw, lift, look: { yaw: userYaw, elev: userElev, zoom, held, tilt } }),
  };
  return job;
}
