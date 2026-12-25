// Every ruin's drawing, by kind (Home 35): as she finds it, mended, and the part of it that moves.
import type { MeshData } from '@/gen/mesh';
import type { RuinWhat } from '@/world/big/ruins';
import { OBSERVATORY, observatoryDome, observatoryRuin, observatoryWhole } from './observatory';

import { arenaRuin, arenaWhole } from './arena';
import { aviaryFlock, aviaryRuin, aviaryWhole } from './aviary';
import { bathhouseRuin, bathhouseWhole } from './bathhouse';
import { CARILLON, carillonDrum, carillonRuin, carillonWhole } from './carillon';
import { glasshouseRuin, glasshouseWhole } from './glasshouse';
import { libraryRuin, libraryWhole } from './library';
import { sundialRuin, sundialWhole } from './sundial';
import { WATERMILL, watermillRuin, watermillWheel, watermillWhole } from './watermill';

export type RuinKind = RuinWhat;
export interface RuinArt {
  /** Squares a side. */
  across: number;
  /** Its top over the ground, mended (a tag stands over it, a click meets it). */
  top: number;
  /** Its top as she finds it (the price stands over it). */
  low: number;
  ruin(): MeshData;
  whole(): MeshData;
  /** What turns once it is mended: its mesh, where its middle is, the axis it turns about and the seconds a turn takes. */
  mover?: { mesh(): MeshData; at: readonly [number, number, number]; about: 'x' | 'y'; turn: number };
}
export const RUIN_ART: Readonly<Record<RuinKind, RuinArt>> = {
  observatory: { across: 5, top: 5.1, low: 4.1, ruin: observatoryRuin, whole: observatoryWhole, mover: { mesh: observatoryDome, at: [0, OBSERVATORY.foot, 0], about: 'y', turn: 150 } },
  watermill: { across: 5, top: 5.0, low: 3.4, ruin: watermillRuin, whole: watermillWhole, mover: { mesh: watermillWheel, at: WATERMILL.at, about: 'x', turn: 9 } },
  carillon: { across: 5, top: 8.1, low: 4.8, ruin: carillonRuin, whole: carillonWhole, mover: { mesh: carillonDrum, at: CARILLON.at, about: 'x', turn: 14 } },
  glasshouse: { across: 5, top: 5.4, low: 5.6, ruin: glasshouseRuin, whole: glasshouseWhole },
  bathhouse: { across: 5, top: 4.3, low: 3.8, ruin: bathhouseRuin, whole: bathhouseWhole },
  library: { across: 5, top: 5.3, low: 5.0, ruin: libraryRuin, whole: libraryWhole },
  aviary: { across: 5, top: 6.2, low: 5.3, ruin: aviaryRuin, whole: aviaryWhole, mover: { mesh: aviaryFlock, at: [0, 3.9, 0], about: 'y', turn: 15 } },
  sundial: { across: 5, top: 6.5, low: 3.4, ruin: sundialRuin, whole: sundialWhole },
  arena: { across: 5, top: 4.1, low: 3.6, ruin: arenaRuin, whole: arenaWhole },
};
