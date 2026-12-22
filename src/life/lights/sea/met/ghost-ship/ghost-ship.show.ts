// The ghost ship as it is seen (Sea 36), from ./ghost-ship.rules.ts: a torn sloop bled of its colour, seen through like a
// breath on glass; stared at it thins away; before it fires its lantern flares and it stands there whole, until its ball is
// down. Fog rolls about its waterline. Beaten, it goes down whole, its lantern last.
import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage, type SpawnSpec } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01 } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { splash } from '../../life/splash';
import { bankMesh, ghostMesh, gleamMesh, haloMesh, lanternMesh, rockMesh } from '../kit/beasts.meshes';
import { Rounds } from '../kit/body';
import { Cast, Fresh } from '../kit/cast';
import { Signs } from '../kit/signs';
import lines from './ghost-ship.lines';
import ghost, { GHOST, type GhostTold } from './ghost-ship.rules';

const SIZE = 1.35;
/** The fog it comes in: rings of standing banks about her (how far, how many, how broad and high, how fast they drift round),
 *  the farthest first and in each ring the outer ones before the inner: a wash hides what is drawn after it behind it. */
const BANKS = [[38, 10, 27, 11, 0.006], [27, 10, 19, 5.8, -0.009], [18.5, 8, 15, 2.9, 0.012]] as const;
const MIST_PUFFS: readonly SpawnSpec[] = [0, 1, 2, 3].map((look) => ({ actor: 'puff', variant: 'mist', params: { look } }) as SpawnSpec);
interface State {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  signs: Signs;
  rounds: Rounds;
  fresh: Fresh<GhostTold>;
  n: number;
  /** How much of it is seen (0 to 1), and whether it is whole. */
  seen: number;
  lamp: number;
  fog: number;
  /** How thick its fog stands, and about where. */
  thick: number;
  fx0: number;
  fz0: number;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}
