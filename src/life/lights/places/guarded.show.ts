// The guarded places, drawn (World 08). Owner: World.
//
// What a guarded place shows that is not a block (./guarded.rules.ts has their fights):
// - an OUTPOST's flag at its `flag` mark: the Red Sails' banner on their pole (@/parts/lights/nations, as the Red
//   Fort's), hauled down when it is taken and hers run up in its place (as the Red Fort's watchtower's). Not a flag
//   block: those are hers, and three readers take her colour from them.
// - a RAIDER CAMP's bonfire at its first `camp` mark, its longships drawn up on the strand at the others (all three
//   till its band puts out, then the one left), and its stash's chest at its `find` mark. When it is done the fire is
//   out, the chest gone, and its tents are blasted to rubble once (a save laid again stamps them so:
//   @/world/big/relay.ts).
// - RED HARBOUR's friendly longships, afloat at its `camp` marks on the water.
//
// The first time the view comes within NEAR of a guarded place not yet beaten, what it is and how it is beaten is
// said once on the passing line (../tag/passing.ts): it is not a tag, nothing there is clicked.
//
// Streamed by distance: a place is drawn only while the middle of the view is within STREAM of it (@/life/focus),
// so the outer sea's places cost nothing till she sails near. Nothing here is saved.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { World } from '@/core/world';
import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { mischiefOf } from '@/life/mischief/director';
import { firelightMesh, flameMesh } from '@/life/mischief/meshes';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { chestMesh } from '@/parts/lights/shore';
import { flagBannerMesh } from '@/parts/lights/flag';
import { BANNER_HOIST, FIRE_Y, POLE_H, rsBannerMesh, rsPoleMesh, watchfireMesh } from '@/parts/lights/nations';
import { longshipMesh } from '@/parts/raid/longship';
import { FLAG } from '@/style/flag';
import type { WorldPlace } from '@/world/big/places';
import { empireOf } from '../empire';
import longships from '../fighting/foes/longship/longship.rules';
import { LONGSHIP_SIZE } from '../fighting/foes/longship/longship.show';
import { Footing } from '@/life/mischief/drops';
import { nationsOf } from '../nations/show';
import { t } from '@/i18n';
import { placeName } from '../sea/acts/place.act';
import { passLine } from '../tag/passing';
import { appView, rough } from '../view';
import { bandOf, isArmedTower } from './guarded.rules';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Columns from the middle of the view within which a place is drawn. */
const STREAM = 140;
/** Seconds between two reads of the places' states. */
const READ = 0.4;
/** Her banner's size on an outpost's pole (the Red Fort's). */
const OURS_K = 0.78;
/** Columns from the middle of the view at which a guarded place says what it is. */
const NEAR = 70;
/** A tent's blast (a bomb is 1). */
const TENT_BLAST = 0.55;

interface Flame {
  x: number;
  y: number;
  z: number;
  base: InstanceHandle;
  flames: InstanceHandle[];
  glow: InstanceHandle | null;
}

interface Drawn {
  p: WorldPlace;
  statics: InstanceHandle[];
  pole: { x: number; y: number; z: number; yaw: number; foot: Footing; mast: InstanceHandle | null; theirs: { h: InstanceHandle; t: number; down: boolean } | null; ours: { h: InstanceHandle; t: number } | null } | null;
  fire: Flame | null;
  hulls: { h: InstanceHandle; x: number; y: number; z: number; yaw: number; afloat: boolean }[];
  chest: InstanceHandle | null;
}

interface State {
  stage: LifeStage;
  m: Mat4;
  world: World | null;
  drawn: Map<string, Drawn>;
  /** Read each READ: taken, done, the camp's band out. */
  taken: Set<string>;
  done: Set<string>;
  out: Set<string>;
  blasted: Set<string>;
  said: Set<string>;
  readIn: number;
}

/** A guarded place's line as she comes near, or null. */
const nearLine = (p: WorldPlace): string | null =>
  p.kind === 'outpost' ? 'outpost.near' : p.kind === 'raider-camp' ? 'raider-camp.near' : isArmedTower(p) ? 'watchtower.armed-near' : null;

