// Wreckers' Rock as it is seen (Lighthouses 07): its dark tower (../towers.show.ts draws it) and,
// beside it on the rocks by the water, the wreckers' false light: a red-orange lantern swinging from a gallows
// pole, lit at dusk (brightest) and at night, out by day: a red glow round it, a red wash on the water under it
// and a faint shaft thrown out to sea, the way a ship would be led onto the rocks. Under it, two broken hulls lie on the rocks, ribs up,
// half sunk. Behind the tower stand their huts (two or three, as the rock has room), windows lit and smoke from
// one chimney while they live there. Their ship (the sloop's own drawing) holds in the lee. A red swinging light
// low on the rocks over wrecks, beside a dark tower, and a black-sailed ship waiting: the trick and its guard read
// from far off without a word.
//
// Their ship beaten, the light is out and hangs still, the huts are empty (windows dark, doors open, no smoke).
// While it floats the tower bears a tag as she nears it: "Their ship guards it". Relit, their hoard comes down:
// three chests carried from the huts in an arc to her deck, a third of the gold pouring out of each as it lands (the gold
// counted at the tower is kept till then: `keepCoins`); they stand on her deck a while and are stowed.
//
// Caps: one pole, one lantern, its glow, halo, wash and shaft, two wrecks, three huts, one wisp, three chests, one tag.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { LIGHTS } from '@/empire/lights/lighthouses/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { keepCoins, pourGold } from '@/life/lights/gold.system';
import { groundY, isLand } from '@/life/lights/paths';
import { hullOf } from '@/life/lights/sea/boat.system';
import { RIG } from '@/life/lights/sea/meshes';
import { sayAtSea } from '@/life/lights/sea/show';
import { arc, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { FINDS_LOOK } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { drawLighthouse, type LighthouseSeen } from '../slot';
import { LIGHTING } from '../towers';
import { driftWisp, spawnWisp, type Wisp } from '../wisp';
import lines from './wreckers-rock.lines';
import wreckers, { N } from './wreckers-rock.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);
/** The gallows pole: its height, the arm's reach out over the water, and the lantern's drop below the arm's end. */
const POLE = { high: 2.5, arm: 0.85, drop: 0.3 } as const;
/** The lantern: its glass's radius and height, how far it swings (radians) and how fast; its halo's size. */
const LANTERN = { r: 0.21, glass: 0.48, swing: 0.32, rate: 1.25, halo: 1.1 } as const;
/**
 * (07b) The lure: a big warm-red glow round the lantern (its own glow, `PATTERN.glow`, which carries through the
 * dusk mist where halos and beams do not) at this size of the glass's, and its red on the water: a column of
 * glints from under it toward her (as a light on water is seen), this long and this much wider than drawn, starting
 * this far out (clear of the rocks under it) and this high (over the waves, not under them), lit with it.
 */
const LURE = { glow: 4.4, glints: 5, wide: 1.5, from: 1, lift: 0.12 } as const;
/** Its shaft of light out to sea (as a lighthouse's), and its wash on the water: sizes and strengths at their brightest. */
const BEAM = { reach: 7, r0: 0.12, r1: 0.95, dip: 0.12, strong: 0.45 } as const;
const POOL = { wide: 2.4, strong: 0.35, air: 0.32 } as const;
/** Huts (at most) and wrecks; how near the tag is put up as she comes; the tag over the tower's foot. */
const HUTS = 3;
const WRECKS = 2;
/** A wreck's size (its mesh is 2.4 long). */
const WRECK = 1.25;
const TAG = { near: 24, y: 8 } as const;
/**
 * The hoard coming down: chests, seconds between them and in flight, how high they arc, how long they stand on her
 * deck, their size there and how far apart (along her), and how brightly their gold glints (it twinkles about that).
 */
const HOARD = { chests: 3, wait: 0.9, every: 0.75, fly: 1.5, high: 1.8, stay: 7, size: 1.7, apart: 0.62, glint: 0.7 } as const;
const LOOK = {
  wood: '#3f3229',
  rib: '#9a836a',
  plank: '#6d5a47',
  roof: '#4c4038',
  door: '#352820',
  hole: '#15110e',
  window: '#ffb35c',
  windowDark: '#2a2622',
  glass: '#ff4f1a',
  glassDark: '#40302c',
  glow: '#ff4a1a',
  halo: '#ff5a26',
  beam: '#ff7040',
  glint: '#ff6a32',
  chest: '#b47a40',
  lid: '#c88a4a',
  gold: '#f2c14e',
} as const;

type At = { x: number; z: number; yaw: number };

/** The gallows pole on its cairn: the arm out along +z, the lantern hanging from (0, high, arm). */
function poleMesh(): MeshData {
  return cached('wreckers-pole', () => {
    const b = new MeshBuilder({ ink: 'wreckers-pole' });
    b.setColor(FINDS_LOOK.towerDark).setPattern(PATTERN.stone).setInk('cairn');
    b.boxAt([0, 0, 0], [0.42, 0.18, 0.4]);
    b.at(fly(0.05, 0.18, -0.03, 0.5), () => b.boxAt([0, 0, 0], [0.3, 0.14, 0.28]));
    b.setColor(LOOK.wood).setPattern(PATTERN.planks).setInk('pole');
    b.boxAt([0, 0.1, 0], [0.1, POLE.high - 0.05, 0.1]);
    b.boxAt([0, POLE.high - 0.05, POLE.arm / 2 - 0.05], [0.08, 0.08, POLE.arm + 0.1]);
    b.at(fly(0, POLE.high - 0.42, 0.04, 0, -0.78), () => b.boxAt([0, 0, 0], [0.06, 0.55, 0.06]));
    return b.build();
  });
}

/** The false light's lantern hanging from y 0: its rope, iron cap, red glass (burning or dark) and foot. */
function lanternMesh(lit: boolean): MeshData {
  return cached(`wreckers-lantern-${lit ? 'lit' : 'out'}`, () => {
    const b = new MeshBuilder({ ink: 'wreckers-lantern' });
    const r = LANTERN.r, top = -POLE.drop, low = top - 0.08 - LANTERN.glass;
    b.setColor(FINDS_LOOK.iron).setPattern(PATTERN.metal).setInk('rope');
    b.boxAt([0, top, 0], [0.02, POLE.drop, 0.02]);
    b.lathe([[0, top - 0.01], [0.05, top - 0.02], [r + 0.04, top - 0.09], [r + 0.04, top - 0.12], [0, top - 0.12]], { segments: 6, smooth: false });
    if (lit) b.setColor(LOOK.glass).setPattern(PATTERN.glow).setInk('glass-lit');
    else b.setColor(LOOK.glassDark).setPattern(PATTERN.none).setInk('glass');
    b.lathe([[r, low], [r, top - 0.1], [0, top - 0.1]], { segments: 6, smooth: false });
    b.setColor(FINDS_LOOK.iron).setPattern(PATTERN.metal).setInk('foot');
    b.lathe([[0, low - 0.06], [r + 0.03, low - 0.04], [r + 0.03, low], [0, low]], { segments: 6, smooth: false });
    return b.build();
  });
}

/** The false light's glow round its glass: one burning red-orange, 0.24 tall from y 0. */
function falseGlowMesh(): MeshData {
  return cached('wreckers-glow', () => {
    const b = new MeshBuilder({ ink: 'wreckers-glow' });
    b.setPattern(airborne(PATTERN.glow)).setColor(LOOK.glow).setInk('glow');
    b.lathe([[0, 0], [0.085, 0.04], [0.1, 0.12], [0.085, 0.2], [0, 0.24]], { segments: 8 });
    return b.build();
  });
}

/**
 * (07b) Its red on the water: glints flat on the sea in a column along +z from under the light, wide near it and
 * thinner and further apart away from it, as a light's road on water. From y 0; never inked.
 */
function glintsMesh(): MeshData {
  return cached('wreckers-glints', () => {
    const b = new MeshBuilder({ ink: 'wreckers-glints' });
    // (In the air for the renderer: it moves every frame and throws no shade.)
    b.setPattern(airborne(PATTERN.glow)).setColor(LOOK.glint).setInk('glints');
    // Broad flakes, not thin dashes: seen low over the water from far off, a thin one is all ink line.
    const flakes: [z: number, x: number, wide: number, deep: number][] = [
      [0.2, 0, 0.7, 0.34], [0.75, 0.08, 0.6, 0.3], [1.3, -0.1, 0.5, 0.28], [1.85, 0.06, 0.4, 0.24], [2.4, -0.06, 0.3, 0.2], [2.95, 0.04, 0.22, 0.16], [3.45, -0.02, 0.14, 0.12],
    ];
    for (const [z, x, wide, deep] of flakes) b.boxAt([x, 0, z], [wide, 0.012, deep]);
    return b.build();
  });
}

/** Its light in the air round it (and, laid flat, on the water under it): soft red shells, radius 1 at y 0, never inked. */
function haloMesh(): MeshData {
  return cached('wreckers-halo', () => {
    const b = new MeshBuilder({ ink: 'wreckers-halo' });
    b.setColor(LOOK.halo).setPattern(MIST).setInk('halo');
    for (const r of [1, 0.74, 0.5, 0.3]) {
      const ring: [number, number][] = [];
      for (let i = 0; i <= 6; i++) ring.push([Math.sin((i / 6) * Math.PI) * r, -Math.cos((i / 6) * Math.PI) * r]);
      b.lathe(ring, { segments: 12 });
    }
    return b.build();
  });
}

/** Its shaft of red light out over the water along +z, as a lighthouse's would be, fading along its length. */
function falseBeamMesh(): MeshData {
  return cached('wreckers-beam', () => {
    const b = new MeshBuilder({ ink: 'wreckers-beam' });
    b.setColor(LOOK.beam).setPattern(PATTERN.beam).setInk('beam');
    const { reach, r0, r1 } = BEAM;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, c = ((i + 1) / 10) * Math.PI * 2;
      const ax = Math.cos(a), ay = Math.sin(a) * 0.6, cx = Math.cos(c), cy = Math.sin(c) * 0.6;
      b.quad([ax * r0, ay * r0, 0], [cx * r0, cy * r0, 0], [cx * r1, cy * r1, reach], [ax * r1, ay * r1, reach], { edge: [0, 0, 1, 1] });
    }
    return b.build();
  });
}

