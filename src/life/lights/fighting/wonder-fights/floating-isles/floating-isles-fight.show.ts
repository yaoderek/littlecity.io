// The Floating Isles' fight as it is seen (Fighting 25), drawn from its rules (./floating-isles.rules.ts) and nothing else.
//
//   an isle      struck, its chain shivers and chips fly; broken, the isle shudders and leans, comes down into the sea with all that stands on
//                it (./move.ts), rocks and lies there, its village just over the water. Won, they rise again, chains and all.
//   the gliders  canvas and ribs (./gliders.meshes.ts): round their isle's roofs, then down over her. Shot, one spins into the sea and
//                its flyer comes down by parachute.
//   the bombs    each one's round on the water fills as its time runs out (../signs.ts); chevrons run along a row the way they fall,
//                and out through a ring's gap. The wave of an isle is the Colossus's (../water.ts), with foam chevrons by her bow.
//   words        few: ./floating-isles.lines.ts. The bar is the three isles to bring down. Red pins stand over the chains (../../pins).

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { wakeRing } from '@/life/boats/afloat';
import { Fx, splashAt } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { bossAt, soundAt } from '@/life/lights/sound/hooks';
import { addTodos } from '@/life/lights/todo';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { flameMesh, powderSmokeMesh } from '@/parts/lights/battle';
import { addFoeBar, type BarFoe } from '../../bar/bar';
import { hitAt } from '../../blast/hit';
import { claimFlesh, type FleshHit } from '../../kraken/flesh';
import { rubbleMesh } from '../colossus/colossus.meshes';
import { clamp01, wrap } from '../fights';
import { ballMesh } from '../iron.meshes';
import { Pool, Signs } from '../signs';
import { plunge, spray, Waves } from '../water';
import wonderFights from '../wonder-fights.rules';
import isles, { ISLE_FIGHT, offEnd, OWNER, type Glider, type Isles as Api, type IslesNow, type IslesTold } from './floating-isles.rules';
import lines from './floating-isles.lines';
import { chuteMesh, gliderMesh, gliderShade, surfMesh } from './gliders.meshes';
import { stagedIsles, type Hangs } from './acting';
import { Isles } from './move';
import { HUNG, LIT, MIDDLE, RING } from './place';

const NEAR = 170;
/** Seconds a bomb is in the air. */
const FALLS = 0.62;
/** Seconds its empty bar stands once they give in. */
const LAST = 1.2;

interface State {
  stage: LifeStage;
  fx: Fx;
  signs: Signs;
  waves: Waves | null;
  moved: Isles;
  wings: [Pool, Pool];
  bombs: Pool;
  chutes: Pool;
  shades: Pool;
  surf: Pool;
  /** Each glider's lean, eased. */
  bank: WeakMap<Glider, number>;
  jumped: { x: number; y: number; z: number; t: number }[];
  shown: boolean;
  seen: WeakSet<IslesTold>;
  lowSaid: boolean;
  phase: string;
  boss: number;
  api: Api | null;
  untodo: (() => void) | null;
  unbar: (() => void) | null;
  m: number[];
  hangs: Hangs;
}
const fighting = (k: Readonly<IslesNow>): boolean => k.phase !== 'asleep' && k.phase !== 'won' && k.phase !== 'rise';

/** The bar: the three isles nearest to coming down, each a part. */
export function barOfIsles(api: Api | null, name: string): BarFoe | null {
  const k = api?.now;
  if (!api || !k || !(fighting(k) || (k.phase === 'rise' && k.pt < LAST))) return null;
  const worst = [...k.chains].sort((a, b) => b - a).slice(0, ISLE_FIGHT.need);
  return {
    id: 'floating-isles', prefix: `${OWNER}-`, name, x: MIDDLE.x, z: MIDDLE.z,
    parts: worst.map((c, i) => ({ id: `isle-${i}`, left: Math.max(0, 1 - c) * api.of, of: api.of, gone: c >= 1 })), last: null, act: null,
  };
}

function hideAll(st: State): void {
  if (!st.shown) return;
  st.shown = false;
  st.moved.release();
  for (const p of [...st.wings, st.bombs, st.chutes, st.shades, st.surf]) {
    p.begin();
    p.end();
  }
  st.signs.begin();
  st.signs.end();
  st.waves?.draw([]);
}