const cap = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const isShown = (p: WorldPlace): boolean => p.kind === 'outpost' || p.kind === 'raider-camp' || p.kind === 'red-harbour' || isArmedTower(p);

function spawn(st: State, p: WorldPlace): Drawn {
  const stage = st.stage, M = st.m;
  const d: Drawn = { p, statics: [], pole: null, fire: null, hulls: [], chest: null };
  const flag = p.marks.find((m) => m.kind === 'flag');
  if (flag) {
    const x = flag.x + 0.5, y = flag.y * CELL_H, z = flag.z + 0.5;
    const taken = st.taken.has(p.id);
    d.pole = { x, y, z, yaw: 0, foot: new Footing(stage, [x, y, z]), mast: stage.spawnMesh(rsPoleMesh(), place(x, y, z, 0, 1, 1, 1, M)), theirs: taken ? null : { h: stage.spawnMesh(rsBannerMesh(), HIDDEN), t: 2, down: false }, ours: taken ? { h: stage.spawnMesh(flagBannerMesh(colourOf(st), 0.5), HIDDEN), t: 9 } : null };
  }
  const camps = p.marks.filter((m) => m.kind === 'camp');
  const firstOnLand = p.kind === 'raider-camp' ? camps.shift() : undefined;
  if (firstOnLand) {
    const x = firstOnLand.x + 0.5, y = firstOnLand.y * CELL_H, z = firstOnLand.z + 0.5;
    d.fire = { x, y, z, base: stage.spawnMesh(watchfireMesh(), place(x, y, z, (x * 7.3 + z) % 6.28, 1, 1, 1, M)), flames: [], glow: null };
  }
  const hub = firstOnLand ?? { x: p.x, z: p.z };
  for (const c of camps) {
    const afloat = c.y <= 0;
    const x = c.x + 0.5, z = c.z + 0.5;
    // Drawn up: bows up the sand toward the fire. Afloat (Red Harbour's): along the quay, bows out.
    const yaw = afloat ? Math.atan2(x - (p.x + 0.5), z - (p.z + 0.5)) + Math.PI / 2 : Math.atan2(hub.x + 0.5 - x, hub.z + 0.5 - z);
    const y = afloat ? SEA_Y : c.y * CELL_H + 0.08;
    d.hulls.push({ h: stage.spawnMesh(longshipMesh(LONGSHIP_SIZE, 0), HIDDEN), x, y, z, yaw, afloat });
  }
  const find = p.kind === 'raider-camp' ? p.marks.find((m) => m.kind === 'find') : undefined;
  if (find) d.chest = stage.spawnMesh(chestMesh(), place(find.x + 0.5, find.y * CELL_H, find.z + 0.5, 0.4, 2.2, 2.2, 2.2, M));
  return d;
}

function release(d: Drawn): void {
  for (const h of d.statics) h.release();
  if (d.pole) letDown(d.pole);
  d.pole?.foot.release();
  if (d.fire) {
    d.fire.base.release();
    for (const h of d.fire.flames) h.release();
    d.fire.glow?.release();
  }
  for (const h of d.hulls) h.h.release();
  d.chest?.release();
}

/** The pole and what flies on it, its own handles let go. */
function letDown(p: NonNullable<Drawn['pole']>): void {
  p.mast?.release();
  p.theirs?.h.release();
  p.ours?.h.release();
  p.mast = p.theirs = p.ours = null;
}

function colourOf(st: State): number {
  return nationsOf(st.stage)?.colour() ?? 0;
}

