// The last ring as it stands (World 24): its drawn walls, gatehouses, citadels and ruins (./great-ring.meshes.ts) over the
// land and the blocks its recipe laid (../great-lighthouse.ts), and what a ball strikes of them. Owner: World.
//
// Drawn by distance: a stretch is made when the eye comes within its reach, and let go past it. A town of hers from before
// the ring stands where it stood: the wall is open there, so nothing of hers is ever walled in or built over.

import { CELL_H, columnIndex, key, SIZE_X, type CellKey } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Mat4Like } from '@/core/mat4';
import type { World } from '@/core/world';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { fewer } from '@/life/quality';
import { appView } from '@/life/lights/view';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { cached } from '@/parts/lights/art';
import type { EyePose } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { CHART_SIZE } from '@/world/big/chart';
import { ruinStage } from '@/world/damage';
import { standSolid } from '../../fighting/blast/solid';
import { hulkMesh } from '../../fighting/foes/hulk/hulk.show';
import { sloopMesh } from '../../fighting/foes/sloop/sloop.show';
import { craneMesh, stackMesh } from '../../fighting/iron-city/iron-works.meshes';
import { seaOf } from '../../sea/show';
import { empireOf } from '@/life/lights/empire';
import { lookingFrom } from '../../fighting/sight';
import { filmShown } from '../../films/hold';
import { eyeAway } from '../../sea/missile/eye-away';
import { BASTIONS, basin, CITADELS, FALLEN, GATES, GENERATOR, HOUSE, INNER, INNER_BASTIONS, MID, OUTER, OUTPOSTS, placeOf, ringLand, RUINS, spotOf, WORK_LAND, type Outpost, type Ruin } from '../great-lighthouse.plan';
import { casingMesh, fallenMesh, HULKS, plateMesh, RINGS, ruinsMesh, SLICE, slicesOf, stretches, stretchMesh, wheelMesh } from './great-ring.meshes';
import { apron, dockMesh, flakMesh, forkMesh, grilleMesh, headMesh, hoopMesh, LENS_OUT, lensMesh, pitMesh, potMesh, rockApron, shacklesMesh, SLIP } from './outposts.meshes';

/** Columns from the eye to the ring's middle within which its outline is drawn; to a stretch's own middle within which it is drawn whole (on a phone, or a low level, less); how much farther each is let go. */
const SEEN = 640, WHOLE = { many: 210, few: 120 } as const, MORE = 14;
/** Columns within which what stands on the gates' blocks is drawn. */
const TRIMS = 170;
/** ... the works' dark skins, or they stood there as pale blocks: far enough that the haze has them. */
const SKINS = { many: 330, few: 200 } as const;
const LOOK = 0.5;

interface Part {
  mid: { x: number; z: number };
  mesh(near: boolean): MeshData;
  /** Its places, on the chart (one unless said: a mesh drawn several times). */
  places?: readonly Mat4Like[];
  handles: InstanceHandle[];
  drawn: 'near' | 'far' | null;
}
/** What is drawn on blocks, and falls with them. */
interface Trim {
  at: Mat4Like;
  mesh: () => MeshData;
  on: CellKey[];
  x: number;
  z: number;
  lengths: number;
  skin?: true;
  /** What the battle may draw itself (`ringTakes`). */
  id?: string;
  stood: Stood | null;
}

const TAKEN = new Set<string>();
/** The battle draws this itself from now on (`on` false: it is the ring's again): `ships:<prison's id>`, the chained ships and their chains. */
export function ringTakes(id: string, on = true): void {
  if (on) TAKEN.add(id);
  else TAKEN.delete(id);
}

const LENSES = new Map<string, Stood>();
/** A mirror's lens as it hangs, by its outpost's id: its `handle` is the battle's to turn (its middle is its origin, it faces +Z), null once it has fallen. Null: too far off to be drawn. */
export const lensOf = (id: string): Stood | null => LENSES.get(id) ?? null;

/**
 * What of the ring gives way when the helm's eye, behind her, is not over the same water as she (the eye never moves for a wall): the
 * wall between is cut down to its quay, on the eye's side of her and a little past her (`LifeStage.seeInto`). `much`: 0 to 1, whole a
 * little before the eye is in the stone. Null: her eye is with her.
 */
