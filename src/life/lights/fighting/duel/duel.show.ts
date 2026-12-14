// The duel as it is seen (Fighting, order 05b), drawn from the duel's rules (./duel.rules.ts) and nothing else.
//
//   the foe's ring   round her ship on the water where the rules say it lies, in the foe's red (her own aim is the
//                    cursor's pencil circle, Sea's, Fighting 10b): wide when its gun first bears, drawing tight, opening as she
//                    turns hard. A line on the water itself, so her hull hides what lies behind it.
//   a foe's shot     smoke at its rail, its ball in the air, a splash where it falls or splinters off her.
//   her hits         a torn hole in each of her sides for each ball that struck, one more at each.
//   crippled         her oars out, rowing while she has way on (the gun's crew sit: ../../sea/acts/gun.show.ts).
//   grapnels         three lines thrown from the foe to her rail for as long as the rules hold them; parted or
//                    cut, they drop in the water.
//   the words        on the sea's paper, once each a fight: the grapnels, her crippled, boarded, a foe striking.
//   the mend pill    "Mend her · 2 blocks" at her own pier (the gun's own tag), pressed: the rules' `mendHull`.
//   raids held       no raid comes while she is at a helm, nor from a foe's first shot until the fight is over.
//
// Nothing here waits on `show.hidden()` but the pill at her pier: at a helm it is always true.
// Caps: four rings of 44 strokes, three balls, three ropes of six lengths.

import { SEA_Y } from '@/core/grid';
import { scaling, type Mat4Like, type Vec3 } from '@/core/mat4';
import type { FoeCraft } from '@/empire/lights/fighting/foes';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import gun from '@/life/lights/sea/acts/gun.rules';
import { lyingOf, PriceTag, railTag, smoke, splashAt, splintersAt, STALK } from '@/life/lights/sea/acts/gun.show';
import { hullOf } from '@/life/lights/sea/boat.system';
import { RIG } from '@/life/lights/sea/meshes';
import { tellRig } from '@/life/lights/sea/rig';
import { sayAtSea, seaOf, type SeaLine } from '@/life/lights/sea/show';
import { rough } from '@/life/lights/view';
import { arc } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { fishingBoatSpec } from '@/parts/actors/boats/fishing-boat.part';
import { flat, hullShape, stick } from '@/parts/actors/boats/hull';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { dustPuffMesh, powderSmokeMesh, splashMesh, timberMesh } from '@/parts/lights/battle';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { readScale, ZoomedFx } from '../fleet/readable';
import lines from './duel.lines';
import duel, { type Duel, type DuelBall, type DuelFall, type DuelRing, type Told } from './duel.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const FIRST: FoeCraft = { kind: 'first', ship: null };
/** The foe's red (the raiders' shields, the wreckers' pennant) and the pale line under it so it reads on dark water. */
const FOE_RED = '#c8362f', UNDER = '#fff1d6';
/** The foe's ring: its strokes, how wide the red line and the pale one under it (columns), how far over the water. */
const RING = { strokes: 44, red: 0.032, under: 0.075, lift: 0.05, clear: 0.12, aim: 0.7, rings: 4, lead: 4 } as const;
/** The foe's ball: its arc over the straight line, its size (the gun's own). */
const ARC = { base: 0.5, by: 0.07 } as const, BALL = 0.8;
/**
 * The fight is over this many seconds after the last foe stopped bearing on her (no ring, no ball, no grapnel):
 * longer than a foe's `wait` and `reload`, so a chase with its side turned away a while is still the fight.
 */
export const FIGHT_OVER = 10;
/** Her rig told whole and set, when there is no duel to say otherwise. */
const WHOLE = { torn: 0, lowered: false } as const;
/** The grapnels' lines: how many, lengths in each, seconds to fly across, seconds to drop when parted. */
const ROPES = { n: 3, lengths: 6, throw: 0.45, drop: 0.9 } as const;
const ROPE = '#b39563', IRON = '#3b3632', RAW = '#e2c597', DARK = '#241a18', OAR = '#a47e52', BLADE = '#e6d3ad';
/** The words stay this long (seconds). */
const SAID = 3.2;
/** Her crippled line stays this long (seconds): it rides with her as she rows home, so it can be read on the way. */
const SAID_HOME = 6;

