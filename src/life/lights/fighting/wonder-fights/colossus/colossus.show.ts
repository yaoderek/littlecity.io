// The Colossus's fight as it is seen (Fighting 25), drawn from its rules (./colossus.rules.ts) and nothing else.
//
//   the giant    (World 18) one sculpted body (./giant.ts) on its bones (./bones.ts), moved whole (./act.ts): its weight goes over
//                its hips, its chest turns after its ball, its head after her, a foot lifts and stamps. Asleep its lids are down;
//                awake its eyes burn and follow her; free, it throws its arm to the sky, bows to her, and stands easy. Its east
//                hand holds its lighthouse, which never moves.
//                (Fighting 60) Bent to the water to take her, it carries its lighthouse with it; its west hand is a fist, an open
//                hand or a cup (./hand.ts). Her ship in it is lifted as she is drawn (../swell.ts `heldBy`).
//   its chains   iron, link by link (../chain.ts): wrist to ball, ankles to the posts in the open water before its feet. Struck, one shivers and
//                sparks; broken, it flies apart and its ends hang.
//   its blows    drawn on the water first (../signs.ts): the sweep's curved lane with chevrons running the way the ball will come;
//                the slam's round under the ball's shadow. The stamp's sign is its foot in the air; then the wave itself, tall
//                and white (../water.ts), and foam chevrons by her bow that say which way to turn, until she is end on.
//   words        few: ./colossus.lines.ts. The bar has its three chains as three parts.
//
// Its four gun towers stand without their cannons: they are the harbour's watch towers now (they never fire: ../fights.ts).

