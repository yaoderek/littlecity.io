// (Look 02) The ship lineup as it is seen: every ship of the Empire side by side on open water, in a line ahead, all
// heading one way, riding a gentle swell, sails set and played by one wind (./lineup.rules.ts says where and how). Owner: Look.
//
//   hers      the Hope (her first boat), the settlers' skiff, the skiff, the cog, the pathfinder, the frigate, the galleon,
//             (Sea 40) her ironclad
//   others    a town's trader, the Red Sails' brig, the Grey Court's frigate and ship of the line, the man-o'-war, the
//             wreckers' sloop, the raiders' longship, the hulk
//   iron      (World 13b) the Grey Court's frigate, the Iron Fleet's turret ship and ironclad, her frigate
//   the wind  `full`: from astern, every sail drawing (Look 01's canvas, as each ship's own drawing plays it);
//             `luff`: head to wind, every sail slack and flapping; `cycle`: the two in turn, CYCLE seconds each
//
// Each ship is drawn by the same pieces its own show uses (ShipBody in its style, the sloop's, the hulk's and the
// longship's own meshes, her first boat's), so what is judged here is what sails the sea. Nothing is said.

import { SEA_Y } from '@/core/grid';
import type { Mat4, Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { hulkMesh } from '@/life/lights/fighting/foes/hulk/hulk.show';
import { LONGSHIP_SIZE } from '@/life/lights/fighting/foes/longship/longship.show';
import { poseSloopSails, sloopMesh } from '@/life/lights/fighting/foes/sloop/sloop.show';
import { WARSHIP_LOOK } from '@/life/lights/fighting/foes/warship/warship.show';
import { canvasLocal, canvasShape, newCanvas, trimCanvas, type Canvas } from '@/life/lights/sea/canvas';
import { boatMesh, RIG, sailMesh, yardMesh } from '@/life/lights/sea/meshes';
import { billowSails } from '@/life/lights/ships/billow';
import { SKIFF_SCALE } from '@/life/lights/ships/director';
import { drawnHullOf, IRONCLAD_SCALE } from '@/empire/voyage/sailing';
import { BOAT_KINDS } from '@/empire/lights/sea/boats';
import { fly, mulInto } from '@/life/motion/pose';
import { Vessel } from '@/life/raid/vessel';
import { ShipBody } from '@/life/ships/body';
import { ITEMS_DRAWN, itemIndex, type DrawnItem } from '@/parts/actors/ships/items';
import { bellAt } from '@/parts/actors/ships/items/drowned-bell';
import { fistY } from '@/parts/actors/ships/items/bronze-fist';
import { FIST_SIZE } from '@/life/lights/fighting/wonder-gifts/colossus/fist.draw';
import { fistMesh } from '@/life/lights/fighting/wonder-gifts/colossus/fist.meshes';
import { riderOf } from '@/life/lights/fighting/wonder-gifts/riders';
import { winchAt } from '@/parts/actors/ships/items/sky-anchor';
import { SIZE as ISLE_SIZE } from '@/life/lights/fighting/wonder-gifts/floating-isles/isle.draw';
import { ISLE_POINT, isleMesh, MILL_HUB, millSailsMesh } from '@/life/lights/fighting/wonder-gifts/floating-isles/isle.meshes';
import { linkMesh } from '@/life/lights/fighting/wonder-fights/iron.meshes';
import { choirBellMesh } from '@/life/lights/fighting/wonder-fights/cathedral/choir.meshes';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { GREY_LOOK, IRON_LOOK, RED_LOOK, type ShipKind } from '@/parts/actors/ships/rig';
import { skiffMesh } from '@/parts/lights/landfall';
import lineup, { type LineupGroup } from './lineup.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds of each wind in `cycle`. */
const CYCLE = 4;

type Entry =
  | { what: 'body'; kind: ShipKind; look: number; style: number; scale: number; len: number; item?: number }
  | { what: 'hope' | 'settlers' | 'sloop' | 'hulk' | 'longship'; len: number };

/** Hers, then the others, each with the room it takes in the line (columns: its length and a little sea round it). */
const HERS: readonly Entry[] = [
  { what: 'hope', len: 4.6 },
  { what: 'settlers', len: 3.4 },
  { what: 'body', kind: 'cog', look: 11, style: EMPIRE_STYLE.hers, scale: SKIFF_SCALE, len: 4.6 },
  { what: 'body', kind: 'cog', look: 12, style: EMPIRE_STYLE.hers, scale: 1, len: 6 },
  { what: 'body', kind: 'pathfinder', look: 13, style: EMPIRE_STYLE.hers, scale: 1, len: 7 },
  { what: 'body', kind: 'frigate', look: 14, style: EMPIRE_STYLE.hers, scale: 1, len: 7.6 },
  { what: 'body', kind: 'galleon', look: 15, style: EMPIRE_STYLE.hers, scale: 1, len: 8 },
  { what: 'body', kind: 'ironclad', look: 16, style: EMPIRE_STYLE.hers, scale: IRONCLAD_SCALE, len: 12.5 },
];
const OTHERS: readonly Entry[] = [
  { what: 'body', kind: 'cog', look: 3, style: EMPIRE_STYLE.merchant, scale: 1, len: 6 },
  { what: 'body', kind: 'frigate', look: RED_LOOK.brig, style: EMPIRE_STYLE.red, scale: 1, len: 7 },
  { what: 'body', kind: 'frigate', look: GREY_LOOK.frigate, style: EMPIRE_STYLE.grey, scale: 1, len: 7.6 },
  { what: 'body', kind: 'frigate', look: GREY_LOOK.line, style: EMPIRE_STYLE.grey, scale: 1.08, len: 9.4 },
  { what: 'body', kind: 'galleon', look: WARSHIP_LOOK, style: EMPIRE_STYLE.war, scale: 1, len: 8 },
  { what: 'sloop', len: 5 },
  { what: 'longship', len: 6 },
  { what: 'hulk', len: 6 },
];

/** (World 13b) The Iron Fleet's two beside her frigate and the Grey Court's: judged as one family. */
const IRON: readonly Entry[] = [
  { what: 'body', kind: 'frigate', look: GREY_LOOK.frigate, style: EMPIRE_STYLE.grey, scale: 1, len: 7.6 },
  { what: 'body', kind: 'frigate', look: IRON_LOOK.turret, style: EMPIRE_STYLE.iron, scale: 1, len: 7.4 },
  { what: 'body', kind: 'frigate', look: IRON_LOOK.ironclad, style: EMPIRE_STYLE.iron, scale: 1, len: 8.6 },
  { what: 'body', kind: 'frigate', look: 14, style: EMPIRE_STYLE.hers, scale: 1, len: 7.6 },
];

/** (Sea 43) The Boatyard's boats, between her skiff and her cog for their size. */
const BOATS: readonly Entry[] = [
  { what: 'body', kind: 'cog', look: 11, style: EMPIRE_STYLE.hers, scale: SKIFF_SCALE, len: 4.6 },
  ...BOAT_KINDS.map((kind, i): Entry => ({ what: 'body', kind, look: 21 + i, style: EMPIRE_STYLE.hers, scale: 1, len: drawnHullOf(kind)[0] + 2.2 })),
  { what: 'body', kind: 'cog', look: 12, style: EMPIRE_STYLE.hers, scale: 1, len: 6 },
];

/** (Fighting 33) Her cog, frigate, galleon and ironclad, plain in one row and changed by an item in the row beside it. */
const itemRows = (item: DrawnItem): readonly Entry[] => {
  const row = [['cog', 12, 1, 7], ['frigate', 14, 1, 8.4], ['galleon', 15, 1, 8.8], ['ironclad', 16, IRONCLAD_SCALE, 12.5]] as const;
  return [0, itemIndex(item)].flatMap((n) => row.map(([kind, look, scale, len]): Entry => ({ what: 'body', kind, look, style: EMPIRE_STYLE.hers, scale, len, item: n })));
};
const BELL = itemIndex('drowned-bell'), SKY = itemIndex('sky-anchor'), FIST = itemIndex('bronze-fist'), LINKS = 14;
const isItem = (group: LineupGroup): group is DrawnItem => group in ITEMS_DRAWN;

export function lineupOf(group: LineupGroup): readonly Entry[] {
  if (isItem(group)) return itemRows(group);
  return group === 'hers' ? HERS : group === 'others' ? OTHERS : group === 'iron' ? IRON : group === 'boats' ? BOATS : [...HERS, ...OTHERS];
}

interface Drawn {
  e: Entry;
  /** Its middle's offset along the line from the row's middle (columns, + ahead). */
  off: number;
  /** (Sea 43) Columns to the side of the line: a second row. */
  side?: number;
  body: ShipBody | null;
  meshes: InstanceHandle[];
  vessel: Vessel | null;
  canvas: Canvas;
  swell: Swell;
  m: Mat4;
}

interface State {
  stage: LifeStage;
  key: string;
  drawn: Drawn[];
  m: Mat4;
  m2: Mat4;
  shape: { belly: number; swing: number };
}

function make(st: State, e: Entry, off: number, i: number): Drawn {
  const d: Drawn = { e, off, body: null, meshes: [], vessel: null, canvas: newCanvas(i * 7 + 3), swell: { heave: 0, roll: 0, pitch: 0 }, m: new Array<number>(16).fill(0) };
  if (e.what === 'body') {
    d.body = new ShipBody(st.stage, e.kind, e.look, HIDDEN, 1, { style: e.style, ...(e.item ? { item: e.item } : {}) });
    d.body.setAll(1);
    if (e.item === BELL) d.meshes = [st.stage.spawnMesh(choirBellMesh(), HIDDEN)];
    if (e.item === FIST) d.meshes = [st.stage.spawnMesh(fistMesh(false), HIDDEN)];
    const rider = e.item ? riderOf(Object.keys(ITEMS_DRAWN)[e.item - 1]!, d.body.rig) : null;
    if (rider) d.meshes = [st.stage.spawnMesh(rider.mesh(), HIDDEN)];
    if (e.item === SKY) d.meshes = [isleMesh(), millSailsMesh(), ...Array.from({ length: LINKS }, () => linkMesh(1))].map((m) => st.stage.spawnMesh(m, HIDDEN));
  } else if (e.what === 'hope') {
    d.meshes = [st.stage.spawnMesh(boatMesh(), HIDDEN), st.stage.spawnMesh(yardMesh(), HIDDEN), st.stage.spawnMesh(sailMesh(0, false), HIDDEN)];
  } else if (e.what === 'settlers') {
    d.meshes = [st.stage.spawnMesh(skiffMesh(), HIDDEN)];
  } else if (e.what === 'sloop') {
    d.meshes = [st.stage.spawnMesh(sloopMesh(0, false, 'hull'), HIDDEN), st.stage.spawnMesh(sloopMesh(0, false, 'main'), HIDDEN), st.stage.spawnMesh(sloopMesh(0, false, 'jib'), HIDDEN)];
  } else if (e.what === 'hulk') {
    d.meshes = [st.stage.spawnMesh(hulkMesh(0), HIDDEN)];
  } else {
    d.vessel = new Vessel(st.stage, 'ship', LONGSHIP_SIZE, i % 4, (i * 0.37) % 1);
    d.vessel.sail = 1;
  }
  return d;
}

function release(d: Drawn): void {
  d.body?.release();
  for (const h of d.meshes) h.release();
  d.vessel?.release();
}

export default defineSystem<State>({
  id: 'lights.look.lineup',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, key: '', drawn: [], m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), shape: { belly: 1, swing: 0 } }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const l = empire ? contentOf(empire, lineup) : null;
    const at = l?.at ?? null;
    const key = at ? `${at.x}:${at.z}:${at.yaw}:${l!.group}` : '';
    if (key !== st.key) {
      for (const d of st.drawn) release(d);
      st.drawn = [];
      st.key = key;
      if (at) {
        const all = lineupOf(l!.group);
        const width = all.reduce((s, e) => s + e.len, 0);
        // The first ship leads: the line runs astern from it.
        let x = width / 2;
        all.forEach((e, i) => {
          st.drawn.push(make(st, e, x - e.len / 2, i));
          x -= e.len;
        });
        // (Sea 43) The Boatyard's boats are too many for one line on a screen: three rows, side by side.
        // (Fighting 33) And an item's ships beside the plain ones, in two.
        const rows = l?.group === 'boats' ? 3 : isItem(l!.group) ? 2 : 1;
        if (rows > 1) {
          const n = Math.ceil(all.length / rows);
          for (const [from, side] of rows === 3 ? ([[0, -6.5], [n, 0], [2 * n, 6.5]] as const) : ([[0, 3.6], [n, -3.6]] as const)) {
            const row = all.slice(from, from + n), long = row.reduce((s, e) => s + e.len, 0);
            let at0 = long / 2;
            row.forEach((e, i) => {
              Object.assign(st.drawn[from + i]!, { off: at0 - e.len / 2, side });
              at0 -= e.len;
            });
          }
        }
      }
    }
    if (!at || !l) return;
    const t = signals.time.seconds;
    // The wind played on the row: from astern (full), from ahead (luff), or the two in turn.
    const luff = l.mode === 'luff' || (l.mode === 'cycle' && Math.floor(t / CYCLE) % 2 === 1);
    const along = luff ? -0.9 : 0.95;
    const way = luff ? 0.15 : 1;
    const strength = 0.6;
    const yaw = at.yaw;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    // In a line ahead: along their heading.
    const ax = sin, az = cos;
    // The wind's direction in the world (it blows toward): along her heading, or against it.
    const downwind = luff ? yaw + Math.PI : yaw;
    for (const [i, d] of st.drawn.entries()) {
      const x = at.x + ax * d.off + az * (d.side ?? 0), z = at.z + az * d.off - ax * (d.side ?? 0);
      swellAt(t, (i * 0.137) % 1, 2, 0.4, d.swell);
      const e = d.e;
      if (d.body && e.what === 'body') {
        // (Headed up, the wind a little on her starboard bow: her yards braced round to it, their faces to the usual view.)
        d.body.trim(dt, { lee: luff ? -0.3 : 0.05, along, strength }, 1.2);
        fly(x, SEA_Y + d.swell.heave * 0.5, z, yaw, d.swell.pitch * 0.5, d.swell.roll * 0.5, e.scale, d.m);
        d.body.pose(d.m, downwind, e.scale);
        if (e.item === SKY) {
          const w = winchAt(d.body.rig), top = SEA_Y + Math.max(...d.body.rig.masts.map((q) => q.head)) * e.scale + 0.7, y0 = SEA_Y + w.y * e.scale, wx = x + sin * w.z * e.scale, wz = z + cos * w.z * e.scale, one = (top - y0) / LINKS;
          fly(wx, top - ISLE_POINT * ISLE_SIZE + 0.1 * Math.sin(t + i), wz, yaw, 0.03 * Math.sin(t), 0, ISLE_SIZE, st.m);
          d.meshes[0]!.setMatrix(st.m);
          d.meshes[1]!.setMatrix(mulInto(new Array<number>(16).fill(0), st.m, fly(MILL_HUB[0], MILL_HUB[1], MILL_HUB[2], 0, 0, -t * 1.3, 1, st.m2)));
          for (let j = 0; j < LINKS; j++) d.meshes[2 + j]!.setMatrix(fly(wx, y0 + (j + 0.5) * one, wz, 0, Math.PI / 2, j % 2 ? Math.PI / 2 : 0, one * 1.12, st.m));
        } else if (e.item === FIST) {
          const y = fistY(d.body.rig.hull);
          d.meshes[0]!.setMatrix(mulInto(st.m, d.m, fly(0, y, d.body.rig.hull.z(1, y) + 0.5 * FIST_SIZE, 0, 0.06, 0, FIST_SIZE, st.m2)));
        } else if (e.item === BELL) {
          const b = bellAt(d.body.rig);
          d.meshes[0].setMatrix(mulInto(st.m, d.m, fly(0, b.y, b.z, 0, 0.06 * Math.sin(t * 1.3 + i), 0, b.size, st.m2)));
        }
        else if (e.item) {
          const r = riderOf(Object.keys(ITEMS_DRAWN)[e.item - 1]!, d.body.rig);
          if (r) d.meshes[0]!.setMatrix(mulInto(st.m, d.m, r.at));
        }
        billowSails(d.body, d.m, 1, along, strength, way, dt, t, 61 + i);
      } else if (e.what === 'hope') {
        trimCanvas(d.canvas, dt, along, strength, way);
        canvasShape(d.canvas, t, st.shape);
        fly(x, SEA_Y - 0.03 + d.swell.heave * 0.5, z, yaw, d.swell.pitch * 0.5, d.swell.roll * 0.5, 1, d.m);
        d.meshes[0]!.setMatrix(d.m);
        d.meshes[1]!.setMatrix(mulInto(st.m2, d.m, canvasLocal(st.m, 0, RIG.yardY, RIG.mastZ, 0, 1, 1, { belly: 1, swing: 0 })));
        d.meshes[2]!.setMatrix(mulInto(st.m2, d.m, canvasLocal(st.m, 0, RIG.yardY, RIG.mastZ, 0, 1, 1, st.shape)));
      } else if (d.vessel) {
        trimCanvas(d.canvas, dt, along, strength, way);
        canvasShape(d.canvas, t, st.shape);
        d.vessel.x = x;
        d.vessel.z = z;
        d.vessel.yaw = yaw;
        d.vessel.fill = st.shape.belly;
        d.vessel.rowing = 0;
        d.vessel.draw(t, 0.3);
      } else {
        fly(x, SEA_Y + d.swell.heave * 0.5, z, yaw, d.swell.pitch * 0.5, d.swell.roll * 0.5, 1, d.m);
        d.meshes[0]!.setMatrix(d.m);
        if (e.what === 'sloop') {
          // Her two sails fill and luff as her own drawing plays them.
          trimCanvas(d.canvas, dt, along, strength, way);
          poseSloopSails(d.meshes[1]!, d.meshes[2]!, d.m, canvasShape(d.canvas, t, st.shape).belly, st.m2, st.m);
        }
      }
    }
  },
  dispose(st) {
    for (const d of st.drawn) release(d);
    st.drawn = [];
  },
});
