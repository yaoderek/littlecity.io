// An area's name (Sea 49): its own, or for home, the fort, a wonder and a region the one the interface has for them already.
import type { Empire, NationId } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { t } from '@/i18n';
import type { Area } from '@/world/big/areas';
import { SLOTS } from '@/world/big/chart';
import { WONDER_N } from '@/world/big/lighthouses';
import { nameOf } from '../../lighthouses/chain';
import { fortName } from '@/life/lights/nations/start';
import chartLines from '../chart/chart.lines';
import rules from './areas.rules';
import lines from './areas.lines';

const cap = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);
export function areaName(a: Area): string {
  if (a.name) return a.name;
  if (a.id === 'home') return chartLines.line('chart.home');
  if (a.id === 'great') return nameOf(11);
  if (a.id.startsWith('fort:')) return fortName(a.id.slice(5) as NationId);
  const slot = SLOTS.filter((w) => w.ring !== 'great').findIndex((w) => w.id === a.id);
  return slot >= 0 ? nameOf(WONDER_N + slot) : cap(t(`${a.id}.name`));
}

export interface AreasOnMap {
  /** The areas discovered, where each one's name is written on a map. */
  readonly named: readonly { id: string; name: string; x: number; z: number }[];
  /** (Sea 50) Shown by an old chart, not found yet. */
  readonly charted: readonly { id: string; name: string; x: number; z: number }[];
  /** "7 of 41 areas". */
  readonly count: string;
}
/** What a map says of the areas (null: none in this world, or not looked at yet). */
export function areasOnMap(empire: object | null): AreasOnMap | null {
  const api = empire ? contentOf(empire as Empire, rules) : null, map = api?.map;
  if (!api || !map) return null;
  const named = map.list.flatMap((a, i) => (api.has(i) ? [{ id: `area:${a.id}`, name: areaName(a), ...map.middle(i) }] : []));
  const charted = api.charted.map((i) => ({ id: `area:${map.list[i]!.id}`, name: areaName(map.list[i]!), ...map.middle(i) }));
  return { named, charted, count: lines.line('areas.count', { n: named.length, of: map.list.length }) };
}
