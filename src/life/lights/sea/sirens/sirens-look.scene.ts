// `?empire=new&ready=sirens-look` (Sea 55): the three Sirens on their rocks, for looking at. Her frigate at the helm off the ring; they
// are only drawings (no rules move them). `&at=dusk`, `&at=night`. `__sirens(face, spread, arms)` in the console sets all three.

import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { helmScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';
import { VOICES } from './place';
import { FogDrawing, ledgeAt, RocksDrawing, SirenFigure } from './sirens.draw';
import type { Face } from './sirens.meshes';

type Page = { __sirens?: (face?: Face, spread?: number, arms?: number, fog?: number) => void; __sirensAt?: { x: number; z: number; her: { x: number; z: number }; ledges: number[][] } };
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
    let face: Face = 'sing', spread = 0.75, arms = 0.8, thick = 1;
    (globalThis as Page).__sirens = (f = 'sing', s = 0.75, a = 0.8, g = 1) => void ([face, spread, arms, thick] = [f, s, a, g]);
    (globalThis as Page).__sirensAt = { x, z, her, ledges: VOICES.map((_, i) => ledgeAt(i, x, z)) };
    const from = performance.now();
    const step = (): void => {
      const t = (performance.now() - from) / 1000;
      rocks.draw(x, z, 0, [0, 0, 0]);
      fog.draw(x, z, t, thick);
      figures.forEach((g, i) => {
        const at = ledgeAt(i, x, z), wave = Math.sin(t * 0.9 + i * 2.1);
        g.draw(at, { face, yaw: Math.atan2(her.x - at[0], her.z - at[2]), spread: spread + 0.05 * wave, beat: 0.05 * wave, back: face === 'shriek' ? 0.25 : 0.08, turn: 0.12 * wave, arms, sway: wave, breath: 0.5 + 0.5 * wave, size: 1 });
      });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
});