/** A broken hull, 2.4 long along z: its keel, ribs standing up broken, one side's strakes left, the stem and a fallen mast. */
function wreckMesh(k: number): MeshData {
  return cached(`wreckers-wreck-${k}`, () => {
    const b = new MeshBuilder({ ink: 'wreckers-wreck' });
    b.setColor(LOOK.wood).setPattern(PATTERN.planks).setInk('keel');
    b.boxAt([0, 0, 0], [0.14, 0.14, 2.3]);
    b.setColor(LOOK.rib).setInk('ribs');
    const tall = k === 0 ? [0.8, 0.62, 0.85, 0.4, 0.72, 0.3] : [0.5, 0.78, 0.34, 0.82, 0.6, 0.7];
    tall.forEach((h, i) => {
      const z = -0.95 + i * 0.38;
      for (const s of [-1, 1]) {
        const cut = (i + (s > 0 ? k : 0)) % 3 === 2 ? 0.55 : 1;
        b.at(fly(s * 0.12, 0.08, z, 0, 0, -s * 0.42), () => b.boxAt([0, 0, 0], [0.07, h * cut, 0.07]));
      }
    });
    b.setColor(LOOK.plank).setInk('strakes');
    const side = k === 0 ? -1 : 1;
    b.at(fly(side * 0.24, 0.12, -0.1, 0, 0, -side * 0.42), () => {
      b.boxAt([0, 0, 0], [0.05, 0.16, 1.7]);
      b.boxAt([0, 0.19, -0.15], [0.05, 0.14, 1.2]);
    });
    b.setColor(LOOK.wood).setInk('stem');
    b.at(fly(0, 0.04, 1.12, 0, -0.45), () => b.boxAt([0, 0, 0], [0.11, 0.95, 0.11]));
    b.setInk('mast');
    b.at(fly(0.15, 0.3, -0.25, 0.8 + k, 0, 1.25), () => b.boxAt([0, 0, 0], [0.09, 1.5, 0.09]));
    return b.build();
  });
}

