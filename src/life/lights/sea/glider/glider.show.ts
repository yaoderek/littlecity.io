// The glider as it is seen and heard (Fighting 41), drawn from its pilot (./pilot.ts) and what the helm tells of its bombs
// (./told.ts). Owner: Fighting.
//
//   the wings    her flyer under them, a scarf streaming, the bombs left hung beneath
//   warm air     thin pale threads climbing where it rises (./lift.ts)
//   the ring     on the water or the ground, where a bomb would come down
//   a bomb       the mortar's small nuke, or its burst of water (../mortar/mortar.show.ts); blocks break as from its shell
//
// All of it is made a few a frame while she steers a ship that can launch it, so nothing is made as it leaves or as a bomb bursts.

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { blastsFrom } from '@/life/lights/fighting/blast/blast.show';
import { hitAt, splashAt, thudAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { loopAt, soonAt, soundAt } from '@/life/lights/sound/hooks';
import { fireLobeMesh, fireballMesh, shockRingMesh, smokeMesh, sprayMesh } from '@/life/mischief/meshes';
import { fly, place } from '@/life/motion/pose';
import { phoneSized } from '@/life/quality';
import { blowAt } from '../../lighthouses/fall/falls';
import { Fx } from '../acts/gun.show';
import { noseOf } from '../missile/flight';
import { MORTAR } from '../mortar/mortar.rules';
import { smallNuke } from '../mortar/mortar.show';
import { bombMesh, herGliderMesh, markMesh, scarfMesh, streakMesh } from './art';
import { GLIDE } from './glide';
import gliderRules, { GLIDER } from './glider.rules';
import { dropsOn, gliderOn, type Aloft } from './pilot';
import { takeBombed, type Bombed } from './told';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Its size; the scarf's links; threads of warm air at most, how tall, how quick; how far off they are drawn. */
const WING = 0.78, LINKS = 6;
const AIR = { most: 132, tall: 5.6, per: 12, far: 62, high: 16 } as const;
const RING = 2.1;

type Part = 'wing' | 'scarf' | 'hung' | 'bomb' | 'air' | 'ring' | 'ball';
interface State {
  stage: LifeStage;
  fx: Fx;
  made: Record<Part, InstanceHandle[]>;
  todo: [Part, () => MeshData][] | null;
  of: Aloft | null;
  phase: Aloft['phase'] | null;
  shotAt: number;
  hung: number;
  /** The scarf's links' ends, following one another. */
  tail: [number, number, number][];
  blasts: { x: number; y: number; z: number; power: number; till: number }[];
  clock: number;
  m: number[];
}
const landed = new WeakMap<LifeStage, readonly { x: number; y: number; z: number; power: number }[]>();
blastsFrom((stage) => landed.get(stage) ?? [], null);

const few = (n: number): number => (phoneSized() ? Math.ceil(n * 0.6) : n);
function parts(): [Part, () => MeshData][] {
  const row = (part: Part, n: number, mesh: (i: number) => MeshData): [Part, () => MeshData][] => Array.from({ length: n }, (_, i) => [part, () => mesh(i)]);
  return [...row('wing', 1, herGliderMesh), ...row('scarf', LINKS, scarfMesh), ...row('hung', GLIDER.bombs, bombMesh), ...row('bomb', GLIDER.bombs * 2, bombMesh), ...row('ring', 1, markMesh), ...row('ball', 8, cannonBallMesh), ...row('air', few(AIR.most), (i) => streakMesh((i % 3) as 0 | 1 | 2))];
}
function make(st: State, most: number): void {
  for (let i = 0; i < most && st.todo?.length; i++) {
    const [part, mesh] = st.todo.shift()!;
    st.made[part].push(st.stage.spawnMesh(mesh(), HIDDEN));
  }
}
/** A bomb's burst, ready: one drawing a frame would be seen at the first. */
function warmBurst(fx: Fx): void {
  fx.warm('m-ball', fireballMesh);
  fx.warm('m-ring', shockRingMesh);
  fx.warm('m-spray', sprayMesh);
  for (const i of [0, 1, 2]) {
    fx.warm(`m-fire${i}${i + 1}`, () => fireLobeMesh(i, i + 1));
    fx.warm(`m-stem${i}`, () => fireLobeMesh(i, 0));
    fx.warm(`m-smoke${i}${i}`, () => smokeMesh(false, i, i));
  }
  warmHits(fx);
}
const hideAll = (l: readonly InstanceHandle[], from = 0): void => {
  for (let i = from; i < l.length; i++) l[i]!.setMatrix(HIDDEN);
};

function bursts(st: State, b: Bombed): void {
  const f = b.fall, dry = b.struck !== 'sea' || f.y !== undefined, at = { x: f.x, y: b.y, z: f.z };
  // (On a hull it is fire, though it is the sea that lies there.)
  smallNuke(st, { ...f, ...(dry ? { y: b.y } : {}) }, (empireOf(st.stage) ?? {}) as Partial<Pick<Empire, 'foes'>>);
  soundAt(st.stage, dry ? 'blast' : 'splash-big', at, { gain: 1.2, rate: dry ? 1.08 : 0.9 });
  if (f.stone) blowAt(st.stage, { ...at, dir: b.dir, near: 2, reach: 4, above: true });
  else if (b.struck === 'block' || b.struck === 'land') st.blasts.push({ ...at, power: MORTAR.power, till: st.clock + MORTAR.kept });
}

/** The threads of warm air: each column of it has its own, climbing one after another, bending with what is round them. */
function threads(st: State, o: Aloft | null): void {
  const l = st.made.air;
  let n = 0;
  if (o) {
    const near = o.warm.map((w) => ({ w, d: Math.hypot(w.x - o.g.x, w.z - o.g.z) })).filter((q) => q.d < AIR.far).sort((a, b) => a.d - b.d);
    for (const { w, d } of near) {
      const many = Math.min(l.length - n, Math.round(AIR.per * (w.r / 9) * (0.7 + w.up / 8)));
      if (many <= 0) break;
      const seed = Math.floor(w.x * 31 + w.z * 7), rim = Math.min(1, (AIR.far - d) / 12);
      for (let i = 0; i < many; i++) {
        const long = 3.2 + 1.6 * rand(seed, 'long', i), run = st.clock / long + rand(seed, 'late', i), t = run % 1, turn = Math.floor(run);
        const a = rand(seed, 'a', i, turn) * Math.PI * 2 + t * 0.9, r = w.r * (0.18 + 0.72 * Math.sqrt(rand(seed, 'r', i, turn))) * (1 - 0.25 * t);
        const s = Math.min(1, t * 5, (1 - t) * 4) * rim, tall = AIR.tall * (0.7 + 0.6 * rand(seed, 'tall', i)) * (0.8 + w.up * 0.1);
        const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r, dx = o.g.x - x, dz = o.g.z - z, far = Math.hypot(dx, dz);
        // (A thread is as thin near by as far off, turned to the eye.)
        const wide = s * 6.5 * Math.min(1.2, 0.22 + far / 34), h = l[n++]!;
        h.setMatrix(place(x, SEA_Y + 1 + t * AIR.high * (0.8 + w.up * 0.12), z, Math.atan2(dx, dz), wide, s * tall, wide, st.m));
        // (../../../../render/shaders/surface.ts: -2, a wash in its own colour over the mist, by night too.)
        h.setParams(0.8 * s, 0, -2, 0);
      }
    }
  }
  hideAll(l, n);
}

/** The scarf: links that follow the flyer's neck, waving. */
function scarf(st: State, x: number, y: number, z: number, wind: number, turn: number): void {
  const link = 0.24 * WING;
  let [px, py, pz] = [x, y, z];
  st.made.scarf.forEach((h, i) => {
    const q = (st.tail[i] ??= [px, py - link * (i + 1), pz]);
    q[1] -= 0.006;
    const w = 0.03 * wind * (i + 1) / LINKS;
    const tx = q[0] + Math.cos(turn) * Math.sin(st.clock * 13 - i * 1.1) * w, ty = q[1] + Math.cos(st.clock * 11 - i) * w, tz = q[2] - Math.sin(turn) * Math.sin(st.clock * 13 - i * 1.1) * w;
    const dx = tx - px, dy = ty - py, dz = tz - pz, d = Math.hypot(dx, dy, dz) || 1;
    q[0] = px + (dx / d) * link;
    q[1] = py + (dy / d) * link;
    q[2] = pz + (dz / d) * link;
    // (The link runs back from its front end: its front is the way to the neck.)
    const yaw = Math.atan2(-dx, -dz), pitch = Math.asin(Math.max(-1, Math.min(1, -dy / d)));
    fly(px, py, pz, yaw, pitch, 0.25 * Math.sin(st.clock * 7 - i), 1, st.m);
    const wide = 0.11 * WING;
    for (let c = 0; c < 3; c++) {
      st.m[c]! *= wide;
      st.m[8 + c]! *= link * 1.06;
    }
    h.setMatrix(st.m);
    [px, py, pz] = q;
  });
}

function heard(st: State, o: Aloft): void {
  const g = o.g, at = { x: g.x, y: g.y, z: g.z };
  if (o.phase !== st.phase) {
    if (o.phase === 'flight') {
      soundAt(st.stage, 'sail', null, { gain: 1.5, rate: 1.15 });
      soundAt(st.stage, 'rope', null, { gain: 1.4 });
    } else if (o.phase === 'fall') {
      hitAt(st.fx, st.stage, g.x, g.y, g.z);
      soundAt(st.stage, o.shot ? 'snap' : 'hit-wood', null, { gain: 0.9, rate: 1.2 });
      soundAt(st.stage, 'sail', null, { gain: 1.6, rate: 0.8, wait: 0.15 });
    } else if (o.phase === 'down') {
      if (o.on) {
        soundAt(st.stage, 'hit-wood', at, { gain: 0.5, rate: 0.9 });
        soundAt(st.stage, 'sail', at, { gain: 1.2 });
      } else if (o.met === 'sea') {
        splashAt(st.fx, st.stage, g.x, g.z, 1.1);
        soundAt(st.stage, 'splash', at, { gain: 1.2 });
      } else thudAt(st.fx, g.x, g.y, g.z);
    }
    st.phase = o.phase;
  }
  if (o.bombs < st.hung) soundAt(st.stage, 'rope', null, { gain: 1.3, rate: 1.3 });
  st.hung = o.bombs;
  const v = g.speed / GLIDE.easy, up = o.phase === 'flight' ? 1 : o.phase === 'fall' ? 0.6 : 0.15;
  loopAt(st.stage, 'rush', up * Math.min(0.7, 0.09 + 0.13 * v * v), 0.2, { rate: 0.6 + 0.24 * v });
}

export default defineSystem<State>({
  id: 'lights.sea.glider',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), made: { wing: [], scarf: [], hung: [], bomb: [], air: [], ring: [], ball: [] }, todo: null, of: null, phase: null, shotAt: -9, hung: 0, tail: [], blasts: [], clock: 0, m: [...HIDDEN] }),
  update(st, dt) {
    const o = gliderOn(st.stage), drops = dropsOn(st.stage), e = empireOf(st.stage);
    for (const b of takeBombed(st.stage)) bursts(st, b);
    if (!st.todo && e && (o || contentOf(e, gliderRules)?.here)) {
      st.todo = parts();
      for (const g of ['ship', 'hits', 'wreck', 'dread'] as const) soonAt(st.stage, g);
      warmBurst(st.fx);
    }
    make(st, o ? 40 : 4);
    st.clock += dt;
    st.fx.step(dt);
    if (st.blasts.length && st.blasts[0]!.till < st.clock) st.blasts = st.blasts.filter((b) => b.till >= st.clock);
    landed.set(st.stage, st.blasts);
    st.made.bomb.forEach((h, i) => {
      const d = drops[i];
      if (!d) return h.setMatrix(HIDDEN);
      const { b } = d;
      h.setMatrix(fly(b.x, b.y, b.z, Math.atan2(b.vx, b.vz), Math.atan2(b.vy, Math.hypot(b.vx, b.vz)), d.t * 2, WING * 1.35, st.m));
    });
    if (!o) {
      if (!st.of) return;
      for (const l of [st.made.wing, st.made.scarf, st.made.hung, st.made.air, st.made.ring, st.made.ball]) hideAll(l);
      loopAt(st.stage, 'rush', 0, 0.2);
      st.of = null;
      st.phase = null;
      return;
    }
    if (o !== st.of) {
      st.of = o;
      st.tail = [];
      st.hung = GLIDER.bombs;
    }
    heard(st, o);
    const g = o.g, n = noseOf(g), yaw = (g.heading * Math.PI) / 180 + Math.PI, up = Math.min(1, o.phase === 'launch' ? o.t / 0.35 : 1);
    // (Full of air it breathes a little; in warm air, more.)
    const breath = o.phase === 'flight' ? 0.02 * Math.sin(st.clock * 9) + 0.012 * g.warm * Math.sin(st.clock * 17) : 0;
    const pitch = (g.pitch * Math.PI) / 180 * (o.phase === 'launch' ? smoothUp(o.t) : 1), size = WING * (0.4 + 0.6 * up);
    const body = fly(g.x, g.y, g.z, yaw, pitch + breath * 0.5, g.bank + breath, size, st.m);
    const at = (x: number, y: number, z: number): [number, number, number] => [body[0]! * x + body[4]! * y + body[8]! * z + body[12]!, body[1]! * x + body[5]! * y + body[9]! * z + body[13]!, body[2]! * x + body[6]! * y + body[10]! * z + body[14]!];
    st.made.wing[0]?.setMatrix(body);
    const hangs = [at(0, -0.62, -0.15), at(0.5, -0.12, -0.1), at(-0.5, -0.12, -0.1)], neck = at(0, -0.24, 0.14);
    // (The last to go is the middle one.)
    st.made.hung.forEach((h, i) => {
      const p = hangs[i]!;
      h.setMatrix(i < o.bombs ? fly(p[0], p[1], p[2], yaw, pitch, g.bank, WING * 1.15, st.m) : HIDDEN);
    });
    scarf(st, neck[0], neck[1], neck[2], Math.min(2.4, g.speed / 8), yaw);
    threads(st, o.phase === 'flight' ? o : null);
    const ring = st.made.ring[0], k = o.mark;
    if (k && ring) {
      const s = RING * (1 + 0.03 * Math.sin(st.clock * 6));
      ring.setMatrix(place(k.x, k.y + 0.14, k.z, st.clock * 0.25, s, 1, s, st.m));
    } else ring?.setMatrix(HIDDEN);
    st.made.ball.forEach((h, i) => {
      const s = o.shots[i];
      h.setMatrix(s ? place(s.x, s.y, s.z, 0, 1.1, 1.1, 1.1, st.m) : HIDDEN);
    });
    const fresh = o.shots.at(-1);
    if (fresh && fresh.age < dt * 1.5 && st.clock - st.shotAt > 0.1) {
      st.shotAt = st.clock;
      st.fx.play('glider-gun', () => smokeMesh(true, 0), 1.1, (t, m) => {
        const s = 0.75 * Math.sqrt(t) * (1 - t);
        place(fresh.x, fresh.y + t * 0.5, fresh.z, 0, s, s, s, m);
      });
      soundAt(st.stage, 'cannon', { x: fresh.x, y: fresh.y, z: fresh.z }, { gain: 0.8 });
    }
    // Low over the water it draws a wake of air.
    if (o.phase === 'flight' && g.y < SEA_Y + 1.6 && Math.floor(st.clock * 7) !== Math.floor((st.clock - dt) * 7)) wakeRing(st.stage, g.x - n[0], g.z - n[2], 0.2, 1.1, 0.9);
  },
  dispose(st) {
    loopAt(st.stage, 'rush', 0, 0.05);
    st.fx.release();
    for (const l of Object.values(st.made)) for (const h of l) h.release();
    landed.delete(st.stage);
  },
});
/** Its nose comes up in the last of the launch. */
const smoothUp = (t: number): number => Math.min(1, Math.max(0, (t - 0.3) / 0.3)) ** 2;
