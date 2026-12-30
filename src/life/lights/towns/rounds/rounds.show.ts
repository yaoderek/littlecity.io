// The traders at her other ports as they are drawn (Sea 54), from ./rounds.rules.ts: home's trader's own cog, under sail on her
// way and with her sails furled and crates on deck where she lies at anchor. Only those near the view are drawn; the
// rest are a few numbers. Owner: Towns.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { lifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { shipWake } from '@/life/lights/sea/wake.show';
import { billowSails } from '@/life/lights/ships/billow';
import { fly, mulInto, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { crateMesh } from '@/parts/lights/towns';
import { SHIPS } from '@/style/ships';
import { rough } from '../../view';
import { Walker } from '../../walker';
import { TRADER_HULL } from './ports';
import rounds from './rounds.rules';

/** Drawn within this of the view's middle, and let go past it (columns). */
const NEAR = 130, GONE = 150;
/** As home's trader is drawn (../towns.system.ts). */
const SCALE = 0.8;
const CRATES = 5;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const mat = (): Mat4 => new Array<number>(16).fill(0);

interface Cog {
  ship: ShipBody;
  deck: InstanceHandle[];
  crew: Walker;
  swell: Swell;
  wake: number;
  top: { x: number; y: number; z: number };
}
interface State {
  stage: LifeStage;
  /** By the trader's place in the rules' list. */
  cogs: Map<number, Cog>;
  /** By port: the top of the mast of the one lying there. */
  tops: Map<string, { x: number; y: number; z: number }>;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}
const states = new WeakMap<LifeStage, State>();

/** The top of the mast of the trader lying at this port, where she is drawn, or null. */
export const portTraderTop = (stage: LifeStage, port: string): { x: number; y: number; z: number } | null => states.get(stage)?.tops.get(port) ?? null;

function release(c: Cog): void {
  c.ship.release();
  for (const h of c.deck) h.release();
  c.crew.release();
}

export default defineSystem<State>({
  id: 'lights.towns.rounds',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, cogs: new Map(), tops: new Map(), m: mat(), m2: mat(), m3: mat() };
    states.set(ctx.stage, st);
    return st;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage), api = e ? contentOf(e, rounds) : null, f = lifeFocus();
    st.tops.clear();
    const list = api?.rovers ?? [];
    for (const [i, c] of st.cogs)
      if (!list[i]) {
        release(c);
        st.cogs.delete(i);
      }
    list.forEach((r, i) => {
      const off = f ? Math.hypot(f.x - r.x, f.z - r.z) : 0;
      let c = st.cogs.get(i);
      if (off > (c ? GONE : NEAR)) {
        if (c) release(c);
        st.cogs.delete(i);
        return;
      }
      if (!c) {
        const ship = new ShipBody(st.stage, 'cog', 3, HIDDEN, 0, { style: EMPIRE_STYLE.merchant });
        const crew = new Walker(st.stage, 0x7a0de, 21 + i);
        c = { ship, deck: Array.from({ length: CRATES }, () => st.stage.spawnMesh(crateMesh(), HIDDEN)), crew, swell: { heave: 0, roll: 0, pitch: 0 }, wake: 0, top: { x: 0, y: 0, z: 0 } };
        st.cogs.set(i, c);
      }
      const { ship } = c, yaw = ((r.heading - 180) * Math.PI) / 180, sin = Math.sin(yaw), cos = Math.cos(yaw), way = Math.min(1, r.pace / 2);
      const w = signals.wind(r.x, r.z), t = signals.time.seconds;
      ship.setAll(r.at === null ? 1 : 0);
      ship.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, SHIPS.sailTime);
      swellAt(t, 0.37 + i * 0.29, (ship.rig.bow - ship.rig.stern) * 0.35, w.strength * (1 + way), c.swell);
      const heel = -0.05 * Math.min(1, w.strength) * ship.canvas * (w.dirX * cos - w.dirZ * sin);
      // (Sunk, she settles by the head and lists, as any ship.)
      const gone = r.under ?? 0;
      fly(r.x, SEA_Y + c.swell.heave * 0.6 - 3.6 * gone * gone, r.z, yaw, c.swell.pitch * 0.5 - way * 0.02 + 0.45 * gone, c.swell.roll * 0.5 + heel + 0.6 * gone, SCALE, st.m);
      ship.pose(st.m, Math.atan2(w.dirX, w.dirZ), SCALE);
      billowSails(ship, st.m, 1, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, t, 5 + i);
      const hull = ship.rig.hull;
      c.deck.forEach((h, k) => {
        const tt = 0.38 + (k % 3) * 0.1, y = hull.deck(tt) + Math.floor(k / 3) * 0.26, x = ((k % 2) - 0.5) * 0.36;
        h.setMatrix(mulInto(st.m3, st.m, place(x, y, hull.z(tt, y), 0.1 * k, 1, 1, 1, st.m2)));
      });
      // One of her people on deck, as she goes.
      const p = ship.rig.crew[0] ?? [0.2, hull.deck(0.6), hull.z(0.6, 0.3)], m = st.m;
      c.crew.at({ x: m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y: m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, z: m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! }, yaw);
      c.crew.update(dt);
      // Over her mast without the swell, for her card.
      fly(r.x, SEA_Y, r.z, yaw, 0, 0, SCALE, st.m3);
      const top = mulInto(st.m2, st.m3, place(0, ship.rig.masts[0] ? ship.rig.masts[0].head + 0.4 : 3, 0, 0, 1, 1, 1, st.m));
      [c.top.x, c.top.y, c.top.z] = [top[12]!, top[13]!, top[14]!];
      if (r.at !== null && !gone) st.tops.set(r.at, c.top);
      if (!rough() && r.pace > 0.3 && (c.wake += r.pace * dt) >= 1.2) {
        c.wake = 0;
        shipWake(st.stage, r.x, r.z, yaw, TRADER_HULL, way);
      }
    });
  },
  dispose(st) {
    for (const c of st.cogs.values()) release(c);
    st.cogs.clear();
    states.delete(st.stage);
  },
});