import { key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { bossAt, soundAt } from '@/life/lights/sound/hooks';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { powderSmokeMesh } from '@/parts/lights/battle';
import type { ShapePlan } from '@/resolve/plan';
import { slotBox, slotOf } from '@/world/big/chart';
import { wonderOf } from '@/world/big/wonders';
import { addFoeBar, type BarFoe } from '../../bar/bar';
import { hitAt } from '../../blast/hit';
import { shakeView } from '../../blast/shake';
import { claimFlesh, type FleshHit } from '../../kraken/flesh';
import { clamp01, toward, wrap } from '../fights';
import { giantCells } from '../../../wonders/colossus';
import { Chain, type P3 } from '../chain';
import { ballMesh, linkMesh, postMesh } from '../iron.meshes';
import { HIDDEN, Pool, Signs } from '../signs';
import { Cut } from '../stone';
import { heldBy } from '../swell';
import { plunge, spray, Waves } from '../water';
import wonderFights from '../wonder-fights.rules';
import lines from './colossus.lines';
import { act, atRest, awakeIn } from './act';
import { filmWater } from '../../../films/hold';
import { stagedColossus } from './acting';
import { ARM, BODY, HEAD, newFrames, stand, type Frames, type PartName, type Pose, type V3 } from './bones';
import { layGiant, type Blast, type GiantBody } from './felled';
import { bandMesh, boulderMesh, eyeMesh, pupilMesh, dripMesh, rubbleMesh, sparkMesh, woundMesh } from './colossus.meshes';
import colossus, { COLOSSUS, offEndOn, OWNER, type Colossus, type ColossusNow, type ColossusTold } from './colossus.rules';
import { Giant, Hollow, nearBody } from './giant';
import { handFor, SCOOP } from './hand';
import { CHAINS, PLACE, type ChainId } from './place';
import { fistOver } from './pose';

/** Its moving parts are drawn while the eye's place is within this many columns of it. */
const NEAR = 150;
/** Nearer than this its whole sculpture is drawn, farther the plain one. */
const CLOSE = 105;
/** Seconds its empty bar stands once it is free. */
const LAST = 1.2;
/** A missile's wound (Fighting 38): how wide, how many at once, and how long till it has healed (seconds). */
const WOUND = { r: 1.7, most: 4, heals: 180 } as const;

const [X0, Z0] = slotBox(slotOf('colossus')!);
interface Eye {
  ball: InstanceHandle;
  free: InstanceHandle;
  pupil: InstanceHandle;
}

/** Where it was bitten: the part, and the wound's place on it. */
interface Wound {
  part: PartName;
  on: number[];
  t: number;
  smoke: number;
  h: InstanceHandle;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  fx: Fx;
  signs: Signs;
  waves: Waves | null;
  giant: Giant;
  hollow: Hollow;
  /** What a missile may do to it (./felled.ts), and has done. */
  body: GiantBody;
  wounds: Wound[];
  pose: Pose;
  frames: Frames;
  /** Standing asleep or far off, as drawn: nothing to move. */
  still: string;
  cannons: Cut | null;
  /** The lighthouse in its east hand, cut loose while that hand is drawn along. */
  light: Cut | null;
  ball: InstanceHandle | null;
  bands: Record<ChainId, InstanceHandle> | null;
  posts: Record<'west' | 'east', InstanceHandle> | null;
  chains: Record<ChainId, Chain>;
  /** Each ankle's chain from its ankle over its castle to the edge. */
  over: Record<'west' | 'east', Chain>;
  eyes: Eye[];
  /** Its stones, in its hand and in the air (one look each of three), and where they left it. */
  stones: Pool[];
  flung: V3;
  /** Its fist as drawn (the chart's place). */
  fist: V3;
  laid: boolean;
  /** How much of the ball's chain is out of its fist. */
  out: number;
  shake: number;
  shown: boolean;
  seen: WeakSet<ColossusTold>;
  ballSaid: boolean;
  phase: string;
  /** Seconds since it roared: its rings run out over the water. */
  roar: number;
  /** 0: it goes to tear up its stones; 1: it has. */
  torn: number;
  boss: number;
  blink: number;
  api: Colossus | null;
  unbar: (() => void) | null;
  m: number[];
  m2: number[];
  m3: number[];
}

const broken = (k: Readonly<ColossusNow>, c: ChainId): boolean => k.chains[c] >= 1;
const fighting = awakeIn;

/** The bar: its three chains, each a part. */
export function barOfColossus(api: Colossus | null, name: string): BarFoe | null {
  const k = api?.now;
  if (!api || !k || !(fighting(k) || (k.phase === 'free' && k.pt < LAST))) return null;
  return {
    id: 'colossus', prefix: `${OWNER}-`, name, x: PLACE.middle.x, z: PLACE.middle.z,
    parts: CHAINS.map((c) => ({ id: c, left: Math.max(0, 1 - k.chains[c]) * api.of, of: api.of, gone: broken(k, c) })), last: null, act: null,
  };
}

function parts(st: State): void {
  if (st.ball) return;
  const s = st.stage;
  st.ball = s.spawnMesh(ballMesh(), HIDDEN);
  const band = (): InstanceHandle => s.spawnMesh(bandMesh(PLACE.ankle.r, 1.2), HIDDEN);
  st.bands = { west: band(), east: band(), wrist: s.spawnMesh(bandMesh(1.45, 1.0), HIDDEN) };
  st.posts = { west: s.spawnMesh(postMesh(), HIDDEN), east: s.spawnMesh(postMesh(), HIDDEN) };
  for (let i = 0; i < 2; i++) st.eyes.push({ ball: s.spawnMesh(eyeMesh(false), HIDDEN), free: s.spawnMesh(eyeMesh(true), HIDDEN), pupil: s.spawnMesh(pupilMesh(), HIDDEN) });
}
const loose = (st: State): InstanceHandle[] => [
  ...(st.ball ? [st.ball] : []), ...(st.bands ? Object.values(st.bands) : []), ...(st.posts ? Object.values(st.posts) : []),
  ...st.eyes.flatMap((e) => [e.ball, e.free, e.pupil]),
];
function hideAll(st: State): void {
  if (!st.shown) return;
  st.shown = false;
  st.cannons?.release();
  letLight(st);
  for (const h of loose(st)) h.setMatrix(HIDDEN);
  for (const w of st.wounds) w.h.setMatrix(HIDDEN);
  heldBy(st.stage, null);
  for (const c of CHAINS) st.chains[c].hide();
  st.over.west.hide();
  st.over.east.hide();
  st.signs.begin();
  st.signs.end();
  for (const p of st.stones) {
    p.begin();
    p.end();
  }
  st.waves?.draw([]);
  st.laid = false;
}

/** Farther than its fight goes: as it stands asleep, or free, drawn once and left. */
function standFar(st: State, k: Readonly<ColossusNow>): void {
  const as = st.api?.won ? 'won' : 'asleep';
  if (st.still === as) return;
  st.still = as;
  st.laid = false;
  act(st.pose, k, null, 0, 0, false, true);
  fistFor(k, 0, st.pose.fist);
  st.giant.draw(stand(st.pose, st.frames), false);
}

/** Where its fist is wanted (about its middle), by what it does. */
function fistFor(k: Readonly<ColossusNow>, t: number, out: V3): V3 {
  if (k.phase === 'free' && k.pt < COLOSSUS.frees) {
    // Its arm thrown up to the sky; then across its breast as it bows.
    const up = easeInOut(clamp01((k.pt - 0.3) / 1.3)) * (1 - easeInOut(clamp01((k.pt - 2.5) / 1.1))), bow = easeInOut(clamp01((k.pt - 2.6) / 1.2)) * (1 - easeInOut(clamp01((k.pt - COLOSSUS.frees + 0.8) / 0.8)));
    out[0] = -12.4 + 2.6 * up + 9.2 * bow;
    out[1] = 21 + 30 * up + 6.5 * bow + 0.3 * Math.sin(t * 9) * up;
    out[2] = -3.5 - 9 * Math.sin(up * Math.PI) - 7.5 * bow;
    return out;
  }
  if (broken(k, 'wrist')) {
    // Its fist, free: at its side at rest, held before it in the fight, up as it stamps.
    const on = fighting(k) ? 1 : 0, up = k.phase === 'stamp-sign' ? easeOut(clamp01(k.pt / k.signs)) : 0;
    out[0] = -12.4 - 0.6 * on;
    out[1] = 21 + 8 * on + 9 * up + 0.3 * Math.sin(t * 1.1);
    out[2] = -3.5 - 7 * on + 2 * up;
    return out;
  }
  return fistOver(k.ball.x, SEA_Y + k.ball.y, k.ball.z, k.phase === 'lies' || k.phase === 'asleep' ? 0.62 : 0.985, out);
}

const want: V3 = [0, 0, 0];

/** Its lighthouse goes with its hand when that is drawn along; back in its place, its blocks stand in the world again. */
function drawLight(st: State, off: number): void {
  const h = st.frames['hand-east'], P = BODY.palm, dx = h[12]! - P[0], dy = h[13]! - P[1], dz = h[14]! - P[2];
  // (Cut loose as it wakes, a little work a frame: whole before it bends.)
  if (!st.api || !fighting(st.api.now)) return letLight(st);
  st.light ??= new Cut(st.stage, (wonderOf('colossus')?.blocks ?? []).filter(([, b]) => b.kind === 'lighthouse').map(([c]) => key(X0 + keyX(c as CellKey), keyY(c as CellKey), Z0 + keyZ(c as CellKey))));
  st.light.pose(st.shape, place(dx + off, dy, dz, 0, 1, 1, 1, st.m3));
}
function letLight(st: State): void {
  st.light?.release();
  st.light = null;
}

/** The whole of it: its pose, its parts, its eyes, the band at its wrist. */
function drawGiant(st: State, k: Readonly<ColossusNow>, her: { x: number; z: number; heading?: number } | null, close: boolean, t: number, dt: number): void {
  const p = st.pose;
  st.blink -= dt;
  if (st.blink < 0) st.blink = 3 + 2.5 * Math.abs(Math.sin(t * 7.3));
  // (Slice 06) Its film holds it, asleep or free.
  const film = fighting(k) ? null : stagedColossus(st.stage);
  if (film) film(p);
  else act(p, k, her, t, dt, st.blink < 0.16, !st.laid);
  const own = fighting(k) ? handFor(k, p, t, her?.heading ?? 0, want) : 0;
  if (!own) {
    // (Come back up from the water, it shuts again.)
    if (p.hand !== 'fist' && (k.pt > 0.7 || p.fist[1] > 12 || !fighting(k))) p.hand = 'fist';
    fistFor(k, t, want);
  }
  const quick = own || (k.phase === 'sweep' || k.phase === 'slam' ? 14 : k.phase === 'lies' ? 2.4 : 5);
  for (let i = 0; i < 3; i++) p.fist[i] = st.laid ? toward(p.fist[i]!, want[i]!, quick, dt) : want[i]!;
  st.laid = true;
  const f = stand(p, st.frames), M = PLACE.middle, off = st.shake > 0 ? 0.16 * st.shake * Math.sin(t * 61) : 0;
  st.giant.draw(f, close, off);
  drawLight(st, off);
  // Its fist as its arm has it; the band above it.
  const a = f['fore-west'], g = ARM.fore + (p.hand === 'fist' ? ARM.grip : -0.6), m = st.m;
  st.fist[0] = a[12]! - a[4]! * g + M.x + off;
  st.fist[1] = a[13]! - a[5]! * g;
  st.fist[2] = a[14]! - a[6]! * g + M.z;
  for (let i = 0; i < 16; i++) m[i] = a[i]!;
  m[12] = a[12]! - a[4]! * (ARM.fore - 1.5) + M.x + off;
  m[13] = a[13]! - a[5]! * (ARM.fore - 1.5);
  m[14] = a[14]! - a[6]! * (ARM.fore - 1.5) + M.z;
  st.bands!.wrist.setMatrix(m);
  // Its eyes, under its lids.
  const calm = k.phase === 'free' || k.phase === 'won', open = p.lids > 0.06 && st.giant.ready(), E = HEAD.eye, r = E.r * HEAD.size;
  const look = her ? Math.max(-0.5, Math.min(0.5, wrap(Math.atan2(M.x - her.x, M.z - her.z) - p.hipYaw - p.yaw - p.turn))) : 0;
  const head = f.head;
  for (let i = 0; i < 2; i++) {
    const e = st.eyes[i]!, x = (i === 0 ? -E.x : E.x) * HEAD.size;
    mulInto(st.m2, head, place(x, E.y * HEAD.size, E.z * HEAD.size, 0, r, r, r, st.m3));
    st.m2[12] = st.m2[12]! + M.x + off;
    st.m2[14] = st.m2[14]! + M.z;
    e.ball.setMatrix(open && !calm ? st.m2 : HIDDEN);
    e.free.setMatrix(open && calm ? st.m2 : HIDDEN);
    mulInto(st.m2, head, fly(x, E.y * HEAD.size, E.z * HEAD.size, look, -0.12, 0, r, st.m3));
    st.m2[12] = st.m2[12]! + M.x + off;
    st.m2[14] = st.m2[14]! + M.z;
    e.pupil.setMatrix(open ? st.m2 : HIDDEN);
  }
}

const since = (k: Readonly<ColossusNow>, c: ChainId): number => Math.max(0, 1 - (k.t - k.hitAt[c]) / 0.6);

function drawChains(st: State, k: Readonly<ColossusNow>, t: number, dt: number): void {
  const b = k.ball, r = PLACE.ball.r;
  // The ball; gone down for good once its chain is broken.
  const sunk = broken(k, 'wrist') ? (k.broke === 'wrist' && (k.phase === 'reel' || k.phase === 'free') ? k.pt * k.pt * 1.4 : 99) : 0;
  const y = SEA_Y + b.y - sunk;
  if (y < SEA_Y - 3) st.ball!.setMatrix(HIDDEN);
  else {
    // (It turns as it is dragged; hanging, it sways.)
    const roll = k.phase === 'sweep' ? k.pt * 5 : 0.12 * Math.sin(t * 1.4);
    st.ball!.setMatrix(fly(b.x, y, b.z, Math.atan2(b.x - PLACE.shoulder.x, b.z - PLACE.shoulder.z), k.phase === 'sweep' ? 0.9 : k.phase === 'lies' ? 0.6 : 0.1, roll, r, st.m));
  }
  const fist: P3 = [st.fist[0], st.fist[1] - 0.2, st.fist[2]];
  if (!broken(k, 'wrist')) {
    // (To the ball's eye, which leans toward the fist.)
    const dx = fist[0] - b.x, dy = fist[1] - y, dz = fist[2] - b.z, d = Math.hypot(dx, dy, dz) || 1, e = r * 1.35;
    // (The ball off the water hangs on a taut chain, what is over of it hauled in; lying there, the chain runs out.)
    const up = k.ball.y > 1 || k.phase === 'sweep';
    st.out = Math.max((d - e) * 1.015, toward(st.out, up ? 0 : PLACE.ball.chain, up ? 5 : 2.5, dt));
    st.chains.wrist.hang(fist, [b.x + (dx / d) * e, y + (dy / d) * e, b.z + (dz / d) * e], t, since(k, 'wrist'), undefined, st.out);
  } else st.chains.wrist.hang(fist, [fist[0] + 0.5 * Math.sin(t * 0.9), fist[1] - PLACE.ball.chain, fist[2] + 0.4 * Math.sin(t * 0.7)], t, 0, 3);
  for (const side of ['west', 'east'] as const) {
    const f = PLACE.feet[side], p = PLACE.posts[side], in1 = side === 'west' ? 1 : -1;
    // (Its foot as it is drawn: lifted, or set down in the water.)
    const foot = st.frames[`foot-${side}`], rest = BODY.ankles[side], fx = f.x + foot[12]! - rest[0], up = foot[13]! - rest[1], fz = f.z + foot[14]! - rest[2];
    st.bands![side].setMatrix(place(fx, PLACE.ankle.y + up, fz, 0, 1, 1, 1, st.m));
    st.posts![side].setMatrix(place(p.x, SEA_Y, p.z, side === 'west' ? -0.3 : 0.3, 1, 1, 1, st.m));
    const lug: P3 = [fx + in1 * 0.4, PLACE.ankle.y + up - 0.3, fz - PLACE.ankle.r - 0.62], ring: P3 = [p.x, SEA_Y + 1.3, p.z + 0.55];
    // (Over the front edge of the castle it stands on; from there down to its post, or, broken, a few links down the wall.)
    const c = st.chains[side], edge: P3 = [f.x + in1 * 0.55, PLACE.edge.y, f.z - PLACE.edge.z], d = Math.hypot(lug[0] - edge[0], lug[1] - edge[1], lug[2] - edge[2]), hit = broken(k, side) ? 0 : since(k, side);
    st.over[side].hang(lug, edge, t, hit * 0.5, undefined, d * 1.02);
    if (!broken(k, side)) c.hang(edge, ring, t, hit);
    else c.hang(edge, [edge[0] + 0.12 * Math.sin(t * 0.8), edge[1] - c.long, edge[2] - 0.25], t, 0, 3);
  }
}

/** What is drawn on the water: its blow's sign, and the way to turn to a wave. */
function drawSigns(st: State, k: Readonly<ColossusNow>, her: { x: number; z: number; heading: number } | null, t: number): void {
  const g = st.signs, S = PLACE.shoulder, M = PLACE.middle;
  g.begin();
  if ((k.phase === 'sweep-sign' || k.phase === 'sweep') && k.lane) {
    const l = k.lane, runs = (Math.abs(l.to - l.from) * l.r) / COLOSSUS.pace;
    g.lane(S.x, S.z, l.r, l.from, l.to, COLOSSUS.wide, k.phase === 'sweep' ? 1 : clamp01(k.pt / k.signs), k.phase === 'sweep' && !k.back ? clamp01(k.pt / runs) : 0, k.back);
  }
  if ((k.phase === 'slam-sign' || k.phase === 'slam') && k.slam) {
    const e = k.phase === 'slam' ? 1 : clamp01(k.pt / k.signs);
    g.round(k.slam.x, k.slam.z, k.slam.r, e, k.slam.r * 0.6 + 0.7 * e);
  } else if (k.phase === 'whirl' && k.slam) {
    // Its round, and the ball's shadow running round it as it is whirled.
    g.round(k.slam.x, k.slam.z, k.slam.r, clamp01(k.pt / k.signs), 0);
    g.shade(k.ball.x, k.ball.z, 1.9, 0.4);
  } else if ((k.phase === 'grab-sign' || k.phase === 'grab') && k.grab) {
    // The shadow of its open hand, growing as it comes down over her.
    const e = k.phase === 'grab' ? 1 : clamp01(k.pt / k.signs), { x, z } = k.grab, big = 0.65 + 0.35 * e, a = st.pose.wrist;
    g.round(x, z, COLOSSUS.grab.round, e);
    g.hand(x, z, a, big, 0.35 + 0.4 * e);
  } else if ((k.phase === 'tread-sign' || (k.phase === 'tread' && k.pt < COLOSSUS.tread.falls)) && k.tread) {
    const e = k.phase === 'tread' ? 1 : clamp01(k.pt / k.signs);
    g.round(k.tread.x, k.tread.z, COLOSSUS.tread.round, e, 1.4 + 1.4 * e);
  } else if (k.phase === 'hurl-sign' || k.phase === 'hurl') {
    // A round for every stone, each filling as its own time runs out; its shadow growing under it as it falls.
    for (const q of k.stones) if (!q.down) {
      const e = clamp01((k.pt + (k.phase === 'hurl' ? k.signs : 0)) / (k.signs + q.lands));
      g.round(q.x, q.z, COLOSSUS.hurl.round, e, k.phase === 'hurl' ? 0.4 + 0.8 * e : 0);
    }
  } else if (fighting(k) && !broken(k, 'wrist') && k.ball.y > 1.5) g.shade(k.ball.x, k.ball.z, 1.3, 0.3);
  // A wave comes: foam chevrons off the end of her nearer it, till she lies end on to it.
  const wave = k.waves[k.waves.length - 1];
  if (her && (k.phase === 'stamp-sign' || wave)) {
    const dx = M.x - her.x, dz = M.z - her.z, d = Math.hypot(dx, dz) || 1;
    const coming = k.phase === 'stamp-sign' || (wave !== undefined && wave.r < d - 0.5);
    if (coming && d < COLOSSUS.wave.to - 1 && st.api?.reaches(her.x, her.z)) {
      const inside = Math.abs(dx) <= PLACE.channel.half && d < PLACE.channel.north;
      const ux = inside ? 0 : dx / d, uz = inside ? Math.sign(dz) || 1 : dz / d;
      const off = offEndOn(her.x, her.z, her.heading), ok = off <= COLOSSUS.endOn;
      for (let j = 0; j < 3; j++) {
        const on = (t * 0.8 + j / 3) % 1, q = 2.6 + on * 3;
        g.chevron(her.x + ux * q, her.z + uz * q, Math.atan2(ux, uz), (ok ? 0.55 : 1) * Math.sin(on * Math.PI) ** 0.5);
      }
    }
  }
  g.end();
}

/** The helm's caption (the top line), else the sea's said line. `steer`: a word to the hand at the helm: with nobody there (her crew fight on by themselves, Fighting 32) nothing is said. */
function caption(st: State, text: string, steer = false): void {
  if (steer && !seaOf(st.stage)?.voyage.helm) return;
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'colossus', text, x: 0, y: 0, z: 0, life: 4 }, st.stage);
}

