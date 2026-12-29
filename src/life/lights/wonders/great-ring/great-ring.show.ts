// The last ring as it stands (World 24): its drawn walls, gatehouses, citadels and ruins (./great-ring.meshes.ts) over the
// land and the blocks its recipe laid (../great-lighthouse.ts), and what a ball strikes of them. Owner: World.
//
// Drawn by distance: a stretch is made when the eye comes within its reach, and let go past it. A town of hers from before
// the ring stands where it stood: the wall is open there, so nothing of hers is ever walled in or built over.

import { CELL_H, columnIndex, key, SIZE_X, type CellKey } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Mat4Like } from '@/core/mat4';
import type { World } from '@/core/world';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { fewer } from '@/life/quality';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { cached } from '@/parts/lights/art';
import type { ShapePlan } from '@/resolve/plan';
import { CHART_SIZE } from '@/world/big/chart';
import { ruinStage } from '@/world/damage';
import { standSolid } from '../../fighting/blast/solid';
import { hulkMesh } from '../../fighting/foes/hulk/hulk.show';
import { lookingFrom } from '../../fighting/sight';
import { BASTIONS, CITADELS, FALLEN, GATES, HOUSE, INNER_BASTIONS, MID, OUTER, placeOf, ringLand, RUINS, WORK_LAND } from '../great-lighthouse.plan';
import { BROKEN, casingMesh, fallenMesh, HULKS, plateMesh, RINGS, ruinsMesh, SLICE, slicesOf, stretches, stretchMesh, wheelMesh } from './great-ring.meshes';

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
  on: readonly CellKey[];
  x: number;
  z: number;
  lengths: number;
  skin?: true;
  stood: Stood | null;
}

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

function partsOf(st: State): Part[] {
  const out: Part[] = [], m = [translation(MID.x, 0, MID.z)];
  RINGS.forEach((w, k) => stretches(w).forEach((s) => out.push({ mid: placeOf({ bearing: (s.from + s.to) / 2, r: w.out }), mesh: (near) => stretchMesh(s, (b) => !st.hers!.has(slice(k, b)), near), places: m, handles: [], drawn: null })));
  out.push({ mid: MID, mesh: () => cached('great-ring-ruins', ruinsMesh), places: m, handles: [], drawn: null });
  FALLEN.forEach((f, k) => {
    out.push({ mid: placeOf({ bearing: f.bearing, r: 95 }), mesh: () => cached(`great-ring-fallen-${k}`, () => fallenMesh(k)), places: m, handles: [], drawn: null });
    out.push({ mid: placeOf({ bearing: f.bearing, r: 95 }), mesh: () => hulkMesh(2), places: HULKS.map((h) => compose(frameAt(f.bearing + (k ? -h.da : h.da), h.r, 0, h.y), rotationY(h.turn + (k ? 1.9 : 1.2)), rotationZ(h.list), rotationX(-0.12), scaling(h.size))), handles: [], drawn: null });
  });
  return out;
}

/** The iron on the gates: their leaves' plates, two across and as many up as they are tall, front and back, and the winch's two wheels. */
function trimsOf(): Trim[] {
  const out: Trim[] = [];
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
  // The works' skins of dark stone.
  for (const w of [...CITADELS, ...BASTIONS, ...INNER_BASTIONS]) {
    const p = placeOf(w), y = WORK_LAND * CELL_H, dark = w.r < OUTER.in, high = w.top * CELL_H - y;
    out.push({ at: translation(p.x, y, p.z), mesh: () => cached(`ring-casing:${w.rad}:${high}:${dark}`, () => casingMesh(w.rad, high, dark)), on: [cell(w.bearing, w.r, 0, w.top - 1), cell(w.bearing, w.r, 0, WORK_LAND + 2)], x: p.x, z: p.z, lengths: 1, skin: true });
  }
  return out.map((t) => ({ ...t, stood: null }));
}

const drop = (p: Part): void => {
  p.handles.splice(0).forEach((h) => h.release());
  p.drawn = null;
};

export default defineSystem<State>({
  id: 'lights.wonders.great-ring',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, hers: null, asked: false, parts: [], trims: [], world: null, solids: [], look: 0 }),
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
  },
  update(st, dt) {
    if (!st.hers || (st.look -= dt) > 0) return;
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
    for (const t of st.trims) {
      if (far(t) > (t.skin ? skins : TRIMS) + (t.stood ? MORE : 0)) {
        t.stood?.release();
        t.stood = null;
        continue;
      }
      t.stood ??= dropsOf(st.stage).stand({ mesh: t.mesh, at: t.at, on: t.on, lengths: t.lengths, halves: false });
      t.stood.look(t.on.every(sound));
    }
  },
  dispose(st) {
    for (const p of st.parts) drop(p);
    for (const t of st.trims) t.stood?.release();
    for (const id of st.solids.splice(0)) standSolid(id, null);
  },
});