const EYE = { near: 3.4, whole: 1.2, far: 90, ahead: 2.5, stub: 1.9 } as const;
/** Each wall with what stands out of it, by radii. */
const BANDS = { outer: { in: OUTER.in - 2.6, out: OUTER.out + 5 }, inner: { in: INNER.in - 2, out: INNER.out + 3.4 } } as const;
export function cutFor(her: { x: number; z: number }, eye: { x: number; z: number }): { ring: keyof typeof BANDS; much: number } | null {
  const h = spotOf(her.x, her.z).r, e = spotOf(eye.x, eye.z).r;
  // (An ironclad's eye is up to 58 behind her.)
  if (h > OUTER.out + EYE.far || Math.hypot(eye.x - her.x, eye.z - her.z) > EYE.far) return null;
  // How far the eye is from each wall's stone, on her side of it (below 0: in it, or beyond); in a gate's opening it is in it.
  // (Fighting 53: from outside a ring the way between them may cross it though both are clear of it, for it is round: the nearest that way comes to its middle.)
  const dx = her.x - eye.x, dz = her.z - eye.z, t = Math.max(0, Math.min(1, ((MID.x - eye.x) * dx + (MID.z - eye.z) * dz) / (dx * dx + dz * dz || 1)));
  const least = Math.hypot(eye.x + dx * t - MID.x, eye.z + dz * t - MID.z);
  const off = (w: typeof OUTER): number => (h >= w.out ? least - w.out : h <= w.in ? w.in - e : 0);
  const o = off(OUTER), i = off(INNER), near = Math.min(o, i), much = Math.max(0, Math.min(1, (EYE.near - near) / (EYE.near - EYE.whole)));
  return much > 0 ? { ring: o < i ? 'outer' : 'inner', much } : null;
}

/** (Fighting 52) The tall ruins that stand between the helm's eye and her (their wreaths of rock left out), the nearest to her first, three at most; none: she is seen. */
export function ruinsBefore(her: { x: number; z: number }, eye: readonly [number, number, number]): readonly Ruin[] {
  const dx = her.x - eye[0], dz = her.z - eye[2], l = Math.hypot(dx, dz);
  if (l < 1 || l > EYE.far) return [];
  const on: { u: Ruin; t: number }[] = [];
  for (const u of RUINS) {
    const p = placeOf(u), t = ((p.x - eye[0]) * dx + (p.z - eye[2]) * dz) / l, off = Math.abs((p.x - eye[0]) * dz - (p.z - eye[2]) * dx) / l;
    // (The ways to her bow and her stern count too: as wide as she lies there, narrower toward the eye.)
    if (t < -u.rad || t > l || off > u.rad + 0.6 + (4 * Math.max(0, t)) / l || eye[1] * (1 - Math.max(0, t) / l) > u.top * CELL_H) continue;
    on.push({ u, t });
  }
  return on.sort((a, b) => b.t - a.t).slice(0, 3).map((q) => q.u);
}

type Cut = NonNullable<Parameters<NonNullable<LifeStage['seeInto']>>[0]>;

interface State {
  stage: LifeStage;
  /** Slices (by ring and bearing) her own pieces stand in; null: this world has no ring. */
  hers: Set<string> | null;
  asked: boolean;
  /** The stretches, the ruins and the fallen pieces: each drawn near, far, or not. */
  parts: Part[];
  trims: Trim[];
  world: World | null;
  solids: string[];
  look: number;
  /** The wall is cut for her eye now. */
  cut: boolean;
  /** The ruins that are seen through for her, and how much, 0 to 1. */
  thin: Map<Ruin, number>;
  /** The wall that gives way now, and how much, 0 to 1. */
  wall: { ring: keyof typeof BANDS; much: number } | null;
  /** What was cut for her last, whole: let go by degrees as a film takes the eye from the helm. */
  last: Cut | null;
}

const slice = (ring: number, bearing: number): string => `${ring}:${Math.floor((((bearing % 360) + 360) % 360) / SLICE)}`;