/** The view jolts, less the farther she is from what fell (null: all of it). */
function jolt(st: State, at: { x: number; z: number } | null, amp: number): void {
  const b = seaOf(st.stage)?.voyage;
  if (!b?.helm) return;
  const k = at ? amp * clamp01(1.25 - Math.hypot(b.boat.x - at.x, b.boat.z - at.z) / 26) : amp;
  if (k > 0.15) shakeView(st.stage, k);
}

/** Her ship as its hand has her: up in the air, tipped a little to its face; flung, she tumbles; water runs off her. */
function drawHeld(st: State, k: Readonly<ColossusNow>, t: number, dt: number): void {
  const h = k.held;
  if (!h) return heldBy(st.stage, null);
  const G = COLOSSUS.grab, u = k.phase === 'thrown' ? clamp01(k.pt / G.flies) : k.phase === 'dropped' ? clamp01(k.pt / G.drops) : 0, thrown = k.phase === 'thrown';
  heldBy(st.stage, (x, z, _yaw, out) => {
    if (Math.abs(x - h.x) > 0.6 || Math.abs(z - h.z) > 0.6) return;
    const up = clamp01(h.y / 6);
    out.heave = h.y;
    out.roll = up * (0.12 * Math.sin(t * 2.3) + (thrown ? 0.75 * Math.sin(u * Math.PI) : 0));
    out.pitch = up * (0.09 * Math.sin(t * 1.7 + 1) + (thrown ? -0.55 * Math.sin(u * Math.PI * 2) : u * 0.35));
  });
  // Dripping: most as she leaves the sea.
  const wet = k.phase === 'held' ? Math.max(0.15, 1 - k.pt / 3) : 0.2, n = Math.floor(t * 30 * wet) - Math.floor((t - dt) * 30 * wet);
  for (let i = 0; i < n; i++) {
    const a = t * 37 + i * 2.4, r = 0.5 + ((t * 13 + i * 0.618) % 1) * 1.5, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r, y0 = SEA_Y + h.y - 0.4, life = Math.min(1.1, 0.35 + Math.sqrt(h.y) * 0.16);
    st.fx.play('colossus-drip', dripMesh, life, (q, m) => {
      const s = q * life, w = 0.09 * (1 - q * 0.4);
      place(x, Math.max(SEA_Y - 0.3, y0 - 9 * s * s), z, a, w, w * (2 + 5 * q), w, m);
    });
  }
}

