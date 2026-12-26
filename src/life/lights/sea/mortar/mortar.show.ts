// The mortar's shell as it is seen (Sea 29), drawn from its rules (./mortar.rules.ts) and nothing else. Owner: Sea.
//
//   the shot     a fat puff of powder smoke at her deck, and the shell (the cannon's own ball, three times its size)
//                lobbed high along the arc the reticle pencilled, a short trail of grey puffs behind it
//   the landing  a small nuke, the Free game's own nuke drawn small (src/life/mischief/meshes.ts: its fireball, its fire
//                lobes, its smoke and its shockwave's ring, none of it new): a white-hot flash, the ring racing out
//                over the water past the blast's circle, a fireball swelling and lifting on a short stem into a little
//                mushroom of fire that darkens to smoke and drifts apart in about three seconds. On blocks the Free
//                game's blast breaks what stands there (src/life/lights/fighting/blast/blast.show.ts, at MORTAR.power);
//                every hull it struck shows the hit (../../fighting/blast/hit.ts). (Fighting 23) Into the sea there is
//                no fireball: a tall burst of water, a ring of splashes, the shock ring over the water, white spray.
// Caps: two shells, the Fx player's 96 pieces.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { blastsFrom } from '@/life/lights/fighting/blast/blast.show';
import { hitAt, splashAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { ARCS, fireLobeMesh, fireballMesh, shockRingMesh, smokeMesh, sprayMesh } from '@/life/mischief/meshes';
import { powderSmokeMesh } from '@/parts/lights/battle';
import type { Mat4Like } from '@/core/mat4';
import { blowAt } from '../../lighthouses/fall/falls';
import { Fx } from '../acts/gun.show';
import mortar, { MORTAR, type ShellFall } from './mortar.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The shell: the cannon's ball this many times its size. The small nuke: its sizes in columns, its seconds. */
const SHELL = 3.2;
const NUKE = { ring: 8, ringLife: 0.8, ball: 2.6, cap: 5.5, lobe: 1.6, smoke: 1.9 } as const;

/** The arc the shell flies (the reticle's): from her rail to the point, as high as 2 + a third of the way. */
export function shellAt(from: { x: number; z: number }, to: { x: number; z: number }, u: number): [number, number, number] {
  const d = Math.hypot(to.x - from.x, to.z - from.z), high = 2 + d * 0.32;
  return [from.x + (to.x - from.x) * u, SEA_Y + 1 + (0.05 - 1) * u + 4 * u * (1 - u) * high, from.z + (to.z - from.z) * u];
}

/** The blasts on blocks (the Free game's blast at MORTAR.power), one per fall that came down on something standing. */
const landed = new WeakMap<LifeStage, readonly { x: number; y: number; z: number; power: number }[]>();
blastsFrom((stage) => landed.get(stage) ?? [], null);

interface State {
  stage: LifeStage;
  fx: Fx;
  balls: Map<number, InstanceHandle>;
  spare: InstanceHandle[];
  seen: Set<number>;
  trailAt: Map<number, number>;
  /** Each fall's blast on blocks, one object for its whole life (the blast's drawing blasts each object once). */
  blasts: Map<number, { x: number; y: number; z: number; power: number }>;
  warmed: boolean;
  /** (Fighting 38) The way each shell flies, level. */
  ways: Map<number, readonly [number, number]>;
}

/** The small nuke where a shell came down (`y`: what stood there, or the sea). (Sea 43) A fire ship goes up in it too. */
export function smallNuke(st: { fx: Fx; stage: LifeStage }, f: Pick<ShellFall, 'x' | 'y' | 'z' | 'foes'> & { radius?: number }, e: Partial<Pick<Empire, 'foes'>>): void {
  const fx = st.fx, x = f.x, z = f.z, y = f.y ?? SEA_Y;
  // (Fighting 23) Into the sea it is no fireball: a great burst of water, a ring of spray round it, white mist.
  if (f.y === undefined) return waterBurst(st, f, e);
  // The flash: the nuke's fireball, white-hot, swelling and gone in a third of a second.
  fx.play('m-ball', fireballMesh, 0.75, (t, m) => {
    const s = NUKE.ball * (t < 0.25 ? easeOut(t / 0.25) * 1.1 : 1.1 - 1.0 * (t - 0.25));
    place(x, y + 0.6 + t * 2.4, z, 0, s, s * 0.9, s, m);
  });
  // The ring racing out over the water (the nuke's shockwave, ARCS pieces round).
  for (let i = 0; i < ARCS; i++) {
    const a = (i / ARCS) * Math.PI * 2;
    fx.play('m-ring', shockRingMesh, NUKE.ringLife, (t, m) => {
      const r = 0.6 + NUKE.ring * easeOut(t);
      place(x, Math.max(SEA_Y + 0.06, y - 0.3), z, -a, r, 1, r, m);
    });
  }
  // The fireball's lobes lifting on a short stem into a little cap of fire, then darkening into smoke.
  const lobes = 7;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2, tone = 1 + (i % 3);
    fx.play(`m-fire${i % 3}${tone}`, () => fireLobeMesh(i % 3, tone), 2.0, (t, m) => {
      const up = NUKE.cap * easeOut(Math.min(1, t * 1.4));
      const out = 0.7 + 1.3 * easeOut(t);
      const s = NUKE.lobe * (t < 0.12 ? t / 0.12 : t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1) * (0.9 + 0.2 * (i % 2));
      place(x + Math.cos(a) * out, y + up + Math.sin(a * 2) * 0.2, z + Math.sin(a) * out, a, s, s * 0.8, s, m);
    }, 0.05 + (i % 3) * 0.03);
  }
  for (let i = 0; i < 3; i++) {
    fx.play(`m-stem${i}`, () => fireLobeMesh(i, 0), 1.8, (t, m) => {
      const s = 1.0 * (t < 0.15 ? t / 0.15 : 1 - 0.85 * Math.max(0, t - 0.5) / 0.5);
      place(x, y + (0.8 + i * 1.5) * easeOut(Math.min(1, t * 1.6)), z, i, s, s * 1.2, s, m);
    }, 0.08);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4, shade = i % 3;
    fx.play(`m-smoke${i % 3}${shade}`, () => smokeMesh(false, i % 3, shade), 3.0, (t, m) => {
      const up = NUKE.cap + 0.6 + 2.2 * t;
      const out = 1.0 + 1.8 * easeOut(t);
      const s = NUKE.smoke * (t < 0.2 ? t / 0.2 : 1 - easeOut(Math.max(0, t - 0.45) / 0.55));
      place(x + Math.cos(a) * out + t * 0.8, y + up, z + Math.sin(a) * out, a, s, s * 0.75, s, m);
    }, 0.9 + (i % 3) * 0.08);
  }
  // On the water, a great splash; on every hull struck, the hit.
  if (f.y === undefined) splashAt(fx, st.stage, x, z, 2.2);
  const foes = e.foes?.() ?? [];
  f.foes.forEach((id, i) => {
    const o = foes.find((q) => q.id === id);
    if (o) hitAt(fx, st.stage, o.x, SEA_Y + 0.7, o.z, { kill: o.taken >= o.hits, ship: i === 0 });
  });
}