const grid = (): Mat4 => new Array<number>(16).fill(0);
/** A roll of fog at a point. */
function fog(st: State, x: number, z: number, n: number, wide: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + x + st.fog * 3, r = wide * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.7 + z)));
    fxOf(st.stage).play(MIST_PUFFS[i % 4]!, 2.6, (t, m) => {
      const s = size * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)) ** 0.6 * (0.75 + 0.25 * Math.sin(i));
      place(x + Math.sin(a) * (r + t * 0.8), SEA_Y + 0.15 + 0.35 * t, z + Math.cos(a) * (r + t * 0.8), a, Math.max(0.001, s), Math.max(0.001, s * 0.55), Math.max(0.001, s), m);
    }, { delay: i * 0.05, glow: (t) => 0.55 * Math.sin(Math.PI * t) });
  }
}
export default defineSystem<State>({
  id: 'lights.sea.ghost-ship',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), signs: new Signs(ctx.stage, { strokes: 50, washes: 0, discs: 1 }), rounds: new Rounds(ctx.stage, 'ghost-ship'), fresh: new Fresh(), n: 0, seen: 0, lamp: 0, fog: 0, thick: 0, fx0: 0, fz0: 0, m: grid(), m2: grid(), m3: grid() }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, ghost) : null, k = api?.now, her = seaOf(st.stage)?.voyage?.boat ?? null;
    st.cast.begin();
    st.signs.begin();
    st.rounds.begin();
    for (const q of st.fresh.of(api?.told ?? [])) {
      if (q.what === 'up') {
        sayAtSea({ ui: 'ghost-ship-up', text: lines.line('ghost-ship.up'), x: q.x, y: SEA_Y + 3, z: q.z, life: 5.5 }, st.stage);
        soundAt(st.stage, 'bell', q, { gain: 0.6, rate: 0.6 });
      }
      if (q.what === 'fade' || q.what === 'back') {
        fog(st, q.x, q.z, 8, 1.8, 1.3);
        soundAt(st.stage, 'sail', q, { gain: 0.6, rate: 0.7 });
      }
      if (q.what === 'flare') soundAt(st.stage, 'bell', q, { gain: 0.5, rate: 0.8 });
      if (q.what === 'shot') soundAt(st.stage, 'cannon', q, { gain: 0.8, rate: 0.85 });
      if (q.what === 'fall' || q.what === 'struck') {
        splash(st.fx, st.stage, q.x, q.z, 1.2);
        soundAt(st.stage, q.what === 'struck' ? 'hit-wood' : 'splash-big', q, { gain: 0.8 });
      }
      if (q.what === 'dead') {
        fog(st, q.x, q.z, 10, 2.2, 1.6);
        soundAt(st.stage, 'sinking', q, { gain: 0.8, rate: 0.9 });
      }
    }
    if (k) {
      if (st.n !== k.n) Object.assign(st, { n: k.n, seen: 0, lamp: 0, fog: 0, fx0: her?.x ?? k.x, fz0: her?.z ?? k.z });
      const t = signals.time.seconds, dead = k.phase === 'dead', sink = dead ? clamp01(k.pt / GHOST.dies) : 0;
      const whole = k.phase === 'flare' || (k.phase === 'stand' && k.pt < GHOST.stands - 0.5) || (dead && k.pt < GHOST.dies * 0.75);
      const want = k.phase === 'gone' || k.phase === 'leave' ? 0 : whole || dead ? 1 : k.phase === 'come' ? 0.6 * clamp01(k.pt / GHOST.comes) : 0.62 * (1 - 0.75 * clamp01(k.stared / GHOST.stare));
      st.seen += (want - st.seen) * (1 - Math.exp(-dt * (whole ? 9 : 4)));
      st.lamp += ((k.phase === 'flare' ? 1 : whole ? 0.45 : k.phase === 'gone' || k.phase === 'leave' ? 0 : 0.25) - st.lamp) * (1 - Math.exp(-dt * 5));
      const m = fly(k.x, SEA_Y + 0.06 * Math.sin(t * 1.2) - 5.2 * sink * sink, k.z, k.yaw, 0.03 * Math.sin(t * 0.9) - 0.3 * sink, 0.07 * Math.sin(t * 0.8), SIZE, st.m);
      // Whole, it is there; else a wash. (It is made whole only once the wash is full, and unmade under it.)
      if (whole && st.seen > 0.93) st.cast.put('whole', () => ghostMesh(false), m, 1, 0, 0, 2);
      else if (st.seen > 0.01) st.cast.put('mist', () => ghostMesh(true), m, st.seen);
      const lamp = mulInto(st.m2, m, fly(0, 0.72, -1.5, 0, 0, 0, 1, st.m3));
      if (st.lamp > 0.03) {
        st.cast.put('lamp', lanternMesh, lamp, 1, 0, 0, 2);
        st.cast.put('gleam', gleamMesh, mulInto(st.m2, m, fly(0, 0.99, -1.8, 0, 0, 0, 0.2 + 0.4 * st.lamp, st.m3)), 0.45 * st.lamp);
      }
      st.cast.put('halo', haloMesh, place(k.x, SEA_Y + 0.03, k.z, 0, 3.6, 1, 3.6, st.m3), 0.16 * st.lamp + 0.05 * st.seen);
      st.fog -= dt;
      if (st.fog <= 0 && st.seen > 0.2 && !dead) {
        st.fog = 0.55;
        fog(st, k.x, k.z, 3, 2, 0.95);
      }
      for (const q of k.balls) {
        st.signs.round(q.x, q.z, q.r, clamp01(q.t / q.T), t);
        if (q.t < q.hold) continue;
        const u = (q.t - q.hold) / (q.T - q.hold);
        st.cast.put('ball', rockMesh, fly(q.x0 + (q.x - q.x0) * u, SEA_Y + 0.8 * (1 - u) + 3 * 4 * u * (1 - u), q.z0 + (q.z - q.z0) * u, t * 3, t * 4, 0, 0.42, st.m3), 1);
      }
      if (k.phase === 'sail' || k.phase === 'flare' || k.phase === 'stand') st.rounds.add(k.x, SEA_Y + 1, k.z, 1.7);
    }
    // Its fog: it gathers as the ship comes and lifts after it, about her wherever she sails.
    st.thick += ((k && k.phase !== 'dead' && k.phase !== 'leave' ? 1 : 0) - st.thick) * (1 - Math.exp(-dt * 0.9));
    if (st.thick > 0.01) {
      if (her) [st.fx0, st.fz0] = [st.fx0 + (her.x - st.fx0) * (1 - Math.exp(-dt * 0.8)), st.fz0 + (her.z - st.fz0) * (1 - Math.exp(-dt * 0.8))];
      const t = signals.time.seconds;
      BANKS.forEach(([r, n, wide, high, drift], ring) => {
        for (let j = 0; j < n; j++) {
          const i = j < n / 2 ? j * 2 : (j - n / 2) * 2 + 1;
          const a = (i / n) * Math.PI * 2 + ring * 0.9 + t * drift, out = r * (i & 1 ? 0.95 : 1.05), s = Math.sin(i * 1.9 + t * 0.12);
          const m = place(st.fx0 + Math.sin(a) * out, SEA_Y, st.fz0 + Math.cos(a) * out, a + Math.PI, wide * (1 + 0.06 * s), high * (1 + 0.1 * s) * (0.5 + 0.5 * st.thick), wide, st.m);
          // (c -2: seen past the reach of her lamp, where a wash is lost to the dark: surface.ts, pattern 28.)
          const look = (i & 1) as 0 | 1;
          st.cast.put(`bank${look}`, () => bankMesh(look), m, 0.55 * st.thick, 0, -2);
        }
      });
    }
    st.cast.end();
    st.signs.end();
    st.rounds.end();
  },
  dispose(st) {
    st.cast.release();
    st.signs.release();
    st.rounds.release();
    st.fx.release();
  },
});