function drawIsles(st: State, k: Readonly<IslesNow>, t: number): void {
  st.surf.begin();
  for (const h of HUNG) {
    if (h.i === LIT) continue;
    const down = k.down.includes(h.i), now = k.falling === h.i, way = Math.atan2(h.x - MIDDLE.x, h.z - MIDDLE.z);
    let y = 0, tilt = 0;
    if (now && k.phase === 'creak') {
      // It strains, leans, and slips a little at a time.
      const u = clamp01(k.pt / ISLE_FIGHT.creaks);
      tilt = 0.05 * u + 0.012 * Math.sin(t * 31) * u;
      y = 0.25 * u + 0.05 * Math.sin(t * 43) * u;
    } else if (now && k.phase === 'crash') {
      const u = clamp01(k.pt / ISLE_FIGHT.drops), after = Math.max(0, k.pt - ISLE_FIGHT.drops);
      y = 0.25 + (h.falls - 0.25) * u ** 2.4 + (after > 0 ? 1.5 * Math.exp(-after * 1.5) * Math.sin(after * 4.2) : 0);
      tilt = 0.05 * Math.exp(-after * 0.8) * Math.cos(after * 3) * (after > 0 ? 1 : 1);
    } else if (k.phase === 'rise' && down) {
      const u = easeInOut(clamp01((k.pt - 0.6 - 0.25 * k.down.indexOf(h.i)) / (ISLE_FIGHT.rises - 1.6)));
      y = h.falls * (1 - u);
      tilt = 0.02 * Math.sin(u * Math.PI) * Math.sin(t * 2);
    } else if (down) {
      y = h.falls + 0.16 * Math.sin(t * 0.8 + h.i);
      tilt = 0.012 * Math.sin(t * 0.6 + h.i * 2);
    }
    // Foam where the sea meets its rock, wider or narrower as it lies deep.
    const wade = y - h.point + SEA_Y;
    if (wade > 0.4) {
      const size = (Math.min(h.r - 0.4, wade + 0.4) + 0.25) * (1 + 0.025 * Math.sin(t * 1.7 + h.i));
      st.surf.next()?.setMatrix(place(h.x, SEA_Y + 0.05, h.z, h.i * 1.3 + t * 0.03, size, 1, size, st.m));
    }
    const hit = Math.max(0, 1 - (k.t - k.hitAt[h.i]!) / 0.5);
    st.moved.pose(h.i, y, tilt, way, fighting(k) && hit > 0 ? 0.13 * hit * Math.sin(t * 58) : 0);
  }
  st.surf.end();
  st.moved.end();
}

function drawGliders(st: State, k: Readonly<IslesNow>, dt: number): void {
  for (const p of st.wings) p.begin();
  st.shades.begin();
  for (const g of k.gliders) {
    if (g.shot && g.y < SEA_Y - 1) continue;
    if (g.y < 9) {
      const s = st.shades.next(), size = 0.95 - 0.04 * g.y;
      s?.setMatrix(place(g.x, SEA_Y + 0.03, g.z, Math.atan2(g.vx, g.vz), size, 1, size, st.m));
      s?.setParams(0.42 * (1 - g.y / 9) + 0.08);
    }
    const h = st.wings[g.home % 2]!.next();
    const yaw = Math.atan2(g.vx, g.vz), flat = Math.hypot(g.vx, g.vz);
    // (It leans into its turn, by how fast its way swings round.)
    const last = (g as { yawWas?: number }).yawWas ?? yaw, turn = dt > 0 ? wrap(yaw - last) / dt : 0;
    (g as { yawWas?: number }).yawWas = yaw;
    const was = st.bank.get(g) ?? 0, bank = was + (Math.max(-0.75, Math.min(0.75, -turn * 0.5)) - was) * Math.min(1, dt * 5);
    st.bank.set(g, bank);
    const spin = g.shot ? (k.t - g.shot) * 7 : 0;
    h?.setMatrix(fly(g.x, SEA_Y + g.y, g.z, yaw + spin, Math.atan2(g.vy, Math.max(1, flat)) * 0.7 - (g.shot ? 0.7 : 0), bank + spin * 0.2, 0.95, st.m));
    if (g.shot && Math.floor(k.t * 14) !== Math.floor((k.t - dt) * 14)) puff(st, g.x, SEA_Y + g.y, g.z, 0.8, 1.1);
  }
  for (const p of st.wings) p.end();
  st.shades.end();
  // Who jumped.
  st.chutes.begin();
  st.jumped = st.jumped.filter((j) => (j.t += dt) < 9);
  for (const j of st.jumped) {
    const y = Math.max(SEA_Y - 0.25 - Math.max(0, j.t - 7) * 0.9, j.y + 1.2 - j.t * 0.85), open = easeOut(clamp01(j.t / 0.5));
    st.chutes.next()?.setMatrix(place(j.x + Math.sin(j.t * 0.9) * 0.5, y, j.z + j.t * 0.18, 0.4 * Math.sin(j.t), 0.8 * open, 0.8 * open, 0.8 * open, st.m));
  }
  st.chutes.end();
}

