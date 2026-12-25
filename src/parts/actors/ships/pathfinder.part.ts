// (Sea 22) The pathfinder: Little Empire's explorer, built in a four-piece yard. Owner: Sea. Never drawn in Free build.
//
//   the hull     long, narrow and low, light planking with one proud wale; a short raised deck at either end
//   the mast     one tall mast with a top high up, a course and a topsail (instances: sail.part.ts)
//   the lantern  on a post over the stem, a big warm lamp out ahead of her: what she is for
//
// Frame: afloat, +Z the bow.

import { definePart } from '@/gen/api';
import { RAMPS } from '@/style/palette';
import { finishShip } from './empire/finish';
import { livery } from './empire/livery';
import { empireStyleOf } from './empire/style';
import { drawShipHull, shipShape, wale } from './hull';
import { itemLivery, wearItem } from './items';
import { drawMast, lantern, line, prism, shrouds } from './kit';
import { shipPaint, type ShipPaint } from './paint';
import { onMast, rigOf, type ShipRig } from './rig';

/** (Look 02) A pathfinder's paint changes: its boot stripe and its wale. */
export const PATHFINDER_BANDS = { boot: 0.05, wale: [0.22, 0.27] } as const;

/** `empire`: (Look 02) drawn in the Empire's livery: her paint on her planking, the band under her rail in its trim. */
export function drawPathfinder(b: Parameters<typeof drawShipHull>[0], rig: ShipRig, paint: ShipPaint, empire = false): void {
  // Light, pale wood; her colour in the band under the rail.
  const light: ShipPaint = empire ? paint : { ...paint, hull: RAMPS.wood[1]!, wale: RAMPS.wood[5]!, rail: RAMPS.wood[5]!, bulkhead: RAMPS.wood[2]! };
  const hull = drawShipHull(b, rig.spec, light, { ...PATHFINDER_BANDS, waleOut: 0.025 });
  wale(b, hull, 0.38, 0.42, 0.02, 0.03, 0.95, empire ? paint.trim : paint.upper, 'band');

  // The rudder on the sternpost; the stem rising to the lantern's post.
  b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.2) - 0.2, -0.2], [zs(-0.2), -0.2], [zs(0.7), 0.7], [zs(0.7) - 0.05, 0.7], [zs(0.1) - 0.2, 0.1]], () => 0.03);
  });
  const stemTop = rig.lanterns[0]![1] - 0.12;
  b.with({ color: RAMPS.wood[7]!, ink: 'stem' }, () => {
    const zs = (y: number): number => hull.z(1, y);
    prism(b, [[zs(0) - 0.05, 0], [zs(0) + 0.05, 0], [zs(stemTop) + 0.05, stemTop], [zs(stemTop) - 0.04, stemTop]], () => 0.03);
  });

  // The mast, its top, shrouds and stays.
  const m = rig.masts[0]!;
  drawMast(b, m, paint.spar, RAMPS.wood[3]!, 'mast');
  b.with({ color: paint.rope, ink: 'rigging' }, () => {
    shrouds(b, onMast(m, m.top! - 0.05), (dz) => {
      const t = hull.t(m.z + dz - 0.2);
      const y = hull.rail(t);
      return [hull.outer(t, y) + 0.03, y, hull.z(t, y)];
    }, 3, 0.3);
    line(b, onMast(m, m.top! + 0.06), [0, stemTop, hull.z(1, stemTop)]);
    line(b, onMast(m, m.head - 0.08), [0, rig.spec.rail(0) + 0.2, hull.z(0.04, 0.8)]);
  });

  // A hatch and a coil of rope in the waist: little aboard, she carries no cargo.
  b.with({ color: RAMPS.wood[7]!, ink: 'hatch' }, () => b.boxAt([0, 0.36, hull.z(0.38, 0.36)], [0.36, 0.05, 0.3], { skip: ['bottom'] }));

  // The lanterns: the big one at the bow, a small one astern.
  rig.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, i === 0 ? 0.13 : 0.07, `lantern${i}`));
}

export default definePart({
  actor: 'pathfinder',
  build(item, ctx) {
    const look = Math.abs(Math.round(item.params?.look ?? 0));
    const b = ctx.mesh();
    const style = empireStyleOf(item.params, look);
    if (style) {
      // (Look 02) The Empire's ship style in its side's livery (./empire).
      const rig = rigOf('pathfinder', look), liv = itemLivery(livery(style), item.params);
      drawPathfinder(b, rig, liv, true);
      finishShip(b, shipShape(rig.spec), liv, PATHFINDER_BANDS, { anchor: [0.88, 0.28], stern: [0.5, 2, 0.08] });
      return { mesh: wearItem(b.build(), item.params, rig), animated: true };
    }
    drawPathfinder(b, rigOf('pathfinder', look), shipPaint(look, 'cog'));
    return { mesh: b.build(), animated: true };
  },
});
