// The drowned field as it is seen (Fighting 52), drawn from its rules (./last-field.ts) and nothing else.
//
//   the light   a shaft from the tower's lamp to the mirror's lens, and out of the lens a sheet of light down on the water: its
//               strip in the red strokes every foe's blow is told by. It ends where a ruin stops it. The lens turns with it.
//               In the last stand the lamp throws it itself
//   the shells  three closing rings, and the bombs down into them from the battery
//   the freed   the prison's three ships, out of their chains, under white canvas and gold

import { CELL_H, SEA_Y } from '@/core/grid';
import { compose, rotationX, rotationY, translation, type Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { facingCamera } from '@/life/lights/view';
import { smokeMesh } from '@/life/mischief/meshes';
import { easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { lampGlowMesh } from '@/parts/lights/lighthouse';
import { PALETTE } from '@/style/palette';
import { Fx } from '../../sea/acts/gun.show';
import { lying } from '../../sea/life/sealife.meshes';
import { Signs } from '../../sea/met/kit/signs';
import { loopAt, soundAt } from '../../sound/hooks';
import { lensOf, ringTakes } from '../../wonders/great-ring/great-ring.show';
import { MID, OUTPOSTS, TOWER } from '../../wonders/great-lighthouse.plan';
import { hitAt, splashAt, warmHits } from '../blast/hit';
import { sloopMesh } from '../foes/sloop/sloop.show';
import { SLOOP_DRAWN } from '../foes/sloop/sloop.rules';
import { lookingFrom } from '../sight';
import lastBattle from './last-battle.rules';
import { FIELD, LAMP, type Beam, type Field, type FieldTold } from './last-field';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const DEG = Math.PI / 180, PRISON = OUTPOSTS.find((o) => o.kind === 'prison');
/** Columns from where she looks within which any of it is drawn. */
const NEAR = 220;

/** A shaft of light along +Z, one unit long and one across, hardly dying toward its end. */
const shaftMesh = (): MeshData => cached('last-shaft', () => {
  const b = new MeshBuilder({ ink: 'last-shaft' }), n = 12;
  b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('shaft');
  const p = (i: number, z: number): [number, number, number] => [Math.cos((i / n) * Math.PI * 2) * 0.5, Math.sin((i / n) * Math.PI * 2) * 0.5, z];
  for (let i = 0; i < n; i++) b.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), { edge: [0, 0, 0.25, 0.25] });
  return b.build();
});
/** The sheet of light from a lens (0, 1, 0) down to a strip along +Z (`from` to 1), seen from both sides. */
const sheetMesh = (from: number): MeshData => cached(`last-sheet-${from}`, () => {
  const b = new MeshBuilder({ ink: 'last-sheet' }), n = 5;
  b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('sheet');
  for (let i = 0; i < n; i++) {
    const z0 = from + ((1 - from) * i) / n, z1 = from + ((1 - from) * (i + 1)) / n;
    b.tri([0, 1, 0], [0, 0, z0], [0, 0, z1], { edge: [0.1, 0.72, 0.72] });
    b.tri([0, 1, 0], [0, 0, z1], [0, 0, z0], { edge: [0.1, 0.72, 0.72] });
  }
  return b.build();
});
/** The light where it lies on the water: a strip along +Z, one unit long and one across, white-hot in a band of fire. */
const stripMesh = (hot: boolean): MeshData => cached(`last-strip-${hot}`, () => {
  const b = new MeshBuilder({ ink: 'last-strip' });
  b.setColor(hot ? '#fff6cf' : '#ff8a2c').setPattern(MIST).setInk('strip');
  lying(b, [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]);
  return b.build();
});
const pennantMesh = (): MeshData => cached('last-pennant', () => {
  const b = new MeshBuilder({ ink: 'last-pennant' });
  b.setColor('#f2b632').setPattern(PATTERN.none).setInk('pennant');
  const a: [number, number, number] = [0, 0, 0], c: [number, number, number] = [0, 0.34, 0], d: [number, number, number] = [0, 0.17, -1.1];
  b.tri(a, c, d);
  b.tri(a, d, c);
  return b.build();
});

