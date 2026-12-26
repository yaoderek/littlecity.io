// Roads bring customers, as she sees it (Home 39). Owner: Home.
//
//   a House or a road in hand     every road that serves a building that sells glows, with a small light over each house on it (drawn
//                                 by src/life/lights/home/roads/), and by each of those buildings stands its line: "12 houses by
//                                 road: +60%", and what this house or road would add, "+5%"
//   the pointer on such a building   its own roads and houses alone (its label says the line: ./tells-ui.ts)
//   a house joined                "+5%" lifts off each building it serves, and the gold a minute counts up; her first ever, larger
//
// What is joined is the rules' (`Empire.served`): a list that is another only when a road, a house or a shop changed.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { Empire, Served } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { lightRoads, type RoadsShown } from '@/life/lights/home/roads/shown';
import { el } from '../../dom';
import lines from './tells.lines';

/** Lines beside buildings at once (every one this piece would join; else the nearest few), "+5%"s at once; a new town is looked at this long before anything lifts off it (ms). */
const LINES = 7, CALM = 2, LIFTS = 12, SETTLES = 1500;
/** Between one "+5%" and the next one further off (ms), and how long one takes. */
const STEP_MS = 70, LIFT_MS = 1250, FIRST_MS = 2000;
const ROOF = 0.75;
/** What in hand has to do with roads. */
const ROADS: ReadonlySet<string> = new Set(['path', 'plaza', 'stairs']);
export const joinsRoads = (item: string | null): 'house' | 'road' | null => (item === 'house' ? 'house' : item !== null && ROADS.has(item) ? 'road' : null);

export interface RoadsUi {
  readonly el: HTMLElement;
  /** The squares the piece in hand would be laid on (null: over nothing). */
  over(cells: readonly CellKey[] | null): void;
  /** `item`: what is in hand; `pointed`: the squares of the building whose label is up. */
  frame(o: { item: string | null; pointed: ReadonlySet<CellKey> | null; map: boolean }): void;
  dispose(): void;
}

const roofOf = (cells: readonly CellKey[]): Vec3 => {
  let y = 0, x = 0, z = 0;
  for (const c of cells) [y, x, z] = [Math.max(y, keyY(c)), x + keyX(c) + 0.5, z + keyZ(c) + 0.5];
  return [x / cells.length, (y + 1) * CELL_H + ROOF, z / cells.length];
};
const percent = (k: number): number => Math.round(k * 100);
/** "12 houses by road: +60%"; none yet: what each would add. */
export function roadsText(houses: number, most: number, adds: number, step: number): string {
  const n = Math.min(houses, most);
  return n === 0 ? lines.line('tells.roads-none', { p: percent(step) }) : lines.line(n < most ? 'tells.roads' : 'tells.roads-full', { n, p: percent(adds) });
}