/** A wreckers' hut of ship's timber, its door to +z: lived in (door shut, the window glowing) or empty (dark, the door off). */
function hutMesh(empty: boolean): MeshData {
  return cached(`wreckers-hut-${empty ? 'empty' : 'lived'}`, () => {
    const b = new MeshBuilder({ ink: 'wreckers-hut' });
    const w = 0.95, d = 0.8, h = 0.58;
    b.setColor(LOOK.plank).setPattern(PATTERN.planks).setInk('walls');
    b.boxAt([0, 0, 0], [w, h, d]);
    // A roof of tarred boards, the ridge along x.
    b.setColor(LOOK.roof).setInk('roof');
    for (const s of [-1, 1]) b.at(fly(0, h + 0.15, (s * d) / 4, 0, -s * 0.62), () => b.boxAt([0, -0.03, 0], [w + 0.14, 0.06, d * 0.64]));
    b.setColor(FINDS_LOOK.towerDark).setPattern(PATTERN.stone).setInk('chimney');
    b.boxAt([-0.3, h - 0.1, -0.12], [0.14, 0.52, 0.14]);
    if (empty) {
      b.setColor(LOOK.hole).setPattern(PATTERN.none).setInk('doorway');
      b.boxAt([0.18, 0, d / 2], [0.26, 0.42, 0.02]);
      b.setColor(LOOK.door).setPattern(PATTERN.planks).setInk('door-off');
      b.at(fly(0.5, 0, d / 2 + 0.1, 0.4, 0.25), () => b.boxAt([0, 0, 0], [0.26, 0.42, 0.04]));
      b.setColor(LOOK.windowDark).setPattern(PATTERN.none).setInk('window');
    } else {
      b.setColor(LOOK.door).setPattern(PATTERN.planks).setInk('door');
      b.boxAt([0.18, 0, d / 2], [0.26, 0.42, 0.04]);
      b.setColor(LOOK.window).setPattern(PATTERN.glow).setInk('window-lit');
    }
    b.boxAt([-0.22, 0.24, d / 2], [0.2, 0.16, 0.03]);
    return b.build();
  });
}