/** The slices whose ground is not the ring's own: hers was kept there (src/world/big/relay.ts). */
function hersOn(shape: ShapePlan): Set<string> | null {
  if (SIZE_X !== CHART_SIZE) return null;
  const h = shape.terrain.height, land = (x: number, z: number): number => h[columnIndex(Math.floor(x), Math.floor(z))]!;
  const open = new Set<string>();
  let same = 0, all = 0;
  RINGS.forEach((w, k) => {
    for (let b = 0; b < 360; b += SLICE / 4) for (let r = w.in + 3; r < w.out - 3; r += 1) {
      const p = placeOf({ bearing: b, r }), want = ringLand(Math.floor(p.x) + 0.5, Math.floor(p.z) + 0.5);
      all++;
      if (land(p.x, p.z) === want) same++;
      else open.add(slice(k, b));
    }
  });
  // (A world with no ring in it: a map of a test, a chart of before.)
  return same > all / 2 ? open : null;
}

const DEG = 180 / Math.PI;
function solidsOf(st: State): void {
  const say = (id: string, s: Parameters<typeof standSolid>[1]): void => {
    standSolid(id, s);
    if (s) st.solids.push(id);
  };
  const mid = { x: MID.x, z: MID.z, foot: 0 } as const;
  RINGS.forEach((w, k) => {
    const stands = (b: number): boolean => !st.hers!.has(slice(k, b));
    stretches(w).forEach((s, i) => {
      const { n, w: wide, high } = slicesOf(s);
      // (As few as will do: every run of slices that stand, all of one height.)
      for (let a = 0; a < n; ) {
        const at = (q: number): number => s.from + (q + 0.5) * wide;
        if (!stands(at(a))) {
          a++;
          continue;
        }
        let e = a + 1;
        while (e < n && stands(at(e)) && high(e) === high(a)) e++;
        const top = w.crest * CELL_H * high(a), lean = w.lean * high(a);
        say(`ring-${k}-${i}-${a}`, { ...mid, outline: [[w.out, 0], [w.out - lean, top]], inner: [[w.in, 0], [w.in + lean, top]], arc: { bearing: s.from + ((a + e) / 2) * wide, half: ((e - a) / 2) * wide } });
        a = e;
      }
    });
    for (const g of GATES) {
      if ((g.ring === 'outer') !== (w === OUTER)) continue;
      const deg = DEG / ((w.in + w.out) / 2), wide = HOUSE[g.ring], top = (g.top + 5) * CELL_H;
      for (const side of [-1, 1]) say(`ring-${g.id}-${side}`, { ...mid, outline: [[w.out + 1.5, 0], [w.out - 1, top]], inner: [[w.in - 1.5, 0], [w.in + 1, top]], arc: { bearing: g.bearing + side * (g.half + wide / 2) * deg, half: (wide / 2) * deg } });
    }
  });
  for (const c of CITADELS) if (!st.hers!.has(slice(0, c.bearing))) {
    const y = (OUTER.crest + 6) * CELL_H;
    say(`ring-${c.id}`, { ...mid, outline: [[102.5, 0], [101, y]], inner: [[86.3, 0], [88, y]], arc: { bearing: c.bearing, half: (c.wide / 2 / 95) * DEG } });
    say(`ring-${c.id}-top`, { ...mid, foot: y, outline: [[99.5, 0], [98, c.peak * CELL_H - y]], inner: [[90, 0], [92, c.peak * CELL_H - y]], arc: { bearing: c.bearing, half: ((c.wide * 0.36) / 95) * DEG } });
  }
  for (const u of RUINS) {
    const p = placeOf(u);
    say(`ring-${u.id}`, { x: p.x, z: p.z, foot: 0, outline: [[u.rad * 0.95, 0], [u.rad * 0.8, u.top * CELL_H * 0.8], [u.rad * 0.4, u.top * CELL_H]] });
  }
}

/** A frame on the chart: its foot at a bearing and radius, +Z out from the middle, moved `x` along and to height `y`. */
const frameAt = (bearing: number, r: number, x: number, y: number, back = false): number[] => compose(translation(MID.x, 0, MID.z), rotationY(Math.PI / 2 - bearing / DEG), translation(x, y, r), rotationY(back ? Math.PI : 0));

function apronsMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'ring-aprons' });
  for (const o of OUTPOSTS) {
    const p = placeOf(o);
    b.at(compose(translation(p.x - MID.x, 0, p.z - MID.z), rotationY(Math.PI / 2 - o.facing / DEG)), () => apron(b, o));
  }
  const g = placeOf(GENERATOR);
  b.at(translation(g.x - MID.x, 0, g.z - MID.z), () => rockApron(b, GENERATOR.rad, GENERATOR.land * CELL_H + 0.06));
  return b.build();
}
function partsOf(st: State): Part[] {
  const out: Part[] = [], m = [translation(MID.x, 0, MID.z)];
  RINGS.forEach((w, k) => stretches(w).forEach((s) => out.push({ mid: placeOf({ bearing: (s.from + s.to) / 2, r: w.out }), mesh: (near) => stretchMesh(s, (b) => !st.hers!.has(slice(k, b)), near), places: m, handles: [], drawn: null })));
  out.push({ mid: MID, mesh: () => cached('great-ring-aprons', apronsMesh), places: m, handles: [], drawn: null });
  out.push({ mid: MID, mesh: () => cached('great-ring-ruins', ruinsMesh), places: m, handles: [], drawn: null });
  FALLEN.forEach((f, k) => {
    out.push({ mid: placeOf({ bearing: f.bearing, r: 95 }), mesh: () => cached(`great-ring-fallen-${k}`, () => fallenMesh(k)), places: m, handles: [], drawn: null });
    out.push({ mid: placeOf({ bearing: f.bearing, r: 95 }), mesh: () => hulkMesh(2), places: HULKS.map((h) => compose(frameAt(f.bearing + (k ? -h.da : h.da), h.r, 0, h.y), rotationY(h.turn + (k ? 1.9 : 1.2)), rotationZ(h.list), rotationX(-0.12), scaling(h.size))), handles: [], drawn: null });
  });
  return out;
}

