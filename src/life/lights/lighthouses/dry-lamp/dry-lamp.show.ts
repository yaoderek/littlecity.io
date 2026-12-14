// The Dry Lamp as it is seen (Lighthouses 06): a bare tower on its rock, no gallery and no cage, and on it a
// tall glass lamp in four bands. Dead, the glass is empty and pale. Each cask of oil carried up fills one band
// with amber from the bottom, so two casks is the lamp half full; by night those amber bands glow a little, so
// the half-full lamp still counts in the dark, and the empty glass stays dark. Lit, all four bands burn: the lamp itself is
// its light (the finds' own fire burns inside the glass, and their beam and pool of light are theirs). It tells
// the slot its lamp's height, so their smoke and their pennant go from the top of its cap and the gift's pill
// stands clear of it.
//
// It speaks for number 2 through the slot (../slot.ts, `tower: true`), so the plain tower and the plain foot
// step aside and this draws both. While its price is paid its foot is the plain one's (../plain.show.ts): the
// working stage with the casks set down, the watch fire's thin wisp. Its one stage lantern stands at the corner
// by the tower, not on the seaward corners: the only dry ground level with the stage on this rock is its seaward
// side, where the rower sets his cask down, and a post there stood between him and the eye.
// Caps: 12 casks drawn, 2 lanterns, one wisp.

import { CELL_H } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { groundY } from '@/life/lights/paths';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { caskMesh, FINDS_LOOK, footLanternMesh, lanternGlowMesh, PRICE_LOOK, stageDeckMesh, stagePostMesh } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { driftWisp, spawnWisp, type Wisp } from '../plain.show';
import { FOOT, footLay } from '../price';
import { drawLighthouse, type LighthouseSeen } from '../slot';
import { N } from './dry-lamp.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** How much the oil bands of an unlit lamp glow by night (the glow pattern's own night amount times this; by day nothing). */
const OIL_BY_NIGHT = 0.3;
/** The lamp's bands, one a cask; where the glass stands on the tower, how tall a band is and how wide the glass. */
const BANDS = 4;
const LAMP = { foot: 3.84, band: 0.42, r: 0.4 } as const;
/** Told to the slot: the finds' fire burns low in the glass, their smoke and pennant go from the brass cap's top. */
const HEIGHT = { bowl: LAMP.foot + 0.12, top: LAMP.foot + 0.1 + BANDS * LAMP.band + 0.5 } as const;
/** The glass empty, a band of oil, and the oil burning. */
const LOOK = { glass: '#dfe9e4', oil: '#e39a2c', lit: '#ffb84a', heart: '#fff0b8' } as const;

/** The bare tower: a stepped plinth, a plain tapering shaft with its door, and a stone collar the lamp stands on. */
function towerMesh(lit: boolean): MeshData {
  return cached(`dry-lamp-tower-${lit ? 'lit' : 'dead'}`, () => {
    const b = new MeshBuilder({ ink: 'dry-lamp-tower' });
    b.setColor(FINDS_LOOK.towerDark).setPattern(PATTERN.stone).setInk('plinth');
    b.lathe([[0.52, 0], [0.52, 0.16], [0.47, 0.16], [0.47, 0.32], [0, 0.32]], { segments: 8, smooth: false });
    b.setColor(FINDS_LOOK.tower).setInk('shaft');
    b.lathe([[0.44, 0.32], [0.3, 3.5], [0, 3.5]], { segments: 8, smooth: false });
    b.setColor('#2b2826').setPattern(PATTERN.planks).setInk('door');
    b.boxAt([0, 0.32, 0.42], [0.22, 0.5, 0.05]);
    b.setColor(lit ? FINDS_LOOK.towerWarm : FINDS_LOOK.towerDark).setPattern(PATTERN.stone).setInk('collar');
    b.lathe([[0.3, 3.44], [0.5, 3.62], [0.5, LAMP.foot], [0, LAMP.foot]], { segments: 8, smooth: false });
    return b.build();
  });
}