/** The stones it tears up: heaped in its hand, then one after another through the air, turning over. */
function drawStones(st: State, k: Readonly<ColossusNow>, t: number): void {
  for (const p of st.stones) p.begin();
  const sign = k.phase === 'hurl-sign', H = COLOSSUS.hurl;
  if ((sign && k.pt > k.signs * 0.42) || k.phase === 'hurl') k.stones.forEach((q, i) => {
    if (q.down) return;
    const f = st.pose.fist, big = 1.5 + 0.25 * Math.sin(i * 2.3 + 1), u = sign ? -1 : (k.pt - q.lands + H.flies) / H.flies, a = i * 2.4;
    const hx = f[0] + PLACE.middle.x + (i ? 1.5 * Math.cos(a) : 0), hy = f[1] + 1.5 + (i % 3) * 0.9, hz = f[2] + PLACE.middle.z + (i ? 1.5 * Math.sin(a) : 0), h = st.stones[i % 3]!.next();
    if (sign || k.pt < 0.05) st.flung = [f[0] + PLACE.middle.x, f[1] + 1, f[2] + PLACE.middle.z];
    if (u <= 0) return void h?.setMatrix(fly(hx, hy, hz, a, 0.4 * i, 0.3, big, st.m));
    const [x0, y0, z0] = st.flung;
    h?.setMatrix(fly(x0 + (q.x - x0) * u, y0 + (SEA_Y - y0) * u * u + 5 * Math.sin(u * Math.PI), z0 + (q.z - z0) * u, a + t * 3, t * 5 + a, t * 2, big, st.m));
  });
  for (const p of st.stones) p.end();
}

