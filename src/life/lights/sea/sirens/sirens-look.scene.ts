// `?empire=new&ready=sirens-look` (Sea 55): the three Sirens on their rocks, for looking at. Her frigate at the helm off the ring; they
// are only drawings (no rules move them). `&at=dusk`, `&at=night`. `__sirens('rear')`, 'one', 'shriek', 'sing' in the console.

import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { helmScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';
import { VOICES } from './place';
import { rearing, shrieking, singing } from './poses';
import { FogDrawing, ledgeAt, RocksDrawing, SirenFigure } from './sirens.draw';

type Act = 'sing' | 'rear' | 'shriek' | 'one';
type Page = { __sirens?: (act?: Act, fog?: number) => void; __sirensAt?: { x: number; z: number; her: { x: number; z: number }; ledges: number[][] } };
let her = { x: 0, z: 0, heading: 0 };

export default defineScene({
  id: 'sirens-look',
  name: 'The Sirens on their rocks (a drawing)',
  sees: 'Her frigate lies off a ring of black rocks in fog, wrecks of other fleets hung up on it; on the three highest sit the three Sirens, singing. Drawings only.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'sirens-look', ['frigate'], { x: 508, z: 566 }, { x: 486, z: 610 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    her = r.her;
    return r.look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    const stage = (lc as unknown as { view: { stage: LifeStage } }).view.stage, [fx, fz] = directionOf(her.heading), x = her.x + fx * 25, z = her.z + fz * 25;
    const rocks = new RocksDrawing(stage), fog = new FogDrawing(stage), figures = VOICES.map((v) => new SirenFigure(stage, v));
    let act: Act = 'sing', since = 0, thick = 1;
    (globalThis as Page).__sirens = (a = 'sing', g = 1) => void ([act, since, thick] = [a, performance.now(), g]);
    (globalThis as Page).__sirensAt = { x, z, her, ledges: VOICES.map((_, i) => ledgeAt(i, x, z)) };
    const from = performance.now();
    const step = (): void => {
      const t = (performance.now() - from) / 1000;
      rocks.draw(x, z, 0, [0, 0, 0]);
      fog.draw(x, z, t, thick);
      figures.forEach((g, i) => {
        const at = ledgeAt(i, x, z), yaw = Math.atan2(her.x - at[0], her.z - at[2]), s = (performance.now() - since) / 1000;
        // ('one': the middle one rears while the others sing.)
        g.draw(at, act === 'shriek' ? shrieking(t, i, yaw, s) : act === 'rear' || (act === 'one' && i === 1) ? rearing(t, i, yaw, Math.min(1, s / 1.2)) : singing(t, i, yaw));
      });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
});
