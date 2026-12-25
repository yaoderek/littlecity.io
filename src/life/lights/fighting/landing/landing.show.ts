// The small red circles where shots will land (Fighting 35), from ./landing.ts: a thin red ring lying on the water over
// a pale one (so it reads on dark water), and a red round in it that fills to the ring as the ball comes down; then both
// are gone in the splash. The family of a boss's signs (../wonder-fights/signs.ts): the same red, filling the same way.
//
// At the helm it is drawn over her gun smoke, not in it (`OVER`). Two instances a ball, from pools; with no ball in the air nothing here is moved. A film shows the sea without them.

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { craftKey } from '@/empire/lights/fighting/foes';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { filmShown } from '@/life/lights/films/hold';
import { lying } from '@/life/lights/sea/life/sealife.meshes';
import { seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import { place } from '@/life/motion/pose';
import type { EyePose } from '@/render/api';
import { cached } from '@/parts/lights/art';
import { flat } from '@/parts/actors/boats/hull';
import duel from '../duel/duel.rules';
import townAttack from '../town-attack/town-attack.rules';
import { Pool } from '../wonder-fights/signs';
import { circleOf, goneOf, LANDING, type Circle } from './landing';

/** The foe's red, and the pale line under it. */
const RED = '#e23a2c', UNDER = '#fff1d6';
/** A wash's param c under −1.5: its own colour, only half graded, so by night it is red and not the sea's violet (src/render/shaders/surface.ts). */
const OWN = -2;
const TAU = Math.PI * 2;
/** Over the water (world units): the round, then its ring over it; above the wakes and the foam, under a hull's side. */
const LIFT = { fill: 0.045, ring: 0.06 } as const;
/**
 * How high over the water it is drawn at the helm (world units), slid up the line to the eye and drawn as much smaller, so
 * on the screen it lies just where it lay on the water, but over the powder smoke along her rail and her hull's side.
 */
const OVER = 2.4;
/** Most balls marked at once: a ship of the line's broadside and two frigates'. */
const CAP = 40;

/** A band of a round of radius 1, from `a` to `b` out, `y` up. */
function band(b: MeshBuilder, from: number, to: number, y: number): void {
  const n = 36;
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number): Vec3 => [Math.sin((k / n) * TAU) * r, y, Math.cos((k / n) * TAU) * r];
    flat(b, [p(i, from), p(i, to), p(i + 1, to), p(i + 1, from)], [0, 1, 0]);
  }
}
/** The ring, 1 out: the red line over a wider pale one. Its opacity is the instance's. */
export const ringMesh = (): MeshData =>
  cached('landing-ring', () => {
    const b = new MeshBuilder({ ink: 'landing' });
    b.setPattern(MIST).setInk('ring').setColor(UNDER);
    band(b, 0.8, 1.08, 0);
    b.setColor(RED);
    band(b, 0.86, 1.02, 0.008);
    return b.build();
  });
/** The round that fills it, 1 out. */
export const fillMesh = (): MeshData =>
  cached('landing-fill', () => {
    const b = new MeshBuilder({ ink: 'landing' });
    b.setPattern(MIST).setInk('fill').setColor(RED);
    lying(b, Array.from({ length: 36 }, (_, i) => [Math.cos((i / 36) * TAU), Math.sin((i / 36) * TAU)] as const));
    return b.build();
  });

interface State {
  stage: LifeStage;
  rings: Pool;
  fills: Pool;
  /** Seconds each ball has been in the air as drawn (the ball's own drawing counts the same: ../duel/duel.show.ts). */
  ages: WeakMap<object, number>;
  /** Something was drawn last frame. */
  up: boolean;
  m: number[];
}

/** The share of the way from the water to the eye that a circle is slid (0: no helm's eye, or one too low). */
const slide = (eye: readonly number[] | null): number => (eye && eye[1]! > SEA_Y + 2 * OVER ? OVER / (eye[1]! - SEA_Y) : 0);

function draw(st: State, c: Circle, clear: number, eye: readonly number[] | null): void {
  const come = Math.min(1, (c.e * LANDING.shown) / LANDING.up), a = c.strong * come * clear;
  const ring = st.rings.next(), fill = st.fills.next();
  const k = slide(eye), e = eye ?? [0, 0, 0];
  const x = c.x + (e[0]! - c.x) * k, y = SEA_Y + (e[1]! - SEA_Y) * k, z = c.z + (e[2]! - c.z) * k, r = c.r * (1 - k);
  ring?.setMatrix(place(x, y + LIFT.ring, z, 0, r, 1, r, st.m));
  ring?.setParams(a, 0, OWN);
  const f = Math.max(0.02, r * 0.86 * c.e);
  fill?.setMatrix(place(x, y + LIFT.fill, z, 0, f, 1, f, st.m));
  fill?.setParams(0.7 * a, 0, OWN);
}

export default defineSystem<State>({
  id: 'lights.fighting.landing',
  order: 45.5,
  create: (ctx) => ({ stage: ctx.stage, rings: new Pool(ctx.stage, ringMesh, CAP), fills: new Pool(ctx.stage, fillMesh, CAP), ages: new WeakMap(), up: false, m: new Array<number>(16).fill(0) }),
  update(st, dt) {
    const e = empireOf(st.stage), d = e ? contentOf(e, duel) : null, raid = e ? contentOf(e, townAttack) : null;
    const balls = d?.balls ?? [], theirs = raid?.balls ?? [];
    if (!balls.length && !theirs.length && !st.up) return;
    st.rings.begin();
    st.fills.begin();
    st.up = false;
    const clear = 1 - filmShown();
    const voyage = seaOf(st.stage)?.voyage;
    const helm = voyage?.helm ? craftKey(voyage.craft as Parameters<typeof craftKey>[0]) : null;
    const eye = voyage?.helm ? ((appView()?.getEyeCamera?.() as EyePose | null | undefined)?.eye ?? null) : null;
    const wet = (x: number, z: number): boolean => !voyage || !voyage.solid(x, z);
    for (const b of balls) {
      const age = (st.ages.get(b) ?? -dt) + dt;
      st.ages.set(b, age);
      const c = clear > 0.05 && wet(b.x, b.z) ? circleOf(b, b.lands - b.fired - age, helm) : null;
      if (!c) continue;
      draw(st, c, clear, eye);
      st.up = true;
    }
    for (const b of theirs) {
      const gone = b.by === 'them' && b.cell === null && clear > 0.05 ? goneOf(b.flight - b.age) : null;
      if (gone === null || !wet(b.to.x, b.to.z)) continue;
      draw(st, { x: b.to.x, z: b.to.z, r: LANDING.one, e: gone, strong: LANDING.hers }, clear, eye);
      st.up = true;
    }
    st.rings.end();
    st.fills.end();
  },
  dispose(st) {
    st.rings.release();
    st.fills.release();
  },
});
