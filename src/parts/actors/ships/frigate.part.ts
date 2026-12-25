// (Sea 22) The frigate: Little Empire's fighting ship, built in a four-piece yard. Owner: Sea. Never drawn in Free build.
//
//   the hull     low and broad, nearly flat in her sheer, dark wood all over with an ochre band along each gun deck
//   two decks    two rows of gun ports down each side, the lower row just over the water
//   the masts    three, shorter than a galleon's, courses and topsails on two, a lateen aft
//
// (Fighting 15) The Grey Court's navy is drawn here too, by its own looks (rig.ts GREY_LOOK): slate sides with a white
// band along each row of ports, the ports black in it (a man-of-war's chequer); its ship of the line has three rows.
// `lost` (a bitmask of masts, fore 1, main 2, mizzen 4) leaves a mast shot away as a splintered stump.
// (Fighting 16) The Red Sails' brig too (rig.ts RED_LOOK): two masts, dark wood with red upper works over a cream band
// and its one row of black ports; `lost` 2 its mainmast shot away.
// (World 13) The Iron Fleet's ironclad and turret ship too (rig.ts IRON_LOOK, drawn by ./ironclad.ts).
// (Fighting 27) The Harpooners' hunter too (rig.ts HARPOONER_LOOK, drawn by ./harpooner.ts).
//
// Frame: afloat, +Z the bow.

import { compose, rotationX, translation, type Vec3 } from '@/core/mat4';
import { definePart } from '@/gen/api';
import { PALETTE, RAMPS } from '@/style/palette';
import { finishShip, ports } from './empire/finish';
import { livery, type Livery } from './empire/livery';
import { EMPIRE_STYLE, empireStyleOf } from './empire/style';
import { drawShipHull, shipShape, sidePanel, wale } from './hull';
import { itemLivery, wearItem } from './items';
import { drawMast, line, lantern, prism, shrouds } from './kit';
import { shipPaint, type ShipPaint } from './paint';
import { drawHarpooner, HARPOONER_BANDS } from './harpooner';
import { drawIronclad, IRON_BANDS } from './ironclad';
import { GREY_LOOK, isGreyLook, isHarpoonerLook, isIronLook, isRedLook, onMast, rigOf, type ShipRig } from './rig';

/** Her gun ports' stations along her and the two decks' heights (hull frame). */
export const FRIGATE_PORTS = { t: [0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76], decks: [0.24, 0.5] } as const;

/** (Fighting 15) The Grey Court's rows of ports: the stations along her and each row's foot (hull frame). */
const GREY_PORTS = {
  frigate: { t: FRIGATE_PORTS.t, decks: [0.2, 0.46] },
  line: { t: [0.24, 0.31, 0.38, 0.45, 0.52, 0.59, 0.66, 0.73, 0.8], decks: [0.2, 0.46, 0.72] },
} as const;

/** (Fighting 16) The brig's one row of ports: the stations along her and the row's foot (hull frame). */
const RED_PORTS = { t: [0.3, 0.39, 0.48, 0.57, 0.66], deck: 0.2 } as const;

/** (Look 02) Her rows of ports, each row's foot (hull frame), by which of the frigate's looks she is. */
export function frigateRows(o: { grey?: 'frigate' | 'line'; red?: boolean }): { t: readonly number[]; decks: readonly number[] } {
  return o.grey ? GREY_PORTS[o.grey] : o.red ? { t: RED_PORTS.t, decks: [RED_PORTS.deck] } : FRIGATE_PORTS;
}

/** (Look 02) Her paint changes in the Empire's style: the boot stripe, and the wale under her lowest row of ports. */
export function frigateBands(o: { grey?: 'frigate' | 'line'; red?: boolean }): { boot: number; wale: readonly [number, number] } {
  const y = frigateRows(o).decks[0]!;
  return { boot: 0.07, wale: [y - 0.045, y] };
}