/** Dust and lumps of stone off a place on it. */
function dust(st: State, x: number, y: number, z: number, n: number, wide: number): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = wide * (0.5 + 0.5 * ((i * 0.618) % 1)), look = i % 4;
    st.fx.play(`smoke${look}`, () => powderSmokeMesh(look), 1.6 + (i % 3) * 0.3, (u, m) => {
      const s = 1.5 * easeOut(Math.min(1, u * 2)) * (1 - clamp01((u - 0.55) / 0.45));
      place(x + Math.cos(a) * r * (0.6 + 0.7 * u), y + 0.5 + u * 1.6, z + Math.sin(a) * r * (0.6 + 0.7 * u), a, Math.max(0.01, s), Math.max(0.01, s * 0.8), Math.max(0.01, s), m);
    });
    if (i % 2) continue;
    const life = 1.5, up = 4 + (i % 3);
    st.fx.play('colossus-rubble', rubbleMesh, life, (u, m) => {
      const q = u * life, s = 0.35 + 0.12 * (i % 3);
      fly(x + Math.cos(a) * r * (0.5 + q), Math.max(SEA_Y - 0.6, y + up * q - 4.9 * q * q), z + Math.sin(a) * r * (0.5 + q), a + q * 4, q * 5, q * 3, s, m);
    });
  }
}
/** A chain broken at (x, y, z): its links thrown every way, a burst of sparks. */
function snap(st: State, x: number, y: number, z: number): void {
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996, sp = 2.2 + (i % 4) * 0.9, up = 6 + (i % 5) * 1.1, life = 1.7;
    st.fx.play(`fight-link${i % 3}`, () => linkMesh(i % 3), life, (u, m) => {
      const q = u * life;
      fly(x + Math.cos(a) * sp * q, Math.max(SEA_Y - 0.8, y + up * q - 4.9 * q * q), z + Math.sin(a) * sp * q, a + q * 7, q * 9, q * 5, 1.35, m);
    });
  }
  sparks(st, x, y, z, 14, 1.4);
}
function sparks(st: State, x: number, y: number, z: number, n: number, big = 1): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + x, sp = (2.4 + (i % 3)) * big, up = (2.6 + (i % 4) * 0.8) * big, life = 0.55;
    st.fx.play('colossus-spark', sparkMesh, life, (u, m) => {
      const q = u * life, s = 0.1 * big * (1 - u);
      place(x + Math.cos(a) * sp * q, y + up * q - 4.9 * q * q, z + Math.sin(a) * sp * q, 0, Math.max(0.005, s), undefined, undefined, m);
    });
  }
}

/** A missile's blast on it, that it stands through: a bite out of it where it was struck, its stone flying. */
function wound(st: State, b: Blast): void {
  const M = PLACE.middle, body = nearBody(), x = b.x - M.x, z = b.z - M.z;
  let best = Infinity, part: PartName | null = null, at = 0;
  for (const [name, mesh] of body ?? []) {
    // (Not a hand it does not use now.)
    if (st.frames[name].every((v, i) => i > 10 || v === 0)) continue;
    const f = st.frames[name], dx = x - f[12]!, dy = b.y - f[13]!, dz = z - f[14]!, p = mesh.position;
    const lx = f[0]! * dx + f[1]! * dy + f[2]! * dz, ly = f[4]! * dx + f[5]! * dy + f[6]! * dz, lz = f[8]! * dx + f[9]! * dy + f[10]! * dz;
    for (let i = 0; i < p.length; i += 9) {
      const d = (p[i]! - lx) ** 2 + (p[i + 1]! - ly) ** 2 + (p[i + 2]! - lz) ** 2;
      if (d < best) [best, part, at] = [d, name, i];
    }
  }
  if (!part) return;
  const { position: p, normal: q } = body!.get(part)!, r = WOUND.r, f = st.frames[part];
  // (Which way the skin faces there: all of it round about that looks at what came, not one fold.)
  const back = [0, 1, 2].map((i) => -(f[i * 4]! * b.dir[0] + f[i * 4 + 2]! * b.dir[1])), o = [p[at]!, p[at + 1]!, p[at + 2]!];
  let n = [back[0]! * 0.01, back[1]! * 0.01, back[2]! * 0.01];
  for (let i = 0; i < p.length; i += 3) {
    if ((p[i]! - o[0]!) ** 2 + (p[i + 1]! - o[1]!) ** 2 + (p[i + 2]! - o[2]!) ** 2 > r * r * 1.7) continue;
    const to = q[i]! * back[0]! + q[i + 1]! * back[1]! + q[i + 2]! * back[2]!;
    if (to > 0) n = n.map((v, k) => v + q[i + k]! * to);
  }
  const long = Math.hypot(...n);
  n = n.map((v) => v / long);
  const l = Math.hypot(n[0]!, n[2]!) || 1;
  // (As far out as the skin about its middle stands, that no fold of it covers the hole.)
  let out = 0;
  for (let i = 0; i < p.length; i += 3) {
    const d = [p[i]! - o[0]!, p[i + 1]! - o[1]!, p[i + 2]! - o[2]!], h = d[0]! * n[0]! + d[1]! * n[1]! + d[2]! * n[2]!;
    if (h < 1 && d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2 - h * h < r * r * 0.8) out = Math.max(out, h);
  }
  // (Its Z out of the skin, its Y as near up as that lets it.)
  const u = [n[2]! / l, 0, -n[0]! / l], v = [n[1]! * u[2]!, n[2]! * u[0]! - n[0]! * u[2]!, -n[1]! * u[0]!];
  const on = [u[0]! * r, 0, u[2]! * r, 0, v[0]! * r, v[1]! * r, v[2]! * r, 0, n[0]! * r, n[1]! * r, n[2]! * r, 0, o[0]! + n[0]! * out, o[1]! + n[1]! * out, o[2]! + n[2]! * out, 1];
  if (st.wounds.length >= WOUND.most) st.wounds.shift()!.h.release();
  st.wounds.push({ part, on, t: 0, smoke: 0, h: st.stage.spawnMesh(woundMesh(), HIDDEN) });
  dust(st, b.x, b.y, b.z, 14, 3.5);
  dust(st, b.x, b.y - 2, b.z, 8, 2);
  st.shake = 1;
  soundAt(st.stage, 'crumble', b, { rate: 0.75, gain: 1.4 });
  soundAt(st.stage, 'horn', b, { rate: 0.5, wait: 0.5 });
}
function drawWounds(st: State, dt: number): void {
  if (!st.wounds.length) return;
  st.wounds = st.wounds.filter((w) => {
    if ((w.t += dt) > WOUND.heals) return w.h.release(), false;
    const m = mulInto(st.m2, st.frames[w.part], w.on), k = Math.min(1, w.t * 6, (WOUND.heals - w.t) / 4);
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m[i] = m[i]! * k;
    m[12] = m[12]! + PLACE.middle.x;
    m[14] = m[14]! + PLACE.middle.z;
    w.h.setMatrix(m);
    if ((w.smoke -= dt) < 0 && w.t < 60) {
      w.smoke = 0.5 + w.t * 0.03;
      const x = m[12]!, y = m[13]!, z = m[14]!, look = Math.floor(w.t * 7) % 4, big = 1.1 * (1 - w.t / 80);
      st.fx.play(`smoke${look}`, () => powderSmokeMesh(look), 2.6, (u, q) => {
        const s = Math.max(0.01, big * easeOut(Math.min(1, u * 2.5)) * (1 - clamp01((u - 0.5) / 0.5)));
        place(x + u * 2.5, y + 0.4 + u * 5, z - u, w.t, s, s, s, q);
      });
    }
    return true;
  });
}

