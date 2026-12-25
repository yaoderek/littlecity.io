// Every ruin's drawing, by kind (Home 35): as she finds it, mended, and the part of it that moves.
import type { MeshData } from '@/gen/mesh';
import { OBSERVATORY, observatoryDome, observatoryRuin, observatoryWhole } from './observatory';

export type RuinKind = 'observatory';
export interface RuinArt {
  /** Squares a side. */
  across: number;
  /** Its top over the ground, mended (a tag stands over it, a click meets it). */
  top: number;
  ruin(): MeshData;
  whole(): MeshData;
  /** What moves once it is mended: its mesh, and where its middle is. */
  mover?: { mesh(): MeshData; at: readonly [number, number, number] };
}
export const RUIN_ART: Readonly<Record<RuinKind, RuinArt>> = {
  observatory: { across: 5, top: 5, ruin: observatoryRuin, whole: observatoryWhole, mover: { mesh: observatoryDome, at: [0, OBSERVATORY.foot, 0] } },
};
