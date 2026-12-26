// (Look 07) A missile that flies itself once she has fired it, for a scene that shows its blast: one click, and it is there.
import type { SceneHandle } from '@/app/ready/scene';
import { flownOn } from '../pilot';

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
