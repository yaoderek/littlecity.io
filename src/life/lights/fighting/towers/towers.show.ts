// The lookout towers as they are seen (World 11), from ./towers.rules.ts. Owner: World.
//
// - THE BEACON. On each tower's top stands its brazier (the Red Sails' watchfire basket on its tripod,
//   @/parts/lights/nations, small) with a low fire in it. While the tower sees her it FLARES: the flames stand
//   twice as tall and its glow spreads (eased up and down over a second, never popped). Taken, it is out. If the
//   tower's top is blasted away, the brazier goes with it.
// - ITS PEOPLE'S BANNER on a short pole beside the brazier: the Red Sails' stripes, or the Grey Court's grey. Taken,
//   theirs comes down and hers goes up (as a taken outpost's: ../../places/guarded.show.ts).
// - WORDS. The first time a tower sees her while none is taken yet, the hint is said once on the passing line
//   ("A lookout tower has seen you! Blast its guns to take it."); a tower taken is said at the top as the helm's own
//   caption ("Tower taken", as a conquest is: ../conquest); a pay chest on the passing line.
// - THE MISSION. While a tower she has been seen by stands, the Missions have a row for it (../../todo.ts): "Take
//   the lookout tower", then "Take lookout towers (n of 3 for a pay chest)", at the nearest such tower.
// - THE HAND. The first time that row comes in a sitting, the guide's hand (Free build's tutorial hand: its look
//   and its bounce are ui.css's `.lc-tutor-hand`; its drawing is src/ui/icons.ts `point`, which life may not
//   import, so it is repeated here) points down at the tower's top for HAND seconds, at the helm, while it is on the
//   screen.
//
// Streamed by distance: a tower's brazier and banner are drawn only while the middle of the view is within STREAM
// of it (@/life/focus), so the far towers cost nothing. Nothing here is saved.

import { CELL_H, key } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { World } from '@/core/world';
import type { EyePose } from '@/render/api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { firelightMesh, flameMesh } from '@/life/mischief/meshes';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { flagBannerMesh } from '@/parts/lights/flag';
import { BANNER_HOIST, FIRE_Y, POLE_H, rsBannerMesh, rsPoleMesh, watchfireMesh } from '@/parts/lights/nations';
import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { FLAG } from '@/style/flag';
import { RAMPS, PALETTE } from '@/style/palette';
import type { WorldPlace } from '@/world/big/places';
import { TOWER_WATCH, towerSite, type People } from '@/world/big/towers';
import { dropsOf, Footing } from '@/life/mischief/drops';
import { empireOf } from '../../empire';
import { nationsOf } from '../../nations/show';
import { eyeToScreen } from '../../sea/eye';
import { sayAtSea, seaOf } from '../../sea/show';
import { passLine } from '../../tag/passing';
import { addTodos } from '../../todo';
import { lookingFrom } from '../sight';
import { appView, rough } from '../../view';
import lines from './towers.lines';
import towers, { TOWER, type Towers } from './towers.rules';
import { onPage, seaLayer } from '@/life/page';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Columns from the middle of the view within which a tower's beacon and banner are drawn. */
const STREAM = 140;
/** Seconds between two reads of the towers' states. */
const READ = 0.3;
/**
 * The brazier's size on a tower top (its tripod is 1.6 tall on the ground), and its fire's at rest and flared. (World
 * 10b: big enough to read from the helm 18 columns off, where its guns open on her.)
 */
const BRAZIER = 0.95;
const FIRE = { rest: 1.2, flare: 3.0, ease: 1.1 } as const;
/** The pole's size on a tower top (the Red Sails' is POLE_H tall on the ground), and where it stands off the middle. */
const POLE_K = 0.95;
const POLE_OFF = 0.42;
/** The Grey Court's banner: slate grey with a pale band at the hoist and a white tower on it. */
const GREY = { field: '#8b9099', band: '#e9e6df', tower: '#f4f1ea' } as const;
/** Seconds the hand points at the first tower. */
const HAND = 14;

interface Drawn {
  p: WorldPlace;
  people: People;
  /** The tower's top piece and where the brazier stands on it (world units), or null: no tower there. */
  top: { cell: number; x: number; y: number; z: number } | null;
  base: InstanceHandle | null;
  flames: InstanceHandle[];
  glow: InstanceHandle | null;
  /** The flare, eased: 0 at rest, 1 flared. */
  flare: number;
  pole: InstanceHandle | null;
  theirs: { h: InstanceHandle; t: number; down: boolean } | null;
  ours: { h: InstanceHandle; t: number } | null;
  yaw: number;
  /** (Fighting 39) Its top gives way: brazier, pole and banner fall with it. */
  foot: Footing | null;
}

