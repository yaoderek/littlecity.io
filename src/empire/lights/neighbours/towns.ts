// Survivor towns (design 10): the stance standing gives. Owner: Neighbours. Pure. (What a trader sells and buys is her stall's:
// src/life/lights/towns/stall, Sea 54.)

import type { Stance } from '../../lights-api';
import { STANDING } from '../tuning';

/** wary under 25, neutral from 25, friendly from 50. */
export function stanceOf(standing: number): Stance {
  return standing >= STANDING.friendly ? 'friendly' : standing >= STANDING.neutral ? 'neutral' : 'wary';
}