/** `empire`: (Look 02) drawn in the Empire's ship style in that livery (./empire): her ports on their bands, their lids triced up. */
export function drawFrigate(b: Parameters<typeof drawShipHull>[0], rig: ShipRig, paint: ShipPaint, o: { grey?: 'frigate' | 'line'; red?: boolean; lost?: number; empire?: Livery } = {}): void {
  const lost = (i: number): boolean => ((o.lost ?? 0) & (1 << i)) !== 0;
  let hull: ReturnType<typeof drawShipHull>;
  if (o.empire) {
    const liv = o.empire;
    const rows = frigateRows(o);
    hull = drawShipHull(b, rig.spec, liv, { ...frigateBands(o), waleOut: 0.03 });
    rows.decks.forEach((y, i) => {
      // Each row on its band (a strake of the side's band colour, or a thin wale over it), its ports with their lids.
      if (liv.band) wale(b, hull, y + 0.02, y + 0.15, 0.014, 0.05, 0.93, liv.band, `band${i}`);
      else if (i > 0) wale(b, hull, y - 0.03, y, 0.022, 0.04, 0.95, liv.wale, `wale${i}`);
      ports(b, hull, rows.t, y + 0.085, liv, `ports${i}`);
    });
  } else if (o.red) {
    // The Red Sails' brig: its paint as it is (red upper works), a cream band along its one row of ports, the ports black.
    const y = RED_PORTS.deck;
    hull = drawShipHull(b, rig.spec, paint, { boot: 0.06, wale: [y + 0.03, y + 0.13], waleOut: 0.022 });
    b.with({ color: PALETTE.ink, ink: 'ports' }, () => {
      for (const t of RED_PORTS.t) for (const side of [1, -1]) sidePanel(b, hull, t, y + 0.08, 0.11, 0.12, side, 0.03);
    });
  } else if (o.grey) {
    // The Grey Court's: slate all over, a white band along each row of ports and the ports black in it.
    const rows = GREY_PORTS[o.grey];
    const band = (y: number): [number, number] => [y + 0.035, y + 0.135];
    hull = drawShipHull(b, rig.spec, paint, { boot: 0.07, wale: band(rows.decks[0]!), waleOut: 0.022 });
    rows.decks.slice(1).forEach((y, i) => wale(b, hull, ...band(y), 0.022, 0.03, 0.95, paint.wale, `band${i + 1}`));
    b.with({ color: PALETTE.ink, ink: 'ports' }, () => {
      for (const y of rows.decks) for (const t of rows.t) for (const side of [1, -1]) sidePanel(b, hull, t, y + 0.085, 0.12, 0.13, side, 0.03);
    });
  } else {
    // Dark: the darkest wood all over, an ochre band along each row of ports.
    const dark: ShipPaint = { ...paint, hull: RAMPS.wood[7]!, upper: RAMPS.wood[7]!, wale: PALETTE.yellow, rail: RAMPS.wood[5]!, bulkhead: RAMPS.wood[3]! };
    hull = drawShipHull(b, rig.spec, dark, { boot: 0.06, wale: [0.15, 0.18], waleOut: 0.03 });
    wale(b, hull, 0.41, 0.44, 0.025, 0.03, 0.95, PALETTE.yellow, 'wale2');

    // Two gun decks showing: a row of ports above each band.
    b.with({ color: PALETTE.ink, ink: 'ports' }, () => {
      for (const y of FRIGATE_PORTS.decks) for (const t of FRIGATE_PORTS.t) for (const side of [1, -1]) sidePanel(b, hull, t, y + 0.075, 0.12, 0.1, side, 0.016);
    });
  }

  // The rudder; a short beak under the bowsprit.
  b.with({ color: RAMPS.wood[7]!, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.3) - 0.2, -0.3], [zs(-0.3), -0.3], [zs(0.85), 0.85], [zs(0.85) - 0.07, 0.85], [zs(0.2) - 0.2, 0.2]], () => 0.035);
  });
  const zs = (y: number): number => hull.z(1, y);
  b.with({ color: RAMPS.wood[7]!, ink: 'beak' }, () => {
    prism(b, [[zs(0.2) - 0.15, 0.2], [zs(0.45) + 0.5, 0.45], [zs(0.5) + 0.5, 0.52], [zs(0.66) - 0.1, 0.66]], (z) => 0.08 - 0.05 * Math.min(1, Math.max(0, (z - zs(0.45)) / 0.5)));
  });

  // Masts, bowsprit, rigging.
  rig.masts.forEach((m, i) => drawMast(b, lost(i) ? { ...m, head: m.foot + 0.55, top: null } : m, paint.spar, RAMPS.wood[3]!, `mast${i}`));
  const bsY = o.grey === 'line' || o.red ? rig.spec.rail(0.94) - 0.04 : 0.78;
  const bsFoot: Vec3 = [0, bsY, hull.z(0.94, bsY - 0.02)];
  const elev = 0.38, bsLen = o.grey === 'line' ? 2.4 : 1.9;
  b.with({ color: paint.spar, ink: 'bowsprit' }, () => {
    b.at(compose(translation(bsFoot[0], bsFoot[1], bsFoot[2]), rotationX(Math.PI / 2 - elev)), () => b.lathe([[0.06, -0.3], [0.03, bsLen], [0, bsLen + 0.02]], { segments: 7 }));
  });
  const bs = (f: number): Vec3 => [0, bsFoot[1] + Math.sin(elev) * bsLen * f, bsFoot[2] + Math.cos(elev) * bsLen * f];
  b.with({ color: paint.rope, ink: 'rigging' }, () => {
    for (const m of rig.masts.filter((_, i) => !lost(i))) {
      shrouds(b, onMast(m, (m.top ?? m.head * 0.6) - 0.04), (dz) => {
        const tt = hull.t(m.z + dz - 0.2);
        const y = hull.rail(tt);
        return [hull.outer(tt, y) + 0.04, y, hull.z(tt, y)];
      }, 2, 0.2);
    }
    // (A brig has no mizzen: its stay is not drawn.)
    const [fore, main, miz] = rig.masts as [typeof rig.masts[0], typeof rig.masts[0], typeof rig.masts[0] | undefined];
    if (!lost(0) && !lost(1)) line(b, onMast(main, main.top! + 0.05), onMast(fore, fore.foot + 0.25));
    if (!lost(0)) line(b, onMast(fore, fore.top! + 0.05), bs(0.6));
    if (!lost(0)) line(b, onMast(fore, fore.head - 0.1), bs(0.97));
    if (miz && !lost(1) && !lost(2)) line(b, onMast(miz, miz.top! + 0.04), onMast(main, 1.0));
  });

  // A hatch amidships, and her stern lantern.
  b.with({ color: RAMPS.wood[5]!, ink: 'hatch' }, () => b.boxAt([0, rig.spec.decks[1]!.y, hull.z(o.red ? 0.55 : 0.4, rig.spec.decks[1]!.y)], [0.4, 0.06, 0.26], { skip: ['bottom'] }));
  rig.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, 0.08, `lantern${i}`));
}

