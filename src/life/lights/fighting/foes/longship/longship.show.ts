// The raiders' armed longship as it is seen (Fighting, order 06b), drawn from its rules (./longship.rules.ts) and
// nothing else: the raiders' own hull (src/life/raid/vessel.ts, the battle's size), a striped square sail, its oars
// pulling while it has way on, a swivel gun on a post at its bow with the chief standing behind it, two raiders
// at the oars. Told from a cog (a pale sail, a tubby hull) by its long low hull, its shields and its oars.
//
// Its hits show on it: at the first its sail is torn; at the second it lies lower and lists; at the third it is
// broken and goes down by the stern (four seconds), its crew over the side, and is drawn no more.
// Its name is said once, as one of the player's ships (or her helm's gun) first comes within reach of it.
// Caps: twelve longships drawn; each one hull, three raiders, one gun.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { asleepAt } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import gun from '@/life/lights/sea/acts/gun.rules';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { mulInto, place } from '@/life/motion/pose';
import { Figure, rowing } from '@/life/raid/figure';
import { Vessel } from '@/life/raid/vessel';
import { canvasShape, newCanvas, trimCanvas, type Canvas } from '@/life/lights/sea/canvas';

/** (Look 02) Its sail's shape, read afresh each frame. */
const SHAPE = { belly: 1, swing: 0 };
import { swivelGunMesh } from '@/parts/lights/battle';
import { BARBARIANS } from '@/parts/people/barbarian';
import fleet, { FLEET_GUN } from '../../fleet/fleet.rules';
import lines from './longship.lines';
import longship, { LESSON_BAND, LONGSHIP, longshipId } from './longship.rules';
import { canWait } from '@/life/lights/late';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/**
 * The size it is drawn at. (Fighting 06c: was the battle's LONG_SIZE, 0.72, its stem and stern posts then half a
 * column past its rules' LONGSHIP_LONG at each end; at this its whole drawing lies inside it, ../../fleet/hulls.test.ts.)
 */
export const LONGSHIP_SIZE = 0.615;
const SIZE = LONGSHIP_SIZE;
/** Seconds it takes to go down, sunk. */
const SINKING = 4;
const MOST = 12;

interface Drawn {
  v: Vessel;
  crew: Figure[];
  gun: InstanceHandle;
  was: { x: number; z: number } | null;
  way: number;
  stroke: number;
  /** Seconds since it was sunk (null: afloat). */
  sunk: number | null;
  /** (Look 02) Its sail's fill, as every sail of the Empire's (../../../sea/canvas.ts). */
  canvas: Canvas;
}

interface State {
  stage: LifeStage;
  ships: Map<string, Drawn>;
  named: Set<string>;
  back: (() => void)[];
  time: number;
  m: number[];
  m2: number[];
}

function drawnOf(st: State, id: string, n: number): Drawn {
  const v = new Vessel(st.stage, 'ship', SIZE, n % 4, (n * 0.37) % 1);
  v.fx = st.stage;
  const crew = [0, 1, 2].map((i) => new Figure(st.stage, 140 + n * 7 + i, i === 0 ? 'chief' : BARBARIANS[(n + i) % 8]!, `longship-${id}-${i}`));
  return { v, crew, gun: st.stage.spawnMesh(swivelGunMesh(), HIDDEN), was: null, way: 0, stroke: 0, sunk: null, canvas: newCanvas(n + 11) };
}

function release(d: Drawn): void {
  d.v.release();
  for (const f of d.crew) f.release();
  d.gun.release();
}