interface State {
  stage: LifeStage;
  m: Mat4;
  world: World | null;
  drawn: Map<string, Drawn>;
  readIn: number;
  /** News said (`id@what@at`). */
  said: Set<string>;
  hinted: boolean;
  hand: { el: HTMLElement; id: string; t: number } | null;
  handDone: boolean;
  untodo: (() => void) | null;
}

const towersOf = (stage: LifeStage): Towers | null => {
  const e = empireOf(stage);
  return e ? contentOf(e, towers) : null;
};
const peopleOf = (p: WorldPlace): People => towerSite(p.id)?.people ?? 'red-sails';

/** The tower's top: its highest tower piece at its column, standing or not. */
function topOf(w: World | null, p: WorldPlace): Drawn['top'] {
  if (!w) return null;
  for (let y = 40; y >= 1; y--) {
    const c = key(p.x, y, p.z);
    const b = w.blocks.get(c);
    if (b?.kind === 'tower') return { cell: c, x: p.x + 0.5, y: (y + 1) * CELL_H, z: p.z + 0.5 };
  }
  return null;
}

function spawn(st: State, p: WorldPlace, api: Towers): Drawn {
  const people = peopleOf(p);
  const top = topOf(st.world, p);
  const taken = api.taken(p.id);
  const d: Drawn = { p, people, top, base: null, flames: [], glow: null, flare: 0, pole: null, theirs: null, ours: null, yaw: 0, foot: null };
  if (!top) return d;
  d.foot = new Footing(st.stage, [top.x, top.y, top.z]);
  if (!dropsOf(st.stage).sound(d.foot.on)) return d;
  raise(st, d, top, taken);
  return d;
}

/** What stands on the tower's top. */
function raise(st: State, d: Drawn, top: NonNullable<Drawn['top']>, taken: boolean): void {
  const { p, people } = d;
  d.base = st.stage.spawnMesh(watchfireMesh(), place(top.x, top.y, top.z, (p.x * 7.3 + p.z) % 6.28, BRAZIER, BRAZIER, BRAZIER, st.m));
  const px = top.x + POLE_OFF, pz = top.z - POLE_OFF;
  d.pole = st.stage.spawnMesh(rsPoleMesh(), place(px, top.y, pz, 0, POLE_K, POLE_K, POLE_K, st.m));
  if (!taken) d.theirs = { h: st.stage.spawnMesh(people === 'red-sails' ? rsBannerMesh() : greyBannerMesh(), HIDDEN), t: 2, down: false };
  else d.ours = { h: st.stage.spawnMesh(flagBannerMesh(colourOf(st), 0.5), HIDDEN), t: 9 };
}

function release(d: Drawn): void {
  letDown(d);
  d.foot?.release();
}

/** Its own handles let go. */
function letDown(d: Drawn): void {
  d.base?.release();
  for (const h of d.flames) h.release();
  d.glow?.release();
  d.pole?.release();
  d.theirs?.h.release();
  d.ours?.h.release();
  d.flames = [];
  d.base = d.glow = d.pole = d.theirs = d.ours = null;
}

/** What falls when the top goes, as it stands now. */
function fallen(st: State, d: Drawn, top: NonNullable<Drawn['top']>, taken: boolean): Parameters<Footing['stands']>[0] extends () => infer R ? R : never {
  const px = top.x + POLE_OFF, pz = top.z - POLE_OFF, head = top.y + (POLE_H - 0.06) * POLE_K;
  const colour = colourOf(st);
  return [
    { mesh: watchfireMesh, at: place(top.x, top.y, top.z, (d.p.x * 7.3 + d.p.z) % 6.28, BRAZIER, BRAZIER, BRAZIER, new Array<number>(16)) },
    { mesh: rsPoleMesh, at: place(px, top.y, pz, 0, POLE_K, POLE_K, POLE_K, new Array<number>(16)) },
    { mesh: () => (taken ? flagBannerMesh(colour, 0.5) : d.people === 'red-sails' ? rsBannerMesh() : greyBannerMesh()), at: place(px, head - (taken ? FLAG.hoist * POLE_K : 0), pz, d.yaw, POLE_K, POLE_K, POLE_K, new Array<number>(16)), cloth: true },
  ];
}