function drawBombs(st: State, k: Readonly<IslesNow>): void {
  st.bombs.begin();
  if (k.phase === 'raid') for (const d of k.drops) {
    const u = (k.pt - (d.at - FALLS)) / FALLS;
    if (d.fell || u < 0 || u > 1) continue;
    const big = d.r > 2.4 ? 0.62 : 0.36, high = 5.2;
    st.bombs.next()?.setMatrix(fly(d.x, SEA_Y + high * (1 - u * u), d.z, u * 3, u * 4, 0, big, st.m));
  }
  st.bombs.end();
}

function drawSigns(st: State, k: Readonly<IslesNow>, her: { x: number; z: number; heading: number } | null, t: number): void {
  const g = st.signs;
  g.begin();
  if (k.phase === 'raid') {
    for (const d of k.drops) if (!d.fell) g.mark(d.x, d.z, d.r, clamp01(k.pt / d.at));
    for (const l of k.lanes) {
      const a = Math.atan2(l.x1 - l.x0, l.z1 - l.z0);
      for (let j = 0; j < 3; j++) {
        const u = (t * 0.7 + j / 3) % 1;
        if (k.pt < k.signs) g.chevron(l.x0 + (l.x1 - l.x0) * u, l.z0 + (l.z1 - l.z0) * u, a, 0.8 * Math.sin(u * Math.PI) ** 0.5);
      }
    }
    if (k.gap && k.pt < k.ends) for (let j = 0; j < 3; j++) {
      const u = (t * 0.9 + j / 3) % 1, q = 2.8 + u * 5;
      g.chevron(k.gap.x + Math.sin(k.gap.a) * q, k.gap.z + Math.cos(k.gap.a) * q, k.gap.a, 1.15 * Math.sin(u * Math.PI) ** 0.5);
    }
  }
  // An isle comes down: foam chevrons by her bow, toward where its wave comes from.
  const wave = k.waves[k.waves.length - 1], f = k.falling !== null && !k.down.includes(k.falling) ? HUNG[k.falling]! : null, from = f ?? wave;
  if (f) g.round(f.x, f.z, 4.6, k.phase === 'crash' ? 1 : clamp01(k.pt / ISLE_FIGHT.creaks) * 0.95, 4 + clamp01(k.pt / 2));
  if (her && from) {
    const dx = from.x - her.x, dz = from.z - her.z, d = Math.hypot(dx, dz) || 1;
    if ((f || (wave && wave.r < d - 0.5)) && d < ISLE_FIGHT.wave.to - 1) {
      const ok = offEnd(from.x, from.z, her.x, her.z, her.heading) <= ISLE_FIGHT.endOn;
      for (let j = 0; j < 3; j++) {
        const on = (t * 0.8 + j / 3) % 1, q = 2.6 + on * 3;
        g.chevron(her.x + (dx / d) * q, her.z + (dz / d) * q, Math.atan2(dx, dz), (ok ? 0.55 : 1) * Math.sin(on * Math.PI) ** 0.5);
      }
    }
  }
  g.end();
}

