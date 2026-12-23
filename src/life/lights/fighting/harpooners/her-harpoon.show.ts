// Her own harpoon as it is seen (Fighting 27), drawn from its rules (./her-harpoon.rules.ts): the Harpooners' gun stands on
// the bow of the ship she steers, turned to where she points; thrown (F, or a thumb's button) it kicks, the harpoon flies
// with its rope behind it and bites, and the rope hauls the struck ship to her side, straining. Owner: Fighting.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import gunRules from '@/life/lights/sea/acts/gun.rules';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { hullOf } from '@/life/lights/sea/boat.system';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { fly, mulInto } from '@/life/motion/pose';
import { harpoonGunMesh, harpoonMesh } from '@/parts/actors/ships/harpooner';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { gloom } from '@/render/gloom';
import { soundAt } from '../../sound/hooks';
import { addOwnAct } from '../bar/bar';
import { hitAt, splashAt } from '../blast/hit';
import { boxOfFoe } from '../duel/duel.rules';
import { Boarding, deckOfBox, deckOfHers, type Deck, type Timing } from './boarders.draw';
import lines from './harpooners.lines';
import herHarpoon, { HERS, type HersTold } from './her-harpoon.rules';
import { isHarpooner } from './harpooners.rules';
import { wrap } from './pirate.draw';
import { Ropes, type Point } from './ropes.draw';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The gun's size on her deck; the harpoon's length. */
const SIZE = 1.05;
const SHAFT = 1.35;
/** When her men go, seconds from its lying alongside: quick, for they have waited for it. */
const OURS: Timing = { plank: 0.1, first: 0.45, each: 0.16 };

interface State {
  stage: LifeStage;
  fx: Fx;
  ropes: Ropes;
  full: InstanceHandle | null;
  bare: InstanceHandle | null;
  shaft: InstanceHandle | null;
  yaw: number;
  kick: number;
  creak: number;
  /** Where it stuck in the hull it holds, in that hull's frame. */
  stuck: { foe: string; along: number; across: number } | null;
  /** Her men aboard what she hauled in: seconds at it, seconds since it was theirs, and its deck as last seen. */
  over: { b: Boarding; foe: string; t: number; home: number | null; deck: Deck | null } | null;
  seen: WeakSet<HersTold>;
  unact: (() => void) | null;
  m: Mat4;
  m2: Mat4;
}

/** Her bow as drawn: the frame of her hull, and where on its deck the gun's pivot stands. */
function bowOf(st: State): { m: readonly number[]; at: [number, number, number]; yaw: number } | null {
  const v = seaOf(st.stage)?.voyage;
  if (!v) return null;
  const [fx, fz] = directionOf(v.boat.heading), yaw = Math.atan2(fx, fz);
  if (v.craft.ship === null) {
    const h = hullOf(st.stage);
    return h ? { m: h.m, at: [0, 0.78, 0.86], yaw } : null;
  }
  const d = drawnHull(st.stage, v.craft.ship);
  if (!d) return null;
  const t = 0.88, y = d.rig.hull.deck(t);
  return { m: d.m, at: [0, y + 0.44 * SIZE, d.rig.hull.z(t, y)], yaw };
}
const world = (m: readonly number[], x: number, y: number, z: number): Point => ({ x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! });

