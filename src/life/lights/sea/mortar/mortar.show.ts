// The mortar's shell as it is seen (Sea 29), drawn from its rules (./mortar.rules.ts) and nothing else. Owner: Sea.
//
//   the shot     a fat puff of powder smoke at her deck, and the shell (the cannon's own ball, three times its size)
//                lobbed high along the arc the reticle pencilled, a short trail of grey puffs behind it
//   the landing  the missile's blast, small (../../fighting/blast/small): on land or a hull fire and smoke, into the sea a
//                burst of water. On blocks the Free game's blast breaks what stands there
//                (src/life/lights/fighting/blast/blast.show.ts, at MORTAR.power); every hull it struck shows the hit
//                (../../fighting/blast/hit.ts).
// Caps: two shells, the Fx player's 96 pieces.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { blastsFrom } from '@/life/lights/fighting/blast/blast.show';
import { hitAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { wentOff } from '@/life/lights/fighting/blast/last-hit';
import { readySmall, smallBlast } from '@/life/lights/fighting/blast/small/small.show';
import { place } from '@/life/motion/pose';
import { smokeMesh } from '@/life/mischief/meshes';
import { powderSmokeMesh } from '@/parts/lights/battle';
import type { Mat4Like } from '@/core/mat4';
import { blowAt } from '../../lighthouses/fall/falls';
import { Fx } from '../acts/gun.show';
import mortar, { MORTAR, type ShellFall } from './mortar.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The shell: the cannon's ball this many times its size. */
const SHELL = 3.2;

/** The arc the shell flies (the reticle's): from her rail to the point, as high as 2 + a third of the way. */
export function shellAt(from: { x: number; z: number }, to: { x: number; z: number }, u: number): [number, number, number] {
  const d = Math.hypot(to.x - from.x, to.z - from.z), high = 2 + d * 0.32;
  return [from.x + (to.x - from.x) * u, SEA_Y + 1 + (0.05 - 1) * u + 4 * u * (1 - u) * high, from.z + (to.z - from.z) * u];
}

/** The blasts on blocks (the Free game's blast at MORTAR.power), one per fall that came down on something standing. */
const landed = new WeakMap<LifeStage, readonly { x: number; y: number; z: number; power: number; drawn: boolean }[]>();
blastsFrom((stage) => landed.get(stage) ?? [], null);

interface State {
  stage: LifeStage;
  fx: Fx;
  balls: Map<number, InstanceHandle>;
  spare: InstanceHandle[];
  seen: Set<number>;
  trailAt: Map<number, number>;
  /** Each fall's blast on blocks, one object for its whole life (the blast's drawing blasts each object once). */
  blasts: Map<number, { x: number; y: number; z: number; power: number; drawn: boolean }>;
  warmed: boolean;
  /** (Fighting 38) The way each shell flies, level. */
  ways: Map<number, readonly [number, number]>;
}

/** A shell come down (`y`: what stood there; none: the sea), and the hit on every hull it struck. The blast itself is
 * ../../fighting/blast/small, the missile's own drawn small. (Sea 43) A fire ship goes up in it too. */
export function smallNuke(st: { fx: Fx; stage: LifeStage }, f: Pick<ShellFall, 'x' | 'y' | 'z' | 'foes'> & { radius?: number; dir?: readonly [number, number] }, e: Partial<Pick<Empire, 'foes'>>): void {
  // (Fighting 40) A town's Mortar bursts as wide as it hurts.
  smallBlast(st.stage, { x: f.x, y: f.y ?? null, z: f.z, big: (f.radius ?? MORTAR.radius) / MORTAR.radius, ...(f.dir ? { dir: f.dir } : {}) });
  const foes = e.foes?.() ?? [];
  f.foes.forEach((id, i) => {
    const o = foes.find((q) => q.id === id);
    if (o) hitAt(st.fx, st.stage, o.x, SEA_Y + 0.7, o.z, { kill: o.taken >= o.hits, ship: i === 0 });
  });
}

export default defineSystem<State>({
  id: 'lights.sea.mortar',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), balls: new Map(), spare: [], seen: new Set(), trailAt: new Map(), blasts: new Map(), warmed: false, ways: new Map() }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage);
    const m = e ? contentOf(e, mortar) : null;
    if (!e || !m) return;
    if (!st.warmed && m.armed()) {
      // (The drawings' first use costs a long frame: spent as she takes the helm of a ship with a mortar, not at the shot.)
      st.warmed = true;
      readySmall(st.stage);
      warmHits(st.fx);
    }
    // The shells in the air, and the puff at her deck as one leaves.
    const flying = new Set<number>();
    for (const sh of m.shells) {
      flying.add(sh.n);
      if (!st.ways.has(sh.n)) {
        const dx = sh.x - sh.fromX, dz = sh.z - sh.fromZ, d = Math.hypot(dx, dz) || 1;
        st.ways.set(sh.n, [dx / d, dz / d]);
      }
      let h = st.balls.get(sh.n);
      if (!h) {
        h = st.spare.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN);
        st.balls.set(sh.n, h);
        for (let i = 0; i < 3; i++)
          st.fx.play(`m-puff${i}`, () => powderSmokeMesh(i), 1.4, (t, mm) => {
            const s = (0.9 + t * 1.6) * (1 - t * 0.5);
            place(sh.fromX + (i - 1) * 0.3, SEA_Y + 1.2 + t * 1.4 + i * 0.2, sh.fromZ, i, s, s, s, mm);
          }, i * 0.05);
      }
      const u = Math.max(0, Math.min(1, (m.now - sh.fired) / Math.max(0.1, sh.lands - sh.fired)));
      const p = shellAt({ x: sh.fromX, z: sh.fromZ }, sh, u);
      h.setMatrix(place(p[0], p[1], p[2], u * 6, SHELL, SHELL, SHELL, new Array<number>(16).fill(0)));
      // A short trail of grey puffs behind it.
      const last = st.trailAt.get(sh.n) ?? -1;
      if (m.now - last > 0.09) {
        st.trailAt.set(sh.n, m.now);
        st.fx.play('m-trail', () => smokeMesh(false, 1, 2), 0.7, (t, mm) => {
          const s = 0.18 * (1 + t) * (1 - t);
          place(p[0], p[1] + t * 0.2, p[2], 0, s, s, s, mm);
        });
      }
    }
    if (flying.size) wentOff(st.stage);
    for (const [n, h] of st.balls) {
      if (flying.has(n)) continue;
      h.setMatrix(HIDDEN);
      st.spare.push(h);
      st.balls.delete(n);
      st.trailAt.delete(n);
    }
    // Each fall once: the small nuke, and the blast on what stood there.
    const blasts: { x: number; y: number; z: number; power: number; drawn: boolean }[] = [];
    const kept = new Set<number>();
    for (const f of m.falls) {
      kept.add(f.n);
      if (f.y !== undefined && !f.stone) {
        let b = st.blasts.get(f.n);
        if (!b) st.blasts.set(f.n, (b = { x: f.x, y: f.y, z: f.z, power: MORTAR.power, drawn: true }));
        blasts.push(b);
      }
      if (st.seen.has(f.n)) continue;
      st.seen.add(f.n);
      // (Fighting 38) On a drawn tower one bomb is enough: it breaks where it came down, and goes over the way it flew.
      if (f.stone && f.y !== undefined && m.now - f.at < 1.5) blowAt(st.stage, { x: f.x, y: f.y, z: f.z, dir: st.ways.get(f.n) ?? [1, 0], near: 2, reach: 4, above: true });
      const dir = st.ways.get(f.n);
      st.ways.delete(f.n);
      if (m.now - f.at < 1.5) smallNuke(st, { ...f, ...(dir ? { dir } : {}) }, e as Partial<Pick<Empire, 'foes'>>);
    }
    for (const n of st.blasts.keys()) if (!kept.has(n)) st.blasts.delete(n);
    landed.set(st.stage, blasts);
  },
  dispose(st) {
    st.fx.release();
    for (const h of [...st.balls.values(), ...st.spare]) h.release();
    st.balls.clear();
    st.spare = [];
  },
});