/** A chest of their hoard, open, its gold heaped. From y 0. */
function chestMesh(): MeshData {
  return cached('wreckers-chest', () => {
    const b = new MeshBuilder({ ink: 'wreckers-chest' });
    b.setColor(LOOK.chest).setPattern(PATTERN.planks).setInk('chest');
    b.boxAt([0, 0, 0], [0.42, 0.24, 0.3]);
    b.setColor(LOOK.lid).at(fly(0, 0.24, -0.15, 0, 0.35), () => b.boxAt([0, 0, 0], [0.42, 0.26, 0.04]));
    b.setColor(FINDS_LOOK.iron).setPattern(PATTERN.metal).setInk('bands');
    for (const x of [-0.13, 0.13]) b.boxAt([x, -0.005, 0], [0.04, 0.25, 0.31]);
    b.setColor(LOOK.gold).setPattern(PATTERN.glow).setInk('gold');
    b.boxAt([0, 0.22, 0], [0.36, 0.06, 0.24]);
    b.at(fly(-0.06, 0.27, 0.02, 0.4), () => b.boxAt([0, 0, 0], [0.16, 0.05, 0.12]));
    b.at(fly(0.08, 0.27, -0.04, 1.1), () => b.boxAt([0, 0, 0], [0.12, 0.06, 0.1]));
    return b.build();
  });
}

/**
 * Where its things stand, from the tower's foot and the side she lies off (`front`), on the rock's own ground:
 * the false light on a shore column a few columns out to one side of the landing, the wrecks in the water under
 * it against the rocks (clear of the landing and of their ship's lee), the huts on the rock behind the tower.
 * Pure. What the rock has no room for is left out.
 */
