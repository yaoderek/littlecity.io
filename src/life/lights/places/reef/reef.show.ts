// A reef met (World card K1): the first time a reef's rock holds her boat at the helm, its name and one plain line
// pass over the sea (../../tag/passing.ts), once a reef a page. And (K1b) what a reef looks like: its awash rock, its
// heads, its shallows and the deeper water of its ways, one still mesh a reef (./reef.look.ts), made from the world's
// heights the first time her boat comes within SHOW columns of it and drawn while she is; let go when she is past
// HIDE. Reads her boat four times a second; the places' list once.

import { columnIndex, inColumnBounds } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { hash } from '@/core/rand';
import type { Terrain } from '@/core/world';
import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { WorldPlace } from '@/world/big/places';
import { empireOf } from '../../empire';
import { placeName } from '../../sea/acts/place.act';
import { seaOf } from '../../sea/show';
import { passLine } from '../../tag/passing';
import { reefLook } from './reef.look';
import lines from './reef.lines';
import { phoneSized } from '@/life/quality';
import { canWait } from '../../late';

/** Seconds between two looks at her boat. */
const LOOK = 0.25;
/** How hard a shore holds her before the reef has her (voyage.held: 0 free, 1 at rest against it). */
const HELD = 0.5;
/** Columns from a reef's box within which its look is drawn, and past which it is let go. */
const SHOW = 150, HIDE = 190;
const STILL: Mat4Like = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

interface Drawn {
  mesh: MeshData | null;
  shown: InstanceHandle | null;
}
interface State {
  stage: LifeStage;
  terrain: Terrain | null;
  reefs: WorldPlace[] | null;
  drawn: Map<string, Drawn>;
  said: Set<string>;
  in: number;
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const off = (p: WorldPlace, x: number, z: number): number => Math.max(p.box[0] - x, x - p.box[2], p.box[1] - z, z - p.box[3], 0);

export default defineSystem<State>({
  id: 'lights.reef',
  create: (ctx) => ({ stage: ctx.stage, terrain: null, reefs: null, drawn: new Map(), said: new Set(), in: 0 }),
  sync(st, next) {
    st.terrain = next.shape.terrain;
  },
  update(st, dt) {
    if ((st.in -= dt) > 0) return;
    st.in = LOOK;
    if (!st.reefs) {
      const empire = empireOf(st.stage);
      const api = empire ? contentOf(empire, places) : null;
      if (!api) return;
      st.reefs = api.all().filter((p) => p.kind === 'reef');
    }
    const v = seaOf(st.stage)?.voyage;
    // Its look: near her boat (or, with no boat yet, always).
    const t = st.terrain;
    if (t) {
      for (const r of st.reefs) {
        const far = v ? off(r, v.boat.x, v.boat.z) : 0;
        let d = st.drawn.get(r.id);
        if (far < SHOW && !d?.shown && !canWait(Math.min(r.box[2], Math.max(r.box[0], v?.boat.x ?? 0)), Math.min(r.box[3], Math.max(r.box[1], v?.boat.z ?? 0)))) {
          if (!d) st.drawn.set(r.id, (d = { mesh: null, shown: null }));
          d.mesh ??= reefLook((x, z) => (inColumnBounds(x, z) ? t.height[columnIndex(x, z)]! : 0), r.box, hash(0x5eef, r.id));
          d.shown = st.stage.spawnMesh(d.mesh, STILL);
        } else if (far > HIDE && d?.shown) {
          d.shown.release();
          d.shown = null;
          // (A phone makes it again: a reef is five megabytes.)
          if (phoneSized()) d.mesh = null;
        }
      }
    }
    if (!v?.helm || v.held < HELD) return;
    const { x, z } = v.boat;
    const r = st.reefs.find((p) => !st.said.has(p.id) && x >= p.box[0] - 3 && x < p.box[2] + 3 && z >= p.box[1] - 3 && z < p.box[3] + 3);
    if (!r) return;
    st.said.add(r.id);
    passLine(st.stage, { key: `reef:${r.id}`, text: cap(lines.line('reef.aground', { name: placeName(r) })), life: 6 });
  },
  dispose(st) {
    for (const d of st.drawn.values()) d.shown?.release();
  },
});