export default definePart({
  actor: 'frigate',
  build(item, ctx) {
    const look = Math.abs(Math.round(item.params?.look ?? 0));
    const b = ctx.mesh();
    const grey = isGreyLook(look) ? (look === GREY_LOOK.line ? 'line' : 'frigate') : undefined;
    const lost = Math.round(item.params?.lost ?? 0);
    const style = empireStyleOf(item.params, look);
    // (World 13) The Iron Fleet's ironclads and turret ships (./ironclad.ts), in their own paint.
    if (isHarpoonerLook(look)) {
      // (Fighting 27) The Harpooners' hunter (./harpooner.ts): tar and bone, and only an anchor of the one style's finish.
      const rig = rigOf('frigate', look), liv = livery(style || EMPIRE_STYLE.harpooner);
      drawHarpooner(b, rig, liv, lost);
      finishShip(b, shipShape(rig.spec), liv, HARPOONER_BANDS, { stern: [rig.spec.rail(0) - 0.2, 3, 0.09] });
    } else if (isIronLook(look)) {
      // The iron livery's paint, and the one style's finish: its plates' seams, the rust strake under the rail, anchors.
      const rig = rigOf('frigate', look), liv = livery(style || EMPIRE_STYLE.iron);
      drawIronclad(b, rig, liv, look, lost);
      const rail0 = rig.spec.rail(0);
      finishShip(b, shipShape(rig.spec), liv, IRON_BANDS, { anchor: [0.87, 0.3], strake: 0.045, stern: [rail0 - 0.17, 4, 0.085], seams: false });
    }
    else if (style) {
      // (Look 02) The Empire's ship style in its side's livery (./empire): her cabin windows, anchors and figurehead.
      const rig = rigOf('frigate', look), liv = itemLivery(livery(style), item.params);
      const o: { grey?: 'frigate' | 'line'; red?: boolean; lost: number } = grey ? { grey, lost } : isRedLook(look) ? { red: true, lost } : { lost };
      drawFrigate(b, rig, liv, { ...o, empire: liv });
      const hull = shipShape(rig.spec), rail0 = rig.spec.rail(0);
      const zs = hull.z(1, 0.5);
      finishShip(b, hull, liv, frigateBands(o), { anchor: [0.86, grey === 'line' ? 0.46 : 0.38], stern: [rail0 - 0.2, grey === 'line' ? 5 : 4, 0.09], figure: [0, 0.56, zs + 0.5] });
      return { mesh: wearItem(b.build(), item.params, rig), animated: true };
    } else drawFrigate(b, rigOf('frigate', look), shipPaint(look, 'galleon'), grey ? { grey, lost } : isRedLook(look) ? { red: true, lost } : {});
    return { mesh: b.build(), animated: true };
  },
});
