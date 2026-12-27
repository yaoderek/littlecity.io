// Nothing is being fought (Slice 06): a film that is not a fight's own end never cuts into one. Owner: Slice.
import { inGreatFight } from '../fighting/wonder-fights/quiet.show';
import { seaOf } from '../sea/show';
import { contentOf } from '@/empire/lights/shared/content';
import gifts from '../fighting/wonder-gifts/wonder-gifts.rules';
import type { FilmKit } from './film';

/** A wonder is giving her its gift before her eyes: no film over that. */
const given = (k: FilmKit): boolean => !!contentOf(k.empire, gifts)?.giving;

export const calm = (k: FilmKit): boolean => k.voyage.helm && !given(k) && !seaOf(k.stage)?.discovering && !seaOf(k.stage)?.fighting && !inGreatFight(k.stage);

/** Nobody is firing at her and nothing great is up: enough for a place first met. (Her foes lie off half the wonders: a ship only near is no fight.) */
export const quiet = (k: FilmKit): boolean => k.voyage.helm && !given(k) && !seaOf(k.stage)?.discovering && !seaOf(k.stage)?.underFire && !inGreatFight(k.stage);
