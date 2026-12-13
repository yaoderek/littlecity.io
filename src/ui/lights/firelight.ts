// Firelight on the page (Home 05: the first night is warm). Owner: Home (src/ui/lights).
//
// The landing's fire and the promised boat's lantern are lights in the picture itself (Home 05b:
// src/render/warmlight.ts, read by the composite pass). The homes' doors and windows are many and small, and
// their light is still laid over the finished picture here, directly above the canvas and under every piece
// of the interface: for each pool the town reports (src/life/lights/doorlight.system.ts) two soft ovals in
// the shape the pool has on the ground,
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
import { paleOn } from '@/life/lights/shore/firepool.system';
import { lanternOn } from '@/life/lights/shore/lantern.system';

export interface Firelight {
  frame(map: boolean): void;
  dispose(): void;
}

/** Door pools drawn at once, at most (the nearest the middle of the screen win). */
const DOORS = 14;

// The two ovals' colours from the door (0%) to the pool's edge (100%), made to the fire's own light in the
// picture (Home 05d: one look for firelight; src/render/warmlight.ts and the composite pass): the same
// falloff, 1 - smoothstep to the power 1.2, level at the edge so there is none to see, and the same turn of
// colour, amber by the door and rose where the light gives out into the plum. A channel the light lifts is
// dodged (dodging by s lifts by 1 / (1 - s)); one it takes down (the night's blue, by the door) is multiplied.
/** How much the page is lifted at the door, and where the light gives out: about what the fire does to the same ground. */
export const DOOR_AMBER = [2.9, 1.8, 0.72] as const;
export const DOOR_ROSE = [2.5, 1.32, 1.0] as const;
/** The fire's falloff (warmlight.ts `warmAt`): 1 at the flame, 0 and level at the reach. */
export function doorFall(r: number): number {
  const x = Math.min(1, Math.max(0, r));
  return Math.pow(1 - x * x * (3 - 2 * x), 1.2);
}
/** The lift of one channel `r` of the way out (1: none). */
export function doorLift(r: number, c: 0 | 1 | 2): number {
  const f = doorFall(r);
  const t = Math.min(1, Math.max(0, (f - 0.05) / 0.55));
  const k = t * t * (3 - 2 * t);
  return 1 + f * (DOOR_ROSE[c] + (DOOR_AMBER[c] - DOOR_ROSE[c]) * k - 1);
}
/** The two gradients, feathered: fourteen stops of the same curve. */
export function doorOvals(): { warm: string; light: string } {
  const warm: string[] = [], light: string[] = [];
  const STOPS = 14;
  for (let i = 0; i <= STOPS; i++) {
    const r = i / STOPS;
    const l = [doorLift(r, 0), doorLift(r, 1), doorLift(r, 2)];
    const at = `${Math.round(r * 1000) / 10}%`;
    warm.push(`rgb(${l.map((v) => Math.round(255 * Math.min(1, v))).join(', ')}) ${at}`);
    light.push(`rgb(${l.map((v) => Math.round(255 * (1 - 1 / Math.max(1, v)))).join(', ')}) ${at}`);
  }
  return { warm: `radial-gradient(closest-side, ${warm.join(', ')})`, light: `radial-gradient(closest-side, ${light.join(', ')})` };
}
const { warm: WARM, light: LIGHT } = doorOvals();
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
