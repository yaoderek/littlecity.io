// Where she looks from (Fighting 16), for a fight's "in sight": her ship while she is at its helm; else the middle of the
// view (ashore, or over her fleet from above), never the spot her ship was left at or went down (after a sinking her
// ship at the helm stays where it sank while she is carried home).
import type { LifeStage } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { seaOf } from '@/life/lights/sea/show';

export function lookingFrom(stage: LifeStage): { x: number; z: number } | null {
  const voyage = seaOf(stage)?.voyage;
  if (voyage?.helm) return { x: voyage.boat.x, z: voyage.boat.z };
  return lifeFocus() ?? (voyage ? { x: voyage.boat.x, z: voyage.boat.z } : null);
}