/**
 * The Grey Court's banner, flying to +X from its hoist (y = 0 down to −BANNER_HOIST), the Red Sails' banner's size:
 * a slate-grey field, a pale band at the hoist, a white tower on both faces, the fly cut square. It ripples (sway).
 */
function greyBannerMesh(): MeshData {
  return cached('grey-court-banner', () => {
    const b = new MeshBuilder({ ink: 'grey-court-banner' });
    const hoist = BANNER_HOIST, fly = 0.95;
    const strips = 10;
    const pt = (t: number, v: number, side: number): Vec3 => [t * fly, -v * hoist - t * t * hoist * 0.16, Math.sin(t * Math.PI * 2.2) * 0.05 * (0.25 + t) + side * 0.005];
    b.setPattern(PATTERN.cloth);
    b.setSway((x) => Math.min(1, Math.max(0, x / fly)));
    for (let i = 0; i < strips; i++) {
      const t0 = i / strips, t1 = (i + 1) / strips;
      b.setInk(i === 0 ? 'band' : 'field').setColor(i === 0 ? GREY.band : GREY.field);
      b.quad(pt(t0, 1, 1), pt(t1, 1, 1), pt(t1, 0, 1), pt(t0, 0, 1));
      b.quad(pt(t0, 0, -1), pt(t1, 0, -1), pt(t1, 1, -1), pt(t0, 1, -1));
    }
    b.setInk('tower').setColor(GREY.tower).setPattern(PATTERN.none);
    const tower: [number, number][] = [[0.42, 0.78], [0.42, 0.36], [0.38, 0.36], [0.38, 0.22], [0.46, 0.22], [0.46, 0.3], [0.52, 0.3], [0.52, 0.22], [0.6, 0.22], [0.6, 0.36], [0.56, 0.36], [0.56, 0.78]];
    for (const side of [1, -1]) {
      const pts = tower.map(([u, v]) => pt(u, v, side * 2.2));
      b.polygon(side > 0 ? [...pts].reverse() : pts);
    }
    b.setSway(0);
    return b.build();
  });
}

const colourOf = (st: State): number => nationsOf(st.stage)?.colour() ?? 0;

/** The brazier's fire: low at rest, flared while the tower sees her, out once it is taken or its top is gone. */
function drawFire(st: State, d: Drawn, api: Towers, dt: number, signals: Signals): void {
  const top = d.top;
  const taken = api.taken(d.p.id), out = taken;
  if (top && d.foot) {
    if (!d.foot.stands(() => fallen(st, d, top, taken), () => letDown(d))) return;
    if (!d.base) raise(st, d, top, taken);
  }
  const want = api.watching(d.p.id) ? 1 : 0;
  d.flare += Math.sign(want - d.flare) * Math.min(Math.abs(want - d.flare), dt / FIRE.ease);
  if (!top) return;
  const seconds = signals.time.seconds;
  const dark = clamp01(1 - signals.time.light);
  const cam = appView()?.getCamera?.();
  const eye = cam ? (cam.yaw * Math.PI) / 180 : Math.PI / 4;
  const drawing = Math.floor(onTwos(seconds) * 6);
  const planes = rough() ? 1 : 2;
  while (d.flames.length < planes * 3) d.flames.push(st.stage.spawnMesh(flameMesh(d.flames.length % 3), HIDDEN));
  const k = easeInOut(clamp01(d.flare));
  const size = (FIRE.rest + (FIRE.flare - FIRE.rest) * k) * (0.85 + 0.3 * dark) * BRAZIER;
  const fy = top.y + FIRE_Y * BRAZIER;
  for (let q = 0; q < d.flames.length; q++) {
    const h = d.flames[q]!;
    const plane = Math.floor(q / 3), n = q % 3;
    if (out || plane >= planes || drawing % 3 !== n) {
      h.setMatrix(HIDDEN);
      continue;
    }
    const tall = size * (0.9 + 0.2 * (((drawing * 13 + plane) % 10) / 10)) * 1.5;
    h.setMatrix(place(top.x, fy, top.z, eye + plane * (Math.PI / 2), size, tall, size, st.m));
    h.setParams(1);
  }
  if (!rough() && !out) {
    d.glow ??= st.stage.spawnMesh(firelightMesh(), HIDDEN);
    const g = 1.2 + 1.5 * k;
    d.glow.setMatrix(place(top.x, fy + 0.3, top.z, 0, g, g * 0.8, g, st.m));
    d.glow.setParams(0.04 + 0.14 * k + 0.16 * dark * dark);
  } else d.glow?.setMatrix(HIDDEN);
}