/** The iron on the gates: their leaves' plates, two across and as many up as they are tall, front and back, and the winch's two wheels. */
function trimsOf(): Trim[] {
  const out: Omit<Trim, 'stood'>[] = [];
  const cell = (bearing: number, r: number, along: number, level: number): CellKey => {
    const p = placeOf({ bearing: bearing + (along / r) * DEG, r });
    return key(Math.floor(p.x), level, Math.floor(p.z));
  };
  for (const g of GATES) {
    const outer = g.ring === 'outer', r = (g.leaf[0] + g.leaf[1]) / 2, rows = outer ? 5 : 4, w = g.half, h = (g.top * CELL_H) / rows, per = g.top / rows;
    for (const back of [false, true]) for (const side of [-1, 1]) for (let i = 0; i < rows; i++) {
      const at = frameAt(g.bearing, r + (back ? -1.75 : 1.75), (side * w) / 2, i * h, back), p = placeOf({ bearing: g.bearing, r }), seed = i * 2 + (side > 0 ? 1 : 0);
      // (+X of the frame runs against the bearing.)
      out.push({ at, mesh: () => cached(`gate-plate:${w}:${h}:${outer}:${seed}`, () => plateMesh(w, h, !outer, seed)), on: [cell(g.bearing, r, (-side * w) / 2, Math.floor((i + 0.5) * per))], x: p.x, z: p.z, lengths: 4 });
    }
    if (outer) for (const side of [-1, 1]) out.push({ at: frameAt(g.bearing, r + 1.6, side * 2.2, g.top * CELL_H - 1.4), mesh: () => cached('gate-wheel', wheelMesh), on: [cell(g.bearing, r, -side * 2, g.top)], x: placeOf({ bearing: g.bearing, r }).x, z: placeOf({ bearing: g.bearing, r }).z, lengths: 0 });
  }
  // The works' skins of dark stone, each hung on blocks all round it: broken anywhere, it comes down.
  const skin = (t: Omit<Trim, 'stood' | 'lengths'> & { lengths?: number }): void => void out.push({ lengths: 2.4, skin: true, ...t });
  const round = (p: { x: number; z: number }, rad: number, levels: readonly number[], ok = (_x: number, _z: number): boolean => true): CellKey[] => {
    const on: CellKey[] = [];
    for (let q = 0; q < 8; q++) {
      const x = Math.floor(p.x + Math.cos((q * Math.PI) / 4) * (rad - 0.75)), z = Math.floor(p.z + Math.sin((q * Math.PI) / 4) * (rad - 0.75));
      if (Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) <= rad && ok(x + 0.5, z + 0.5)) for (const y of levels) on.push(key(x, y, z));
    }
    return on;
  };
  for (const w of [...CITADELS, ...BASTIONS, ...INNER_BASTIONS]) {
    const p = placeOf(w), y = WORK_LAND * CELL_H, dark = w.r < OUTER.in, high = w.top * CELL_H - y;
    out.push({ at: translation(p.x, y, p.z), mesh: () => cached(`ring-casing:${w.rad}:${high}:${dark}`, () => casingMesh(w.rad, high, dark)), on: round(p, w.rad, [w.top - 1, Math.round((w.top + WORK_LAND) / 2), WORK_LAND + 1]), x: p.x, z: p.z, lengths: 2.4, skin: true });
  }
  for (const o of OUTPOSTS) outpost(o);
  generator();
  return out.map((t) => ({ ...t, stood: null }));

  function outpost(o: Outpost): void {
    const p = placeOf(o), y0 = o.land * CELL_H, top = o.top * CELL_H, home = { x: p.x, z: p.z };
    const at = (x: number, y: number, z: number, more: Mat4Like = translation(0, 0, 0)): Mat4Like => compose(translation(p.x, 0, p.z), rotationY(Math.PI / 2 - o.facing / DEG), translation(x, y, z), more);
    // (A skin from level a to level b, hung on the blocks between.)
    const drum = (rad: number, a: number, b: number, dark: boolean): void => skin({ ...home, at: translation(p.x, a * CELL_H, p.z), mesh: () => cached(`ring-casing:${rad}:${b - a}:${dark}`, () => casingMesh(rad, (b - a) * CELL_H, dark)), on: round(p, rad, [a, Math.floor((a + b) / 2), b - 1]) });
    if (o.kind === 'mirror') {
      for (const [a, b] of [[o.land, 15], [15, 28], [28, o.top]] as const) drum(2.5, a, b, true);
      const head = round(p, 2.5, [o.top - 1]);
      skin({ ...home, at: at(0, top, 0), mesh: () => cached('mirror-fork', forkMesh), on: head, lengths: 4 });
      skin({ ...home, at: at(0, top, LENS_OUT), mesh: () => cached('mirror-lens', lensMesh), on: head, lengths: 5, id: o.id });
    } else if (o.kind === 'flak') {
      drum(4.3, o.land, o.gunLevel, false);
      skin({ ...home, at: at(0, top, 0), mesh: () => cached('flak-gun', flakMesh), on: round(p, 1.6, [o.top - 1]), lengths: 3 });
    } else if (o.kind === 'mortar') {
      skin({ ...home, at: at(0, 0, 0), mesh: () => cached('mortar-pit', () => pitMesh(6, 4.6, y0, top)), on: round(p, 6, [o.land, o.top - 1]) });
      skin({ ...home, at: at(0, o.gunLevel * CELL_H, 0), mesh: () => cached('mortar-pot', potMesh), on: round(p, 1.6, [o.gunLevel - 1]), lengths: 0 });
    } else {
      const kind = o.kind, rad = o.island - 1.4, a = o.facing * (1 / DEG);
      const side = (x: number, z: number): [number, number] => [(z - p.z) * Math.cos(a) - (x - p.x) * Math.sin(a), (x - p.x) * Math.cos(a) + (z - p.z) * Math.sin(a)];
      const { from, half } = SLIP[kind];
      for (let part = 0; part < 3; part++) {
        // (+X of the frame is `side` turned about.)
        const on = [rad, rad - 1].flatMap((r) => round(p, r, [o.land + 1, o.top - 1], (x, z) => {
          const [s, along] = side(x, z);
          // (A prison is hollow behind its walls.)
          return !basin(o, x, z) && (kind === 'foundry' || Math.hypot(x - p.x, z - p.z) > o.island - 3.4) && (part === 0 ? along < from - 1 : along > from + 0.5 && (part === 1 ? s < -half : s > half));
        }));
        skin({ ...home, at: at(0, 0, 0), mesh: () => cached(`dock:${kind}:${part}`, () => dockMesh(kind, part, rad + 0.65, y0, top)), on, lengths: 5 });
        if (part === 0) {
          if (kind === 'foundry') {
            for (const [x, z, h] of [[-3.8, -2.6, 7], [0, -4.8, 8.6], [3.8, -2.6, 7]] as const) skin({ ...home, at: at(x, top, z, scaling(1.9)), mesh: () => stackMesh(h), on, lengths: 1.1 });
          }
        } else if (kind === 'foundry' && part === 1) skin({ ...home, at: at(4.6, top, 3.4, compose(rotationY(-0.9), scaling(1.5))), mesh: () => craneMesh(3.4), on, lengths: 2.1 });
        else if (kind === 'prison' && part === 1) skin({ ...home, at: at(0, 0, 6.6), mesh: () => cached('prison-grille', () => grilleMesh(half, top - 0.6)), on, lengths: 3 });
      }
      if (kind === 'prison') for (const [i, q] of o.berths.entries()) {
        const s = placeOf(q), on = round(p, rad, [o.top - 1], (x, z) => !basin(o, x, z) && Math.hypot(x - p.x, z - p.z) > o.island - 3.4);
        const frame = (y: number): Mat4Like => compose(translation(s.x, y, s.z), rotationY(Math.PI / 2 - o.facing / DEG));
        skin({ ...home, at: compose(frame(0), scaling(1.15)), mesh: () => sloopMesh(0, false), on, lengths: 0, id: `ships:${o.id}` });
        skin({ ...home, at: frame(0), mesh: () => cached('prison-chains', () => shacklesMesh(1.7)), on, lengths: 0, id: `ships:${o.id}:${i}` });
      }
    }
  }
  function generator(): void {
    const p = placeOf(GENERATOR), r = GENERATOR.rad, cuts = [GENERATOR.land, 10, 18, GENERATOR.top];
    for (let i = 0; i < 3; i++) skin({ x: p.x, z: p.z, at: translation(p.x, cuts[i]! * CELL_H, p.z), mesh: () => cached(`ring-casing:${r}:${cuts[i + 1]! - cuts[i]!}:true`, () => casingMesh(r, (cuts[i + 1]! - cuts[i]!) * CELL_H, true)), on: round(p, r, [cuts[i]!, cuts[i + 1]! - 1]) });
    for (const [level, wide] of [[7, 6.6], [13, 5.8], [19, 5]] as const) skin({ x: p.x, z: p.z, at: translation(p.x, level * CELL_H, p.z), mesh: () => cached(`generator-hoop:${wide}`, () => hoopMesh(wide, r + 0.7)), on: round(p, r, [level]), lengths: 4 });
    skin({ x: p.x, z: p.z, at: translation(p.x, GENERATOR.top * CELL_H, p.z), mesh: () => cached('generator-head', headMesh), on: round(p, r, [GENERATOR.top - 1]), lengths: 4 });
  }
}