export function layOut(land: (x: number, z: number) => boolean, foot: { x: number; z: number }, front: number, lee: { x: number; z: number } | null): { light: At | null; wrecks: At[]; huts: At[] } {
  const fx = Math.sin(front), fz = Math.cos(front);
  const sx = Math.cos(front), sz = -Math.sin(front);
  const cells: { x: number; z: number; d: number; ux: number; uz: number; land: boolean; shore: boolean }[] = [];
  const bx = Math.floor(foot.x), bz = Math.floor(foot.z);
  for (let dz = -8; dz <= 8; dz++)
    for (let dx = -8; dx <= 8; dx++) {
      const cx = bx + dx, cz = bz + dz;
      const x = cx + 0.5, z = cz + 0.5, d = Math.hypot(x - foot.x, z - foot.z);
      if (d < 0.9 || d > 8) continue;
      const on = land(cx, cz);
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => land(cx + a!, cz + c!) !== on);
      cells.push({ x, z, d, ux: (x - foot.x) / d, uz: (z - foot.z) / d, land: on, shore: near });
    }
  const out = (c: { ux: number; uz: number }): number => c.ux * fx + c.uz * fz;
  // Water open to the sea (not a pool in the rock): most of the 5 x 5 round it water.
  const open = (c: { x: number; z: number }): boolean => {
    let n = 0;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (!land(Math.floor(c.x) + dx, Math.floor(c.z) + dz)) n++;
    return n >= 13;
  };
  const aside = (c: { ux: number; uz: number }): number => c.ux * sx + c.uz * sz;
  // The false light: on the shore to one side of the landing, toward the side she comes from.
  let light: At | null = null, best = -Infinity;
  for (const c of cells) {
    if (!c.land || !c.shore || c.d < 1.5 || c.d > 5) continue;
    const lane = out(c) * c.d > 0 && Math.abs(aside(c) * c.d) < 1.6;
    if (lane) continue;
    const s = aside(c) * 1.5 + out(c) * 0.8 - Math.abs(c.d - 2.8) * 0.5;
    if (s > best) {
      best = s;
      // Its arm out over the water: toward the nearest water from it.
      const w = cells.filter((q) => !q.land).reduce<{ q: (typeof cells)[number] | null; d: number }>((m, q) => {
        const e = Math.hypot(q.x - c.x, q.z - c.z);
        return e < m.d ? { q, d: e } : m;
      }, { q: null, d: Infinity }).q;
      light = { x: c.x, z: c.z, yaw: w ? Math.atan2(w.x - c.x, w.z - c.z) : Math.atan2(c.ux, c.uz) };
    }
  }
  // The wrecks: in the water against the rocks under the light, clear of the landing's lane and the lee.
  const wrecks: At[] = [];
  if (light) {
    const l = light;
    const sea = cells
      .filter((c) => !c.land && c.shore && open(c) && Math.hypot(c.x - l.x, c.z - l.z) <= 4.5 && !(out(c) > 0.3 && Math.abs(aside(c) * c.d) < 2.2) && (!lee || Math.hypot(c.x - lee.x, c.z - lee.z) > 5))
      .sort((a, b) => Math.abs(Math.hypot(a.x - l.x, a.z - l.z) - 1.8) - Math.abs(Math.hypot(b.x - l.x, b.z - l.z) - 1.8));
    for (const c of sea) {
      if (wrecks.length >= WRECKS) break;
      if (wrecks.some((w) => Math.hypot(w.x - c.x, w.z - c.z) < 2.3)) continue;
      // Lying along the shore: across the way to the light.
      wrecks.push({ x: c.x, z: c.z, yaw: Math.atan2(c.x - l.x, c.z - l.z) + Math.PI / 2 + wrecks.length * 0.5 });
    }
  }
  // The huts: on the rock behind the tower (away from the landing), spaced, their doors to the tower.
  const huts: At[] = [];
  const room = cells
    .filter((c) => c.land && c.d >= 1.6 && c.d <= 6.5 && out(c) < 0.1 && (!light || Math.hypot(c.x - light.x, c.z - light.z) > 1.8))
    .sort((a, b) => -out(a) - Math.abs(a.d - 2.8) * 0.4 - (-out(b) - Math.abs(b.d - 2.8) * 0.4));
  for (const c of room) {
    if (huts.length >= HUTS) break;
    if (huts.some((h) => Math.hypot(h.x - c.x, h.z - c.z) < 1.75)) continue;
    huts.push({ x: c.x, z: c.z, yaw: Math.atan2(foot.x - c.x, foot.z - c.z) });
  }
  return { light, wrecks, huts };
}