interface State {
  stage: LifeStage;
  fx: Fx;
  signs: Signs;
  told: WeakSet<FieldTold>;
  light: InstanceHandle[];
  /** Its strength as it is drawn, 0 to 1. */
  lit: number;
  last: Readonly<Beam> | null;
  freed: { hull: InstanceHandle; flag: InstanceHandle }[];
  took: boolean;
  steam: number;
  m: number[];
  time: number;
}

/** A frame at `from` whose +Z runs to `to`, `wide` across. */
function along(from: readonly number[], to: readonly number[], wide: number): Mat4Like {
  const dx = to[0]! - from[0]!, dy = to[1]! - from[1]!, dz = to[2]! - from[2]!, flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy);
  const m = [...compose(translation(from[0]!, from[1]!, from[2]!), rotationY(Math.atan2(dx, dz)), rotationX(-Math.atan2(dy, flat)))];
  for (let i = 0; i < 3; i++) {
    m[i]! *= wide;
    m[4 + i]! *= wide;
    m[8 + i]! *= d;
  }
  return m;
}

function drawLight(st: State, f: Field, dt: number): void {
  const b = f.beam && f.beam.phase !== 'rests' ? f.beam : null;
  st.lit = Math.max(0, Math.min(1, st.lit + (b ? dt / (b.phase === 'warns' ? FIELD.beam.warns : 0.25) : -dt * 3)));
  if (b) st.last = b;
  const q = st.last;
  if (!q || (!b && st.lit <= 0)) {
    for (const h of st.light) h.setMatrix(HIDDEN);
    loopAt(st.stage, 'fire', 0, 0.6);
    st.last = null;
    return;
  }
  if (!st.light.length) st.light = [shaftMesh(), sheetMesh(0.12), shaftMesh(), lampGlowMesh(), lampGlowMesh(), stripMesh(false), stripMesh(true), sheetMesh(0.5)].map((m) => st.stage.spawnMesh(m, HIDDEN));
  const [shaft, fromMirror, out, glow, lamp, fire, core, fromLamp] = st.light as [InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle, InstanceHandle];
  // (The last stand: the tower throws it itself, over the inner ring.)
  const own = q.mirror.id === LAMP.id, sheet = own ? fromLamp : fromMirror;
  (own ? fromMirror : fromLamp).setMatrix(HIDDEN);
  const lens = lensOf(q.mirror.id)?.handle ?? null, base = lens?.base, y = (q.mirror.top + 0.5) * CELL_H;
  const top = [MID.x, TOWER.lamp, MID.z], at = own ? top : base ? [base[12]!, base[13]!, base[14]!] : [q.x, y, q.z];
  const flicker = 0.94 + 0.06 * Math.sin(st.time * 31), k = st.lit * flicker, sweeps = q.phase === 'sweeps' || !b;
  const a = q.a * DEG, end = [q.x + Math.cos(a) * q.far, SEA_Y, q.z + Math.sin(a) * q.far] as const;
  shaft.setMatrix(own ? HIDDEN : along(top, at, 2.2));
  shaft.setParams(1.5 * k, 0, -1);
  lamp.setMatrix(facingCamera(top[0]!, top[1]!, top[2]!, 5 + 5 * k));
  lamp.setParams(0.8 * k, 0, -2);
  glow.setMatrix(facingCamera(at[0]!, at[1]!, at[2]!, (sweeps ? 10 : 2 + 7 * k) * flicker));
  glow.setParams(sweeps ? k : k * 0.9, 0, -2);
  // The lens turns to where its light goes, a little down.
  if (lens && base) lens.setMatrix(compose(translation(base[12]!, base[13]!, base[14]!), rotationY(Math.PI / 2 - a), rotationX(0.35)));
  if (!sweeps) {
    // (Still gathering: the way it will come lies faint on the water.)
    for (const h of [sheet, fire, core]) h.setMatrix(HIDDEN);
    out.setMatrix(along(at, end, 0.5));
    out.setParams(0.16 * k, 0, -1);
  } else {
    const c = Math.cos(a), s = Math.sin(a), high = at[1]! - SEA_Y;
    sheet.setMatrix([-s, 0, c, 0, 0, high, 0, 0, c * q.far, 0, s * q.far, 0, at[0]!, SEA_Y + 0.05, at[2]!, 1]);
    sheet.setParams(1.1 * k, 0, -1);
    out.setMatrix(along(at, end, 2.8));
    out.setParams(1.7 * k, 0, -1);
  }
  const n = q.near;
  if (sweeps) for (const [h, wide, lift, strong] of [[fire, FIELD.beam.wide * 2.1, 0.05, 0.75], [core, FIELD.beam.wide * (1 + 0.12 * Math.sin(st.time * 23)), 0.075, 0.95]] as const) {
    h.setMatrix(place(q.x + Math.cos(a) * n, SEA_Y + lift, q.z + Math.sin(a) * n, Math.PI / 2 - a, wide, 1, q.far - n, st.m));
    h.setParams(strong * k);
  }
  st.signs.lane(q.x + Math.cos(a) * n, q.z + Math.sin(a) * n, end[0], end[2], FIELD.beam.wide, sweeps ? 1 : 0.35 * st.lit, 0, Math.max(3, Math.min(16, Math.round((q.far - n) / 4))));
  const her = lookingFrom(st.stage);
  if (her) {
    // How near the strip she is: heard as it comes.
    const u = Math.max(n, Math.min(q.far, (her.x - q.x) * Math.cos(a) + (her.z - q.z) * Math.sin(a))), d = Math.hypot(her.x - q.x - Math.cos(a) * u, her.z - q.z - Math.sin(a) * u);
    loopAt(st.stage, 'fire', sweeps ? Math.max(0.12, 1 - d / 45) : 0.1, 0.25, { rate: 0.7 });
  }
  if (sweeps && b && (st.steam -= dt) <= 0) {
    st.steam = 0.05;
    const u = n + (q.far - n) * Math.random(), x = q.x + Math.cos(a) * u, z = q.z + Math.sin(a) * u, look = Math.floor(Math.random() * 3), big = 0.8 + Math.random();
    st.fx.play(`steam${look}`, () => smokeMesh(true, look, 2), 1.6, (t, m) => {
      const g = big * easeOut(Math.min(1, t * 3)) * (1 - t) ** 0.7;
      place(x, SEA_Y + 0.2 + 2.6 * easeOut(t), z, look, g, g, g, m);
    }, 0, (t) => 0.5 * (1 - t));
  }
}

