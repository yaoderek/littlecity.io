// `?empire=new&ready=blast-wall` (Look 07): one click from the missile's blast on the side of a tower.
import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { slotOf } from '@/world/big/chart';
import { flownOn } from '../pilot';
import { offMonument } from './missile-great.scene';
import { helmLookingOut } from './missile.scene';

interface Frame { testInput(i: { moveX?: number; moveY?: number; click?: boolean }): void }
const held = (v: number): number => Math.max(-1, Math.min(1, v));

/** Flies every missile of this page at the point `to`; `short`: sets it off this many columns before it. */
export function fliesItself(lc: SceneHandle, to: { x: number; y: number; z: number }, short = 0): void {
  const frame = (lc as unknown as { jobs?: { frame?: Frame } }).jobs?.frame;
  const step = (): void => {
    const o = lc.view ? flownOn(lc.view.stage) : null;
    if (frame && o?.phase === 'flight') {
      const f = o.f, dx = to.x - f.x, dz = to.z - f.z, d = Math.hypot(dx, dz), deg = 180 / Math.PI;
      const off = (((Math.atan2(-dx, -dz) * deg - f.heading) % 360) + 540) % 360 - 180, up = Math.atan2(to.y - f.y, Math.max(4, d)) * deg - f.pitch;
      frame.testInput({ moveX: held(-off / 14), moveY: held(up / 10), ...(short > 0 && d < short && o.t > 0.4 ? { click: true } : {}) });
    }
    requestAnimationFrame(step);
  };
  step();
}

export default defineScene({
  id: 'blast-wall',
  name: 'The blast, on the side of a tower',
  sees: 'Click once: the missile flies itself into the side of the Great Lighthouse. A white star, a ball of fire to every side and back along the wall, burning stones trailing smoke, smoke pouring down and out over the water, then the stem and the cloud.',
  from: 'voyage',
  make(kit) {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    return offMonument(kit, 'great-lighthouse', 128);
  },
  up(lc) {
    helmLookingOut(lc, 34);
    const s = slotOf('great-lighthouse');
    if (s) fliesItself(lc, { x: s.x, y: 30, z: s.z });
  },
});
