// The names of her ports as a trader's card and the map say them (Sea 54). Owner: Towns.

import type { Empire } from '@/empire/lights-api';
import { placeName } from '@/life/lights/fighting/conquest/conquest.show';

/** Her cog's length on the water (columns). */
export const TRADER_HULL = 4.4;

/** A port's name (./rounds.rules.ts ids), or ''. */
export function portName(e: Empire, towns: readonly { id: string; name: string }[], port: string): string {
  if (port.startsWith('town:')) return towns.find((q) => `town:${q.id}` === port)?.name ?? '';
  const name = placeName(e, port) ?? '';
  return name.charAt(0).toLocaleUpperCase() + name.slice(1);
}
