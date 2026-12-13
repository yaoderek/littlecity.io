// The boat's kit as it is seen (Sea, order 04): the three crates on the pier beside her berth, the settler who
// carries a bought one aboard, and the kit aboard her for good: a lookout with a glass at her bow, a coiled line
// and its grapnel on her stern (her masthead lamp, lit once the oil is aboard, is ./boat.system.ts's).
//
// The shell says what there is (./show.ts: `crates`, `kit`); this draws it. A crate hops when the player clicks
// her with no oil aboard. A bought crate is fetched: a settler steps off her, walks to it, lifts it and carries
// it aboard, and only then is its piece seen on her (he sets `kit[piece]`, as the one who put it there).
// Caps: three crates, one carrier, one lookout.

import type { Mat4Like } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { arc, easeInOut } from '@/life/motion/ease';
import { mulInto, place } from '@/life/motion/pose';
import { grapnelCoilMesh, kitCrateMesh, spyglassMesh } from '@/parts/lights/finds';
import { Walker } from '../walker';
import { hullOf } from './boat.system';
import { RIG } from './meshes';
import { HOP, seaOf, type KitCrate, type KitPiece } from './show';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const PIECES: readonly KitPiece[] = ['oil', 'glass', 'grapnel'];
/** A settler fetches a crate only if she lies within this many columns of it; from farther it is simply aboard. */
const FETCH = 9;
/** The lookout's place off her middle line (hull units, to starboard). */
const SIDE = 0.16;
/** His leap between her and the pier: seconds, and how high. */
const LEAP = { seconds: 0.6, high: 0.75 } as const;

interface State {
  stage: LifeStage;
  crates: Partial<Record<KitPiece, InstanceHandle>>;
  glass: InstanceHandle | null;
  coil: InstanceHandle | null;
  lookout: Walker | null;
  carrier: Walker | null;
  /** The crate being fetched: he leaps out to the pier, walks to it, walks back with it, leaps aboard. */
  fetching: { crate: KitCrate; phase: 'out' | 'to' | 'back' | 'in'; t: number; edge: { x: number; y: number; z: number } } | null;
  m: number[];
  m2: number[];
}