function sayTold(st: State, api: Colossus): void {
  const k = api.now, stage = st.stage;
  for (const tl of api.told) {
    if (st.seen.has(tl)) continue;
    st.seen.add(tl);
    switch (tl.what) {
      case 'wake':
        caption(st, lines.line('colossus.wake'));
        soundAt(stage, 'crumble', tl, { rate: 0.7 });
        soundAt(stage, 'horn', tl, { rate: 0.55, wait: 1.1 });
        dust(st, PLACE.middle.x - 3, 35, PLACE.middle.z - 3, 10, 5);
        st.shake = 0.6;
        break;
      case 'sign':
        if (tl.first && tl.attack) caption(st, lines.line(`colossus.${tl.attack}`), true);
        if (tl.attack === 'stamp') soundAt(stage, 'crumble', PLACE.feet[k.foot], { rate: 0.8, gain: 0.8 });
        else if (tl.attack === 'tread') soundAt(stage, 'crumble', tl, { rate: 0.62, gain: 1.3 });
        else if (tl.attack === 'grab') {
          soundAt(stage, 'crumble', tl, { rate: 0.55, gain: 1.4 });
          soundAt(stage, 'kraken-call', PLACE.middle, { rate: 0.5, gain: 0.9 });
          dust(st, PLACE.middle.x, 27, PLACE.middle.z - 3, 8, 5);
        } else if (tl.attack === 'hurl') {
          soundAt(stage, 'crumble', tl, { rate: 0.7, gain: 1.3, wait: 0.45 });
          soundAt(stage, 'hit-stone', tl, { rate: 0.7, gain: 1.1, wait: 0.6 });
          st.torn = 0;
        } else if (tl.attack === 'whirl') for (let i = 0; i < 4; i++) soundAt(stage, 'blast-great', { ...k.ball }, { rate: 2.2 + i * 0.25, gain: 0.35, wait: 0.35 + i * (0.62 - i * 0.07) });
        else soundAt(stage, 'creak', { ...k.ball }, { rate: 0.55, gain: 1.4 });
        break;
      case 'swept':
        plunge(st.fx, stage, tl.x, tl.z, 0.8);
        soundAt(stage, 'splash-big', tl);
        break;
      case 'slammed':
        plunge(st.fx, stage, tl.x, tl.z, tl.attack === 'whirl' ? 2.1 : 1.25);
        soundAt(stage, 'splash-big', tl, { gain: 1.3, rate: tl.attack === 'whirl' ? 0.65 : 0.85 });
        soundAt(stage, tl.attack === 'whirl' ? 'thunder' : 'thunder-far', tl, { rate: tl.attack === 'whirl' ? 0.9 : 1.3 });
        if (tl.attack === 'whirl') {
          for (let i = 0; i < 12; i++) spray(st.fx, tl.x + Math.sin(i * 0.5236) * 3.4, tl.z + Math.cos(i * 0.5236) * 3.4, 4, 7, 1.6, 1.4);
          jolt(st, tl, 1.4);
        } else jolt(st, tl, 0.6);
        break;
      case 'stone':
        plunge(st.fx, stage, tl.x, tl.z, 1);
        for (let i = 0; i < 6; i++) spray(st.fx, tl.x + Math.sin(i * 1.047) * 1.1, tl.z + Math.cos(i * 1.047) * 1.1, 3, 5.5, 1.1, 1.2);
        soundAt(stage, 'splash-big', tl, { gain: 1.1, rate: 1.05 });
        soundAt(stage, 'thunder-far', tl, { rate: 1.5, gain: 0.7 });
        jolt(st, tl, 0.6);
        break;
      case 'trod':
        // (Its foot, or its hand on empty water.)
        plunge(st.fx, stage, tl.x, tl.z, 1.7);
        for (let i = 0; i < 10; i++) spray(st.fx, tl.x + Math.sin(i * 0.6283) * 2.4, tl.z + Math.cos(i * 0.6283) * 2.4, 4, 6, 1.4, 1.3);
        soundAt(stage, 'splash-big', tl, { gain: 1.4, rate: 0.7 });
        soundAt(stage, tl.attack === 'tread' ? 'thunder' : 'thunder-far', tl, { rate: 0.8 });
        if (tl.attack === 'tread') st.shake = 0.7;
        jolt(st, tl, 1.1);
        break;
      case 'caught':
        plunge(st.fx, stage, tl.x, tl.z, 1.9);
        for (let i = 0; i < 12; i++) spray(st.fx, tl.x + Math.sin(i * 0.5236) * 2.2, tl.z + Math.cos(i * 0.5236) * 2.2, 5, 7.5, 1.4, 1.5);
        soundAt(stage, 'splash-big', tl, { gain: 1.5, rate: 0.6 });
        soundAt(stage, 'creak', tl, { rate: 0.6, gain: 1.6, wait: 0.35 });
        soundAt(stage, 'creak', PLACE.middle, { rate: 0.5, gain: 1.6, wait: 1.5 });
        soundAt(stage, 'kraken-call', PLACE.middle, { rate: 0.42, gain: 1.2, wait: k.hauled ? 0.6 : COLOSSUS.grab.lifts + 0.2 });
        jolt(st, tl, 1.8);
        if (!k.hauled) caption(st, lines.line('colossus.caught'), true);
        break;
      case 'thrown':
        soundAt(stage, 'blast-great', tl, { rate: 1.9, gain: 0.5 });
        soundAt(stage, 'kraken-call', PLACE.middle, { rate: 0.62, gain: 1.1 });
        break;
      case 'loosed':
        dust(st, tl.x, k.held?.y ?? 30, tl.z + 1.5, 10, 2.5);
        soundAt(stage, 'hit-stone', tl, { gain: 1.4 });
        soundAt(stage, 'kraken-call', PLACE.middle, { rate: 0.8, gain: 1.1 });
        st.shake = 0.8;
        break;
      case 'landed':
        plunge(st.fx, stage, tl.x, tl.z, 2);
        for (let i = 0; i < 14; i++) spray(st.fx, tl.x + Math.sin(i * 0.4488) * 1.8, tl.z + Math.cos(i * 0.4488) * 1.8, 5, 6.5, 1.8, 1.4);
        hitAt(st.fx, stage, tl.x, SEA_Y + 0.6, tl.z);
        soundAt(stage, 'splash-big', tl, { gain: 1.5, rate: 0.75 });
        soundAt(stage, 'hit-wood', tl, { gain: 1.3 });
        jolt(st, tl, 2);
        break;
      case 'roar':
        // The whole sea round it shakes under its voice.
        caption(st, lines.line('colossus.roar'));
        soundAt(stage, 'kraken-call', PLACE.middle, { rate: 0.45, gain: 1.8 });
        soundAt(stage, 'horn', PLACE.middle, { rate: 0.38, gain: 1.4 });
        soundAt(stage, 'thunder', PLACE.middle, { rate: 0.6, gain: 1.2, wait: 0.15 });
        dust(st, PLACE.middle.x, 34, PLACE.middle.z - 2, 12, 6);
        st.shake = 1;
        st.roar = 0;
        jolt(st, null, 1.6);
        break;
      case 'stamped': {
        soundAt(stage, 'thunder', tl, { rate: 0.8 });
        soundAt(stage, 'splash-big', PLACE.middle, { wait: 0.1, rate: 0.8 });
        dust(st, tl.x, 4.8, tl.z - 2, 12, 4);
        st.shake = 1;
        for (let i = 0; i < 10; i++) spray(st.fx, PLACE.middle.x + (i - 4.5) * 1.1, PLACE.middle.z - 3.4 + (i % 2) * 6.8, 3, 7, 1.2, 1.3);
        break;
      }
      case 'bite':
        hitAt(st.fx, stage, tl.x, SEA_Y + 0.6, tl.z);
        spray(st.fx, tl.x, tl.z, 12, 5, 1.8);
        if (tl.helm) jolt(st, null, tl.attack === 'stamp' ? 1 : 1.6);
        break;
      case 'rode':
        spray(st.fx, tl.x, tl.z, 14, 4.5, 1.6);
        soundAt(stage, 'splash', tl);
        break;
      case 'hit': {
        const at = !tl.chain ? { x: tl.x, y: (k.held?.y ?? 0) + 0.4, z: tl.z } : tl.chain === 'wrist' ? { x: k.ball.x, y: SEA_Y + 2.2, z: k.ball.z } : { x: tl.x, y: SEA_Y + 1.8, z: tl.z };
        sparks(st, at.x, at.y, at.z, 9);
        soundAt(stage, 'hammer', tl, { rate: 0.8, gain: 1.3 });
        break;
      }
      case 'broke': {
        const left = CHAINS.filter((c) => !broken(k, c)).length;
        snap(st, tl.x, SEA_Y + 2.4, tl.z);
        soundAt(stage, 'hit-stone', tl, { gain: 1.3 });
        soundAt(stage, 'hammer', tl, { rate: 0.5, gain: 1.6 });
        soundAt(stage, 'crumble', PLACE.middle, { wait: 0.3, rate: 0.8 });
        st.shake = 1;
        if (left) caption(st, lines.line(left === 2 ? 'colossus.two' : 'colossus.one'));
        break;
      }
      case 'free':
        caption(st, lines.line('colossus.free'));
        soundAt(stage, 'horn', PLACE.middle, { rate: 0.62, wait: 0.9 });
        dust(st, PLACE.middle.x - 4, 36, PLACE.middle.z - 2, 8, 4);
        break;
      default:
        break;
    }
  }
  if (k.phase !== st.phase) {
    if (k.phase === 'lies' && !st.ballSaid) {
      st.ballSaid = true;
      caption(st, lines.line('colossus.ball'), true);
    }
    if (k.phase === 'sweep') soundAt(stage, 'splash-big', k.ball, { rate: 1.2 });
    st.phase = k.phase;
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.colossus',
  order: 46,
  create: (ctx) => {
    const stage = ctx.stage;
    const span = Math.hypot(PLACE.posts.west.x - PLACE.feet.west.x, PLACE.edge.y - SEA_Y - 1.3, PLACE.feet.west.z - PLACE.posts.west.z - PLACE.edge.z - 0.55), over = (): Chain => new Chain(stage, 16);
    const frames = newFrames();
    const st: State = {
      stage, shape: null, fx: new Fx(stage), signs: new Signs(stage), waves: null,
      giant: new Giant(stage, PLACE.middle), hollow: new Hollow(stage, giantCells().map(([x, y, z]): CellKey => key(X0 + x, y, Z0 + z))), pose: atRest(), frames, body: layGiant(stage, frames), wounds: [], still: '', cannons: null, light: null,
      ball: null, bands: null, posts: null,
      chains: { west: new Chain(stage, span * 1.12), east: new Chain(stage, span * 1.12), wrist: new Chain(stage, PLACE.ball.chain) }, over: { west: over(), east: over() },
      eyes: [], stones: [0, 1, 2].map((i) => new Pool(stage, () => boulderMesh(i), 4)), flung: [0, 40, 0], fist: [0, 0, 0], laid: false, out: PLACE.ball.chain, shake: 0,
      shown: false, seen: new WeakSet(), ballSaid: false, phase: '', roar: 99, torn: 1, boss: -1, blink: 3, api: null, unbar: null,
      m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0),
    };
    st.unbar = addFoeBar(stage, () => barOfColossus(st.api, lines.line('colossus.name')));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.cannons?.sync(next.shape);
    st.light?.sync(next.shape);
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const api = empire ? contentOf(empire, colossus) : null;
    st.api = api;
    st.fx.step(dt);
    if (!empire || !api) return hideAll(st);
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.colossus !== api) lc.colossus = api;
    const k = api.now, sea = seaOf(st.stage), her = filmWater()?.her ?? sea?.voyage.boat ?? null; // (Slice 06: its film seen again, from the ship in it)
    sayTold(st, api);
    if (fighting(k)) {
      const done = CHAINS.reduce((a, c) => a + k.chains[c], 0) / 3;
      if (st.boss !== done) bossAt(st.stage, 'colossus', { nearly: done });
      st.boss = done;
    } else if (st.boss >= 0) {
      bossAt(st.stage, 'colossus', null, api.won);
      st.boss = -1;
    }
    // Its body stands wherever it can be seen from, near or far.
    const far = her ? Math.hypot(her.x - PLACE.middle.x, her.z - PLACE.middle.z) : 999;
    if (api.there && st.shape && st.giant.ready()) {
      st.hollow.empty(st.shape);
      if (far >= NEAR) standFar(st, k);
    }
    // (Fighting 38) Felled, it is drawn by its fall (../../../wonders/falling); till its stones are cut it stands as it stood.
    st.body.free = api.there && api.won && k.phase === 'won' && st.giant.ready() && (st.still !== '' || st.laid);
    if (st.body.down !== 'no') {
      if (st.body.down === 'gone') {
        hideAll(st);
        st.giant.hide();
      }
      st.still = '';
      return claimFlesh(st.stage, null, null, 'colossus');
    }
    const near = her && Math.hypot(her.x - PLACE.middle.x, her.z - PLACE.middle.z) < NEAR && api.there;
    if (!near || !st.shape) {
      claimFlesh(st.stage, null, null, 'colossus');
      return hideAll(st);
    }
    const t = signals.time.seconds, helm = sea?.voyage.helm ? sea.voyage.boat : null;
    parts(st);
    st.shown = true;
    st.shake = Math.max(0, st.shake - dt * 1.6);
    st.cannons ??= new Cut(st.stage, (wonderOf('colossus')?.blocks ?? []).filter(([, b]) => b.kind === 'cannon').map(([c]) => key(X0 + keyX(c as CellKey), keyY(c as CellKey), Z0 + keyZ(c as CellKey))));
    st.cannons.pose(st.shape, HIDDEN);
    drawGiant(st, k, helm ? her : null, far < CLOSE || stagedColossus(st.stage) !== null, t, dt);
    st.still = '';
    for (const b of st.body.hurt.splice(0)) wound(st, b);
    drawWounds(st, dt);
    drawHeld(st, k, t, dt);
    drawStones(st, k, t);
    // (The headland bursts where its hand closes on it.)
    if (st.torn === 0 && (k.phase !== 'hurl-sign' || k.pt > k.signs * 0.36)) {
      st.torn = 1;
      if (k.phase === 'hurl-sign') {
        dust(st, PLACE.middle.x + SCOOP[0], SCOOP[1] - 0.6, PLACE.middle.z + SCOOP[2], 12, 2.4);
        st.shake = Math.max(st.shake, 0.4);
      }
    }
    drawChains(st, k, t, dt);
    // Its roar runs out over the water, ring after ring.
    if (st.roar < COLOSSUS.roars) {
      const was = st.roar;
      st.roar += dt;
      if (Math.floor(st.roar / 0.22) !== Math.floor((was - 1e-6) / 0.22)) for (const x of [-10, 0, 10]) wakeRing(st.stage, PLACE.middle.x + x, PLACE.middle.z - 7, 3, 4, 2.6);
    }
    drawSigns(st, k, helm, t);
    st.waves ??= new Waves(st.stage, (x, z) => st.api?.reaches(x, z) ?? false);
    st.waves.draw(contentOf(empire, wonderFights)?.crests ?? []);
    if (k.phase === 'sweep' && Math.floor(k.pt * 18) !== Math.floor((k.pt - dt) * 18)) {
      spray(st.fx, k.ball.x, k.ball.z, 6, 4.4, 1.6, 1.3);
      if (Math.floor(k.pt * 4) !== Math.floor((k.pt - dt) * 4)) wakeRing(st.stage, k.ball.x, k.ball.z, 1.1, 3, 1.6);
    }
    claimFlesh(st.stage, fighting(k) ? fleshAt(st) : null, fighting(k) ? fleshRay(st) : null, 'colossus');
  },
  dispose(st) {
    st.cannons?.release();
    letLight(st);
    heldBy(st.stage, null);
    st.giant.release();
    st.hollow.release();
    for (const h of loose(st)) h.release();
    for (const w of st.wounds) w.h.release();
    for (const p of st.stones) p.release();
    for (const c of CHAINS) st.chains[c].release();
    st.over.west.release();
    st.over.east.release();
    st.signs.release();
    st.waves?.release();
    st.fx.release();
    if (st.boss >= 0) bossAt(st.stage, 'colossus', null);
    st.unbar?.();
    claimFlesh(st.stage, null, null, 'colossus');
  },
});

