// Customers, as she sees them (Home 39; Home 43). Owner: Home.
//
// Houses near a building that sells are its customers, and a road brings those further off (src/empire/lights/home/roads.ts). In the
// hand that is one figure at the pointer, what the piece would earn here (./works-ui.ts), and as it is laid the same figure lifts
// off it and the gold a minute counts up; her first ever, larger. (Home 47) Her block works gain by houses too: Blocks a minute. (Home 43, Derek 2026-12-29: roads aglow over the town, a light on
// every house and a line of numbers by each shop were "so confusing": gone.)

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { Empire, Served } from '@/empire/lights-api';
import { paint } from '@/life/lights/frame/places';
import { el } from '../../dom';
import { COIN } from '../count';
import { blocksFine, rateText } from '../words';
import lines from './tells.lines';

/** A new town is looked at this long before anything lifts off it (ms); how long one takes, and her first. */
const SETTLES = 1500, LIFT_MS = 1250, FIRST_MS = 2000;
/** A piece laid this long ago is not what joined someone now (ms). */
const FRESH = 1500;
const ROOF = 0.75;
/** What in hand brings customers. */
const ROADS: ReadonlySet<string> = new Set(['path', 'plaza', 'stairs']);
export const joinsRoads = (item: string | null): 'house' | 'road' | null => (item === 'house' ? 'house' : item !== null && ROADS.has(item) ? 'road' : null);

export interface Gain {
  gold: number;
  blocks: number;
}
const NOTHING: Gain = { gold: 0, blocks: 0 };
const BLOCK = paint('blocks', 'lc-works-block');
/** "+6/min" with a coin, "+0.05/min" with a Block, or both; what is lost, with a minus. */
export const gainHtml = (g: Gain): string => {
  const one = (pic: string, n: number, text: (n: number) => string): string => (n === 0 ? '' : n > 0 ? `${pic}<span>${text(n)}</span>` : `${pic}<span class="lc-pays-less">−${text(-n).replace(/^\+/, '')}</span>`);
  return one(COIN, g.gold, rateText) + one(BLOCK, g.blocks, blocksFine);
};

export interface RoadsUi {
  readonly el: HTMLElement;
  /** What the piece in hand would earn on these squares, by the town's houses: gold a second, Blocks a minute (0: nothing; less: it cuts a road). */
  earns(item: string, cells: readonly CellKey[]): Gain;
  /** The piece in hand was laid: what it was said to earn may lift off it, once the town's houses are told anew. */
  laid(): void;
  frame(o: { map: boolean }): void;
  dispose(): void;
}

const roofOf = (cells: readonly CellKey[]): Vec3 => {
  let y = 0, x = 0, z = 0;
  for (const c of cells) [y, x, z] = [Math.max(y, keyY(c)), x + keyX(c) + 0.5, z + keyZ(c) + 0.5];
  return [x / cells.length, (y + 1) * CELL_H + ROOF, z / cells.length];
};
const percent = (k: number): number => Math.round(k * 100);
/** "12 houses buy here: +60%", or `help` a works; none yet: what each would add. */
export function roadsText(houses: number, most: number, adds: number, step: number, works = false): string {
  const n = Math.min(houses, most);
  if (n === 0) return lines.line('tells.roads-none', { p: percent(step) });
  return lines.line(works ? (n < most ? 'tells.helps' : 'tells.helps-full') : n < most ? 'tells.roads' : 'tells.roads-full', { n, p: percent(adds) });
}

export function createRoadsUi(o: { empire(): Empire; worldToScreen(p: Vec3): readonly [number, number]; grew(first: boolean): void }): RoadsUi {
  const root = el('div', { class: 'lc-roads', attrs: { 'aria-hidden': 'true' } });
  let game: Empire | null = null, since = 0;
  let was: ReadonlyMap<string, number> | null = null, list: readonly Served[] = [];
  /** The figure in the hand now (null: nothing), that of the piece just laid, and what was asked for. */
  let last: { gain: Gain; at: Vec3 } | null = null, laid: { gain: Gain; at: Vec3; when: number } | null = null, asked = '', gain = NOTHING, version = 0;
  const lifts: { node: HTMLElement; at: Vec3; until: number }[] = [];

  /** Someone was joined: what it brings lifts off the piece laid. */
  const joined = (now: number): void => {
    const next = new Map(list.map((s) => [s.key, s.adds]));
    if (was && now - since > SETTLES && list.some((s) => s.adds - (was!.get(s.key) ?? 0) > 0.001)) {
      const first = ![...was.values()].some((k) => k > 0);
      if (laid && now - laid.when < FRESH) {
        const node = el('div', { class: `lc-road-lift${first ? ' lc-road-first' : ''}`, html: gainHtml(laid.gain) });
        root.append(node);
        lifts.push({ node, at: laid.at, until: now + (first ? FIRST_MS : LIFT_MS) });
      }
      o.grew(first);
    }
    laid = null;
    was = next;
  };

  return {
    el: root,
    earns(item, cells) {
      const e = o.empire(), what = joinsRoads(item);
      if (!what || !cells.length) return NOTHING;
      const ask = `${version}:${what}:${cells.length}:${cells[0]}:${cells.at(-1)}`;
      if (ask !== asked) [asked, gain] = [ask, e.wouldEarn?.(cells, what) ?? NOTHING];
      last = gain.gold > 0 || gain.blocks > 0 ? { gain, at: roofOf(cells) } : null;
      return gain;
    },
    laid() {
      laid = last && { ...last, when: performance.now() };
      last = null;
    },
    frame({ map }) {
      const e = o.empire(), now = performance.now();
      if (e !== game) [game, since, was, list, asked, last, laid] = [e, now, null, [], '', null, null];
      const fresh = e.served?.() ?? [];
      if (fresh !== list) {
        list = fresh;
        version++;
        joined(now);
      }
      for (let i = lifts.length - 1; i >= 0; i--) {
        const l = lifts[i]!;
        if (now > l.until || map) {
          l.node.remove();
          lifts.splice(i, 1);
          continue;
        }
        const [x, y] = o.worldToScreen(l.at);
        l.node.style.left = `${Math.round(x)}px`;
        l.node.style.top = `${Math.round(y)}px`;
      }
    },
    dispose() {
      root.remove();
    },
  };
}