/** One stroke of the ring: a unit length along X lying flat, the red line over the pale one. */
function ringStrokeMesh(): MeshData {
  return cached('duel-ring-stroke', () => {
    const b = new MeshBuilder({ ink: 'duel-ring' });
    b.setPattern(airborne(PATTERN.none)).setInk('ring');
    const strip = (w: number, y: number): Vec3[] => [[-0.5, y, -w / 2], [0.5, y, -w / 2], [0.5, y, w / 2], [-0.5, y, w / 2]];
    b.setColor(UNDER);
    flat(b, strip(RING.under, 0), [0, 1, 0]);
    b.setColor(FOE_RED);
    flat(b, strip(RING.red, 0.012), [0, 1, 0]);
    return b.build();
  });
}

/** A length of rope: unit long along +Z from the origin. */
function ropeMesh(): MeshData {
  return cached('duel-rope', () => {
    const b = new MeshBuilder({ ink: 'duel-rope' });
    b.setColor(ROPE).setPattern(airborne(PATTERN.none)).setInk('rope');
    stick(b, [0, 0, 0], [0, 0, 1], 0.035);
    return b.build();
  });
}

/** A grapnel: three iron flukes on a short shank, the rope's end at the origin, the flukes toward +Z. */
function grapnelMesh(): MeshData {
  return cached('duel-grapnel', () => {
    const b = new MeshBuilder({ ink: 'duel-grapnel' });
    b.setColor(IRON).setPattern(airborne(PATTERN.none)).setInk('iron');
    stick(b, [0, 0, 0], [0, 0, 0.2], 0.04);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      tube(b, [[0, 0, 0.2], [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.19], [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.08]], [0.02, 0.017, 0.006], { seg: 4 });
    }
    return b.build();
  });
}

/** Where the balls tear her (stations of her hull, stern 0 to bow 1), the first to the third. */
const HER_HOLES = [0.56, 0.3, 0.76] as const;

/** Her first `n` holes, both her sides, in her own frame (bow +Z, the waterline y = 0). */
function herHolesMesh(n: number): MeshData {
  return cached(`duel-her-holes:${n}`, () => {
    const b = new MeshBuilder({ ink: `duel-holes-${n}` });
    const hull = hullShape(fishingBoatSpec());
    b.at(scaling(WRECK_SCALE), () => {
      for (let k = 0; k < Math.min(n, HER_HOLES.length); k++) {
        const t = HER_HOLES[k]!;
        for (const side of [1, -1]) {
          const yc = hull.sheer(t) * (0.5 + (k % 2) * 0.1);
          const at = (dt: number, dy: number, out: number): Vec3 => {
            const y = yc + dy;
            return [side * (hull.outer(t + dt, y) + out), y, hull.z(t + dt, y)];
          };
          const rim: (readonly [number, number])[] = [[-0.055, 0], [-0.024, 0.036], [0.024, 0.04], [0.058, 0.01], [0.032, -0.034], [-0.026, -0.03]];
          b.with({ color: RAW, ink: `raw${k}${side}`, pattern: PATTERN.none }, () => {
            flat(b, rim.map(([dt, dy]) => at(dt, dy, 0.004)), [side, 0.15, 0]);
            stick(b, at(-0.03, 0.03, 0), at(-0.048, 0.072, 0.03), 0.014, 0.008);
            stick(b, at(0.03, 0.034, 0), at(0.052, 0.068, 0.034), 0.014, 0.008);
            stick(b, at(0.046, -0.01, 0), at(0.08, -0.03, 0.03), 0.012, 0.008);
          });
          b.with({ color: DARK, ink: `dark${k}${side}`, pattern: PATTERN.none }, () => flat(b, rim.map(([dt, dy]) => at(dt * 0.55, dy * 0.55, 0.007)), [side, 0.15, 0]));
        }
      }
    });
    return b.build();
  });
}

/** One oar: its thole at the origin, the loom out along +X to a pale blade, the handle inboard. */
function oarMesh(): MeshData {
  return cached('duel-oar', () => {
    const b = new MeshBuilder({ ink: 'duel-oar' });
    b.setPattern(PATTERN.none).setInk('oar');
    b.setColor(OAR);
    tube(b, [[-0.3, 0.03, 0], [0, 0, 0], [0.95, -0.02, 0]], [0.026, 0.022, 0.018], { seg: 5 });
    b.setColor(BLADE);
    const blade: Vec3[] = [[0.93, -0.02, -0.012], [1.08, -0.02, -0.07], [1.42, -0.02, -0.06], [1.46, -0.02, 0], [1.42, -0.02, 0.06], [1.08, -0.02, 0.07], [0.93, -0.02, 0.012]];
    flat(b, blade.map(([x, y, z]): Vec3 => [x, y + 0.006, z]), [0, 1, 0]);
    flat(b, blade.map(([x, y, z]): Vec3 => [x, y - 0.006, z]), [0, -1, 0]);
    return b.build();
  });
}