/** (Fighting 23) A shell into the sea: a tall column of water, a ring of splashes thrown out round it, the shock ring
 * racing over the water, white spray settling; every hull struck shows the hit. */
function waterBurst(st: { fx: Fx; stage: LifeStage }, f: Pick<ShellFall, 'x' | 'z' | 'foes'> & { radius?: number }, e: Partial<Pick<Empire, 'foes'>>): void {
  // (Fighting 40) A town's Mortar bursts as wide as it hurts too.
  const fx = st.fx, x = f.x, z = f.z, wide = f.radius ?? MORTAR.radius, big = wide / MORTAR.radius;
  // (First: past the player's cap of pieces nothing more is drawn.)
  // White water thrown up all round, as wide as what it hurts (MORTAR.radius).
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, high = 2.4 + 1.1 * Math.sin(i * 2.4);
    fx.play('m-spray', sprayMesh, 1.3, (t, m) => {
      const r = wide * (0.55 + 0.4 * easeOut(t)), s = 1.25 * Math.min(1, t * 8) * (1 - t) ** 0.6;
      place(x + Math.cos(a) * r, SEA_Y + 0.1 + high * 4 * t * (1 - t) * 0.6, z + Math.sin(a) * r, a, s, s * 1.2, s, m);
    }, 0.06 + (i % 3) * 0.03);
  }
  splashAt(fx, st.stage, x, z, 4.4 * big);
  for (let i = 0; i < ARCS; i++) {
    const a = (i / ARCS) * Math.PI * 2;
    fx.play('m-ring', shockRingMesh, NUKE.ringLife, (t, m) => {
      const r = 0.6 + NUKE.ring * big * easeOut(t);
      place(x, SEA_Y + 0.06, z, -a, r, 1, r, m);
    });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4, r = wide * 0.42;
    splashAt(fx, st.stage, x + Math.cos(a) * r, z + Math.sin(a) * r, 2.1 * big + (i % 2) * 0.4);
  }
  const foes = e.foes?.() ?? [];
  f.foes.forEach((id, i) => {
    const o = foes.find((q) => q.id === id);
    if (o) hitAt(fx, st.stage, o.x, SEA_Y + 0.7, o.z, { kill: o.taken >= o.hits, ship: i === 0 });
  });
}

