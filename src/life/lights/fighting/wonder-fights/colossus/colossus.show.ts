// The Colossus's fight as it is seen (Fighting 25), drawn from its rules (./colossus.rules.ts) and nothing else.
//
//   the giant    its standing stone is the world's. What moves is cut from it or built of the same blocks (../stone.ts): its head
//                turns after her, a foot lifts and stamps, its west arm swings the ball. Asleep its lids are down; awake its eyes
//                burn and follow her; free, it lifts its arm to the sky, bows its head to her, and stands easy.
//   its chains   iron, link by link (../chain.ts): wrist to ball, ankles to the posts in the harbour. Struck, one shivers and
//                sparks; broken, it flies apart and its ends hang.
//   its blows    drawn on the water first (../signs.ts): the sweep's curved lane with chevrons running the way the ball will come;
//                the slam's round under the ball's shadow. The stamp's sign is its foot in the air; then the wave itself, tall
//                and white (../water.ts), and foam chevrons by her bow that say which way to turn, until she is end on.
//   words        few: ./colossus.lines.ts. The bar has its three chains as three parts. Red pins stand over what to shoot (../../pins).
//
// Its four gun towers stand without their cannons: they are the harbour's watch towers now (they never fire: ../fights.ts).

import { CELL_H, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { bossAt, soundAt } from '@/life/lights/sound/hooks';
import { addTodos } from '@/life/lights/todo';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { powderSmokeMesh } from '@/parts/lights/battle';
import type { ShapePlan } from '@/resolve/plan';
import { slotBox, slotOf } from '@/world/big/chart';
import { wonderOf } from '@/world/big/wonders';
import { addFoeBar, type BarFoe } from '../../bar/bar';
import { hitAt } from '../../blast/hit';
import { claimFlesh, type FleshHit } from '../../kraken/flesh';
import { clamp01, toward, wrap } from '../fights';
import { Chain, type P3 } from '../chain';
import { ballMesh, linkMesh, postMesh, shackleMesh } from '../iron.meshes';
import { HIDDEN, Signs } from '../signs';
import { Cut } from '../stone';
import { plunge, spray, Waves } from '../water';
import wonderFights from '../wonder-fights.rules';
import lines from './colossus.lines';
import { eyeMesh, foreMesh, lidMesh, pupilMesh, rubbleMesh, soleMesh, sparkMesh, upperMesh } from './colossus.meshes';
import colossus, { COLOSSUS, offEndOn, OWNER, type Colossus, type ColossusNow, type ColossusTold } from './colossus.rules';
import { CHAINS, PLACE, type ChainId } from './place';
import { elbowFor, fistOver, limb, type V3 } from './pose';

/** Its moving parts are drawn while the eye's place is within this many columns of it. */
const NEAR = 150;
/** How high a foot lifts (world units). */
const LIFT = 2.7;
/** Seconds its empty bar stands once it is free. */
const LAST = 1.2;

const [X0, Z0] = slotBox(slotOf('colossus')!);
/** Cells of its head and of a leg (the recipe's middle 32, its feet ten either side, z 23). */
const HEAD = [[32, 51, 23], [32, 53, 23], [32, 54, 20], [32, 54, 25], [32, 56, 25], [32, 59, 20], [32, 60, 23], [31, 54, 20], [30, 55, 20], [32, 55, 19], [29, 61, 20], [32, 61, 20], [35, 61, 20], [29, 61, 23], [35, 61, 23], [29, 61, 25], [32, 61, 25], [35, 61, 25], [32, 58, 23]] as const;
const LEG = [6, 7, 8, 9, 12, 18, 19, 24, 29] as const;
const cells = (list: readonly (readonly [number, number, number])[]): CellKey[] => list.map(([x, y, z]) => key(X0 + x, y, Z0 + z));

interface Eye {
  ball: InstanceHandle;
  free: InstanceHandle;
  pupil: InstanceHandle;
  lid: InstanceHandle;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  fx: Fx;
  signs: Signs;
  waves: Waves | null;
  head: Cut;
  legs: Record<'west' | 'east', Cut>;
  cannons: Cut | null;
  arm: { upper: InstanceHandle; fore: InstanceHandle } | null;
  ball: InstanceHandle | null;
  bands: Record<ChainId, InstanceHandle> | null;
  posts: Record<'west' | 'east', InstanceHandle> | null;
  chains: Record<ChainId, Chain>;
  eyes: Eye[];
  /** Its fist, eased; the ball drawn; how taut its chain. */
  fist: V3;
  elbow: V3;
  laid: boolean;
  yaw: number;
  nod: number;
  lids: number;
  lift: Record<'west' | 'east', number>;
  shake: number;
  shown: boolean;
  seen: WeakSet<ColossusTold>;
  ballSaid: boolean;
  phase: string;
  boss: number;
  blink: number;
  api: Colossus | null;
  untodo: (() => void) | null;
  unbar: (() => void) | null;
  m: number[];
  m2: number[];
  m3: number[];
}

const broken = (k: Readonly<ColossusNow>, c: ChainId): boolean => k.chains[c] >= 1;
const fighting = (k: Readonly<ColossusNow>): boolean => k.phase !== 'asleep' && k.phase !== 'won' && k.phase !== 'free';

/** The bar: its three chains, each a part. */
export function barOfColossus(api: Colossus | null, name: string): BarFoe | null {
  const k = api?.now;
  if (!api || !k || !(fighting(k) || (k.phase === 'free' && k.pt < LAST))) return null;
  return {
    id: 'colossus', prefix: `${OWNER}-`, name, x: PLACE.middle.x, z: PLACE.middle.z,
    parts: CHAINS.map((c) => ({ id: c, left: Math.max(0, 1 - k.chains[c]) * api.of, of: api.of, gone: broken(k, c) })), last: null, act: null,
  };
}

/** Turns about (px, py, pz) by `yaw`, then nods by `nod` (its front, −Z, down). */
function about(px: number, py: number, pz: number, yaw: number, nod: number, m: number[], t: number[]): number[] {
  fly(px, py, pz, yaw, nod, 0, 1, t);
  for (let i = 0; i < 12; i++) m[i] = t[i]!;
  m[12] = px - (t[0]! * px + t[4]! * py + t[8]! * pz);
  m[13] = py - (t[1]! * px + t[5]! * py + t[9]! * pz);
  m[14] = pz - (t[2]! * px + t[6]! * py + t[10]! * pz);
  m[15] = 1;
  return m;
}

function parts(st: State): void {
  if (st.arm) return;
  const s = st.stage;
  st.arm = { upper: s.spawnMesh(upperMesh(), HIDDEN), fore: s.spawnMesh(foreMesh(), HIDDEN) };
  st.ball = s.spawnMesh(ballMesh(), HIDDEN);
  const band = (): InstanceHandle => s.spawnMesh(shackleMesh(PLACE.ankle.half, 1.3), HIDDEN);
  st.bands = { west: band(), east: band(), wrist: s.spawnMesh(shackleMesh(2, 1.2), HIDDEN) };
  st.posts = { west: s.spawnMesh(postMesh(), HIDDEN), east: s.spawnMesh(postMesh(), HIDDEN) };
  for (let i = 0; i < 2; i++) st.eyes.push({ ball: s.spawnMesh(eyeMesh(false), HIDDEN), free: s.spawnMesh(eyeMesh(true), HIDDEN), pupil: s.spawnMesh(pupilMesh(), HIDDEN), lid: s.spawnMesh(lidMesh(), HIDDEN) });
}
const loose = (st: State): InstanceHandle[] => [
  ...(st.arm ? [st.arm.upper, st.arm.fore] : []), ...(st.ball ? [st.ball] : []), ...(st.bands ? Object.values(st.bands) : []), ...(st.posts ? Object.values(st.posts) : []),
  ...st.eyes.flatMap((e) => [e.ball, e.free, e.pupil, e.lid]),
];
function bake(st: State): void {
  st.head.release();
  st.legs.west.release();
  st.legs.east.release();
  st.cannons?.release();
}
function hideAll(st: State): void {
  if (!st.shown) return;
  st.shown = false;
  bake(st);
  for (const h of loose(st)) h.setMatrix(HIDDEN);
  for (const c of CHAINS) st.chains[c].hide();
  st.signs.begin();
  st.signs.end();
  st.waves?.draw([]);
  st.laid = false;
}

/** Where its fist is wanted, by what it does. */
function fistFor(st: State, k: Readonly<ColossusNow>, t: number, out: V3): V3 {
  const S = PLACE.shoulder;
  if (k.phase === 'free' && k.pt < 4.6) {
    // Its arm thrown up to the sky.
    const up = easeInOut(clamp01((k.pt - 0.5) / 1.6)) * (1 - easeInOut(clamp01((k.pt - 3.4) / 1.2)));
    out[0] = S.x - 2.5 - 2.5 * up;
    out[1] = S.y - 26 + 50 * up + 0.4 * Math.sin(t * 9) * up;
    out[2] = S.z - 4 - 7 * Math.sin(up * Math.PI) - 2 * up;
    return out;
  }
  if (broken(k, 'wrist')) {
    // Its fist, free: at its side at rest, held before it in the fight, up as it stamps.
    const on = fighting(k) ? 1 : 0, up = k.phase === 'stamp-sign' ? easeOut(clamp01(k.pt / k.signs)) : 0;
    out[0] = S.x - 2.5 - 1.5 * on;
    out[1] = S.y - 27 + 9 * on + 7 * up + 0.35 * Math.sin(t * 1.1);
    out[2] = S.z - 2.5 - 9 * on - 2 * up;
    return out;
  }
  return fistOver(k.ball.x, k.ball.y, k.ball.z, k.phase === 'lies' || k.phase === 'asleep' ? 0.9 : 0.985, out);
}

const want: V3 = [0, 0, 0];
const from: V3 = [0, 0, 0];

function drawArm(st: State, k: Readonly<ColossusNow>, t: number, dt: number): void {
  fistFor(st, k, t, want);
  const quick = k.phase === 'sweep' || k.phase === 'slam' ? 14 : k.phase === 'lies' ? 2.4 : 5;
  if (!st.laid) for (let i = 0; i < 3; i++) st.fist[i] = want[i]!;
  st.laid = true;
  for (let i = 0; i < 3; i++) st.fist[i] = toward(st.fist[i]!, want[i]!, quick, dt);
  const S = PLACE.shoulder;
  from[0] = S.x + shakeX(st, t);
  from[1] = S.y;
  from[2] = S.z;
  elbowFor(st.fist, st.elbow);
  st.arm!.upper.setMatrix(limb(from, st.elbow, st.m));
  st.arm!.fore.setMatrix(limb(st.elbow, st.fist, st.m));
  // The band at its wrist, just over the fist.
  const long = PLACE.arm.fore, u = 1 - 3.4 / long;
  st.m[12] = st.elbow[0] + (st.fist[0] - st.elbow[0]) * u;
  st.m[13] = st.elbow[1] + (st.fist[1] - st.elbow[1]) * u;
  st.m[14] = st.elbow[2] + (st.fist[2] - st.elbow[2]) * u;
  st.bands!.wrist.setMatrix(st.m);
}
/** The whole of what moves shudders as it stamps or is hurt. */
const shakeX = (st: State, t: number): number => (st.shake > 0 ? 0.22 * st.shake * Math.sin(t * 61) : 0);

const since = (k: Readonly<ColossusNow>, c: ChainId): number => Math.max(0, 1 - (k.t - k.hitAt[c]) / 0.6);

function drawChains(st: State, k: Readonly<ColossusNow>, t: number): void {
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
    st.chains.wrist.hang(fist, [b.x + (dx / d) * e, y + (dy / d) * e, b.z + (dz / d) * e], t, since(k, 'wrist'));
  } else st.chains.wrist.hang(fist, [fist[0] + 0.5 * Math.sin(t * 0.9), fist[1] - PLACE.ball.chain, fist[2] + 0.4 * Math.sin(t * 0.7)], t, 0, 3);
  for (const side of ['west', 'east'] as const) {
    const f = PLACE.feet[side], p = PLACE.posts[side], up = st.lift[side], in1 = side === 'west' ? 1 : -1;
    st.bands![side].setMatrix(place(f.x, PLACE.ankle.y + up, f.z, 0, 1, 1, 1, st.m));
    st.posts![side].setMatrix(place(p.x, SEA_Y, p.z, side === 'west' ? 0.3 : -0.3, 1, 1, 1, st.m));
    const lug: P3 = [f.x + in1 * 0.4, PLACE.ankle.y + up - 0.3, f.z + PLACE.ankle.half + 0.95], ring: P3 = [p.x, SEA_Y + 1.3, p.z - 0.55];
    const c = st.chains[side];
    if (!broken(k, side)) c.hang(lug, ring, t, since(k, side));
    else c.hang(lug, [lug[0] + in1 * 0.3, lug[1] - c.long, lug[2] + 0.6 + 0.3 * Math.sin(t * 0.8)], t, 0, 3);
  }
}