/** What holds the raids off: whether she is at a helm, whether a fight is on, seconds since a foe last bore on her. */
export interface Holds {
  helm: boolean;
  fight: boolean;
  quiet: number;
}

/**
 * No raid while she fights (the order's rule): raids are held for `helm` while a helm is taken, and for `fight`
 * from a foe's first shot until no foe has borne on her (no ring, no ball in the air, no grapnel) for FIGHT_OVER seconds.
 */
export function holdRaids(empire: Pick<Empire, 'holdRaids'>, h: Holds, dt: number, now: { helm: boolean; shot: boolean; pressed: boolean }): void {
  if (now.helm !== h.helm) empire.holdRaids('helm', (h.helm = now.helm));
  h.quiet = now.pressed || now.shot ? 0 : h.quiet + dt;
  if (now.shot && !h.fight) empire.holdRaids('fight', (h.fight = true));
  else if (h.fight && h.quiet >= FIGHT_OVER) empire.holdRaids('fight', (h.fight = false));
}

interface Flight {
  ball: DuelBall;
  age: number;
  from: { x: number; y: number; z: number };
  h: InstanceHandle;
}

/** The grapnels as drawn: whose, seconds since thrown, seconds since parted (null: they hold), where each end last lay. */
interface Thrown {
  foe: string;
  age: number;
  parted: number | null;
  from: { x: number; y: number; z: number }[];
  to: { x: number; y: number; z: number }[];
  wet: boolean;
}

interface State {
  stage: LifeStage;
  /** (Fighting 06c) Shots and falls grown to read at the camera's zoom (../fleet/readable.ts). */
  fx: ZoomedFx;
  n: number;
  back: (() => void)[];
  rings: InstanceHandle[][];
  flights: Flight[];
  spare: InstanceHandle[];
  seenBalls: WeakSet<DuelBall>;
  seenFalls: WeakSet<DuelFall>;
  seenTold: WeakSet<Told>;
  /** The words said in this fight. */
  said: Set<Told['what']>;
  holes: InstanceHandle[] | null;
  oars: InstanceHandle[] | null;
  /** The oars: how far out (0 shipped, 1 out), the stroke's phase, where she was last drawn. */
  out: number;
  stroke: number;
  was: { x: number; z: number } | null;
  ropes: InstanceHandle[] | null;
  hooks: InstanceHandle[] | null;
  thrown: Thrown | null;
  tag: PriceTag;
  side: number;
  holds: Holds;
  /** The raids' hold as last asked of (the whole Empire's: the town's own view of it has no such hand). */
  raids: Pick<Empire, 'holdRaids'> | null;
  warmed: boolean;
  m: number[];
  m2: number[];
  m3: number[];
}

/** A point of her own frame in the world. */
function inWorld(m: readonly number[], x: number, y: number, z: number): { x: number; y: number; z: number } {
  return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
}

function say(st: State, ui: string, text: string, x: number, y: number, z: number, follow?: SeaLine['follow'], life = SAID): void {
  st.back.push(sayAtSea({ ui, text, x, y, z, life, follow }, st.stage));
  if (st.back.length > 12) st.back.shift();
}