const drop = (p: Part): void => {
  p.handles.splice(0).forEach((h) => h.release());
  p.drawn = null;
};

export default defineSystem<State>({
  id: 'lights.wonders.great-ring',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, hers: null, asked: false, parts: [], trims: [], world: null, solids: [], look: 0, cut: false, thin: new Map(), wall: null, last: null }),
  sync(st, next) {
    st.world = next.shape.world;
    st.look = 0;
    if (st.asked) return;
    st.asked = true;
    st.hers = hersOn(next.shape);
    if (!st.hers) return;
    solidsOf(st);
    st.parts = partsOf(st);
    st.trims = trimsOf();
    // (Where a town of hers took a work's place in part, its skin hangs on what is left of it.)
    for (const t of st.trims) if (t.skin && st.hers.size) {
      const s = spotOf(t.x, t.z), k = RINGS.findIndex((w) => s.r > w.in - 3 && s.r < w.out + 3);
      if (k >= 0 && [-SLICE, 0, SLICE].some((d) => st.hers!.has(slice(k, s.bearing + d)))) t.on = t.on.filter((c) => next.shape.world.blocks.has(c));
    }
  },
  update(st, dt) {
    if (!st.hers) return;
    // (Not while the eye is with a missile or a plane she flies: that wall must stand to be hit.)
    const empire = empireOf(st.stage), voyage = seaOf(st.stage)?.voyage, eye = voyage?.helm && !(empire && eyeAway(empire)) ? (appView()?.getEyeCamera?.() as EyePose | null | undefined) : null;
    const over = voyage && eye ? cutFor(voyage.boat, { x: eye.eye[0], z: eye.eye[2] }) : null;
    // (In time, as the ruins do, and never left half gone where she lies: a dark mist of dots. It comes back a little further on than it went.)
    if (!eye) st.wall = null;
    else if (over && !st.wall && over.much > 0.4) st.wall = { ring: over.ring, much: 0 };
    if (st.wall) {
      st.wall.much = Math.min(1, st.wall.much + (over?.ring === st.wall.ring ? dt : -dt) / 0.3);
      if (st.wall.much <= 0) st.wall = null;
    }
    const cut = st.wall;
    // (A ruin she hides behind hides her from the light, not from the player: beside the wall's cut, for her eye hangs over the wall in half the field.)
    const before = voyage && eye ? ruinsBefore(voyage.boat, eye.eye) : [];
    if (!eye) st.thin.clear();
    for (const u of before) if (!st.thin.has(u)) st.thin.set(u, 0);
    for (const [u, much] of st.thin) {
      const now = Math.max(0, Math.min(1, much + (before.includes(u) ? dt : -dt) / 0.3));
      if (now > 0) st.thin.set(u, now);
      else st.thin.delete(u);
    }
    const film = filmShown();
    if (cut || st.thin.size > 0) {
      const her = voyage!.boat, w = BANDS[cut?.ring ?? 'outer'];
      // (Three at a time: those before her now first.)
      const posts = [...st.thin].sort((a, b) => Number(before.includes(b[0])) - Number(before.includes(a[0]))).slice(0, 3).map(([u, much]) => ({ ...placeOf(u), r: u.rad + 1.5, much }));
      st.last = { x0: her.x, z0: her.z, x1: her.x, z1: her.z, around: 0, stub: EYE.stub, moving: EYE.stub, much: cut?.much ?? 0, ring: { ...MID, in: w.in, out: w.out, herX: her.x, herZ: her.z, ahead: EYE.ahead }, posts };
    } else if (film <= 0 || film >= 1) st.last = null;
    const v = st.last;
    if (v) st.stage.seeInto?.(film > 0 ? { ...v, much: v.much * (1 - film), posts: v.posts!.map((q) => ({ ...q, much: q.much * (1 - film) })) } : v);
    else if (st.cut) st.stage.seeInto?.(null);
    st.cut = !!v;
    if ((st.look -= dt) > 0) return;
    st.look = LOOK;
    const from = lookingFrom(st.stage), far = (p: { x: number; z: number }): number => (from ? Math.hypot(from.x - p.x, from.z - p.z) : Infinity);
    const d = far(MID), whole = fewer() ? WHOLE.few : WHOLE.many, skins = fewer() ? SKINS.few : SKINS.many;
    let made = 0;
    for (const p of st.parts) {
      const want = d > SEEN + (p.drawn ? MORE : 0) ? null : far(p.mid) < whole + (p.drawn === 'near' ? MORE : 0) ? 'near' : 'far';
      if (want === p.drawn) continue;
      if (!want) {
        drop(p);
        continue;
      }
      // (Two at a look: never the whole ring in one frame.)
      if (++made > 2 && p.drawn) continue;
      const was = p.handles.splice(0), mesh = p.mesh(want === 'near');
      p.handles.push(...p.places!.map((m) => st.stage.spawnMesh(mesh, m)));
      p.drawn = want;
      for (const h of was) h.release();
    }
    const w = st.world, sound = (c: CellKey): boolean => {
      const b = w?.blocks.get(c);
      return !!b && ruinStage(b.ruin) < 2;
    };
    // (What is nearest first, a few milliseconds of it at a look: never all of them in one frame.)
    const t0 = performance.now();
    let more = false;
    if (from) st.trims.sort((a, b) => far(a) - far(b));
    for (const t of st.trims) {
      if ((t.id && [...TAKEN].some((q) => t.id === q || t.id!.startsWith(`${q}:`))) || far(t) > (t.skin ? skins : TRIMS) + (t.stood ? MORE : 0)) {
        t.stood?.release();
        t.stood = null;
        if (t.id) LENSES.delete(t.id);
        continue;
      }
      if (!t.stood && performance.now() - t0 > 3) {
        more = true;
        continue;
      }
      t.stood ??= dropsOf(st.stage).stand({ mesh: t.mesh, at: t.at, on: t.on, lengths: t.lengths, halves: false });
      if (t.id?.startsWith('mirror')) LENSES.set(t.id, t.stood);
      t.stood.look(t.on.length > 0 && t.on.every(sound));
    }
    if (more) st.look = 0.05;
  },
  dispose(st) {
    for (const p of st.parts) drop(p);
    for (const t of st.trims) t.stood?.release();
    LENSES.clear();
    if (st.cut) st.stage.seeInto?.(null);
    for (const id of st.solids.splice(0)) standSolid(id, null);
  },
});
