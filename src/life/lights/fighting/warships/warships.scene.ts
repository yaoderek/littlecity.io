// `?empire=new&ready=warships` (Look 10): the enemy's new ships shown to her, for looking at. Her frigate at the helm on open
// water by day, her bow to them; they are only drawings (no rules move them, nothing fires): the dart by threes, a gunboat of
// each side, the Red Sails' ship of the line, the Iron Fleet's cruiser and battleship. `__warships(name)` in the console
// shows one group of them near: 'all', 'fast', 'red', 'cruiser', 'battleship'.

import { defineScene } from '@/app/ready/scene';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { LifeStage, Signals } from '@/life/api';
import { WARSHIPS, type WarshipKind, type WarshipSide } from '@/parts/actors/ships/warships/plan';
import { atSea } from '../harpooners/harpooner.scene';
import { WarshipDrawing, type WarshipLook } from './warship.draw';

/** Each: how far ahead of her and to her right, its course from hers (degrees to the right), its way, its guns' turn from ahead of it. */
type Berth = readonly [kind: WarshipKind, side: WarshipSide, ahead: number, right: number, course: number, way: number, guns?: number];
const GROUPS: Record<string, readonly Berth[]> = {
  all: [
    ['battleship', 'iron', 34, 9, -100, 1.4, -1.1], ['cruiser', 'iron', 24, -15, -115, 1.6, -1], ['firstrate', 'red', 20, 18, -110, 1.5],
    ['gunboat', 'iron', 13, 7, -110, 3, -1], ['gunboat', 'red', 11, -7, -70, 3, -1], ['dart', 'red', 8.5, 4, -95, 3.5], ['dart', 'red', 9.8, 6, -95, 3.5], ['dart', 'red', 7.6, 6.6, -95, 3.5],
  ],
  fast: [
    ['gunboat', 'iron', 10.5, 5.5, -105, 4.2, -0.7], ['gunboat', 'red', 11.5, -3.5, -75, 4.2, -0.8],
    ['dart', 'red', 6.4, 5.4, -100, 5], ['dart', 'red', 7.4, 3, -100, 5], ['dart', 'red', 7.9, 6.6, -100, 5],
  ],
  red: [['firstrate', 'red', 14, 3, -110, 1.6]],
  cruiser: [['cruiser', 'iron', 14, 2, -115, 2, -1]],
  battleship: [['battleship', 'iron', 19, 2, -112, 1.5, -1.1]],
  bows: [['battleship', 'iron', 24, 5, 195, 1.5, 0.1]],
};

type Page = { __lc?: { signals: Signals; view: { stage: LifeStage } }; __warships?: (group: string) => void };

function show(her: { x: number; z: number; heading: number }): void {
  const page = globalThis as Page, lc = page.__lc!;
  let ships: { d: WarshipDrawing; p: WarshipLook }[] = [], last = performance.now(), age = 0;
  page.__warships = (group) => {
    for (const s of ships) s.d.release();
    age = 0;
    const [fx, fz] = directionOf(her.heading);
    ships = (GROUPS[group] ?? GROUPS.all!).map(([kind, side, ahead, right, course, way, guns], i) => {
      const [hx, hz] = directionOf(her.heading), rx = -hz, rz = hx, a = (course * Math.PI) / 180;
      const dx = fx * Math.cos(a) + rx * Math.sin(a), dz = fz * Math.cos(a) + rz * Math.sin(a), yaw = Math.atan2(dx, dz);
      // (Each begins some seconds short of its place and sails through it, its wake made.)
      const x = her.x + fx * ahead + rx * right - dx * way * 2.4, z = her.z + fz * ahead + rz * right - dz * way * 2.4;
      const p: WarshipLook = {
        id: `${group}-${i}`, i, kind, side, x, z, heading: headingOf(dx, dz), way, hurt: 0, gone: [], sunk: false, far: ahead,
        guns: WARSHIPS[kind].guns.map((g) => {
          const off = guns ?? 0, rel = g.faces === 0 ? off : g.faces > 3 ? off : Math.sign(g.faces) === Math.sign(off) ? off : g.faces;
          return { yaw: g.arc ? yaw + rel : null, raise: 0.12 };
        }),
      };
      return { d: new WarshipDrawing(lc.view.stage, p), p };
    });
  };
  page.__warships('all');
  const step = (): void => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    age += dt;
    for (const { d, p } of ships) {
      const [dx, dz] = directionOf(p.heading), run = age < 14 ? p.way * dt : 0;
      p.x += dx * run;
      p.z += dz * run;
      d.draw(p, dt, lc.signals);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let from = { x: 0, z: 0, heading: 0 };

export default defineScene({
  id: 'warships',
  name: 'The enemy’s new ships',
  sees: 'At the helm of her frigate on open water, the enemy’s new ships sail across her bow: three darts and two gunboats throwing up spray, the Red Sails’ ship of the line, the Iron Fleet’s cruiser and battleship. Drawings only: nothing fires.',
  from: 'voyage',
  make(kit) {
    const look = atSea(kit, null, ['frigate'], { hull: 0, guns: 0, sails: 0 });
    const v = Object.values((kit.state.voyage as { ships?: Record<string, typeof from> }).ships ?? {})[0];
    if (v) from = { ...v };
    return look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    show(from);
  },
});