/** Their banner on the pole, turned to the wind; taken, theirs comes down and hers goes up. */
function drawFlag(st: State, d: Drawn, api: Towers, dt: number, signals: Signals): void {
  const top = d.top;
  if (!top || !d.base) return;
  const px = top.x + POLE_OFF, pz = top.z - POLE_OFF;
  const w = signals.wind(px, pz);
  let dd = -Math.atan2(w.dirZ, w.dirX) - d.yaw;
  dd = Math.atan2(Math.sin(dd), Math.cos(dd));
  d.yaw += dd * Math.min(1, dt * 0.6);
  const head = top.y + (POLE_H - 0.06) * POLE_K;
  const taken = api.taken(d.p.id);
  if (taken && d.theirs && !d.theirs.down) {
    d.theirs.down = true;
    d.theirs.t = 0;
  }
  if (d.theirs) {
    d.theirs.t += dt;
    if (d.theirs.down) {
      const k = clamp01(d.theirs.t / 1.4);
      if (k >= 1) {
        d.theirs.h.release();
        d.theirs = null;
      } else {
        const s = (k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2) * POLE_K;
        d.theirs.h.setMatrix(place(px, head - (POLE_H - BANNER_HOIST - 0.3) * POLE_K * easeInOut(k), pz, d.yaw, s, s, s, st.m));
      }
    } else d.theirs.h.setMatrix(place(px, head, pz, d.yaw, POLE_K, POLE_K, POLE_K, st.m));
  }
  if (taken) {
    d.ours ??= { h: st.stage.spawnMesh(flagBannerMesh(colourOf(st), 0.5), HIDDEN), t: 0 };
    d.ours.t += dt;
    const k = clamp01((d.ours.t - (d.theirs ? 1.2 : 0)) / 1.8);
    const hoist = FLAG.hoist * POLE_K;
    const s = (k < 0.12 ? k / 0.12 : 1) * POLE_K;
    d.ours.h.setMatrix(k <= 0 ? HIDDEN : place(px, head - hoist - (POLE_H * POLE_K - hoist - 0.2) * (1 - easeOut(k)), pz, d.yaw, s, s, s, st.m));
  }
}

/** Said at the top as the helm's own caption (as a conquest is), else on the passing line. */
function announce(stage: LifeStage, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'towers', text, x: 0, y: 0, z: 0, life: 4 }, stage);
}

/** What happened at the towers, said once each. */
function sayNews(st: State, api: Towers): void {
  for (const n of api.news) {
    const k = `${n.id}@${n.what}@${n.at}`;
    if (st.said.has(k)) continue;
    st.said.add(k);
    if (n.what === 'seen' && !st.hinted && api.count().taken === 0) {
      st.hinted = true;
      passLine(st.stage, { key: 'towers:seen', text: lines.line('towers.seen'), life: 7 });
    } else if (n.what === 'taken') announce(st.stage, lines.line('towers.taken'));
    else if (n.what === 'chest') passLine(st.stage, { key: 'towers:chest', text: lines.line('towers.chest'), life: 6 });
  }
}

/** Where the Missions point: the nearest tower that has seen her and stands, from her boat (else the view's middle). */
function nextTower(st: State, api: Towers): WorldPlace | null {
  const b = seaOf(st.stage)?.voyage.boat ?? lifeFocus();
  return b ? api.next(b.x, b.z) : null;
}

/** The guide's hand (see the header): a white glove pointing down, the tutorial's. */
const GLOVE =
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
  `<path d="M15.4 4.2 L33.6 4.4 L33.2 10.6 L15.6 10.4 Z" fill="${RAMPS.roof[1]}"/>` +
  `<path d="M16 10.6 L33 10.8 Q37.6 17.4 35.6 24.8 Q33.6 30.4 27.8 30.6 L26.2 30.4 L26.2 41.8 Q26 45.6 22.8 45.6 Q19.6 45.6 19.6 41.8 L19.6 29.6 Q14.2 28.6 13.4 23.2 Q9.6 21.4 11.4 17.4 Q13.4 14.8 16.4 16.8 Z" fill="${PALETTE.white}"/>` +
  `<path stroke-width="1.2" d="M26.4 24.6 Q30.6 25.8 35 23.6 M26.8 19.4 Q31 20.8 35.8 18.6 M16.4 16.8 Q16.8 20.6 19.6 22.6 M19.6 29.6 L19.6 25.6"/></svg>`;