function sayTold(st: State, f: Field): void {
  for (const t of f.told) {
    if (st.told.has(t)) continue;
    st.told.add(t);
    const at = { x: t.x, z: t.z };
    switch (t.what) {
      case 'light':
        soundAt(st.stage, 'missile-ignite', { ...at, y: 30 }, { gain: 1.3, rate: 0.5, exact: true });
        break;
      case 'burnt':
        for (let i = 0; i < 3; i++) hitAt(st.fx, st.stage, at.x + (Math.random() - 0.5) * 1.6, SEA_Y + 0.5 + 0.5 * i, at.z + (Math.random() - 0.5) * 1.6);
        soundAt(st.stage, t.her ? 'her-hit' : 'hit-wood', at, { gain: t.her ? 1.4 : 0.8 });
        break;
      case 'shell': {
        const a = t.from!, dx = t.x - a.x, dz = t.z - a.z, high = 13 + Math.hypot(dx, dz) * 0.32;
        st.fx.play('shell', cannonBallMesh, FIELD.shells.flies, (u, m) => void fly(a.x + dx * u, SEA_Y + 3 * (1 - u) + Math.sin(u * Math.PI) * high, a.z + dz * u, u * 9, 0, 0, 3.4, m));
        soundAt(st.stage, 'cannon', a, { gain: 1.3, rate: 0.62 });
        break;
      }
      case 'struck':
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.6, at.z, { kill: true });
        soundAt(st.stage, t.her ? 'her-hit' : 'hit-wood', at, { gain: 1.4 });
        break;
      case 'splash':
        splashAt(st.fx, st.stage, at.x, at.z, 2.1);
        soundAt(st.stage, 'splash-big', at, { gain: 1 });
        break;
      case 'launch':
        soundAt(st.stage, 'war-horn', at, { gain: 1.2, rate: 0.85 });
        break;
      case 'freed':
        soundAt(st.stage, 'war-horn-away', at, { gain: 1.2, rate: 1.25 });
        break;
      case 'shot': {
        const a = t.from!, dx = t.x - a.x, dz = t.z - a.z, D = Math.hypot(dx, dz);
        st.fx.play('ball', cannonBallMesh, FIELD.freed.flies, (u, m) => void fly(a.x + dx * u, SEA_Y + 0.6 + Math.sin(u * Math.PI) * (0.6 + D * 0.13), a.z + dz * u, 0, 0, 0, 1.1, m));
        soundAt(st.stage, 'swivel', a, { gain: 0.8 });
        break;
      }
    }
  }
}

