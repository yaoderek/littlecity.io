// What F does at the helm of a boat with a job of her own (Sea 43): the tug tows, the salvage barge lifts, the fire ship is lit,
// the submersible dives. One place, read by the keys, the thumb's button and the word that stands over what it is done to.
// Owner: Sea. The jobs are each boat's own rules (./<boat>/); nothing is decided here.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import burn from './fireship/burn.rules';
import raise, { RAISE } from './salvager/raise.rules';
import dive, { DIVE } from './submersible/dive.rules';
import tow from './towboat/tow.rules';

export type SpecialName = 'tow' | 'loose' | 'lift' | 'lifting' | 'light' | 'dive' | 'surface';

export interface Special {
  name: SpecialName;
  /** It can be done now (else its word is dimmed: too far off, still moving, no air yet). */
  can: boolean;
  /** Where its word stands; null: over her. */
  at: { x: number; z: number } | null;
  /** What it costs, gold, and how much more she needs for it (0: she has it). */
  price?: number;
  short?: number;
  /** Seconds left, where there are any. */
  n?: number;
  press(): boolean;
}

/** What F does for her now, or null: nothing of hers. `her`: where she is. */
export function specialOf(e: Empire, kind: string, her: { x: number; z: number }): Special | null {
  switch (kind) {
    case 'towboat': {
      const r = contentOf(e, tow);
      if (!r?.has) return null;
      if (r.on) return { name: 'loose', can: true, at: r.ship, press: () => r.toggle() };
      const at = r.near;
      return at && { name: 'tow', can: true, at, press: () => r.toggle() };
    }
    case 'salvager': {
      const r = contentOf(e, raise);
      if (!r?.has) return null;
      const near = [...r.lost].map((l) => ({ l, d: Math.hypot(l.x - her.x, l.z - her.z) })).filter((q) => q.d <= RAISE.reach * 5).sort((a, b) => a.d - b.d)[0]?.l;
      if (!near) return null;
      if (r.raising) return { name: 'lifting', can: false, at: near, press: () => false };
      const price = r.price(near.id);
      return { name: 'lift', can: r.may(near.id) === 'ok', at: near, ...(price > 0 ? { price, short: Math.max(0, Math.ceil(price - e.gold)) } : {}), press: () => r.begin(near.id) };
    }
    case 'fireship': {
      const r = contentOf(e, burn);
      return r?.has && r.can ? { name: 'light', can: true, at: null, press: () => r.light() } : null;
    }
    case 'submersible': {
      const r = contentOf(e, dive);
      if (!r?.has) return null;
      return r.down ? { name: 'surface', can: true, at: null, n: Math.ceil(r.air * DIVE.air), press: () => r.toggle() } : { name: 'dive', can: r.air * DIVE.air >= DIVE.least, at: null, press: () => r.toggle() };
    }
    default:
      return null;
  }
}