/** The tall glass lamp with `full` of its four bands amber from the bottom; `lit`: all of it burning. From y 0 (set on the collar). */
function lampMesh(full: number, lit: boolean): MeshData {
  return cached(`dry-lamp-glass-${lit ? 'lit' : full}`, () => {
    const b = new MeshBuilder({ ink: 'dry-lamp-glass' });
    const brass = (): void => void b.setColor(PRICE_LOOK.brass).setPattern(PATTERN.metal).setInk('brass');
    brass();
    b.lathe([[LAMP.r + 0.06, 0], [LAMP.r + 0.06, 0.1], [0, 0.1]], { segments: 12 });
    for (let i = 0; i < BANDS; i++) {
      const y = 0.1 + i * LAMP.band;
      if (lit) b.setColor(i === 1 || i === 2 ? LOOK.heart : LOOK.lit).setPattern(PATTERN.glow).setInk(`band-lit-${i}`);
      else b.setColor(i < full ? LOOK.oil : LOOK.glass).setPattern(i < full ? PATTERN.glow : PATTERN.none).setInk(i < full ? 'band-oil' : 'band-glass');
      b.lathe([[LAMP.r, y], [LAMP.r, y + LAMP.band]], { segments: 12 });
      // A thin dark iron hoop between bands, so they count from far off (never brass: only oil is amber on it).
      if (i === BANDS - 1) continue;
      b.setColor(FINDS_LOOK.iron).setPattern(PATTERN.metal).setInk('hoop');
      b.lathe([[LAMP.r, y + LAMP.band - 0.035], [LAMP.r + 0.02, y + LAMP.band - 0.035], [LAMP.r + 0.02, y + LAMP.band], [LAMP.r, y + LAMP.band]], { segments: 12 });
    }
    brass();
    const top = 0.1 + BANDS * LAMP.band;
    b.lathe([[LAMP.r + 0.07, top], [LAMP.r + 0.07, top + 0.06], [0.12, top + 0.34], [0.05, top + 0.36], [0.04, top + 0.5], [0, top + 0.51]], { segments: 12 });
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: LighthouseSeen | null;
  /** Something of it changed: draw it again. */
  stale: boolean;
  things: InstanceHandle[];
  glows: { h: InstanceHandle; x: number; y: number; z: number; size: number; phase: number }[];
  wisp: Wisp;
  fire: { x: number; y: number; z: number };
  away: { x: number; z: number };
  off: () => void;
}

function clear(st: State): void {
  for (const h of [...st.things, ...st.glows.map((g) => g.h), ...st.wisp.map((p) => p.h)]) h.release();
  st.things = [];
  st.glows = [];
  st.wisp = [];
}

function draw(st: State): void {
  clear(st);
  const seen = st.seen, shape = st.shape;
  if (!seen || !shape) return;
  const { foot, front } = seen;
  const lit = seen.state === 'lit';
  const casks = Math.max(0, Math.floor(seen.given.oil ?? 0));
  st.things.push(st.stage.spawnMesh(towerMesh(lit), place(foot.x, foot.y, foot.z, front, 1, 1, 1, M)));
  const glass = st.stage.spawnMesh(lampMesh(Math.min(BANDS, casks), lit), place(foot.x, foot.y + LAMP.foot, foot.z, front, 1, 1, 1, M));
  glass.setParams(lit ? 1 : OIL_BY_NIGHT);
  st.things.push(glass);
  if (seen.state !== 'contested') return;
  // Its foot while the oil is carried up: the plain one's stage, legs and casks (../plain.show.ts).
  const lay = footLay(foot.x, foot.z, front, { oil: Math.min(12, casks) });
  const g = lay.stage, y = Math.max(foot.y, groundY(shape, g.x, g.z)) + 0.1;
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
  const on = (out: number, side: number): { x: number; z: number } => ({ x: g.x + fx * out + fz * side, z: g.z + fz * out - fx * side });
  st.things.push(st.stage.spawnMesh(stageDeckMesh(), place(g.x, y, g.z, g.yaw, g.wide, 1, g.deep, M)));
  for (const side of [-1, 1]) for (const out of [-1, 1]) {
    const p = on(out * (g.deep / 2 - 0.08), side * (g.wide / 2 - 0.08));
    const drop = y - 0.12 - groundY(shape, p.x, p.z);
    if (drop > 0.05) st.things.push(st.stage.spawnMesh(stagePostMesh(), place(p.x, y - 0.12, p.z, g.yaw, 1, drop + 0.15, 1, M)));
  }
  for (const c of lay.casks) st.things.push(st.stage.spawnMesh(caskMesh(), place(c.x, y, c.z, c.yaw, FOOT.cask, FOOT.cask, FOOT.cask, M)));
  // One lantern on the planks, at the corner by the tower (the watch fire lights the other end), and the plain
  // one's on the ground behind the tower.
  const k = FOOT.lantern;
  const posts = [{ ...on(-(g.deep / 2 - 0.1), -(g.wide / 2 - 0.1)), y, yaw: front + Math.PI / 2 }];
  const behind = lay.lanterns[2];
  if (behind) {
    const gy = groundY(shape, behind.x, behind.z);
    if (gy >= CELL_H * 0.99) posts.push({ x: behind.x, z: behind.z, y: gy, yaw: behind.yaw });
  }
  posts.forEach((p, i) => {
    st.things.push(st.stage.spawnMesh(footLanternMesh(), place(p.x, p.y, p.z, p.yaw, k, k, k, M)));
    st.glows.push({ h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), x: p.x + Math.cos(p.yaw) * 0.2 * k, y: p.y + 0.73 * k, z: p.z - Math.sin(p.yaw) * 0.2 * k, size: k * 1.8, phase: i * 2.1 });
  });
  st.fire = { x: lay.fire.x, y, z: lay.fire.z };
  st.away = { x: Math.cos(front), z: -Math.sin(front) };
  st.glows.push({ h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), ...st.fire, size: 2.4, phase: 0.7 });
  st.wisp = spawnWisp(st.stage);
}

export default defineSystem<State>({
  id: 'lights.lighthouses.dry-lamp',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, seen: null, stale: false, things: [], glows: [], wisp: [], fire: { x: 0, y: 0, z: 0 }, away: { x: 0, z: 0 }, off: () => {} };
    st.off = drawLighthouse({
      n: N,
      tower: true,
      lamp: HEIGHT,
      show(seen, stage) {
        if (stage !== st.stage) return;
        st.seen = seen;
        st.stale = true;
      },
    });
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.stale = true;
  },
  update(st, dt, signals) {
    if (st.stale) {
      st.stale = false;
      draw(st);
    }
    const seconds = signals.time.seconds;
    // The lanterns' lights waver a little, the watch fire's more (as at a plain foot).
    for (const g of st.glows) {
      const k = g.size * (1 + 0.07 * Math.sin(seconds * 7 + g.phase) + 0.04 * Math.sin(seconds * 13.1 + g.phase * 2));
      g.h.setMatrix(place(g.x, g.y, g.z, seconds * 0.3 + g.phase, k, k, k, M));
      g.h.setParams(1);
    }
    if (st.wisp.length > 0) driftWisp(st.wisp, st.fire, st.away, signals.wind(st.fire.x, st.fire.z), dt);
  },
  dispose(st) {
    st.off();
    clear(st);
  },
});
