// What a big ship is painted (L38–L41). One seeded `look` picks a livery
// from the palette: a dark wooden hull, its upper works in a strong colour
// with a contrasting wale and rail, sails cream with (sometimes) an emblem,
// flags in the livery's colours, and a figurehead. Two visits are rarely the
// same ship.

import { rand } from '@/core/rand';
import type { ColorInput } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import type { ShipColors } from './hull';
import { isGreyLook, isIronLook, isRedLook } from './rig';

export interface ShipPaint extends ShipColors {
  /** Gun ports, the castle's door. */
  port: ColorInput;
  /** Window frames, the carved trim of the stern. */
  trim: ColorInput;
  spar: ColorInput;
  rope: ColorInput;
  /** The flags' colours: field, charge. */
  flag: readonly [ColorInput, ColorInput];
  /** Sails: the cloth, and the emblem or stripe colour; and which emblem (0 none, 1 cross, 2 stripes, 3 a band). */
  cloth: ColorInput;
  emblem: ColorInput;
  mark: number;
  /** 0 a gilt lion, 1 a white lady, 2 a red dragon, 3 a blue bird. */
  figurehead: number;
}

/** Liveries: [upper works, wale and rail]. */
function liveries(): readonly (readonly [string, string])[] {
  return [
    [RAMPS.roof[0]!, PALETTE.yellow],
    [RAMPS.roof[1]!, PALETTE.yellow],
    [RAMPS.roof[3]!, PALETTE.yellow],
    [PALETTE.redDark, PALETTE.white],
    [RAMPS.roof[1]!, PALETTE.white],
    [RAMPS.roof[4]!, PALETTE.yellow],
  ];
}

/**
 * The gift ship's livery (Little Empire, design 6.4): a look no town ship is ever
 * given. Gold-and-white striped sails, a gold-and-white pennant, a white hull band: "a ship bringing presents".
 */
export const GIFT_LOOK = 7777;

/** (Fighting 16) The Red Sails' sail colours: the raiders' longships' own red and cream (src/parts/raid/longship.ts). */
const RED_SAIL = { red: '#c8362f', cream: '#f3ead6' } as const;

export function shipPaint(look: number | undefined, kind = 'galleon'): ShipPaint {
  const l = Math.abs(Math.round(look ?? 0));
  if (l === GIFT_LOOK) {
    return {
      bottom: PALETTE.redDark,
      boot: RAMPS.wood[7]!,
      hull: RAMPS.wood[3]!,
      upper: PALETTE.white,
      wale: PALETTE.yellow,
      rail: PALETTE.yellow,
      deck: RAMPS.wood[5]!,
      bulkhead: PALETTE.white,
      port: PALETTE.metal,
      trim: PALETTE.yellow,
      spar: RAMPS.wood[1]!,
      rope: RAMPS.wood[7]!,
      flag: [PALETTE.yellow, PALETTE.white],
      cloth: PALETTE.white,
      emblem: '#f2b52a',
      mark: 2,
      figurehead: 1,
    };
  }
  if (isGreyLook(l)) {
    // (Fighting 15) The Grey Court's navy: slate sides banded white along each gun deck (drawn by the frigate's part),
    // white rails, black ports, pale sails with a slate cross, slate-and-white colours. Never a town ship's look.
    return {
      bottom: PALETTE.redDark,
      boot: PALETTE.ink,
      hull: PALETTE.metal,
      upper: PALETTE.metal,
      wale: PALETTE.white,
      rail: PALETTE.white,
      deck: RAMPS.wood[5]!,
      bulkhead: RAMPS.stone[7]!,
      port: PALETTE.ink,
      trim: PALETTE.white,
      spar: RAMPS.wood[7]!,
      rope: PALETTE.ink,
      flag: [PALETTE.metal, PALETTE.white],
      cloth: PALETTE.white,
      emblem: PALETTE.metal,
      mark: 1,
      figurehead: 1,
    };
  }
  if (isIronLook(l)) {
    // (World 13) The Iron Fleet: iron grey sides over a red bottom, a brass band and rail, black ports, smoke-grey sails
    // with a red band, red-and-black colours. Never a town ship's.
    return {
      bottom: PALETTE.redDark,
      boot: PALETTE.ink,
      hull: PALETTE.metal,
      upper: PALETTE.metal,
      wale: PALETTE.yellow,
      rail: RAMPS.stone[7]!,
      deck: RAMPS.wood[5]!,
      bulkhead: PALETTE.metal,
      port: PALETTE.ink,
      trim: PALETTE.yellow,
      spar: PALETTE.ink,
      rope: PALETTE.ink,
      flag: [PALETTE.ink, PALETTE.red],
      cloth: RAMPS.stone[4]!,
      emblem: PALETTE.red,
      mark: 3,
      figurehead: 0,
    };
  }
  if (isRedLook(l)) {
    // (Fighting 16) The Red Sails' brig: dark wood, red upper works over a cream band with its row of black ports,
    // red sails striped cream (the raiders' longships' own red and cream), red-and-cream colours. Never a town ship's.
    return {
      bottom: PALETTE.redDark,
      boot: PALETTE.ink,
      hull: RAMPS.wood[7]!,
      upper: PALETTE.redDark,
      wale: RED_SAIL.cream,
      rail: RAMPS.wood[7]!,
      deck: RAMPS.wood[5]!,
      bulkhead: RAMPS.wood[3]!,
      port: PALETTE.ink,
      trim: RED_SAIL.cream,
      spar: RAMPS.wood[7]!,
      rope: RAMPS.wood[7]!,
      flag: [RED_SAIL.red, RED_SAIL.cream],
      cloth: RED_SAIL.red,
      emblem: RED_SAIL.cream,
      mark: 2,
      figurehead: 2,
    };
  }
  const r = (what: string): number => rand(l, 'ship-paint', kind, what);
  const all = liveries();
  const [upper, wale] = all[l % all.length]!;
  const marks = kind === 'cog' || kind === 'galley' ? [2, 2, 3, 0] : [1, 0, 1, 3];
  const emblems = [PALETTE.red, RAMPS.roof[1]!, PALETTE.redDark, RAMPS.roof[0]!];
  return {
    bottom: PALETTE.redDark,
    boot: RAMPS.wood[7]!,
    hull: r('wood') < 0.5 ? RAMPS.wood[3]! : RAMPS.wood[7]!,
    upper,
    wale,
    rail: wale === PALETTE.white ? RAMPS.wood[5]! : PALETTE.yellow,
    deck: RAMPS.wood[5]!,
    bulkhead: wale === PALETTE.white ? PALETTE.white : RAMPS.wall[5]!,
    port: PALETTE.metal,
    trim: wale,
    spar: RAMPS.wood[1]!,
    rope: RAMPS.wood[7]!,
    flag: [upper, wale === PALETTE.white ? PALETTE.white : PALETTE.yellow],
    cloth: PALETTE.white,
    emblem: emblems[Math.floor(r('emblem') * emblems.length)]!,
    mark: marks[Math.floor(r('mark') * marks.length)]!,
    figurehead: Math.floor(r('figurehead') * 4),
  };
}