function drawFlag(st: State, d: Drawn, dt: number, signals: Signals): void {
  const p = d.pole;
  if (!p) return;
  const M = st.m;
  const w = signals.wind(p.x, p.z);
  let dd = -Math.atan2(w.dirZ, w.dirX) - p.yaw;
  dd = Math.atan2(Math.sin(dd), Math.cos(dd));
  p.yaw += dd * Math.min(1, dt * 0.6);
  const top = p.y + POLE_H - 0.06;
  const taken = st.taken.has(d.p.id);
  // (Fighting 39) The roof under it gone, down it comes, banner and all.
  const colour = colourOf(st), at = (y: number, k: number): Mat4 => place(p.x, y, p.z, p.yaw, k, k, k, new Array(16).fill(0) as Mat4);
  if (!p.foot.stands(() => [{ mesh: rsPoleMesh, at: at(p.y, 1) }, taken ? { mesh: () => flagBannerMesh(colour, 0.5), at: at(top - FLAG.hoist * OURS_K, OURS_K), cloth: true } : { mesh: rsBannerMesh, at: at(top, 1), cloth: true }], () => letDown(p))) return;
  if (!p.mast) {
    p.mast = st.stage.spawnMesh(rsPoleMesh(), place(p.x, p.y, p.z, 0, 1, 1, 1, M));
    if (taken) p.ours = { h: st.stage.spawnMesh(flagBannerMesh(colour, 0.5), HIDDEN), t: 9 };
    else p.theirs = { h: st.stage.spawnMesh(rsBannerMesh(), HIDDEN), t: 2, down: false };
  }
  if (taken && p.theirs && !p.theirs.down) {
    p.theirs.down = true;
    p.theirs.t = 0;
  }
  if (p.theirs) {
    p.theirs.t += dt;
    if (p.theirs.down) {
      const k = clamp01(p.theirs.t / 1.4);
      if (k >= 1) {
        p.theirs.h.release();
        p.theirs = null;
      } else {
        const s = k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2;
        p.theirs.h.setMatrix(place(p.x, top - (POLE_H - BANNER_HOIST - 0.3) * easeInOut(k), p.z, p.yaw, s, s, s, M));
      }
    } else p.theirs.h.setMatrix(place(p.x, top, p.z, p.yaw, 1, 1, 1, M));
  }
  if (taken) {
    p.ours ??= { h: st.stage.spawnMesh(flagBannerMesh(colourOf(st), 0.5), HIDDEN), t: 0 };
    p.ours.t += dt;
    const k = clamp01((p.ours.t - (p.theirs ? 1.2 : 0)) / 1.8);
    const hoist = FLAG.hoist * OURS_K;
    const s = (k < 0.12 ? k / 0.12 : 1) * OURS_K;
    p.ours.h.setMatrix(k <= 0 ? HIDDEN : place(p.x, top - hoist - (POLE_H - hoist - 0.4) * (1 - easeOut(k)), p.z, p.yaw, s, s, s, M));
  }
}

function drawCamp(st: State, d: Drawn, signals: Signals): void {
  const M = st.m;
  const done = st.done.has(d.p.id);
  const f = d.fire;
  if (f) {
    const seconds = signals.time.seconds;
    const dark = clamp01(1 - signals.time.light);
    const cam = appView()?.getCamera?.();
    const eye = cam ? (cam.yaw * Math.PI) / 180 : Math.PI / 4;
    const drawing = Math.floor(onTwos(seconds) * 6);
    const planes = rough() ? 1 : 2;
    while (f.flames.length < planes * 3) f.flames.push(st.stage.spawnMesh(flameMesh(f.flames.length % 3), HIDDEN));
    const lv = 0.75 + 0.45 * dark;
    for (let q = 0; q < f.flames.length; q++) {
      const h = f.flames[q]!;
      const plane = Math.floor(q / 3), k = q % 3;
      if (done || plane >= planes || drawing % 3 !== k) {
        h.setMatrix(HIDDEN);
        continue;
      }
      const tall = 0.95 * lv * (0.9 + 0.2 * (((drawing * 13 + plane) % 10) / 10));
      h.setMatrix(place(f.x, f.y + FIRE_Y, f.z, eye + plane * (Math.PI / 2), 0.6 * lv, tall, 0.6, M));
      h.setParams(1);
    }
    if (!rough() && !done) {
      f.glow ??= st.stage.spawnMesh(firelightMesh(), HIDDEN);
      f.glow.setMatrix(place(f.x, f.y + FIRE_Y * 0.7, f.z, 0, 2, 1.6, 2, M));
      f.glow.setParams(0.04 + 0.2 * dark * dark);
    } else f.glow?.setMatrix(HIDDEN);
  }
  // On the strand: all three till the band puts out, then the one left behind.
  const out = st.out.has(d.p.id) || done;
  const seconds = signals.time.seconds;
  d.hulls.forEach((h, i) => {
    if (!h.afloat && out && i !== 0) return h.h.setMatrix(HIDDEN);
    const bob = h.afloat ? Math.sin(seconds * 1.1 + i * 1.7) * 0.04 : 0;
    h.h.setMatrix(place(h.x, h.y + bob, h.z, h.yaw, 1, 1, 1, M));
  });
  if (done && d.chest) {
    d.chest.release();
    d.chest = null;
  }
  if (done && d.p.kind === 'raider-camp' && !st.blasted.has(d.p.id)) {
    st.blasted.add(d.p.id);
    fellTents(st, d.p);
  }
}