export function createRoadsUi(o: { empire(): Empire; stage: LifeStage; worldToScreen(p: Vec3): readonly [number, number]; step: number; grew(first: boolean): void }): RoadsUi {
  const root = el('div', { class: 'lc-roads', attrs: { 'aria-hidden': 'true' } });
  const tags = Array.from({ length: LINES }, () => {
    const text = el('span'), more = el('b');
    const node = el('div', { class: 'lc-yard-tag lc-roads-tag', attrs: { hidden: '' } }, [text, more]);
    root.append(node);
    return { node, text, more };
  });
  let game: Empire | null = null, since = 0;
  let was: ReadonlyMap<string, number> | null = null, list: readonly Served[] = [];
  let cells: readonly CellKey[] | null = null, asked = '', would: ReadonlyMap<string, number> = new Map();
  let shown: RoadsShown | null = null, shownFor = '';
  const lifts: { node: HTMLElement; at: Vec3; from: number; until: number }[] = [];

  /** Someone was joined: "+5%" off each building that has more houses than it had, the nearest to the new house first. */
  const joined = (now: number): void => {
    const next = new Map(list.map((s) => [s.key, s.adds]));
    if (was && now - since > SETTLES) {
      const more = list.filter((s) => s.adds - (was!.get(s.key) ?? 0) > 0.001);
      const first = ![...was.values()].some((k) => k > 0) && more.length > 0;
      const by = cells?.length ? roofOf(cells) : null;
      const far = (s: Served): number => (by ? Math.hypot(roofOf(s.cells)[0] - by[0], roofOf(s.cells)[2] - by[2]) : 0);
      more.sort((a, b) => far(a) - far(b));
      more.slice(0, LIFTS).forEach((s, i) => {
        const long = first ? FIRST_MS : LIFT_MS, node = el('div', { class: `lc-road-lift${first ? ' lc-road-first' : ''}`, text: `+${percent(s.adds - (was!.get(s.key) ?? 0))}%` });
        node.style.animationDelay = `${i * STEP_MS}ms`;
        root.append(node);
        lifts.push({ node, at: roofOf(s.cells), from: now, until: now + long + i * STEP_MS });
      });
      if (more.length) o.grew(first);
    }
    was = next;
  };
  const place = (node: HTMLElement, x: number, y: number): void => {
    const at = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (node.style.transform !== at) node.style.transform = at;
  };
  const light = (what: string, of: () => readonly Served[]): void => {
    if (what === shownFor && shown) return;
    [shownFor, shown] = [what, { served: of() }];
    lightRoads(o.stage, shown);
  };
  let version = 0;

  return {
    el: root,
    over(c) {
      cells = c;
    },
    frame({ item, pointed, map }) {
      const e = o.empire(), now = performance.now();
      if (e !== game) [game, since, was, list, asked] = [e, now, null, [], ''];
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
      const what = map ? null : joinsRoads(item);
      let used = 0;
      if (what) {
        const ask = `${version}:${what}:${cells?.length ?? 0}:${cells?.[0] ?? ''}:${cells?.at(-1) ?? ''}`;
        if (ask !== asked) [asked, would] = [ask, (cells?.length ? e.wouldServe?.(cells, what) : undefined) ?? new Map()];
        light(`all:${version}`, () => list.filter((s) => s.road.length > 0));
        // Its lines: what this one would join first, then the nearest to it; never one over another.
        const by = cells?.length ? roofOf(cells) : null, boxes: [number, number, number, number][] = [];
        const W = root.clientWidth || window.innerWidth, H = root.clientHeight || window.innerHeight;
        const mid = (at: Vec3): readonly [number, number] => o.worldToScreen(at), off = (at: Vec3): number => Math.hypot(mid(at)[0] - W / 2, mid(at)[1] - H / 2);
        const near = list
          .filter((s) => s.road.length > 0 || would.has(s.key))
          .map((s) => ({ s, at: roofOf(s.cells), plus: would.get(s.key) ?? 0 }))
          .map((q) => ({ ...q, far: by ? Math.hypot(q.at[0] - by[0], q.at[2] - by[2]) : off(q.at) }))
          .sort((a, b) => Number(b.plus > 0) - Number(a.plus > 0) || a.far - b.far);
        const some = near.some((q) => q.plus > 0);
        for (const q of near) {
          if (used >= (some ? LINES : CALM) || (some && q.plus === 0)) break;
          const [x, y] = o.worldToScreen(q.at);
          if (!(x > 40 && x < W - 40 && y > 50 && y < H - 60)) continue;
          const t = tags[used]!, text = roadsText(q.s.houses.length, q.s.most, q.s.adds, o.step), more = q.plus > 0 ? `+${percent(q.plus)}%` : '';
          if (t.text.textContent !== text) t.text.textContent = text;
          if (t.more.textContent !== more) t.more.textContent = more;
          const wide = (text.length + more.length) * 7.2 + 22, box: [number, number, number, number] = [x - wide / 2, y - 36, x + wide / 2, y - 6];
          if (boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
          boxes.push(box);
          place(t.node, x, y);
          t.node.hidden = false;
          used++;
        }
      } else {
        const one = pointed && !map ? list.find((s) => s.road.length > 0 && s.cells.some((c) => pointed.has(c))) : undefined;
        if (one) light(`${one.key}:${version}`, () => [one]);
        else if (shown) {
          shown = null;
          lightRoads(o.stage, null);
        }
      }
      for (let i = used; i < LINES; i++) if (!tags[i]!.node.hidden) tags[i]!.node.hidden = true;
    },
    dispose() {
      lightRoads(o.stage, null);
      root.remove();
    },
  };
}
