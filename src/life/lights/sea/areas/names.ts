// An area's name (Sea 49): its own, or for home and the Red Sails' fort the ones the interface has for them already.
import type { Empire, NationId } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import type { Area } from '@/world/big/areas';
import { nameOf } from '../../lighthouses/chain';
import { fortName } from '@/life/lights/nations/start';
import chartLines from '../chart/chart.lines';
import rules from './areas.rules';
import lines from './areas.lines';

export const areaName = (a: Area): string => a.name ?? (a.id === 'home' ? chartLines.line('chart.home') : a.id === 'capital' ? nameOf(11) : fortName(a.id.slice(5) as NationId));

export interface AreasOnMap {
  /** The areas discovered, where each one's name is written on a map. */
  readonly named: readonly { id: string; name: string; x: number; z: number }[];
  /** "7 of 41 areas". */
  readonly count: string;
}
/** What a map says of the areas (null: none in this world, or not looked at yet). */
export function areasOnMap(empire: object | null): AreasOnMap | null {
  const api = empire ? contentOf(empire as Empire, rules) : null, map = api?.map;
  if (!api || !map) return null;
  const named = map.list.flatMap((a, i) => (api.has(i) ? [{ id: `area:${a.id}`, name: areaName(a), ...map.middle(i) }] : []));
  return { named, count: lines.line('areas.count', { n: named.length, of: map.list.length }) };
}
