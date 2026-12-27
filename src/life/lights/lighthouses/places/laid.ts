// Where a light's own island was laid (World 22), as the shell hands it over (../../sea/show.ts `lightPlaces`).
import type { LifeStage } from '@/life/api';
import type { LightPlace } from '@/world/big/near-lights';
import { seaOf } from '../../sea/show';

/** The island of light `n`, or null: none in this world (an Empire begun before landing 12). */
export const placeOfLight = (stage: LifeStage, n: number): LightPlace | null => seaOf(stage)?.lightPlaces?.find((p) => p.n === n) ?? null;
