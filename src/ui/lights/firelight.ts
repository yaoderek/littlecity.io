// Firelight on the page (Home 05: the first night is warm). Owner: Home (src/ui/lights).
//
// The renderer grades the whole page by the hour and has no light that falls on one place: a wash drawn in
// the town is graded with the night and comes out plum, never amber. So the light a flame throws is laid over
// the finished picture here, directly above the canvas and under every piece of the interface: for each pool
// the town reports (the landing's fire, src/life/lights/shore/firepool.system.ts; the homes' doors and
// windows, src/life/lights/doorlight.system.ts) two soft ovals in the shape the pool has on the ground,
//
//   warm    multiplied over the page: takes the night's blue out of what stands in the pool
//   light   dodged over that: lifts it by the firelight's own colour, strongest at the flame
//
// so ground, faces and walls keep their own lines and colours and are lit amber, fading to the night with no
// edge. Steady: nothing here moves but with the camera and the fire's own size.
//
// The ovals are siblings of the canvas (a blend only reaches what shares its stacking context), never take a
// click, and are hidden on the map and by day.

import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { doorPoolsOn } from '@/life/lights/doorlight.system';
import { firePoolOn, paleOn } from '@/life/lights/shore/firepool.system';
import { lanternOn } from '@/life/lights/shore/lantern.system';

export interface Firelight {
  frame(map: boolean): void;
  dispose(): void;
}

/** Door pools drawn at once, at most (the nearest the middle of the screen win). */
const DOORS = 14;

// The two ovals' colours from the flame (0%) to the pool's edge (100%). Dodging by s lifts a channel by
// 1 / (1 - s), so with the warm oval under it the page is lifted about (4, 2.2, 0.7) at the flame,
// (2.6, 1.6, 0.75) half way out and not at all at the edge: the night's blue goes and amber comes.
const WARM = 'radial-gradient(closest-side, rgb(255, 214, 140) 0%, rgb(255, 220, 160) 44%, rgb(255, 236, 205) 76%, rgb(255, 255, 255) 100%)';
const LIGHT = 'radial-gradient(closest-side, rgb(191, 157, 43) 0%, rgb(182, 144, 34) 22%, rgb(170, 128, 23) 44%, rgb(139, 96, 10) 66%, rgb(85, 51, 5) 86%, rgb(0, 0, 0) 100%)';
/** The ovals are drawn this much past the pool's reach: their last fifth is all but nothing. */
const PAST = 1.5;

interface Oval {
  warm: HTMLElement;
  light: HTMLElement;
  on: boolean;
}

export function createFirelight(stage: LifeStage, canvas: HTMLCanvasElement, worldToScreen: (p: Vec3) => readonly [number, number]): Firelight {
  const doc = canvas.ownerDocument;
  const layer = doc.createElement('div');
  layer.setAttribute('data-ui', 'firelight');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;';
  canvas.insertAdjacentElement('afterend', layer);
  // The lantern far out on the water: one small steady light (never as bright as the fire) and its glow.
  const lantern = doc.createElement('div');
  lantern.setAttribute('data-ui', 'lantern');
  lantern.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:radial-gradient(closest-side, rgb(255, 240, 200) 0%, rgb(255, 205, 120) 14%, rgba(255, 170, 70, 0.5) 26%, rgba(255, 150, 60, 0.16) 55%, rgba(255, 150, 60, 0) 100%);will-change:transform,opacity;display:none;';
  layer.append(lantern);
  let lanternShown = false;
  const ovals: Oval[] = [];
  const oval = (i: number): Oval => {
    let o = ovals[i];
    if (o) return o;
    const mk = (bg: string, blend: string): HTMLElement => {
      const d = doc.createElement('div');
      d.style.cssText = `position:absolute;left:0;top:0;width:200px;height:200px;margin:-100px 0 0 -100px;border-radius:50%;background:${bg};mix-blend-mode:${blend};will-change:transform,opacity;display:none;`;
      layer.append(d);
      return d;
    };
    o = { warm: mk(WARM, 'multiply'), light: mk(LIGHT, 'color-dodge'), on: false };
    ovals[i] = o;
    return o;
  };
  const hide = (from: number): void => {
    for (let i = from; i < ovals.length; i++) {
      const o = ovals[i]!;
      if (!o.on) continue;
      o.on = false;
      o.warm.style.display = o.light.style.display = 'none';
    }
  };
  /** One pool: at (x, y, z), `reach` columns out along the ground, `rise` columns of wall lit above it. */
  const put = (i: number, x: number, y: number, z: number, reach: number, rise: number, strength: number): void => {
    const c = worldToScreen([x, y, z]);
    // A circle on the ground is an oval on the page, wider than tall: measured, so it holds at any view.
    let rx = 0, ry = 0;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const p = worldToScreen([x + Math.sin(a) * reach * PAST, y, z + Math.cos(a) * reach * PAST]);
      rx = Math.max(rx, Math.abs(p[0] - c[0]));
      ry = Math.max(ry, Math.abs(p[1] - c[1]));
    }
    const up = Math.abs(worldToScreen([x, y + rise, z])[1] - c[1]);
    const o = oval(i);
    if (rx < 6) {
      if (o.on) {
        o.on = false;
        o.warm.style.display = o.light.style.display = 'none';
      }
      return;
    }
    const tf = `translate(${c[0].toFixed(1)}px, ${(c[1] - up * 0.5).toFixed(1)}px) scale(${(rx / 100).toFixed(3)}, ${((ry + up * 0.5) / 100).toFixed(3)})`;
    const op = Math.min(1, strength).toFixed(3);
    for (const d of [o.warm, o.light]) {
      d.style.transform = tf;
      d.style.opacity = op;
    }
    if (!o.on) {
      o.on = true;
      o.warm.style.display = o.light.style.display = 'block';
    }
  };
  return {
    frame(map) {
      let n = 0;
      if (!map) {
        const fire = firePoolOn(stage);
        if (fire) put(n++, fire.x, fire.y, fire.z, fire.reach, 1.6, fire.strength);
        const doors = doorPoolsOn(stage);
        // (The doors' light pales with the fire's as the dawn comes: gone before the ground is in colour.)
        const pale = paleOn(stage);
        for (let i = 0; i < doors.length && n < DOORS + 1; i++) {
          const d = doors[i]!;
          if (d.strength * pale > 0.01) put(n++, d.x, d.y, d.z, d.reach, 0.5, d.strength * pale);
        }
      }
      const l = map ? null : lanternOn(stage);
      if (l) {
        const c = worldToScreen([l.x, l.y, l.z]);
        // Her lantern's light on the water under her bow.
        put(n++, l.x, 0, l.z, 1.5, 0.2, l.strength * 0.8);
        lantern.style.transform = `translate(${c[0].toFixed(1)}px, ${c[1].toFixed(1)}px)`;
        lantern.style.opacity = l.strength.toFixed(3);
      }
      if (!!l !== lanternShown) {
        lanternShown = !!l;
        lantern.style.display = l ? 'block' : 'none';
      }
      hide(n);
    },
    dispose() {
      layer.remove();
    },
  };
}