/** Everything a foe's shot draws, made ahead (a drawing's first use costs a long frame: spent as the foe comes in sight, not at its shot). */
function warm(st: State): void {
  if (st.warmed) return;
  st.warmed = true;
  for (let i = 0; i < 2; i++) st.spare.push(st.stage.spawnMesh(cannonBallMesh(), HIDDEN));
  for (let look = 0; look < 4; look++) st.fx.warm(`smoke${look}`, () => powderSmokeMesh(look));
  for (let look = 0; look < 3; look++) st.fx.warm(`timber${look}`, () => timberMesh(look));
  st.fx.warm('splash', splashMesh);
  st.fx.warm('dust', dustPuffMesh);
  st.rings.push(Array.from({ length: RING.strokes }, () => st.stage.spawnMesh(ringStrokeMesh(), HIDDEN)));
  st.holes = [1, 2, 3].map((k) => st.stage.spawnMesh(herHolesMesh(k), HIDDEN));
  st.oars = [0, 1, 2, 3].map(() => st.stage.spawnMesh(oarMesh(), HIDDEN));
  st.ropes = Array.from({ length: ROPES.n * ROPES.lengths }, () => st.stage.spawnMesh(ropeMesh(), HIDDEN));
  st.hooks = Array.from({ length: ROPES.n }, () => st.stage.spawnMesh(grapnelMesh(), HIDDEN));
}

/** A foe's rail on the side it shows `to`: a little out from its middle, over the water. */
function railOf(foe: { x: number; z: number; r?: number }, to: { x: number; z: number }): { x: number; y: number; z: number } {
  const dx = to.x - foe.x, dz = to.z - foe.z, d = Math.hypot(dx, dz) || 1;
  const out = Math.min(0.55, foe.r ?? 0.55);
  return { x: foe.x + (dx / d) * out, y: SEA_Y + 0.62, z: foe.z + (dz / d) * out };
}

/**
 * The page handle (05c): `window.__lc.duelRings`, each foe's ring now: its radius (3 wide to 0.5 tight), seconds to
 * its shot, and whether it is closing; for scripts, never read by the game. Tested in ./duel.show.test.ts (05e).
 */
export function publishRings(rings: readonly DuelRing[]): void {
  const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
  if (lc) lc.duelRings = rings.map((r) => ({ foe: r.foe, r: r.r, in: r.in, closing: r.closing }));
}

/**
 * The foe's rings on the water. The rules lay a ring where its ship will be when the ball lands; the ship at the helm
 * wears hers round her hull as it is drawn now (`her`), as Sea's ring is worn by a foe: a ring is how well the gun is
 * laid, and a ring sailing a length ahead of her reads as aimed at nothing.
 */
function drawRings(st: State, d: Duel, her: { x: number; z: number } | null): void {
  const rings = d.rings().slice(0, RING.rings);
  publishRings(rings);
  const half = (RIG.bow - RIG.stern) / 2;
  for (let i = 0; i < Math.max(rings.length, st.rings.length); i++) {
    const r = rings[i];
    if (!r) {
      if (st.rings[i]![0]) for (const h of st.rings[i]!) h.setMatrix(HIDDEN);
      continue;
    }
    const set = (st.rings[i] ??= Array.from({ length: RING.strokes }, () => st.stage.spawnMesh(ringStrokeMesh(), HIDDEN)));
    const rad = half + RING.clear + r.r * RING.aim;
    const c = her && Math.hypot(r.x - her.x, r.z - her.z) <= RING.lead ? her : r;
    // (Each stroke a chord of the ring, a hair long so the joins close.)
    const len = 2 * rad * Math.sin(Math.PI / RING.strokes) * 1.06;
    for (let k = 0; k < RING.strokes; k++) {
      const a = (k / RING.strokes) * Math.PI * 2;
      set[k]!.setMatrix(place(c.x + Math.cos(a) * rad, SEA_Y + RING.lift, c.z + Math.sin(a) * rad, Math.PI / 2 - a, len, 1, 1, st.m));
    }
  }
}

/** One rope from `a` to `c`, sagging by `sag`, drawn with the lengths from `at` in the pool; its grapnel at `c`. */
function drawRope(st: State, i: number, a: { x: number; y: number; z: number }, c: { x: number; y: number; z: number }, sag: number): void {
  const n = ROPES.lengths;
  const pt = (u: number): [number, number, number] => [a.x + (c.x - a.x) * u, Math.max(SEA_Y - 0.05, a.y + (c.y - a.y) * u - sag * 4 * u * (1 - u)), a.z + (c.z - a.z) * u];
  for (let k = 0; k < n; k++) {
    const p = pt(k / n), q = pt((k + 1) / n);
    const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
    const flatLen = Math.hypot(dx, dz), len = Math.hypot(flatLen, dy);
    mulInto(st.m3, fly(p[0], p[1], p[2], Math.atan2(dx, dz), Math.atan2(dy, flatLen || 1e-6), 0, 1, st.m), place(0, 0, 0, 0, 1, 1, Math.max(0.001, len), st.m2));
    st.ropes![i * n + k]!.setMatrix(st.m3);
    if (k === n - 1) st.hooks![i]!.setMatrix(fly(q[0], q[1], q[2], Math.atan2(dx, dz), Math.atan2(dy, flatLen || 1e-6), i * 2.1, 1, st.m));
  }
}