/** `steer`: a word to the hand at the helm: with nobody there (her crew fight on by themselves, Fighting 32) nothing is said. */
function caption(st: State, text: string, steer = false): void {
  if (steer && !seaOf(st.stage)?.voyage.helm) return;
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'isles', text, x: 0, y: 0, z: 0, life: 4 }, st.stage);
}
function puff(st: State, x: number, y: number, z: number, size: number, life: number, look = 1): void {
  st.fx.play(`smoke${look}`, () => powderSmokeMesh(look), life, (u, m) => {
    const s = size * easeOut(Math.min(1, u * 2.4)) * (1 - clamp01((u - 0.5) / 0.5));
    place(x, y + u * 1.4, z, x + u, Math.max(0.01, s), Math.max(0.01, s * 0.85), Math.max(0.01, s), m);
  });
}
/** Lumps of rock flung from (x, y, z). */
function chips(st: State, x: number, y: number, z: number, n: number, wide: number, up: number): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + x, life = 1.4, sp = wide * (0.5 + 0.5 * ((i * 0.618) % 1)), v = up * (0.6 + 0.4 * ((i * 0.37) % 1));
    st.fx.play('colossus-rubble', rubbleMesh, life, (u, m) => {
      const q = u * life, s = 0.24 + 0.1 * (i % 3);
      fly(x + Math.cos(a) * sp * q, Math.max(SEA_Y - 0.6, y + v * q - 4.9 * q * q), z + Math.sin(a) * sp * q, a + q * 4, q * 5, q * 3, s, m);
    });
  }
}
/** A bomb on the water. */
function burst(st: State, x: number, z: number, r: number): void {
  const big = r / 1.7;
  plunge(st.fx, st.stage, x, z, 0.62 * big);
  st.fx.play('isle-flash', flameMesh, 0.26, (u, m) => {
    const s = 2.2 * big * Math.sin(Math.min(1, u * 1.4) * Math.PI);
    place(x, SEA_Y + 0.2, z, x, Math.max(0.01, s), Math.max(0.01, s * 0.8), Math.max(0.01, s), m);
  });
  for (let i = 0; i < 3; i++) puff(st, x + Math.sin(i * 2.1) * 0.7 * big, SEA_Y + 0.7, z + Math.cos(i * 2.1) * 0.7 * big, 1.15 * big, 1.3, i);
}