/** A done camp's tents, still standing: blasted to rubble. */
function fellTents(st: State, p: WorldPlace): void {
  const w = st.world;
  const mischief = mischiefOf(st.stage);
  if (!w || !mischief) return;
  const [x0, z0, x1, z1] = p.box;
  for (let z = z0; z < z1; z++) {
    for (let x = x0; x < x1; x++) {
      for (let y = 0; y < 6; y++) {
        const b = w.blocks.get(key(x, y, z));
        if (b?.kind === 'stall' && !b.ruin) mischief.blastNow([x + 0.5, y * CELL_H + 0.4, z + 0.5], TENT_BLAST);
      }
    }
  }
}

function read(st: State): WorldPlace[] {
  const empire = empireOf(st.stage);
  const api = empire ? contentOf(empire, places) : null;
  if (!empire || !api) return [];
  const bands = contentOf(empire, longships)?.bands ?? {};
  const list = api.all().filter(isShown);
  st.taken = new Set(list.filter((p) => api.taken(p.id)).map((p) => p.id));
  st.done = new Set(list.filter((p) => api.done(p.id)).map((p) => p.id));
  st.out = new Set(list.filter((p) => p.kind === 'raider-camp' && !!bands[bandOf(p.id)]).map((p) => p.id));
  return list;
}

export default defineSystem<State>({
  id: 'lights.guarded-places',
  create: (ctx) => ({ stage: ctx.stage, m: new Array(16).fill(0) as Mat4, world: null, drawn: new Map(), taken: new Set(), done: new Set(), out: new Set(), blasted: new Set(), said: new Set(), readIn: 0 }),
  sync(st, next) {
    st.world = next.shape.world;
  },
  update(st, dt, signals) {
    if ((st.readIn -= dt) <= 0) {
      st.readIn = READ;
      const list = read(st);
      const f = lifeFocus();
      for (const p of list) {
        const far = f ? Math.hypot(p.x - f.x, p.z - f.z) : 0;
        const near = !f || far <= STREAM;
        const line = nearLine(p);
        if (f && line && far <= NEAR && !st.said.has(p.id) && !st.taken.has(p.id) && !st.done.has(p.id)) {
          st.said.add(p.id);
          passLine(st.stage, { key: `guarded:${p.id}`, text: cap(t(line, { name: placeName(p) })), life: 6 });
        }
        const d = st.drawn.get(p.id);
        if (near && !d) st.drawn.set(p.id, spawn(st, p));
        else if (!near && d) {
          release(d);
          st.drawn.delete(p.id);
        }
      }
    }
    for (const d of st.drawn.values()) {
      drawFlag(st, d, dt, signals);
      drawCamp(st, d, signals);
    }
  },
  dispose(st) {
    for (const d of st.drawn.values()) release(d);
    st.drawn.clear();
  },
});
