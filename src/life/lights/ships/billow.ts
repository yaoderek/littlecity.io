// (Look 01) Every ship of hers fills, luffs and flutters her canvas as her first boat does (../sea/canvas.ts).
// Owner: Look. Called by ./fleet.system.ts after the ship's body is posed, in place of ./dress.ts `growSails`
// (it grows the canvas by the dress's scale too).
//
// The Free game's ship body (src/life/ships/body.ts) sets each cloth's fill from the wind on its yard and holds it;
// here, for her ships only, the cloth's belly is the canvas's: it swells as she gathers way with the wind on her
// quarter, breathes a little while full, and pumps and kicks its foot (luffs) when she is headed into the wind or
// losing way, as she furls. Square sails on their braced yards, lateens on theirs. Nothing of the Free game's ships
// changes: this is only ever called for hers.

import type { Mat4Like } from '@/core/mat4';
import type { ShipBody } from '@/life/ships/body';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { mulInto } from '@/life/motion/pose';
import { lateenFrame } from '@/parts/actors/ships/sail.part';
import { canvasShape, newCanvas, trimCanvas, type Canvas } from '../sea/canvas';

/** Under this much set the cloth is furled (the body's own FURLED). */
const FURLED = 0.035;

const canvases = new WeakMap<ShipBody, Canvas>();
const local: number[] = new Array<number>(16).fill(0);
const tmp: number[] = new Array<number>(16).fill(0);
const world: number[] = new Array<number>(16).fill(0);
const shape = { belly: 1, swing: 0 };

/**
 * Re-poses `body`'s sails on the hull matrix `hull`: grown by `g` (the dress's canvas), filled and luffing as the
 * wind (`along` her heading, +1 from astern; its `strength`) and her `way` (0 … 1) have them, `seconds` the clock.
 */
export function billowSails(body: ShipBody, hull: Mat4Like, g: number, along: number, strength: number, way: number, dt: number, seconds: number, seed: number): void {
  if (body.lower > 0) return;
  let c = canvases.get(body);
  if (!c) canvases.set(body, (c = newCanvas(seed)));
  trimCanvas(c, dt, along, strength, way);
  canvasShape(c, seconds, shape);
  // (The body's own fill, eased from its braced yards, still says how a sail sits: the canvas's breath and luff ride on it.)
  const belly = Math.max(0.06, shape.belly * (0.55 + 0.45 * body.fill));
  const rig = body.rig;
  body.sails.forEach((s, i) => {
    const def = rig.sails[i]!;
    if (s.shown === -2) return;
    const m = local;
    m.fill(0);
    if (def.kind === 'square') {
      const co = Math.cos(body.brace), sn = Math.sin(body.brace);
      // T(at) · Ry(brace) · S(g, 1, 1): the yard as long as the cloth is wide.
      m[0] = co * g; m[2] = -sn * g; m[5] = 1; m[8] = sn; m[10] = co; m[15] = 1;
      m[12] = def.at[0]; m[13] = def.at[1]; m[14] = def.at[2];
      if (g !== 1) s.yard.setMatrix(mulInto(world, hull, m));
      if (s.shown < 0 || s.set <= FURLED) return;
      const k = easeInOut(clamp01(s.set)) * g;
      // · [Y: k down, the foot's swing fore and aft; Z: the belly]
      const sw = shape.swing * k;
      m[4] = sn * sw; m[5] = k; m[6] = co * sw;
      m[8] = sn * belly; m[10] = co * belly;
      s.cloth[0]!.setMatrix(mulInto(world, hull, m));
    } else {
      if (s.shown < 0 || s.set <= FURLED) return;
      const L = lateenFrame(def);
      const sw = def.cut?.stay ? 0 : body.swing, co = Math.cos(sw), sn = Math.sin(sw);
      m[0] = co; m[2] = -sn; m[5] = 1; m[8] = sn; m[10] = co; m[15] = 1;
      m[12] = def.at[0]; m[13] = def.at[1]; m[14] = def.at[2];
      mulInto(tmp, m, L);
      const k = easeInOut(clamp01(s.set)) * g;
      // A lateen bellies across (its X): the canvas's belly there.
      const f = Math.max(0.12, belly);
      for (let r = 0; r < 3; r++) {
        tmp[r] = tmp[r]! * f;
        tmp[4 + r] = tmp[4 + r]! * k;
        tmp[8 + r] = tmp[8 + r]! * g;
      }
      s.cloth[s.shown]!.setMatrix(mulInto(world, hull, tmp));
    }
  });
}