// ── where her aim meets it ──

/** What may be shot now, as drawn: a round each (its middle, its radius) and the chain it is. */
function targets(st: State): { x: number; y: number; z: number; r: number; at: { x: number; z: number } }[] {
  const k = st.api?.now;
  if (!k) return [];
  const out: { x: number; y: number; z: number; r: number; at: { x: number; z: number } }[] = [];
  if (!broken(k, 'wrist') && k.phase === 'lies') for (const [y, r] of [[0.8, 1.9], [3, 1.1], [5, 1.1]] as const) out.push({ x: k.ball.x, y: SEA_Y + y, z: k.ball.z, r, at: k.ball });
  for (const side of ['west', 'east'] as const) if (!broken(k, side)) {
    const p = PLACE.posts[side], f = PLACE.feet[side];
    out.push({ x: p.x, y: SEA_Y + 1.1, z: p.z, r: 1.35, at: p });
    // (Its chain, up to its ankle, is the same shot.)
    for (const u of [0.35, 0.75, 1]) out.push({ x: p.x + (f.x - p.x) * u, y: SEA_Y + 1.5 + (PLACE.edge.y - SEA_Y - 1.5) * u * 0.8, z: p.z + (f.z - PLACE.edge.z - p.z) * u, r: 0.9, at: p });
  }
  return out;
}
const fleshFns = new WeakMap<State, (x: number, z: number) => boolean>();
function fleshAt(st: State): (x: number, z: number) => boolean {
  let f = fleshFns.get(st);
  if (!f) fleshFns.set(st, (f = (x, z) => targets(st).some((q) => Math.hypot(x - q.at.x, z - q.at.z) < 2)));
  return f;
}
const rayFns = new WeakMap<State, NonNullable<Parameters<typeof claimFlesh>[2]>>();
/** Where a ray from the eye meets a chain or the ball: she aims at its foot, where a ball strikes it. */
function fleshRay(st: State): NonNullable<Parameters<typeof claimFlesh>[2]> {
  let f = rayFns.get(st);
  if (!f) {
    f = (ox, oy, oz, dx, dy, dz, far, out: FleshHit) => {
      const a = dx * dx + dy * dy + dz * dz;
      let best = far, found = false;
      for (const q of targets(st)) {
        const wx = ox - q.x, wy = oy - q.y, wz = oz - q.z, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - q.r * q.r, disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const tt = (-b - Math.sqrt(disc)) / (2 * a);
        if (tt <= 0 || tt >= best) continue;
        best = tt;
        found = true;
        [out.x, out.y, out.z, out.t] = [q.at.x, SEA_Y + 0.8, q.at.z, tt];
      }
      return found;
    };
    rayFns.set(st, f);
  }
  return f;
}