interface Chest {
  h: InstanceHandle;
  from: { x: number; y: number; z: number };
  /** Seconds since the hoard came (negative: not yet off). */
  t: number;
  landed: boolean;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: LighthouseSeen | null;
  empire: Empire | null;
  offs: (() => void)[];
  /** Their ship beaten (the light out, the huts empty), as last drawn. */
  beaten: boolean;
  stale: boolean;
  things: InstanceHandle[];
  /** The lantern and its glow, swinging from `pivot`; its glow's strength now. */
  lantern: InstanceHandle | null;
  glow: InstanceHandle | null;
  /** Its light: the halo in the air, its wash on the water, its shaft out to sea. */
  lights: { halo: InstanceHandle; pool: InstanceHandle; beam: InstanceHandle; glints: InstanceHandle } | null;
  pivot: { x: number; y: number; z: number; yaw: number } | null;
  bright: number;
  huts: InstanceHandle[];
  wisp: Wisp;
  chimney: { x: number; y: number; z: number };
  away: { x: number; z: number };
  /** The huts' doors (where the hoard comes from). */
  doors: { x: number; y: number; z: number }[];
  chests: Chest[];
  /** The hoard to come down (seconds till it does; null: none). */
  hoard: number | null;
  unsay: (() => void) | null;
  off: () => void;
}

function clear(st: State): void {
  for (const h of [...st.things, ...st.huts, ...st.wisp.map((p) => p.h)]) h.release();
  st.lantern?.release();
  st.glow?.release();
  if (st.lights) for (const h of Object.values(st.lights)) h.release();
  st.lights = null;
  st.things = [];
  st.huts = [];
  st.wisp = [];
  st.lantern = null;
  st.glow = null;
  st.pivot = null;
  st.doors = [];
}

function draw(st: State): void {
  clear(st);
  const seen = st.seen, shape = st.shape;
  if (!seen || !shape) return;
  const e = st.empire;
  const me = e ? contentOf(e, wreckers) : null;
  const empty = st.beaten || seen.state === 'lit';
  const { light, wrecks, huts } = layOut((x, z) => isLand(shape, x, z), seen.foot, seen.front, me?.lee() ?? null);
  if (light) {
    const y = groundY(shape, light.x, light.z);
    st.things.push(st.stage.spawnMesh(poleMesh(), place(light.x, y, light.z, light.yaw, 1, 1, 1, M)));
    st.pivot = { x: light.x + Math.sin(light.yaw) * POLE.arm, y: y + POLE.high, z: light.z + Math.cos(light.yaw) * POLE.arm, yaw: light.yaw };
    st.lantern = st.stage.spawnMesh(lanternMesh(!empty), HIDDEN);
    if (!empty) {
      st.glow = st.stage.spawnMesh(falseGlowMesh(), HIDDEN);
      st.lights = { halo: st.stage.spawnMesh(haloMesh(), HIDDEN), pool: st.stage.spawnMesh(haloMesh(), HIDDEN), beam: st.stage.spawnMesh(falseBeamMesh(), HIDDEN), glints: st.stage.spawnMesh(glintsMesh(), HIDDEN) };
    }
  }
  wrecks.forEach((w, i) => {
    st.things.push(st.stage.spawnMesh(wreckMesh(i), fly(w.x, SEA_Y - 0.12, w.z, w.yaw, i === 0 ? 0.18 : -0.12, i === 0 ? 0.42 : -0.35, WRECK, M)));
  });
  huts.forEach((h, i) => {
    const y = Math.max(CELL_H, groundY(shape, h.x, h.z));
    const hut = st.stage.spawnMesh(hutMesh(empty), place(h.x, y, h.z, h.yaw, 1, 1, 1, M));
    st.huts.push(hut);
    st.doors.push({ x: h.x + Math.sin(h.yaw) * 0.55, y, z: h.z + Math.cos(h.yaw) * 0.55 });
    if (i === 0) st.chimney = { x: h.x + Math.cos(h.yaw) * -0.3 + Math.sin(h.yaw) * -0.12, y: y + 0.6, z: h.z - Math.sin(h.yaw) * -0.3 + Math.cos(h.yaw) * -0.12 };
  });
  st.away = { x: Math.cos(seen.front), z: -Math.sin(seen.front) };
  if (!empty && huts.length > 0) st.wisp = spawnWisp(st.stage);
}