export default defineSystem<State>({
  id: 'lights.sea.mortar',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), balls: new Map(), spare: [], seen: new Set(), trailAt: new Map(), blasts: new Map(), warmed: false, ways: new Map() }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage);
    const m = e ? contentOf(e, mortar) : null;
    if (!e || !m) return;
    if (!st.warmed && m.armed()) {
      // (The drawings' first use costs a long frame: spent as she takes the helm of a ship with a mortar, not at the shot.)
      st.warmed = true;
      st.fx.warm('m-ball', fireballMesh);
      st.fx.warm('m-ring', shockRingMesh);
      warmHits(st.fx);
    }
    // The shells in the air, and the puff at her deck as one leaves.
    const flying = new Set<number>();
    for (const sh of m.shells) {
      flying.add(sh.n);
      if (!st.ways.has(sh.n)) {
        const dx = sh.x - sh.fromX, dz = sh.z - sh.fromZ, d = Math.hypot(dx, dz) || 1;
        st.ways.set(sh.n, [dx / d, dz / d]);
      }
      let h = st.balls.get(sh.n);
      if (!h) {
        h = st.spare.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN);
        st.balls.set(sh.n, h);
        for (let i = 0; i < 3; i++)
          st.fx.play(`m-puff${i}`, () => powderSmokeMesh(i), 1.4, (t, mm) => {
            const s = (0.9 + t * 1.6) * (1 - t * 0.5);
            place(sh.fromX + (i - 1) * 0.3, SEA_Y + 1.2 + t * 1.4 + i * 0.2, sh.fromZ, i, s, s, s, mm);
          }, i * 0.05);
      }
      const u = Math.max(0, Math.min(1, (m.now - sh.fired) / Math.max(0.1, sh.lands - sh.fired)));
      const p = shellAt({ x: sh.fromX, z: sh.fromZ }, sh, u);
      h.setMatrix(place(p[0], p[1], p[2], u * 6, SHELL, SHELL, SHELL, new Array<number>(16).fill(0)));
      // A short trail of grey puffs behind it.
      const last = st.trailAt.get(sh.n) ?? -1;
      if (m.now - last > 0.09) {
        st.trailAt.set(sh.n, m.now);
        st.fx.play('m-trail', () => smokeMesh(false, 1, 2), 0.7, (t, mm) => {
          const s = 0.18 * (1 + t) * (1 - t);
          place(p[0], p[1] + t * 0.2, p[2], 0, s, s, s, mm);
        });
      }
    }
    for (const [n, h] of st.balls) {
      if (flying.has(n)) continue;
      h.setMatrix(HIDDEN);
      st.spare.push(h);
      st.balls.delete(n);
      st.trailAt.delete(n);
    }
    // Each fall once: the small nuke, and the blast on what stood there.
    const blasts: { x: number; y: number; z: number; power: number }[] = [];
    const kept = new Set<number>();
    for (const f of m.falls) {
      kept.add(f.n);
      if (f.y !== undefined && !f.stone) {
        let b = st.blasts.get(f.n);
        if (!b) st.blasts.set(f.n, (b = { x: f.x, y: f.y, z: f.z, power: MORTAR.power }));
        blasts.push(b);
      }
      if (st.seen.has(f.n)) continue;
      st.seen.add(f.n);
      // (Fighting 38) On a drawn tower one bomb is enough: it breaks where it came down, and goes over the way it flew.
      if (f.stone && f.y !== undefined && m.now - f.at < 1.5) blowAt(st.stage, { x: f.x, y: f.y, z: f.z, dir: st.ways.get(f.n) ?? [1, 0], near: 2, reach: 4, above: true });
      st.ways.delete(f.n);
      if (m.now - f.at < 1.5) smallNuke(st, f, e as Partial<Pick<Empire, 'foes'>>);
    }
    for (const n of st.blasts.keys()) if (!kept.has(n)) st.blasts.delete(n);
    landed.set(st.stage, blasts);
  },
  dispose(st) {
    st.fx.release();
    for (const h of [...st.balls.values(), ...st.spare]) h.release();
    st.balls.clear();
    st.spare = [];
  },
});
