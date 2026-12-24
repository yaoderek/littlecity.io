// (Look 02) The Empire's liveries: each side's paint on the one ship style. Owner: Look.
//
// One scheme for every ship, after the Hope (src/parts/lights/hope.ts, the reference): red bottom paint showing as a
// boot stripe, the side's colour on the topsides, a proud dark wale with its pen line, a band of the side's second
// colour down each row of ports and (some sides) a sheer strake of it under the rail, plain warm wood on deck and inside; canvas a warm cream with the side's mark
// sewn in; flags in the side's two colours. Each side keeps to its own two colours:
//
//   hers       the Hope's: blue topsides, a cream sheer strake (and a cream band down each row of ports), a red band
//              on her canvas, blue-and-cream colours
//   red        the Red Sails: tarred topsides, red upper works over a cream band of black ports, red canvas striped cream
//   grey       the Grey Court: slate sides, a white band down each row of black ports, white canvas with a slate cross
//   merchant   a town's trader: oiled wood, an ochre sheer strake, cream canvas with a brown band
//   war        the man-o'-war: tar black, oxblood upper works, a gilt wale and gilt bands, dun canvas, an oxblood cross
//   iron       the Iron Fleet: iron and rust with brass (ready for World 13's ironclads)
//   harpooner  the Harpooners: tar black with a bone rail, black canvas with a bone harpoon sewn on it

import { PALETTE, RAMPS } from '@/style/palette';
import type { ShipPaint } from '../paint';
import { EMPIRE_STYLE } from './style';

/** The canvas's one warm cream (the Hope's sail's), and its seams' pencil. */
export const CANVAS = '#e9e2d3';
export const SEAM = '#b9b0a2';
/** The standing rigging's warm dark (the Hope's). */
export const ROPE = '#6b5a48';
/** The Red Sails' own red and cream (the raiders' longships'). */
const RED = '#c8362f', CREAM = '#f3ead6';
const TAR = '#2f2421';
/** The Harpooners' bone: their rail, their skull, the harpoon on their black canvas. */
export const BONE = '#e3d8bf';

export interface Livery extends ShipPaint {
  /** The seams' pencil on its canvas (a step darker than the cloth). */
  seam: string;
  /** The port lids' inside (red on a man-of-war, as was the custom): shown where a lid is triced up over a port. */
  lid: string;
  /** The side's gun-port band: a strake of this along each row of ports (null: the ports stand in the topsides). */
  band: string | null;
  /** The sheer strake: a band of this just under the rail all along her, following her sheer (null: none). */
  strake: string | null;
}