export default defineSystem<State>({
  id: 'lights.fighting.longship',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, ships: new Map(), named: new Set(), back: [], time: 0, m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0) }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const rules = empire ? contentOf(empire, longship) : null;
    const bands = rules?.bands ?? null;
    st.time += dt;
    const live = new Set<string>();
    if (empire && bands) {
      const g = contentOf(empire, gun);
      const helm = seaOf(st.stage)?.voyage.helm ?? false;
      const mine = (contentOf(empire, fleet)?.ships() ?? []).filter((s) => s.out);
      for (const [band, b] of Object.entries(bands)) {
        b.ships.forEach((s, i) => {
          const id = longshipId(band, i);
          let d = st.ships.get(id);
          // Sunk before it was ever drawn (a save, a scene): nothing to see.
          if (s.sunk && !d) return;
          if (live.size >= MOST) return;
          if (d && d.sunk !== null && d.sunk >= SINKING) {
            live.add(id);
            d.v.draw(signals.time.seconds, 0);
            return;
          }
          live.add(id);
          // (Platform 27) Far from the view (src/life/focus.ts, past the view's edge) it sleeps: not posed, its oars
          // and crew as they were; woken where its rules have it by then. Its sinking runs to its end wherever it is.
          if (d && d.sunk === null && !s.sunk && asleepAt(s.x, s.z)) {
            d.was = null;
            return;
          }
          if (!d && canWait(s.x, s.z)) return;
          if (!d) st.ships.set(id, (d = drawnOf(st, id, st.ships.size + i)));
          const v = d.v;
          const moved = d.was && dt > 0 ? Math.hypot(s.x - d.was.x, s.z - d.was.z) / dt : 0;
          d.was = { x: s.x, z: s.z };
          d.way += (Math.min(1, moved / LONGSHIP.speed) - d.way) * Math.min(1, dt * 2.5);
          if (s.sunk) d.sunk = (d.sunk ?? 0) + dt;
          const down = d.sunk === null ? 0 : Math.min(1, d.sunk / SINKING);
          v.x = s.x;
          v.z = s.z;
          v.yaw = (s.heading * Math.PI) / 180 + Math.PI;
          // Its hits: the sail torn at the first; lower and listing at the second; broken and going down, sunk.
          // (Home 34: a band of more hits shows them by the same shares.)
          const worn = s.taken / rules!.hitsOf(band);
          v.hurt = s.sunk ? 3 : worn > 0.3 ? 1 : 0;
          v.list = i % 2 ? 1 : -1;
          v.sink = s.sunk ? 0.12 + 0.88 * down : worn > 0.6 ? 0.16 : 0;
          v.sail = s.sunk ? Math.max(0, v.sail - dt) : Math.min(1, v.sail + dt * 0.5);
          // (Look 02) Its sail fills with the wind on its quarter and its way, breathes, and luffs headed up or stopping.
          const w = signals.wind(s.x, s.z);
          trimCanvas(d.canvas, dt, w.dirX * Math.sin(v.yaw) + w.dirZ * Math.cos(v.yaw), w.strength, d.way);
          v.fill = Math.max(0.2, canvasShape(d.canvas, signals.time.seconds, SHAPE).belly) * 0.85;
          v.rowing = s.sunk ? Math.max(0, v.rowing - dt * 2) : Math.max(0.15, d.way);
          d.stroke = (d.stroke + dt * (0.35 + d.way * 0.6)) % 1;
          v.stroke = d.stroke;
          v.draw(signals.time.seconds, signals.wind(s.x, s.z).strength);
          // The gun on its post at the bow, laid ahead; the chief behind it, two at the oars; over the side as it sinks.
          const gone = d.sunk !== null && d.sunk > 0.8;
          d.gun.setMatrix(gone ? HIDDEN : mulInto(st.m2, v.m, place(0, 0.12 * SIZE, 2.15 * SIZE, 0, 1, 1, 1, st.m)));
          d.crew.forEach((f, k) => {
            if (gone) return f.setVisible(false);
            f.setVisible(true);
            const seat = v.seatAt(k === 0 ? 0 : k === 1 ? 3 : 6);
            if (k === 0) f.pose(seat.x, seat.y, seat.z, seat.heading, 'stand', st.time, { rigid: true, grow: false, gear: true });
            else f.pose(seat.x, seat.y, seat.z, seat.heading, 'sit', st.time, { seat: 0.12, rigid: true, grow: false, tweak: rowing(d.stroke), gear: false });
          });
          // Its name, once, as a ship of hers or her helm's gun first comes within reach of it.
          if (!s.sunk && !st.named.has(band) && band !== LESSON_BAND) {
            const near = mine.some((m) => Math.hypot(m.x - s.x, m.z - s.z) <= FLEET_GUN.reach + 4) || (helm && g !== null && g.state(id) !== 'far');
            if (near) {
              st.named.add(band);
              st.back.push(sayAtSea({ ui: 'longship-name', text: lines.line('longship.name'), x: s.x, y: SEA_Y + LONGSHIP_TOP, z: s.z, life: 4, name: true }, st.stage));
              if (st.back.length > 8) st.back.shift();
            }
          }
        });
      }
    }
    for (const [id, d] of st.ships) {
      if (live.has(id)) continue;
      release(d);
      st.ships.delete(id);
    }
  },
  dispose(st) {
    for (const d of st.ships.values()) release(d);
    st.ships.clear();
    for (const b of st.back) b();
  },
});

/** Over its masthead (its yard at 2.35 of the raiders' hull, at the size drawn). */
const LONGSHIP_TOP = 2.35 * SIZE + 0.6;