function sayTold(st: State, api: Api): void {
  const k = api.now, stage = st.stage;
  for (const tl of api.told) {
    if (st.seen.has(tl)) continue;
    st.seen.add(tl);
    switch (tl.what) {
      case 'wake':
        caption(st, lines.line('isles.wake'));
        soundAt(stage, 'horn', { x: MIDDLE.x, z: MIDDLE.z }, { rate: 1.25 });
        soundAt(stage, 'horn', { x: MIDDLE.x, z: MIDDLE.z }, { rate: 1.5, wait: 0.5 });
        break;
      case 'sign':
        if (tl.first && tl.raid) caption(st, lines.line(`isles.${tl.raid}`), true);
        soundAt(stage, 'creak', tl, { rate: 1.5, gain: 0.9 });
        break;
      case 'bomb':
        burst(st, tl.x, tl.z, tl.r ?? 1.6);
        soundAt(stage, 'splash-big', tl, { rate: 1.25, gain: 0.8 });
        soundAt(stage, 'thunder-far', tl, { rate: 1.9, gain: 0.7 });
        break;
      case 'bite':
        hitAt(st.fx, stage, tl.x, SEA_Y + 0.6, tl.z);
        break;
      case 'rode':
        spray(st.fx, tl.x, tl.z, 14, 4.5, 1.6);
        soundAt(stage, 'splash', tl);
        break;
      case 'hit':
        chips(st, tl.x, SEA_Y + 2.4, tl.z, 5, 2.4, 5);
        puff(st, tl.x, SEA_Y + 2.2, tl.z, 0.9, 0.8);
        soundAt(stage, 'hit-stone', tl, { rate: 1.15 });
        break;
      case 'broke':
        chips(st, tl.x, SEA_Y + 3, tl.z, 14, 4, 8);
        for (let i = 0; i < 4; i++) puff(st, tl.x + Math.sin(i * 1.6), SEA_Y + 1 + i * 1.5, tl.z + Math.cos(i * 1.6), 1.5, 1.5, i);
        caption(st, lines.line('isles.falls'));
        soundAt(stage, 'hit-stone', tl, { gain: 1.4 });
        soundAt(stage, 'crumble', tl, { wait: 0.2, rate: 0.7, gain: 1.3 });
        soundAt(stage, 'creak', tl, { wait: 0.7, rate: 0.5, gain: 1.4 });
        break;
      case 'crash': {
        const left = ISLE_FIGHT.need - k.down.length;
        // (All round its rim: its village stands in the middle.)
        const rim = (HUNG[tl.isle ?? 0]?.r ?? 6) + 0.6;
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.3, x = tl.x + Math.sin(a) * rim, z = tl.z + Math.cos(a) * rim;
          splashAt(st.fx, stage, x, z, 1.5 + 0.5 * ((i * 0.618) % 1));
          spray(st.fx, x, z, 5, 8, 2, 1.5);
        }
        wakeRing(stage, tl.x, tl.z, rim, rim + 3, 2.6);
        soundAt(stage, 'splash-big', tl, { gain: 1.5, rate: 0.65 });
        soundAt(stage, 'thunder', tl, { rate: 0.7 });
        if (left > 0) caption(st, lines.line(left === 2 ? 'isles.two' : 'isles.one'));
        break;
      }
      case 'shot': {
        const g = k.gliders.filter((q) => q.shot).at(-1);
        for (let i = 0; i < 3; i++) puff(st, tl.x + i * 0.4 - 0.4, SEA_Y + 2.6, tl.z, 1.2, 1.1, i);
        soundAt(stage, 'hit-stone', tl, { rate: 1.6 });
        st.jumped.push({ x: tl.x, y: SEA_Y + (g?.y ?? 2.5), z: tl.z, t: 0 });
        break;
      }
      case 'rise':
        caption(st, lines.line('isles.won'));
        soundAt(stage, 'horn', { x: MIDDLE.x, z: MIDDLE.z }, { rate: 0.9 });
        soundAt(stage, 'crumble', { x: MIDDLE.x, z: MIDDLE.z }, { wait: 0.6, rate: 0.6, gain: 0.8 });
        break;
      default:
        break;
    }
  }
  if (k.phase !== st.phase) {
    if (k.phase === 'low' && !st.lowSaid) {
      st.lowSaid = true;
      caption(st, lines.line('isles.low'), true);
    }
    st.phase = k.phase;
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.floating-isles',
  order: 46,
  create: (ctx) => {
    const stage = ctx.stage;
    const st: State = {
      stage, fx: new Fx(stage), signs: new Signs(stage), waves: null, moved: new Isles(stage),
      wings: [new Pool(stage, () => gliderMesh(0), 4), new Pool(stage, () => gliderMesh(1), 4)], bombs: new Pool(stage, ballMesh, 8), chutes: new Pool(stage, chuteMesh, 4), shades: new Pool(stage, gliderShade, 6), surf: new Pool(stage, surfMesh, 6),
      bank: new WeakMap(), jumped: [], shown: false, seen: new WeakSet(), lowSaid: false, phase: '', boss: -1, api: null, untodo: null, unbar: null, hangs: { down: 0, tilt: 0, way: 0 }, m: new Array<number>(16).fill(0),
    };
    st.unbar = addFoeBar(stage, () => barOfIsles(st.api, lines.line('isles.name')));
    return st;
  },
  sync(st, next) {
    st.moved.sync(next);
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage), api = empire ? contentOf(empire, isles) : null;
    st.api = api;
    st.fx.step(dt);
    if (!empire || !api) return hideAll(st);
    // (Slice 06) Their film has them: every isle hangs as it says.
    const film = stagedIsles(st.stage);
    if (film) {
      st.shown = true;
      for (const h of HUNG) {
        film(h.i, st.hangs);
        st.moved.pose(h.i, st.hangs.down, st.hangs.tilt, st.hangs.way);
      }
      st.moved.end();
      return;
    }
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.isles !== api) lc.isles = api;
    const k = api.now, sea = seaOf(st.stage), her = sea?.voyage.boat ?? null;
    st.untodo ??= addTodos(st.stage, () => (st.api && fighting(st.api.now) ? [{ id: 'floating-isles', text: lines.line('isles.mission'), picture: 'cannon', at: { x: MIDDLE.x, z: MIDDLE.z }, hint: lines.line('isles.hint') }] : []));
    sayTold(st, api);
    if (fighting(k)) {
      const done = Math.min(1, k.chains.reduce((a, c) => a + c, 0) / ISLE_FIGHT.need);
      if (st.boss !== done) bossAt(st.stage, 'floating-isles', { nearly: done });
      st.boss = done;
    } else if (st.boss >= 0) {
      bossAt(st.stage, 'floating-isles', null, api.won);
      st.boss = -1;
    }
    const near = her && api.there && Math.hypot(her.x - MIDDLE.x, her.z - MIDDLE.z) < NEAR;
    if (!near || (k.phase === 'won' && !st.jumped.length) || (k.phase === 'asleep' && !k.down.length)) {
      claimFlesh(st.stage, null, null, 'floating-isles');
      // (Before she is there: what an isle's fall takes is built as she comes, one thing a frame.)
      if (near && k.phase === 'asleep') st.moved.ready();
      return hideAll(st);
    }
    const t = signals.time.seconds;
    st.shown = true;
    if (k.phase !== 'won') st.moved.ready();
    drawIsles(st, k, t);
    drawGliders(st, k, dt);
    drawBombs(st, k);
    drawSigns(st, k, sea?.voyage.helm ? her : null, t);
    st.waves ??= new Waves(st.stage, () => true);
    st.waves.draw(contentOf(empire, wonderFights)?.crests ?? []);
    claimFlesh(st.stage, fighting(k) ? atOf(st) : null, fighting(k) ? rayOf(st) : null, 'floating-isles');
  },
  dispose(st) {
    st.moved.release();
    for (const p of [...st.wings, st.bombs, st.chutes, st.shades, st.surf]) p.release();
    st.signs.release();
    st.waves?.release();
    st.fx.release();
    if (st.boss >= 0) bossAt(st.stage, 'floating-isles', null);
    st.unbar?.();
    st.untodo?.();
    claimFlesh(st.stage, null, null, 'floating-isles');
  },
});