function drawGiant(st: State, k: Readonly<ColossusNow>, her: { x: number; z: number } | null, t: number, dt: number): void {
  const H = PLACE.head, awake = fighting(k);
  // A foot.
  for (const side of ['west', 'east'] as const) {
    let up = 0;
    if (k.phase === 'stamp-sign' && k.foot === side) up = LIFT * easeOut(clamp01(k.pt / (k.signs * 0.7))) * (1 - clamp01((k.pt - k.signs + 0.13) / 0.13) ** 2);
    st.lift[side] = up;
    if (up > 0.01 || awake) {
      // (A hair narrower, so its faces never lie in the robe's as it slides up into it.)
      const f = PLACE.feet[side], s = up > 0.01 ? 0.985 : 1;
      place(f.x * (1 - s) + (up > 0.3 ? 0.03 * Math.sin(t * 40) : 0), up, f.z * (1 - s), 0, s, 1, s, st.m);
      st.legs[side].pose(st.shape, st.m);
    } else st.legs[side].release();
  }
  // Its head: after her; bowed to her as it is freed; sunk on its breast asleep.
  let yaw = 0, nod = 0;
  if (her && (awake || k.phase === 'free' || k.phase === 'won')) {
    const dx = her.x - H.x, dz = her.z - H.z, d = Math.hypot(dx, dz) || 1;
    if (awake || d < 60) {
      yaw = Math.max(-0.62, Math.min(0.62, wrap(Math.atan2(dx, dz) - Math.PI)));
      if (dz > -2) yaw *= 0.6;
      nod = -Math.min(0.2, 9 / Math.max(20, d));
    }
  }
  if (k.phase === 'asleep') nod = -0.26;
  if (k.phase === 'wake') nod = k.pt < 1.1 ? -0.26 : k.pt < 2.2 ? 0.1 : nod;
  if (k.phase === 'reel') {
    nod = 0.16 * Math.exp(-k.pt * 0.7);
    yaw += 0.3 * Math.sin(k.pt * 5) * Math.exp(-k.pt * 1.3);
  }
  if (k.phase === 'free') nod = k.pt < 3.6 ? 0.2 * clamp01(k.pt) : -0.26;
  st.yaw = toward(st.yaw, yaw, k.phase === 'reel' ? 9 : 2.4, dt);
  st.nod = toward(st.nod, nod, 3, dt);
  about(H.x + shakeX(st, t), 51 * CELL_H, H.z, st.yaw, st.nod, st.m, st.m2);
  const head = st.m.slice();
  const cut = st.head.pose(st.shape, st.m);
  // Its eyes, in the hollows under its brow.
  st.blink -= dt;
  if (st.blink < 0) st.blink = 3 + 2.5 * Math.abs(Math.sin(t * 7.3));
  let lids = k.phase === 'asleep' ? 0 : k.phase === 'wake' ? easeInOut(clamp01((k.pt - 0.5) / 0.9)) : k.phase === 'sweep-sign' || k.phase === 'slam-sign' || k.phase === 'stamp-sign' ? 0.68 : k.phase === 'reel' ? 0.3 : k.phase === 'free' ? (k.pt > 3.8 && k.pt < 5.6 ? 0.1 : 1) : k.phase === 'won' ? 0.8 : 0.9;
  if (st.blink < 0.16) lids = 0;
  st.lids = toward(st.lids, lids, 12, dt);
  const calm = k.phase === 'free' || k.phase === 'won';
  const look = her ? Math.max(-0.62, Math.min(0.62, -wrap(Math.atan2(her.x - H.x, her.z - H.z) - Math.PI - st.yaw) * 0.9)) : 0;
  for (let i = 0; i < 2; i++) {
    const e = st.eyes[i]!, x = X0 + (i === 0 ? 31 : 34), y = 56.5 * CELL_H, z = Z0 + 20.62;
    const at = (h: InstanceHandle, on: boolean, dx: number, dy: number, dz: number, sy = 1): void => {
      if (!on || !cut) return void h.setMatrix(HIDDEN);
      mulInto(st.m2, head, place(x + dx, y + dy, z + dz, 0, 1, sy, 1, st.m3));
      h.setMatrix(st.m2);
    };
    at(e.ball, !calm && st.lids > 0.05, 0, 0, 0);
    at(e.free, calm && st.lids > 0.05, 0, 0, 0);
    at(e.pupil, st.lids > 0.05, look, 0, -0.05);
    at(e.lid, st.lids < 0.98, 0, 0.4, -0.02, Math.max(0.02, 1 - st.lids));
  }
}