function drawFreed(st: State, f: Field): void {
  f.freed.forEach((q, i) => {
    const d = (st.freed[i] ??= { hull: st.stage.spawnMesh(sloopMesh(0, false, 'all', true), HIDDEN), flag: st.stage.spawnMesh(pennantMesh(), HIDDEN) });
    const [fx, fz] = directionOf(q.heading), yaw = Math.atan2(fx, fz), y = SEA_Y - 0.03 + 0.03 * Math.sin(st.time * 1.05 + i * 2);
    d.hull.setMatrix(place(q.x, y, q.z, yaw, SLOOP_DRAWN, SLOOP_DRAWN, SLOOP_DRAWN, st.m));
    d.flag.setMatrix(place(q.x + fx * 0.25, y + 2.1, q.z + fz * 0.25, yaw + 0.35 * Math.sin(st.time * 4 + i), 1, 1, 1, st.m));
  });
}

export default defineSystem<State>({
  id: 'lights.fighting.last-field',
  order: 48,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), signs: new Signs(ctx.stage, { strokes: 160, washes: 24, discs: 3 }), told: new WeakSet(), light: [], lit: 0, last: null, freed: [], took: false, steam: 0, m: new Array<number>(16).fill(0), time: 0 }),
  update(st, dt) {
    const e = empireOf(st.stage), api = e ? contentOf(e, lastBattle) : null;
    if (!api?.there) return;
    // (Broken, its ships are the battle's to draw: they sail.)
    const take = !!PRISON && api.broken(PRISON.id);
    if (take !== st.took && PRISON) {
      st.took = take;
      ringTakes(`ships:${PRISON.id}`, take);
    }
    const at = lookingFrom(st.stage), far = !at || Math.hypot(at.x - MID.x, at.z - MID.z) > NEAR;
    if (far && !st.light.length && !st.fx.count) return;
    st.time += dt;
    if (!st.light.length && api.act > 1) warmHits(st.fx);
    st.signs.begin();
    drawLight(st, api.field, dt);
    for (const h of api.field.shells) st.signs.round(h.x, h.z, h.r, Math.min(1, h.t / h.at), st.time);
    st.signs.end();
    sayTold(st, api.field);
    drawFreed(st, api.field);
    st.fx.step(dt);
  },
  dispose(st) {
    for (const h of [...st.light, ...st.freed.flatMap((f) => [f.hull, f.flag])]) h.release();
    if (PRISON) ringTakes(`ships:${PRISON.id}`, false);
    loopAt(st.stage, 'fire', 0);
    st.signs.release();
    st.fx.release();
  },
});