// ── where her aim meets it ──

/** What may be shot now: a round each and the place on the water a ball for it falls. */
function targets(st: State): { x: number; y: number; z: number; r: number }[] {
  const k = st.api?.now, out: { x: number; y: number; z: number; r: number }[] = [];
  if (!k || k.falling !== null) return out;
  for (const h of RING) if (k.chains[h.i]! < 1) for (let y = 0.8; y < 8; y += 1.5) out.push({ x: h.x, y: SEA_Y + y, z: h.z, r: 1.1 });
  if (k.phase === 'low') for (const g of k.gliders) if (!g.shot) out.push({ x: g.x, y: SEA_Y + g.y, z: g.z, r: 1.7 });
  return out;
}
const ats = new WeakMap<State, (x: number, z: number) => boolean>();
function atOf(st: State): (x: number, z: number) => boolean {
  let f = ats.get(st);
  if (!f) ats.set(st, (f = (x, z) => targets(st).some((q) => Math.hypot(x - q.x, z - q.z) < 1.6)));
  return f;
}
const rays = new WeakMap<State, NonNullable<Parameters<typeof claimFlesh>[2]>>();
function rayOf(st: State): NonNullable<Parameters<typeof claimFlesh>[2]> {
  let f = rays.get(st);
  if (!f) {
    f = (ox, oy, oz, dx, dy, dz, far, out: FleshHit) => {
      const a = dx * dx + dy * dy + dz * dz;
      let best = far, found = false;
      for (const q of targets(st)) {
        const wx = ox - q.x, wy = oy - q.y, wz = oz - q.z, b = 2 * (wx * dx + wy * dy + wz * dz), c = wx * wx + wy * wy + wz * wz - q.r * q.r, disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const tt = (-b - Math.sqrt(disc)) / (2 * a);
        if (tt <= 0 || tt >= best) continue;
        [best, found] = [tt, true];
        [out.x, out.y, out.z, out.t] = [q.x, SEA_Y + 0.8, q.z, tt];
      }
      return found;
    };
    rays.set(st, f);
  }
  return f;
}