function hideRopes(st: State): void {
  for (const h of st.ropes ?? []) h.setMatrix(HIDDEN);
  for (const h of st.hooks ?? []) h.setMatrix(HIDDEN);
}

/** A press on the mend pill: she is mended, or there are not the blocks (it shakes and says so). */
function mend(stage: LifeStage, el: HTMLElement): void {
  const empire = empireOf(stage);
  const d = empire ? contentOf(empire, duel) : null;
  const v = seaOf(stage)?.voyage;
  if (!d || !v || d.mendHull(FIRST, lyingOf(v))) return;
  el.classList.remove('lc-sea-no');
  void el.offsetWidth;
  el.classList.add('lc-sea-no');
  const hull = hullOf(stage);
  if (hull) sayAtSea({ ui: 'sea-mend-no', text: lines.line('duel.no-blocks'), x: hull.x, y: hull.y + 1.5, z: hull.z, life: 2, follow: () => hullOf(stage) }, stage);
}

export default defineSystem<State>({
  id: 'lights.fighting.duel',
  order: 45,
  create: (ctx) => ({
    stage: ctx.stage, fx: new ZoomedFx(ctx.stage), n: 0, back: [], rings: [], flights: [], spare: [], seenBalls: new WeakSet(), seenFalls: new WeakSet(), seenTold: new WeakSet(),
    said: new Set(), holes: null, oars: null, out: 0, stroke: 0, was: null, ropes: null, hooks: null, thrown: null, tag: new PriceTag((el) => mend(ctx.stage, el), 'sea-mend'), side: 0,
    holds: { helm: false, fight: false, quiet: 0 }, raids: null, warmed: false,
    m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0),
  }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const d = empire ? contentOf(empire, duel) : null;
    const show = seaOf(st.stage);
    const voyage = show?.voyage;
    const hull = hullOf(st.stage);
    st.fx.step(dt);
    if (!empire || !d || !show || !voyage) {
      st.tag.hide();
      tellRig(st.stage, WHOLE);
      return;
    }
    const raids = empire as Partial<Pick<Empire, 'holdRaids'>>;
    st.raids = typeof raids.holdRaids === 'function' ? (raids as Pick<Empire, 'holdRaids'>) : null;
    const helm = voyage.helm;
    const first = voyage.craft.kind === 'first';
    const foes = contentOf(empire, gun)?.foes() ?? [];
    const armed = foes.some((f) => f.armed);
    if (armed || d.hull(FIRST).hits > 0) warm(st);

    // ── the foe's ring round her, on the water ──
    if (st.warmed) drawRings(st, d, helm && hull ? hull : null);

    // ── a foe's shot: smoke at its rail, the ball in the air ──
    let shot = false;
    for (const b of d.balls) {
      if (st.seenBalls.has(b)) continue;
      st.seenBalls.add(b);
      shot = true;
      warm(st);
      const foe = foes.find((f) => f.id === b.foe);
      const from = railOf(foe ?? { x: b.fromX, z: b.fromZ }, b);
      st.flights.push({ ball: b, age: 0, from, h: st.spare.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN) });
      const far = Math.hypot(b.x - from.x, b.z - from.z) || 1;
      st.fx.grown(from.x, from.y, from.z, () => smoke(st, from, (b.x - from.x) / far, (b.z - from.z) / far, signals));
    }
    for (let i = st.flights.length - 1; i >= 0; i--) {
      const f = st.flights[i]!;
      f.age += dt;
      const b = f.ball;
      const u = f.age / Math.max(0.1, b.lands - b.fired);
      if (u >= 1) {
        f.h.setMatrix(HIDDEN);
        st.spare.push(f.h);
        st.flights.splice(i, 1);
        continue;
      }
      const dx = b.x - f.from.x, dz = b.z - f.from.z, dy = SEA_Y + 0.25 - f.from.y;
      const high = ARC.base + Math.hypot(dx, dz) * ARC.by;
      const ball = BALL * readScale();
      f.h.setMatrix(place(f.from.x + dx * u, f.from.y + dy * u + arc(u) * high, f.from.z + dz * u, 0, ball, ball, ball, st.m));
    }

    // ── where it falls: a splash, or splinters off her ──
    for (const f of d.falls) {
      if (st.seenFalls.has(f)) continue;
      st.seenFalls.add(f);
      if (!st.warmed) continue;
      const y = f.hit ? (hull?.y ?? SEA_Y) + 0.5 : SEA_Y;
      st.fx.grown(f.x, y, f.z, () => {
        if (f.hit) splintersAt(st.fx, f.x, f.z, rough() ? 3 : 5, y);
        else splashAt(st.fx, st.stage, f.x, f.z);
      });
    }

    // ── her hits: the holes in her sides; crippled: her oars out ──
    const mine = d.hull(FIRST);
    const afloat = hull && (first || !helm) ? hull : null;
    if (st.holes) {
      const which = afloat ? Math.min(mine.hits, st.holes.length) - 1 : -1;
      st.holes.forEach((h, k) => h.setMatrix(k === which && afloat ? afloat.m : HIDDEN));
    }
    const vx = hull && st.was && dt > 0 ? (hull.x - st.was.x) / dt : 0, vz = hull && st.was && dt > 0 ? (hull.z - st.was.z) / dt : 0;
    const way = Math.hypot(vx, vz);
    st.was = hull ? { x: hull.x, z: hull.z } : null;
    const rowing = !!afloat && mine.crippled && first && helm;
    // Her sail: a rent at each hit (as her holes), and down on the yard while she is crippled, set again mended.
    tellRig(st.stage, { torn: afloat ? mine.hits : 0, lowered: !!afloat && mine.crippled });
    st.out = Math.max(0, Math.min(1, st.out + (rowing ? dt : -dt) / 0.8));
    if (st.oars) {
      if (!afloat || st.out <= 0) for (const h of st.oars) h.setMatrix(HIDDEN);
      else {
        // (A stroke every second and a half while she has way on; lying still, the blades rest level.)
        const pull = Math.min(1, way / 0.3);
        st.stroke += dt * (Math.PI * 2 / 1.5) * pull;
        const swing = 0.42 * Math.cos(st.stroke) * pull, dip = 0.1 + 0.13 * Math.sin(st.stroke) * pull;
        st.oars.forEach((h, k) => {
          const side = k < 2 ? 1 : -1, z = k % 2 === 0 ? RIG.seat.z + 0.75 : RIG.mastZ - 0.15;
          const yaw = side > 0 ? swing : Math.PI - swing;
          // (Run out from her middle line as they are shipped and unshipped.)
          const x = side * RIG.beam * (0.25 + 0.75 * st.out);
          h.setMatrix(mulInto(st.m2, afloat.m, fly(x, RIG.free + 0.04, z, yaw, 0, -dip, 1, st.m)));
        });
      }
    }

    // ── the grapnels: three lines from the foe to her rail; parted, they drop in the water ──
    const g = d.grapnels;
    if (g && hull) {
      if (!st.thrown || st.thrown.foe !== g.foe || st.thrown.parted !== null) st.thrown = { foe: g.foe, age: 0, parted: null, from: [], to: [], wet: false };
      warm(st);
    } else if (st.thrown && st.thrown.parted === null) st.thrown.parted = 0;
    const th = st.thrown;
    if (th && st.ropes) {
      th.age += dt;
      const foe = foes.find((f) => f.id === th.foe) ?? d.prizes().find((p) => p.id === th.foe);
      if (th.parted === null && foe && hull) {
        // Their ends: along the foe's rail and along hers, on the sides they show each other.
        const rail = railOf(foe, hull);
        const fh = ((foe.heading ?? 0) * Math.PI) / 180, fx = -Math.sin(fh), fz = -Math.cos(fh);
        const toFoe = Math.atan2(foe.x - hull.x, foe.z - hull.z) - hull.yaw;
        const side = Math.sin(toFoe) >= 0 ? 1 : -1;
        for (let i = 0; i < ROPES.n; i++) {
          const k = i - (ROPES.n - 1) / 2;
          th.from[i] = { x: rail.x + fx * k * 0.7, y: rail.y, z: rail.z + fz * k * 0.7 };
          th.to[i] = inWorld(hull.m, side * RIG.beam, RIG.free + 0.06, (RIG.seat.z + RIG.mastZ) / 2 + k * 0.6);
        }
      }
      if (th.parted !== null) th.parted += dt;
      if (th.from.length < ROPES.n || (th.parted !== null && th.parted > ROPES.drop)) {
        hideRopes(st);
        if (th.parted !== null) st.thrown = null;
      } else {
        const e = th.parted === null ? 0 : Math.min(1, th.parted / ROPES.drop);
        for (let i = 0; i < ROPES.n; i++) {
          const a = th.from[i]!, c = th.to[i]!;
          // Thrown: the grapnel flies across, a little after the one before it. Parted: her end drops and is hauled back.
          const u = Math.max(0.02, Math.min(1, (th.age - i * 0.12) / ROPES.throw));
          const back = 1 - 0.55 * e * e;
          const end = { x: a.x + (c.x - a.x) * u * back, y: a.y + (c.y - a.y) * u + arc(u) * 0.9 * (u < 1 ? 1 : 0) - (c.y - SEA_Y + 0.05) * Math.min(1, e * 2.2), z: a.z + (c.z - a.z) * u * back };
          drawRope(st, i, a, end, 0.18 + 0.5 * e);
        }
        if (th.parted !== null && !th.wet && e > 0.4) {
          th.wet = true;
          for (let i = 0; i < ROPES.n; i++) splashAt(st.fx, st.stage, th.from[i]!.x + (th.to[i]!.x - th.from[i]!.x) * 0.8, th.from[i]!.z + (th.to[i]!.z - th.from[i]!.z) * 0.8, 0.3);
        }
      }
    }

    // ── the words, once each a fight ──
    for (const x of d.told) {
      if (st.seenTold.has(x)) continue;
      st.seenTold.add(x);
      if (st.said.has(x.what)) continue;
      // (Hers is said over her masthead and rides with her (sea/show.ts `follow`), so she never sails out from under it.)
      const over = hull ? { x: hull.x, y: hull.y + RIG.headY + 0.7, z: hull.z } : null;
      const stage = st.stage;
      const ride = (): ReturnType<typeof hullOf> => hullOf(stage);
      if (x.what === 'grapnels' && over) say(st, 'sea-duel-grapnels', lines.line('duel.grapnels'), over.x, over.y, over.z, ride);
      else if (x.what === 'crippled' && over) say(st, 'sea-duel-crippled', lines.line('duel.crippled'), over.x, over.y, over.z, ride, SAID_HOME);
      else if (x.what === 'boarded' && over) say(st, 'sea-duel-boarded', lines.line('duel.boarded', { n: x.n ?? 0 }), over.x, over.y, over.z, ride);
      else if (x.what === 'strikes') {
        const p = d.prizes().find((q) => q.id === x.foe);
        if (!p) continue;
        say(st, 'sea-duel-strikes', lines.line('duel.strikes'), p.x, SEA_Y + 3.6, p.z);
      } else continue;
      st.said.add(x.what);
    }

    // ── no raid while she fights ──
    const was = st.holds.fight;
    if (st.raids) holdRaids(st.raids, st.holds, dt, { helm, shot, pressed: d.balls.length > 0 || !!g || d.rings().length > 0 });
    if (was && !st.holds.fight) st.said.clear();

    // ── the mend pill at her own pier ──
    const why = helm ? 'helm' : d.unmended(FIRST, lyingOf(voyage));
    const at = why === null || why === 'blocks' ? railTag(st, show, hull, RIG.stern * 0.45) : null;
    if (at) st.tag.show(lines.line('duel.mend', { n: d.mendPrice(FIRST) }), at.x, at.y, at.side * (st.tag.wide / 2 - 14), STALK);
    else st.tag.hide();
  },
  dispose(st) {
    tellRig(st.stage, WHOLE);
    st.fx.release();
    st.tag.release();
    for (const b of st.back) b();
    for (const set of st.rings) for (const h of set) h.release();
    for (const h of [...(st.holes ?? []), ...(st.oars ?? []), ...(st.ropes ?? []), ...(st.hooks ?? []), ...st.spare]) h.release();
    for (const f of st.flights) f.h.release();
    if (st.raids) {
      if (st.holds.helm) st.raids.holdRaids('helm', false);
      if (st.holds.fight) st.raids.holdRaids('fight', false);
    }
  },
});
