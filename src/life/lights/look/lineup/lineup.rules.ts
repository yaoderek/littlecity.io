// (Look 02) The ship lineup: every ship of the Empire laid side by side on open water, so their drawings are judged
// together (the ship artist's bench, opened only by its prepared scenes). Owner: Look. Pure: it only holds where the
// row lies and how the wind is played on it; ./lineup.show.ts draws it.
//
// Its bag (`state.content.lineup`): where the row's middle lies (columns), which way the ships head (radians, the
// drawing's yaw), which ships (`group`) and how their sails are played (`mode`: full and drawing, luffing head to
// wind, or the two in turn every few seconds).

import { defineRules } from '@/empire/lights/shared/content';
import { ITEMS_DRAWN, type DrawnItem } from '@/parts/actors/ships/items';

export type LineupGroup = 'hers' | 'others' | 'all' | 'iron' | 'boats' | DrawnItem;
export type LineupMode = 'full' | 'luff' | 'cycle';

export interface LineupBag {
  at: { x: number; z: number; yaw: number } | null;
  group: LineupGroup;
  mode: LineupMode;
}

export interface Lineup {
  readonly at: { x: number; z: number; yaw: number } | null;
  readonly group: LineupGroup;
  readonly mode: LineupMode;
  /** Lays the row with its middle at (x, z), the ships heading `yaw` (a prepared scene). */
  lay(x: number, z: number, yaw: number, group: LineupGroup, mode: LineupMode): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const GROUPS: readonly LineupGroup[] = ['hers', 'others', 'all', 'iron', 'boats', ...(Object.keys(ITEMS_DRAWN) as DrawnItem[])];
const MODES: readonly LineupMode[] = ['full', 'luff', 'cycle'];

export default defineRules<LineupBag, Lineup>({
  name: 'lineup',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const at = o.at as Record<string, unknown> | null | undefined;
    return {
      at: at && typeof at === 'object' ? { x: num(at.x, 0), z: num(at.z, 0), yaw: num(at.yaw, 0) } : null,
      group: GROUPS.includes(o.group as LineupGroup) ? (o.group as LineupGroup) : 'all',
      mode: MODES.includes(o.mode as LineupMode) ? (o.mode as LineupMode) : 'full',
    };
  },
  install({ bag }) {
    return {
      tick: () => false,
      api: {
        get at() {
          return bag.at;
        },
        get group() {
          return bag.group;
        },
        get mode() {
          return bag.mode;
        },
        lay(x, z, yaw, group, mode) {
          bag.at = { x, z, yaw };
          bag.group = group;
          bag.mode = mode;
        },
      },
    };
  },
});