/** Their hoard comes down: three chests from the huts' doors (or the tower's foot) to her deck. */
function hoardDown(st: State): void {
  for (const c of st.chests) c.h.release();
  st.chests = [];
  const seen = st.seen;
  const doors = st.doors.length > 0 ? st.doors : seen ? [{ x: seen.foot.x, y: seen.foot.y, z: seen.foot.z }] : [];
  if (doors.length === 0) return;
  for (let i = 0; i < HOARD.chests; i++) st.chests.push({ h: st.stage.spawnMesh(chestMesh(), HIDDEN), from: doors[i % doors.length]!, t: -i * HOARD.every, landed: false });
}

function listen(st: State, e: Empire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  if (!e) return;
  st.offs.push(
    e.on('relit', (p) => {
      const at = contentOf(e, wreckers)?.place;
      if (!at || p.id !== at.id) return;
      // The gold counted at the tower pours nothing there: each chest pours its own as it lands, once the lighting is over.
      keepCoins(st.stage, key(at.x, 0, at.z));
      st.hoard = LIGHTING.over + HOARD.wait;
    }),
  );
}

function moveChests(st: State, dt: number): void {
  if (st.hoard !== null && (st.hoard -= dt) <= 0) {
    st.hoard = null;
    hoardDown(st);
  }
  if (st.chests.length === 0) return;
  const hull = hullOf(st.stage);
  let gone = true;
  st.chests.forEach((c, i) => {
    c.t += dt;
    const lz = (i - (HOARD.chests - 1) / 2) * HOARD.apart, ly = RIG.seat.y + 0.02;
    if (c.t < 0 || !hull) return void c.h.setMatrix(HIDDEN);
    c.h.setParams(HOARD.glint * (0.7 + 0.3 * Math.sin(c.t * 4.1 + i * 2.2)));
    if (c.t < HOARD.fly) {
      gone = false;
      const u = c.t / HOARD.fly, k = easeInOut(u);
      const tx = hull.x + Math.sin(hull.yaw) * lz, tz = hull.z + Math.cos(hull.yaw) * lz, ty = hull.y + ly;
      const s = 1 + (HOARD.size - 1) * k;
      c.h.setMatrix(place(c.from.x + (tx - c.from.x) * k, c.from.y + (ty - c.from.y) * k + arc(u) * HOARD.high, c.from.z + (tz - c.from.z) * k, i * 1.3 + u * 2, s, s, s, M));
      return;
    }
    if (!c.landed) {
      c.landed = true;
      const tx = hull.x + Math.sin(hull.yaw) * lz, tz = hull.z + Math.cos(hull.yaw) * lz;
      pourGold(st.stage, tx, hull.y + ly + 0.4, tz, LIGHTS.hoard / HOARD.chests);
    }
    if (c.t < HOARD.fly + HOARD.stay) gone = false;
    c.h.setMatrix(c.t < HOARD.fly + HOARD.stay ? mulInto(M2, hull.m, place(0, ly, lz, 0.3 + i * 1.3, HOARD.size, HOARD.size, HOARD.size, M)) : HIDDEN);
  });
  if (gone) {
    for (const c of st.chests) c.h.release();
    st.chests = [];
  }
}

/** The tag over the tower while their ship floats and she is near it. */
function tag(st: State): void {
  const seen = st.seen;
  const hull = hullOf(st.stage);
  const want = !!seen && !st.beaten && seen.state !== 'lit' && !!hull && Math.hypot(hull.x - seen.foot.x, hull.z - seen.foot.z) <= TAG.near;
  if (want && !st.unsay && seen) {
    st.unsay = sayAtSea({ ui: 'sea-guarded', text: lines.line('wreckers-rock.guarded'), x: seen.foot.x, y: seen.foot.y + TAG.y, z: seen.foot.z, life: 1e9 }, st.stage);
  } else if (!want && st.unsay) {
    st.unsay();
    st.unsay = null;
  }
}

