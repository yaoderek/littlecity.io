// The way from the runway's card to the air (Fighting 48): the sea's start, which has the world to fly in, answers it. Owner: Fighting.
import type { LifeStage } from '@/life/api';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import type { Strip } from './strip';

type Flyer = (kind: PlaneKind, strip: Strip) => boolean;
const flyers = new WeakMap<LifeStage, Flyer>();
export const setFlyer = (stage: LifeStage, fn: Flyer | null): void => void (fn ? flyers.set(stage, fn) : flyers.delete(stage));
const cards = new WeakMap<LifeStage, () => boolean>();
/** The runway's card, opened from elsewhere (a prepared scene). */
export const setCard = (stage: LifeStage, fn: (() => boolean) | null): void => void (fn ? cards.set(stage, fn) : cards.delete(stage));
export const openCard = (stage: LifeStage): boolean => cards.get(stage)?.() ?? false;
/** Takes her up. False: she cannot go now. */
export const takeUp = (stage: LifeStage, kind: PlaneKind, strip: Strip): boolean => flyers.get(stage)?.(kind, strip) ?? false;