/** What is drawn on the water: its blow's sign, and the way to turn to a wave. */
function drawSigns(st: State, k: Readonly<ColossusNow>, her: { x: number; z: number; heading: number } | null, t: number): void {
  const g = st.signs, S = PLACE.shoulder, M = PLACE.middle;
  g.begin();
  if ((k.phase === 'sweep-sign' || k.phase === 'sweep') && k.lane) {
    const l = k.lane, runs = (Math.abs(l.to - l.from) * l.r) / COLOSSUS.pace;
    g.lane(S.x, S.z, l.r, l.from, l.to, COLOSSUS.wide, k.phase === 'sweep' ? 1 : clamp01(k.pt / k.signs), k.phase === 'sweep' ? clamp01(k.pt / runs) : 0);
  }
  if ((k.phase === 'slam-sign' || k.phase === 'slam') && k.slam) {
    const e = k.phase === 'slam' ? 1 : clamp01(k.pt / k.signs);
    g.round(k.slam.x, k.slam.z, COLOSSUS.round, e, 1.5 + 0.7 * e);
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

/** The helm's caption (the top line), else the sea's said line. */
function caption(st: State, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'colossus', text, x: 0, y: 0, z: 0, life: 4 }, st.stage);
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
        dust(st, PLACE.shoulder.x, 24, PLACE.shoulder.z - 4, 8, 3);
        st.shake = 0.6;
        break;
      case 'sign':
        if (tl.first && tl.attack) caption(st, lines.line(`colossus.${tl.attack}`));
        if (tl.attack === 'stamp') soundAt(stage, 'crumble', PLACE.feet[k.foot], { rate: 0.8, gain: 0.8 });
        else soundAt(stage, 'creak', { ...k.ball }, { rate: 0.55, gain: 1.4 });
        break;
      case 'swept':
        plunge(st.fx, stage, tl.x, tl.z, 0.8);
        soundAt(stage, 'splash-big', tl);
        break;
      case 'slammed':
        plunge(st.fx, stage, tl.x, tl.z, 1.25);
        soundAt(stage, 'splash-big', tl, { gain: 1.3, rate: 0.85 });
        soundAt(stage, 'thunder-far', tl, { rate: 1.3 });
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
        break;
      case 'rode':
        spray(st.fx, tl.x, tl.z, 14, 4.5, 1.6);
        soundAt(stage, 'splash', tl);
        break;
      case 'hit': {
        const at = tl.chain === 'wrist' ? { x: k.ball.x, y: SEA_Y + 2.2, z: k.ball.z } : { x: tl.x, y: SEA_Y + 1.8, z: tl.z };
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
        dust(st, PLACE.shoulder.x, 30, PLACE.shoulder.z - 3, 8, 3);
        break;
      default:
        break;
    }
  }
  if (k.phase !== st.phase) {
    if (k.phase === 'lies' && !st.ballSaid) {
      st.ballSaid = true;
      caption(st, lines.line('colossus.ball'));
    }
    if (k.phase === 'sweep') soundAt(stage, 'splash-big', k.ball, { rate: 1.2 });
    st.phase = k.phase;
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.colossus',
  order: 46,
  create: (ctx) => {
    const stage = ctx.stage, leg = (side: 'west' | 'east'): Cut => new Cut(stage, cells(LEG.map((y) => [side === 'west' ? 22 : 42, y, 23] as const)), () => soleMesh(PLACE.feet[side]));
    const span = Math.hypot(PLACE.posts.west.x - PLACE.feet.west.x, PLACE.ankle.y - 1.7, PLACE.posts.west.z - PLACE.feet.west.z - 4);
    const st: State = {
      stage, shape: null, fx: new Fx(stage), signs: new Signs(stage), waves: null,
      head: new Cut(stage, cells(HEAD)), legs: { west: leg('west'), east: leg('east') }, cannons: null,
      arm: null, ball: null, bands: null, posts: null,
      chains: { west: new Chain(stage, span * 1.12), east: new Chain(stage, span * 1.12), wrist: new Chain(stage, PLACE.ball.chain) },
      eyes: [], fist: [0, 0, 0], elbow: [0, 0, 0], laid: false, yaw: 0, nod: 0, lids: 0, lift: { west: 0, east: 0 }, shake: 0,
      shown: false, seen: new WeakSet(), ballSaid: false, phase: '', boss: -1, blink: 3, api: null, untodo: null, unbar: null,
      m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0),
    };
    st.unbar = addFoeBar(stage, () => barOfColossus(st.api, lines.line('colossus.name')));
    return st;
  },
  sync(st, next) {
    // (The town changed: what was cut from it is let go, and cut again from what it is now.)
    st.shape = next.shape;
    bake(st);
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const api = empire ? contentOf(empire, colossus) : null;
    st.api = api;
    st.fx.step(dt);
    if (!empire || !api) return hideAll(st);
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.colossus !== api) lc.colossus = api;
    const k = api.now, sea = seaOf(st.stage), her = sea?.voyage.boat ?? null;
    st.untodo ??= addTodos(st.stage, () => {
      const q = st.api?.now;
      return q && fighting(q) ? [{ id: 'colossus', text: lines.line('colossus.mission'), picture: 'cannon', at: { x: PLACE.middle.x, z: PLACE.middle.z }, hint: lines.line(q.chains.wrist < 1 ? 'colossus.hint-ball' : 'colossus.hint-under') }] : [];
    });
    sayTold(st, api);
    if (fighting(k)) {
      const done = CHAINS.reduce((a, c) => a + k.chains[c], 0) / 3;
      if (st.boss !== done) bossAt(st.stage, 'colossus', { nearly: done });
      st.boss = done;
    } else if (st.boss >= 0) {
      bossAt(st.stage, 'colossus', null, api.won);
      st.boss = -1;
    }
    const near = her && Math.hypot(her.x - PLACE.middle.x, her.z - PLACE.middle.z) < NEAR && api.there;
    if (!near || !st.shape) {
      claimFlesh(st.stage, null, null, 'colossus');
      return hideAll(st);
    }
    const t = signals.time.seconds, helm = sea?.voyage.helm ? her : null;
    parts(st);
    st.shown = true;
    st.shake = Math.max(0, st.shake - dt * 1.6);
    st.cannons ??= new Cut(st.stage, (wonderOf('colossus')?.blocks ?? []).filter(([, b]) => b.kind === 'cannon').map(([c]) => key(X0 + keyX(c as CellKey), keyY(c as CellKey), Z0 + keyZ(c as CellKey))));
    st.cannons.pose(st.shape, HIDDEN);
    drawArm(st, k, t, dt);
    drawGiant(st, k, helm ? her : null, t, dt);
    drawChains(st, k, t);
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
    bake(st);
    for (const h of loose(st)) h.release();
    for (const c of CHAINS) st.chains[c].release();
    st.signs.release();
    st.waves?.release();
    st.fx.release();
    if (st.boss >= 0) bossAt(st.stage, 'colossus', null);
    st.unbar?.();
    st.untodo?.();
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
    for (const u of [0.3, 0.6]) out.push({ x: p.x + (f.x - p.x) * u, y: SEA_Y + 1.5 + (PLACE.ankle.y - 1.5) * u * 0.9, z: p.z + (f.z + 3 - p.z) * u, r: 0.9, at: p });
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