export default defineSystem<State>({
  id: 'lights.lighthouses.wreckers-rock',
  order: 45,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, shape: null, seen: null, empire: null, offs: [], beaten: false, stale: false, things: [], lantern: null, glow: null, lights: null, pivot: null, bright: 0,
      huts: [], wisp: [], chimney: { x: 0, y: 0, z: 0 }, away: { x: 0, z: 0 }, doors: [], chests: [], hoard: null, unsay: null, off: () => {},
    };
    st.off = drawLighthouse({
      n: N,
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
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) {
      listen(st, e);
      st.stale = true;
    }
    const beaten = !!e && !!contentOf(e, wreckers)?.beaten();
    if (beaten !== st.beaten) {
      st.beaten = beaten;
      st.stale = true;
    }
    if (st.stale) {
      st.stale = false;
      draw(st);
    }
    const { time } = signals;
    const seconds = time.seconds;
    // The false light: lit at dusk (brightest) and at night, out by day; it swings on its rope.
    const want = time.isDusk ? 1 : time.isNight ? 0.72 : time.isDawn ? 0.35 : 0;
    st.bright += (want - st.bright) * Math.min(1, dt * 0.8);
    if (st.pivot && st.lantern) {
      const p = st.pivot;
      const lit = !!st.glow;
      const a = lit ? LANTERN.swing * Math.sin(seconds * LANTERN.rate) + 0.06 * Math.sin(seconds * 2.9) : 0.04 * Math.sin(seconds * 0.7);
      // Swinging across the arm: its side is the arm's right hand.
      const cx = Math.cos(p.yaw), cz = -Math.sin(p.yaw);
      st.lantern.setMatrix(fly(p.x, p.y, p.z, p.yaw, 0, a, 1, M));
      st.lantern.setParams(lit ? Math.max(0.15, st.bright) : 0);
      if (st.glow) {
        const r = POLE.drop + 0.1 + LANTERN.glass / 2;
        const gx = p.x + cx * Math.sin(a) * r, gz = p.z + cz * Math.sin(a) * r, gy = p.y - Math.cos(a) * r;
        const k = LURE.glow * (0.55 + 0.45 * st.bright) * (1 + 0.06 * Math.sin(seconds * 9.3) + 0.04 * Math.sin(seconds * 15.7));
        const on = st.bright > 0.02;
        st.glow.setMatrix(on ? place(gx, gy - 0.12 * k, gz, seconds * 0.4, k, k, k, M) : HIDDEN);
        st.glow.setParams(st.bright);
        const l = st.lights;
        if (l) {
          const h = LANTERN.halo * (0.8 + 0.2 * st.bright);
          l.halo.setMatrix(on ? place(gx, gy, gz, 0, h, h, h, M) : HIDDEN);
          l.halo.setParams(POOL.air * st.bright);
          l.pool.setMatrix(on ? place(gx + Math.sin(p.yaw) * 0.8, SEA_Y + 0.02, gz + Math.cos(p.yaw) * 0.8, 0, POOL.wide, 0.12, POOL.wide, M2) : HIDDEN);
          l.pool.setParams(POOL.strong * st.bright);
          l.beam.setMatrix(on ? fly(gx, gy, gz, p.yaw + a * 0.7, -BEAM.dip, 0, 1, M) : HIDDEN);
          l.beam.setParams(BEAM.strong * st.bright);
          // Its red road on the water, out from under it toward her (as a light's road on water always runs to
          // whoever looks), shimmering; out to sea when she is not at sea.
          const hull = hullOf(st.stage);
          const to = hull ? Math.atan2(hull.x - gx, hull.z - gz) : p.yaw;
          const g = LURE.glints / 3.6, sh = 0.12 * Math.sin(seconds * 1.7);
          l.glints.setMatrix(on ? place(gx + Math.sin(to) * LURE.from, SEA_Y + LURE.lift, gz + Math.cos(to) * LURE.from, to + a * 0.15, LURE.wide * (1 + sh), 1, g, M2) : HIDDEN);
          l.glints.setParams(st.bright * (0.75 + 0.25 * Math.sin(seconds * 3.1 + 0.6 * Math.sin(seconds * 7.3))));
        }
      }
    }
    // Lived-in windows glow more as the light goes.
    for (const h of st.huts) h.setParams(0.35 + 0.65 * (1 - time.light));
    if (st.wisp.length > 0) driftWisp(st.wisp, st.chimney, st.away, signals.wind(st.chimney.x, st.chimney.z), dt);
    tag(st);
    moveChests(st, dt);
  },
  dispose(st) {
    st.off();
    st.unsay?.();
    for (const off of st.offs) off();
    for (const c of st.chests) c.h.release();
    clear(st);
  },
});