function drawHand(st: State, api: Towers, dt: number): void {
  const layer = seaLayer();
  const voyage = seaOf(st.stage)?.voyage;
  const view = appView();
  const eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
  if (!st.hand && !st.handDone && layer && voyage?.helm && api.count().taken === 0) {
    const p = nextTower(st, api);
    if (p) {
      const el = document.createElement('div');
      el.className = 'lc-tutor-hand lc-guide-hand';
      el.dataset.ui = 'tower-hand';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = GLOVE;
      el.style.pointerEvents = 'none';
      layer.appendChild(el);
      st.hand = { el, id: p.id, t: 0 };
    }
  }
  const h = st.hand;
  if (!h) return;
  // (Not over a new area's name, and its time not spent under it.)
  if (seaOf(st.stage)?.discovering) return void (h.el.hidden = true);
  h.t += dt;
  const d = st.drawn.get(h.id);
  if (h.t > HAND || api.taken(h.id) || !voyage?.helm || !layer) {
    h.el.remove();
    st.hand = null;
    st.handDone = true;
    return;
  }
  const top = d?.top;
  const w = view?.canvas?.clientWidth ?? 0, ht = view?.canvas?.clientHeight ?? 0;
  const over = top && eye ? eyeToScreen(eye, [top.x, top.y + 1.4, top.z], w, ht) : null;
  // Its fingertip (the glove's, at the bottom middle of its 56 px box) just over the tower's top; with the top too
  // near the screen's top, from below at its foot, the glove turned up (the guide's own way: guide.css).
  const up = !!over && over[1] < 70;
  const at = up && top && eye ? eyeToScreen(eye, [top.x, top.y - 3.2, top.z], w, ht) : over;
  const on = !!at && at[0] > 0 && at[0] < w && at[1] > (onPage('lc-foe-bar-up') ? 90 : 0) && at[1] < ht;
  h.el.hidden = !on;
  h.el.classList.toggle('lc-guide-hand-up', up);
  if (at && on) h.el.style.transform = `translate(${Math.round(at[0] - 28)}px, ${Math.round(up ? at[1] + 6 : at[1] - 56)}px)`;
}

export default defineSystem<State>({
  id: 'lights.fighting.towers',
  order: 46,
  create: (ctx) => {
    const st: State = { stage: ctx.stage, m: new Array(16).fill(0) as Mat4, world: null, drawn: new Map(), readIn: 0, said: new Set(), hinted: false, hand: null, handDone: false, untodo: null };
    st.untodo = addTodos(ctx.stage, () => {
      const api = towersOf(st.stage);
      const p = api && nextTower(st, api);
      if (!api || !p) return [];
      const n = api.count().taken;
      const text = n === 0 ? lines.line('towers.mission') : lines.line('towers.mission-n', { n: n % TOWER.chest.every, of: TOWER.chest.every });
      // (Fighting 16) A standing tower that has seen her, with her ship in its sight: the Missions' first line ashore too.
      const b = lookingFrom(st.stage);
      const lead = !!b && !api.taken(p.id) && Math.hypot(p.x - b.x, p.z - b.z) <= TOWER_WATCH.sight + 6;
      // (Home 44) Only in its sight: to knock out some, any of them, is a hunt (../../sea/hunts).
      if (!lead) return [];
      return [{ id: 'towers', text, picture: 'tower', at: { x: p.x, z: p.z }, hint: lines.line('towers.hint'), lead }];
    });
    return st;
  },
  sync(st, next) {
    st.world = next.shape.world;
  },
  update(st, dt, signals) {
    const api = towersOf(st.stage);
    if (!api) return;
    if ((st.readIn -= dt) <= 0) {
      st.readIn = READ;
      sayNews(st, api);
      const f = lifeFocus();
      for (const p of api.all()) {
        const near = !f || Math.hypot(p.x - f.x, p.z - f.z) <= STREAM;
        const d = st.drawn.get(p.id);
        if (near && !d) st.drawn.set(p.id, spawn(st, p, api));
        else if (!near && d) {
          release(d);
          st.drawn.delete(p.id);
        }
      }
    }
    for (const d of st.drawn.values()) {
      drawFire(st, d, api, dt, signals);
      drawFlag(st, d, api, dt, signals);
    }
    drawHand(st, api, dt);
  },
  dispose(st) {
    for (const d of st.drawn.values()) release(d);
    st.drawn.clear();
    st.hand?.el.remove();
    st.untodo?.();
  },
});