export default defineSystem<State>({
  id: 'lights.sea.kit',
  order: 42,
  create: (ctx) => ({ stage: ctx.stage, crates: {}, glass: null, coil: null, lookout: null, carrier: null, fetching: null, m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0) }),
  update(st, dt) {
    const show = seaOf(st.stage);
    const hull = hullOf(st.stage);
    const kit = show?.kit;
    // ── the crates on the pier ──
    for (const piece of PIECES) {
      const c = show?.crates?.find((q) => q.piece === piece) ?? null;
      const lifted = c !== null && c.carried !== null && (c.carried === Infinity || (st.fetching?.crate === c && (st.fetching.phase === 'back' || st.fetching.phase === 'in')));
      if (!c || lifted) {
        st.crates[piece]?.setMatrix(HIDDEN);
        continue;
      }
      const h = (st.crates[piece] ??= st.stage.spawnMesh(kitCrateMesh(piece), HIDDEN));
      // A hop: up and down once, with a little squash as it lands.
      const u = c.hop === null ? 1 : Math.min(1, c.hop / HOP.seconds);
      const squash = u < 1 ? 1 + 0.12 * Math.sin(u * Math.PI) : 1;
      h.setMatrix(place(c.x, c.y + (u < 1 ? arc(u) * HOP.high : 0), c.z, 0.4 + PIECES.indexOf(piece) * 0.5, 1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash), st.m));
    }
    // ── a bought crate is fetched aboard ──
    if (!st.fetching) {
      const next = show?.crates?.find((q) => q.carried !== null && q.carried !== Infinity) ?? null;
      if (next && show && kit) {
        if (!hull || Math.hypot(hull.x - next.x, hull.z - next.z) > FETCH) {
          // (She is away, or not drawn: it is simply aboard.)
          kit[next.piece] = true;
          next.carried = Infinity;
        } else {
          const w = (st.carrier ??= new Walker(st.stage, 0xc4a7e, 5));
          w.pace = 1.5;
          w.load = null;
          // The pier's edge nearest her: where he lands, and leaps from again.
          const d = Math.hypot(hull.x - next.x, hull.z - next.z) || 1;
          const edge = { x: next.x + ((hull.x - next.x) / d) * 0.42, y: next.y, z: next.z + ((hull.z - next.z) / d) * 0.42 };
          st.fetching = { crate: next, phase: 'out', t: 0, edge };
        }
      }
    }
    const f = st.fetching;
    if (f && st.carrier) {
      const w = st.carrier;
      const c = f.crate;
      c.carried = (c.carried ?? 0) + dt;
      const aboard = hull ? { x: hull.x, y: hull.y + RIG.seat.y, z: hull.z } : { x: f.edge.x, y: f.edge.y, z: f.edge.z };
      // A leap between her and the pier: one arc over the water, never a walk on it.
      const leap = (from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): boolean => {
        f.t = Math.min(1, f.t + dt / LEAP.seconds);
        const u = easeInOut(f.t);
        w.at({ x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u + arc(f.t) * LEAP.high, z: from.z + (to.z - from.z) * u }, Math.atan2(to.x - from.x, to.z - from.z));
        return f.t >= 1;
      };
      if (f.phase === 'out') {
        if (leap(aboard, f.edge)) {
          f.phase = 'to';
          w.walk([{ x: c.x + (f.edge.x - c.x) * 0.5, y: c.y, z: c.z + (f.edge.z - c.z) * 0.5 }]);
        }
      } else if (f.phase === 'to') {
        if (w.arrived) {
          f.phase = 'back';
          w.load = 'crate';
          w.walk([f.edge]);
        }
      } else if (f.phase === 'back') {
        if (w.arrived) {
          f.phase = 'in';
          f.t = 0;
        }
      } else if (leap(f.edge, aboard)) {
        if (kit) kit[c.piece] = true;
        c.carried = Infinity;
        w.load = null;
        w.hide();
        st.fetching = null;
      }
      if (st.fetching) w.update(dt);
    }
    // ── the kit aboard ──
    if (!hull || !kit) {
      st.glass?.setMatrix(HIDDEN);
      st.coil?.setMatrix(HIDDEN);
      st.lookout?.hide();
      return;
    }
    const s = Math.sin(hull.yaw), c = Math.cos(hull.yaw);
    if (kit.glass) {
      // The lookout stands in her bow, the glass to his eye, looking where she heads.
      const along = RIG.bow - 0.5;
      const w = (st.lookout ??= new Walker(st.stage, 0x100c0, 9));
      w.still = 'look';
      // (A little to starboard of her middle line, so her mast does not hide him from astern.)
      w.at({ x: hull.x + s * along + c * SIDE, y: hull.y + RIG.seat.y + 0.2, z: hull.z + c * along - s * SIDE }, hull.yaw);
      w.update(dt);
      const g = (st.glass ??= st.stage.spawnMesh(spyglassMesh(), HIDDEN));
      g.setMatrix(mulInto(st.m2, hull.m, place(SIDE + 0.05, RIG.seat.y + 0.6, along + 0.1, 0, 1, 1, 1, st.m)));
    } else {
      st.lookout?.hide();
      st.glass?.setMatrix(HIDDEN);
    }
    if (kit.grapnel) {
      const g = (st.coil ??= st.stage.spawnMesh(grapnelCoilMesh(), HIDDEN));
      g.setMatrix(mulInto(st.m2, hull.m, place(0.13, RIG.seat.y + 0.12, RIG.stern + 0.22, 0.6, 1.1, 1.1, 1.1, st.m)));
    } else st.coil?.setMatrix(HIDDEN);
  },
  dispose(st) {
    for (const h of Object.values(st.crates)) h?.release();
    st.glass?.release();
    st.coil?.release();
    st.lookout?.release();
    st.carrier?.release();
  },
});
