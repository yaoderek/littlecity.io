// (Platform 31) Life too small to be seen is not updated and not drawn. Derek, 2026-12-18: "I zoom out and I notice
// birds are still rendering even when they're way too small to even be seen." A kind's size (world units, its longest
// side on screen) times the pixels a unit covers there: under TINY_PX it sleeps hidden (no animation, no matrix written,
// nothing drawn) and wakes where its behaviour takes it up again once it is big enough. In the builder's view one scale
// serves every one of a kind (one check a kind a frame); at an eye one distance an item. The Empire turns it on
// (setTinyCull); the Free game's life is drawn as it always was.

import { detail } from '@/render/levels';
import type { LifeStage } from './api';

/** Under this many screen pixels a thing is too small to be seen. (Platform 36) Empire: the graphics level's own number. */
export const TINY_PX = 3;
const tinyPx = (): number => detail()?.tiny ?? TINY_PX;

/** (Platform 36) The kinds that are only there to be looked at: a graphics level may leave a share of them out. */
const ORNAMENT: ReadonlySet<string> = new Set(['gull', 'small-bird', 'pigeon', 'swift', 'insect', 'leaf', 'cat', 'chicken', 'sheep', 'grazer']);
/** Whether this one is left out at the graphics level now: always the same ones, and those of a lower level among those of the next. */
export function leftOut(type: string, seed: number): boolean {
  const share = detail()?.life ?? 1;
  return share < 1 && ORNAMENT.has(type) && ((seed >>> 0) % 997) / 997 >= share;
}

/** The kinds that sleep when tiny, by behaviour type or system part: their longest side (world units, as drawn). */
export const TINY_SIZE: Readonly<Record<string, number>> = {
  gull: 0.6,
  pigeon: 0.35,
  swift: 0.3,
  character: 0.4,
  insect: 0.1,
  leaf: 0.15,
  cat: 0.4,
  chicken: 0.35,
  sheep: 0.6,
  grazer: 0.9,
  rower: 0.7,
  person: 0.9,
  fish: 0.5,
  crew: 0.8,
  pennant: 0.4,
};

let on = false;
/** The Empire's page turns it on (src/app/main.ts). */
export function setTinyCull(v: boolean): void {
  on = v;
}
export function tinyCullOn(): boolean {
  return on;
}

/** Whether a thing of `size` world units at (x, y, z) covers less than TINY_PX on screen now (false when off). */
export function tinyAt(stage: LifeStage, size: number, x: number, y: number, z: number): boolean {
  if (!on) return false;
  const scale = stage.pixelScale?.();
  if (scale !== undefined && scale !== null) return size * scale < tinyPx();
  const px = stage.pixelsAt?.(x, y, z);
  return px !== undefined && size * px < tinyPx();
}

/** In the builder's view, whether every thing of `size` is tiny now (one check a kind); null at an eye (ask each). */
export function tinyKind(stage: LifeStage, size: number): boolean | null {
  if (!on) return false;
  const scale = stage.pixelScale?.();
  if (scale === undefined) return false;
  return scale === null ? null : size * scale < tinyPx();
}
