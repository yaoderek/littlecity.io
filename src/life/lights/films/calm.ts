// Nothing is being fought (Slice 06): a film that is not a fight's own end never cuts into one. Owner: Slice.
import { inGreatFight } from '../fighting/wonder-fights/quiet.show';
import { seaOf } from '../sea/show';
import type { FilmKit } from './film';

export const calm = (k: FilmKit): boolean => k.voyage.helm && !seaOf(k.stage)?.fighting && !inGreatFight(k.stage);

/** Nobody is firing at her and nothing great is up: enough for a place first met. (Her foes lie off half the wonders: a ship only near is no fight.) */
export const quiet = (k: FilmKit): boolean => k.voyage.helm && !seaOf(k.stage)?.underFire && !inGreatFight(k.stage);