export function livery(style: number): Livery {
  switch (style) {
    case EMPIRE_STYLE.red:
      return {
        bottom: PALETTE.redDark, boot: PALETTE.ink, hull: TAR, upper: RED, wale: TAR, rail: RAMPS.wood[7]!, deck: RAMPS.wood[5]!, bulkhead: RAMPS.wood[3]!,
        port: PALETTE.ink, trim: CREAM, spar: RAMPS.wood[7]!, rope: '#4a3a30', flag: [RED, CREAM], cloth: RED, emblem: CREAM, mark: 2, figurehead: 2,
        seam: '#a52c26', lid: RED, band: CREAM, strake: null,
      };
    case EMPIRE_STYLE.grey:
      return {
        bottom: PALETTE.redDark, boot: PALETTE.ink, hull: PALETTE.metal, upper: PALETTE.metal, wale: PALETTE.ink, rail: PALETTE.white, deck: RAMPS.wood[5]!, bulkhead: RAMPS.stone[7]!,
        port: PALETTE.ink, trim: PALETTE.white, spar: RAMPS.wood[7]!, rope: '#3d3a40', flag: [PALETTE.metal, PALETTE.white], cloth: PALETTE.white, emblem: PALETTE.metal, mark: 1, figurehead: 1,
        seam: '#d8d4cc', lid: PALETTE.metal, band: PALETTE.white, strake: null,
      };
    case EMPIRE_STYLE.merchant:
      return {
        bottom: PALETTE.redDark, boot: RAMPS.wood[7]!, hull: RAMPS.wood[3]!, upper: RAMPS.wood[3]!, wale: RAMPS.wood[7]!, rail: RAMPS.wood[5]!, deck: RAMPS.wood[5]!, bulkhead: RAMPS.wood[2]!,
        port: PALETTE.ink, trim: RAMPS.wood[7]!, spar: RAMPS.wood[5]!, rope: ROPE, flag: [PALETTE.yellow, RAMPS.wood[7]!], cloth: CANVAS, emblem: RAMPS.wood[3]!, mark: 3, figurehead: 0,
        seam: SEAM, lid: RAMPS.wood[3]!, band: null, strake: PALETTE.yellow,
      };
    case EMPIRE_STYLE.war:
      return {
        bottom: PALETTE.redDark, boot: PALETTE.ink, hull: TAR, upper: PALETTE.redDark, wale: PALETTE.yellow, rail: PALETTE.yellow, deck: RAMPS.wood[5]!, bulkhead: PALETTE.redDark,
        port: PALETTE.ink, trim: PALETTE.yellow, spar: RAMPS.wood[7]!, rope: '#3f3129', flag: [PALETTE.redDark, PALETTE.yellow], cloth: '#e0d3b6', emblem: PALETTE.redDark, mark: 1, figurehead: 0,
        seam: '#b8aa8e', lid: PALETTE.redDark, band: PALETTE.yellow, strake: null,
      };
    case EMPIRE_STYLE.iron:
      // (World 13b) Red-lead bottom, iron sides, the armour belt a step lighter, brass wale and fittings, rust inside the
      // port lids and on the sheer strake; warm wood for spars and deck, smoke-greyed canvas with a rust band.
      return {
        bottom: '#a8503f', boot: '#a8503f', hull: '#45434d', upper: '#6d6a76', wale: '#c9a24c', rail: '#b9933f', deck: RAMPS.wood[6]!, bulkhead: '#6d6a76',
        port: PALETTE.ink, trim: '#c9a24c', spar: RAMPS.wood[7]!, rope: '#2f2d33', flag: ['#3d3c44', '#c9a24c'], cloth: '#ddd5c6', emblem: '#9a5a3c', mark: 3, figurehead: 0,
        seam: '#b4aa9a', lid: '#9a5a3c', band: null, strake: '#9a5a3c',
      };
    case EMPIRE_STYLE.harpooner:
      // (Fighting 27) Tar all over, a bone rail, a dull red bottom; black canvas patched in charcoal, a bone harpoon sewn on it.
      return {
        bottom: '#8a332c', boot: '#8a332c', hull: '#2b2629', upper: '#3a3337', wale: '#4a4043', rail: BONE, deck: '#7a6656', bulkhead: '#4d4042',
        port: PALETTE.ink, trim: BONE, spar: '#4b3d38', rope: '#3b3233', flag: ['#2b272c', BONE], cloth: '#38343b', emblem: BONE, mark: 4, figurehead: 0,
        seam: '#5a535c', lid: '#8a332c', band: null, strake: null,
      };
    default:
      // Hers: the Hope's own paint.
      return {
        bottom: PALETTE.redDark, boot: RAMPS.wood[7]!, hull: RAMPS.roof[1]!, upper: RAMPS.roof[1]!, wale: RAMPS.wood[7]!, rail: RAMPS.wood[5]!, deck: RAMPS.wood[5]!, bulkhead: RAMPS.wall[5]!,
        port: PALETTE.ink, trim: RAMPS.wall[5]!, spar: RAMPS.wood[5]!, rope: ROPE, flag: [RAMPS.roof[1]!, RAMPS.wall[5]!], cloth: CANVAS, emblem: PALETTE.red, mark: 3, figurehead: 3,
        seam: SEAM, lid: RAMPS.roof[1]!, band: RAMPS.wall[5]!, strake: RAMPS.wall[5]!,
      };
  }
}

/**
 * (Sea 40) Her ironclad's: her own blue and cream (the Hope's) on the armour belt and the battery, over bare iron from
 * the water to the wale; a cream wale and strake, brass left to the ram and the gun rings' cream trim, her red round
 * each funnel. Her decks are iron plate, pale: from her helm's high eye, where only decks show, no wooden ship looks like her.
 */
export function ironOfHers(): Livery {
  const her = livery(EMPIRE_STYLE.hers);
  return { ...her, boot: her.bottom, hull: '#4b4a55', deck: '#a9adb9', wale: RAMPS.wall[5]!, rail: '#c9a24c', trim: '#e2c983', spar: RAMPS.wood[5]!, lid: PALETTE.red, band: null };
}
