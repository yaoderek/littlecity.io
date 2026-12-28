// `?empire=new&ready=warships` (Look 10): the enemy's new ships shown to her, for looking at. Her frigate at the helm on open
// water by day, her bow to them; they are only drawings (no rules move them, nothing fires): the dart by threes, a gunboat of
// each side, the Red Sails' ship of the line, the Iron Fleet's cruiser and battleship. `__warships(name)` in the console
// shows one group of them near: 'all', 'fast', 'red', 'cruiser', 'battleship'; `__warships(name, 0.7)` so far hurt, what goes
// at that already gone; `__warships(name, 0.9, 3)` beaten after three seconds, to watch it end.

import { defineScene } from '@/app/ready/scene';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { LifeStage, Signals } from '@/life/api';
import { WARSHIPS, type WarshipKind, type WarshipSide } from '@/parts/actors/ships/warships/plan';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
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
  gunboat: [['gunboat', 'iron', 9, 1.5, -110, 2.5, -0.7]],
  dart: [['dart', 'red', 7, 1, -100, 3.5]],
  far: [['battleship', 'iron', 75, 9, -100, 1.4, -1.1], ['cruiser', 'iron', 70, -10, -100, 1.4, -1.1], ['firstrate', 'red', 70, 26, -100, 1.4], ['gunboat', 'red', 66, 0, -100, 1.4]],
  bows: [['battleship', 'iron', 24, 5, 195, 1.5, 0.1]],
};

/** What is shot off each by the time it is so far hurt (a playtest's guess at the rules' own order). */
const LOST: Record<WarshipKind, readonly (readonly [hurt: number, part: string])[]> = {
  dart: [], gunboat: [[0.6, 'gun']], cruiser: [[0.4, 'funnel-2'], [0.65, 'turret-a']], battleship: [[0.35, 'funnel-1'], [0.6, 'turret-b'], [0.85, 'turret-p1']], firstrate: [[0.4, 'mast-1'], [0.7, 'mast-3']],
};

type Page = { __lc?: { signals: Signals; view: { stage: LifeStage } }; __warships?: (group: string, hurt?: number, dies?: number) => void };

function show(her: { x: number; z: number; heading: number }): void {
  const page = globalThis as Page, lc = page.__lc!;
  let ships: { d: WarshipDrawing; p: WarshipLook }[] = [], last = performance.now(), age = 0, end = Infinity;
  page.__warships = (group, hurt = 0, dies = Infinity) => {
    for (const s of ships) s.d.release();
    age = 0;
    end = dies;
    const [fx, fz] = directionOf(her.heading);
    ships = (GROUPS[group] ?? GROUPS.all!).map(([kind, side, ahead, right, course, way, guns], i) => {
      const [hx, hz] = directionOf(her.heading), rx = -hz, rz = hx, a = (course * Math.PI) / 180;
      const dx = fx * Math.cos(a) + rx * Math.sin(a), dz = fz * Math.cos(a) + rz * Math.sin(a), yaw = Math.atan2(dx, dz);
      // (Each begins some seconds short of its place and sails through it, its wake made.)
      const x = her.x + fx * ahead + rx * right - dx * way * 2.4, z = her.z + fz * ahead + rz * right - dz * way * 2.4;
      const p: WarshipLook = {
        id: `${group}-${i}`, i, kind, side, x, z, heading: headingOf(dx, dz), way, hurt, gone: [], sunk: false, far: ahead,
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
      const [dx, dz] = directionOf(p.heading), run = age < 14 && !p.sunk ? p.way * dt : 0;
      // (What it has lost goes a little after it comes, one thing after another, to be seen going.)
      p.gone = LOST[p.kind].filter(([at], i) => p.hurt >= at && age > 0.8 + 0.7 * i).map(([, part]) => part);
      p.sunk = age > end;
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
    const r = helmScene(kit, 'warships', ['frigate'], { x: 508, z: 566 }, { x: 486, z: 610 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    from = r.her;
    return r.look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    show(from);
  },
});