function told(st: State, list: readonly HersTold[]): void {
  for (const t of list) {
    if (st.seen.has(t)) continue;
    st.seen.add(t);
    const at = { x: t.x, z: t.z };
    switch (t.what) {
      case 'throw':
        st.kick = 1;
        soundAt(st.stage, 'cannon', at, { gain: 0.8, rate: 1.45 });
        soundAt(st.stage, 'rope', at, { gain: 1.2, rate: 1.2 });
        break;
      case 'bite':
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.55, at.z);
        soundAt(st.stage, 'hit-wood', at, { gain: 1.3, rate: 0.8 });
        soundAt(st.stage, 'snap', at, { gain: 1.1, wait: 0.12 });
        break;
      case 'miss':
        splashAt(st.fx, st.stage, at.x, at.z, 0.7);
        soundAt(st.stage, 'splash', at);
        break;
      case 'stuck':
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.3, at.z, { ship: false });
        break;
      case 'crash':
      case 'aground':
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.6, at.z, { kill: true });
        soundAt(st.stage, 'hit-wood', at, { gain: 1.5, rate: 0.6 });
        soundAt(st.stage, 'crumble', at, { gain: 0.5, rate: 1.4 });
        break;
      case 'over':
        st.over?.b.release();
        st.over = { b: new Boarding(st.stage, st.fx, 'hers', OURS, Math.round(at.x + at.z), 5, 3, t.foe && isHarpooner(t.foe) ? 'raiders' : 'hers'), foe: t.foe ?? '', t: 0, home: null, deck: null };
        soundAt(st.stage, 'rope', at, { gain: 1.3 });
        soundAt(st.stage, 'hit-wood', at, { gain: 0.7, wait: 0.2 });
        break;
      case 'aboard':
        if (st.over) st.over.home = 0;
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.7, at.z);
        for (let i = 0; i < 4; i++) st.fx.play(`smoke${i}`, () => powderSmokeMesh(i), 1.4, (u, m) => void fly(at.x + Math.sin(i * 1.9) * (0.5 + u * 0.5), SEA_Y + 0.6 + u * 0.8, at.z + Math.cos(i * 1.9) * (0.5 + u * 0.5), i * 1.7, 0, 0, Math.max(0.01, (0.35 + u * 0.8) * (1 - Math.max(0, u - 0.6) * 2.4)), m), i * 0.08);
        soundAt(st.stage, 'cannon', at, { gain: 0.8 });
        soundAt(st.stage, 'coin', null);
        soundAt(st.stage, 'hit-wood', at, { rate: 0.75 });
        sayAtSea({ ui: 'harpooners-aboard', text: lines.line('harpooners.aboard', { n: t.n ?? 0 }), x: 0, y: 0, z: 0, life: 4 }, st.stage);
        break;
      case 'parted':
        soundAt(st.stage, 'rope', at, { gain: 1.3, rate: 1.6 });
        splashAt(st.fx, st.stage, at.x, at.z, 0.4);
        break;
      case 'loaded':
        soundAt(st.stage, 'ready', null);
        break;
      default:
        break;
    }
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.her-harpoon',
  order: 47,
  create: (ctx) => ({
    stage: ctx.stage, fx: new Fx(ctx.stage), ropes: new Ropes(ctx.stage, 40), full: null, bare: null, shaft: null, yaw: 0, kick: 0, creak: 0, stuck: null, over: null, seen: new WeakSet(), unact: null,
    m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0),
  }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage), h = empire ? contentOf(empire, herHarpoon) : null, show = seaOf(st.stage);
    if (!empire || !h || !show || !h.has) return;
    st.fx.step(dt);
    told(st, h.told);
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.herHarpoon !== h) lc.herHarpoon = h;
    st.unact ??= addOwnAct(st.stage, () => (h.near ? { key: 'F', word: lines.line('harpooners.throw'), run: () => void h.throwNear() } : null));
    const bow = bowOf(st), t = signals.time.seconds;
    st.ropes.begin();
    const hide = (x: InstanceHandle | null): void => void x?.setMatrix(HIDDEN);
    if (!bow || show.voyage.craft.kind === 'dinghy') {
      hide(st.full);
      hide(st.bare);
      hide(st.shaft);
      st.ropes.end();
      return;
    }
    // The gun: turned to its harpoon, else to where she points.
    const [gx, gy, gz] = bow.at, pivot = world(bow.m, gx, gy, gz);
    const foe = h.rope ? (contentOf(empire, gunRules)?.foes() ?? []).find((f) => f.id === h.rope!.foe) : undefined;
    const to = h.bolt ?? foe ?? (show.voyage.helm ? show.aim : null);
    const want = to ? wrap(Math.atan2(to.x - pivot.x, to.z - pivot.z) - bow.yaw) : 0;
    st.yaw = wrap(st.yaw + wrap(want - st.yaw) * Math.min(1, dt * 8));
    st.kick = Math.max(0, st.kick - dt * 2.6);
    const back = 0.18 * st.kick * st.kick, loaded = !h.bolt && !h.rope && h.loading < 0.8;
    const gun = mulInto(st.m2, bow.m, fly(gx - Math.sin(st.yaw) * back, gy, gz - Math.cos(st.yaw) * back, st.yaw, 0.06 + st.kick * 0.25, 0, SIZE, st.m));
    (st.full ??= st.stage.spawnMesh(harpoonGunMesh(true), HIDDEN)).setMatrix(loaded ? gun : HIDDEN);
    (st.bare ??= st.stage.spawnMesh(harpoonGunMesh(false), HIDDEN)).setMatrix(loaded ? HIDDEN : gun);
    const muzzle = world(bow.m, gx + Math.sin(st.yaw) * 0.5 * SIZE, gy + 0.03, gz + Math.cos(st.yaw) * 0.5 * SIZE);
    if (st.kick > 0.97) st.fx.play('smoke1', () => powderSmokeMesh(1), 1.1, (u, mm) => void fly(muzzle.x, muzzle.y + u * 0.6, muzzle.z, 1, 0, 0, Math.max(0.01, (0.25 + u * 0.55) * (1 - u * u)), mm));
    const shaft = (st.shaft ??= st.stage.spawnMesh(harpoonMesh(SHAFT), HIDDEN));
    const lay = (tip: Point, yaw: number, pitch: number, roll: number, sag: number, hum: number): void => {
      const c = Math.cos(pitch), end = { x: tip.x - Math.sin(yaw) * c * SHAFT, y: tip.y - Math.sin(pitch) * SHAFT, z: tip.z - Math.cos(yaw) * c * SHAFT };
      shaft.setMatrix(fly(end.x, end.y, end.z, yaw, pitch, roll, 1, st.m));
      st.ropes.lay(muzzle, end, sag, { n: 16, hum, t });
    };
    if (h.bolt) {
      const b = h.bolt, u = Math.min(1, b.run / HERS.runs), yaw = Math.atan2(b.ux, b.uz);
      lay({ x: b.x, y: muzzle.y + (SEA_Y + 0.42 - muzzle.y) * u + Math.sin(u * Math.PI) * 0.35, z: b.z }, yaw, 0.04 - 0.12 * u, t * 9, 0.2 + 0.5 * u, 0);
      st.stuck = null;
    } else if (h.rope && foe) {
      const box = boxOfFoe(foe), [fx, fz] = directionOf(box.heading);
      if (st.stuck?.foe !== foe.id) {
        const dx = muzzle.x - box.x, dz = muzzle.z - box.z, a = dx * fx + dz * fz, c = dx * -fz + dz * fx;
        const k = Math.min(1, (box.long * 0.34) / Math.max(1e-6, Math.abs(a)), (box.beam * 0.42) / Math.max(1e-6, Math.abs(c)));
        st.stuck = { foe: foe.id, along: a * k, across: c * k };
      }
      const s = st.stuck, x = box.x + fx * s.along - fz * s.across, z = box.z + fz * s.along + fx * s.across;
      lay({ x, y: SEA_Y + 0.42, z }, Math.atan2(x - muzzle.x, z - muzzle.z), -0.12, 0, 0.06 + 0.6 * (1 - h.rope.strain) ** 2, Math.max(0, h.rope.strain - 0.3));
      if ((st.creak -= dt) <= 0) {
        soundAt(st.stage, 'clank', { x: pivot.x, z: pivot.z }, { gain: 0.8 });
        st.creak = 0.55;
      }
    } else {
      st.stuck = null;
      hide(shaft);
    }
    if (st.over) {
      const o = st.over, mine = deckOfHers(st.stage, show.voyage.craft.ship);
      const lies = (contentOf(empire, gunRules)?.foes() ?? []).find((f) => f.id === o.foe);
      if (lies) o.deck = deckOfBox(boxOfFoe(lies));
      o.t += dt;
      if (o.home !== null) o.home += dt;
      // (The rope gone before it was theirs, or it goes down under them: they leap for it.)
      else if (h.rope?.foe !== o.foe) o.b.flee();
      if (mine && o.deck) o.b.draw({ t: o.t, home: o.home, from: mine, to: o.deck, clock: t, dt, ropes: st.ropes, dark: Math.max(gloom(), 1 - signals.time.light) });
      if (!mine || !o.deck || o.b.done) {
        o.b.release();
        st.over = null;
      }
    }
    st.ropes.end();
  },
  dispose(st) {
    for (const x of [st.full, st.bare, st.shaft]) x?.release();
    st.over?.b.release();
    st.ropes.release();
    st.fx.release();
    st.unact?.();
  },
});
