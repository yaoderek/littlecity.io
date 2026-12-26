// (Home 31) The pointer resting on a building of hers in the town: a small label over it with its name and what it makes
// ("Shop · 14 gold a minute", "Homes: 4 people", "Tower · Defends"). Owner: UI.
//
// After a short rest of the pointer, gone at once as it leaves the building; on a phone, a tap. Never while a piece is in
// hand, a card is open or the map is up, nor over what has its own tag (a block works, the market, the shipyard, her
// ships). The label is the shipyard's (`.lc-yard-tag`), and lets every click through. What it says is the rules'
// (`Empire.tells`), asked once a rest; each frame it only keeps its place over the building.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire, Tells } from '@/empire/lights-api';
import type { ShapePlan } from '@/resolve/plan';
import type { Vec3 } from '@/core/mat4';
import { STEP } from '@/empire/lights/home/tuning';
import { el } from '../../dom';
import { pickCell } from '../../pick';
import { kindName, rateNumber } from '../words';
import { roadsText } from './roads-ui';
import lines from './tells.lines';
import { makesText, trim } from './works-ui';

/** The pointer still this long, a moment (ms); it may tremble this much (px); a tap's label stays up this long (ms). */
const REST = 380, STILL = 4, TAPPED = 3200;
/** The roof above a building's highest cell (world units). */
const ROOF = 0.75;

export interface TellsUi {
  readonly el: HTMLElement;
  at(x: number | null, y?: number): void;
  /** A tap at (x, y) that nothing else took: its label, or none. */
  tap(ray: { origin: Vec3; dir: Vec3 }): void;
  /** `free`: nothing in hand, no card open; `clear` (asked only when a label is up or due): no other tag under the pointer. */
  frame(o: { free: boolean; clear(): boolean }): void;
  /** (Home 39) The squares of the building whose label is up; null: none. */
  told(): ReadonlySet<CellKey> | null;
  dispose(): void;
}

/** The label's words. */
export function tellsText(x: Tells): string {
  if (x.people > 0) return lines.line('tells.people', { n: x.people });
  const name = x.kind === 'keep' || x.kind === 'cannon' || x.kind === 'tower' || x.kind === 'wall' ? lines.line(`tells.${x.kind}`) : kindName(x.kind);
  const does = x.defends ? lines.line('tells.defends') : x.blocks > 0 ? makesText({ gold: 0, blocks: x.blocks }) : x.gold > 0 ? lines.line('tells.gold', { n: rateNumber(x.gold) }) : '';
  return does ? `${name} · ${does}` : name;
}

/**
 * (Home 38) Why it pays what it pays, under its name: "×2.5 for 1 town and 2 lighthouses"; before the first of either, what
 * would make it more. '' for what pays no gold, and while she has not sailed yet.
 */
export function reachText(x: Tells, sails: boolean): string {
  if (!x.reach) return '';
  const { towns, lights, times } = x.reach;
  if (towns + lights === 0) return sails ? lines.line('tells.reach-none') : '';
  // (What is nought is left out: "1 lighthouse lit: ×1.2".)
  if (towns === 0) return lines.line('tells.reach-lights', { n: lights, k: trim(times) });
  if (lights === 0) return lines.line('tells.reach-towns', { n: towns, k: trim(times) });
  return lines.line('tells.reach', { k: trim(times), towns: lines.line('tells.towns', { n: towns }), lights: lines.line('tells.lights', { n: lights }) });
}

/**
 * (Home 39) What makes it, line by line, under what it pays: its own pay, the houses its roads bring, her reach. Only its own pay and
 * nothing more: no line (the first already says it).
 */
export function whyText(x: Tells, sails: boolean): string[] {
  const out: string[] = [], roads = x.roads, reach = reachText(x, sails);
  if (x.own !== undefined && ((roads?.houses ?? 0) > 0 || (x.reach?.times ?? 1) > 1)) out.push(lines.line('tells.own', { n: rateNumber(x.own) }));
  if (roads) out.push(roadsText(roads.houses, roads.most, roads.adds, STEP));
  if (reach) out.push(reach);
  return out;
}

export function createTellsUi(o: { empire(): Empire; plans(): { world: World; shape: ShapePlan }; worldToScreen(p: Vec3): readonly [number, number]; screenToRay(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined }): TellsUi {
  const tag = el('div', { class: 'lc-yard-tag lc-tells', attrs: { 'data-ui': 'tells', hidden: '' } });
  let pointer: { x: number; y: number } | null = null;
  let since = 0, asked = false, until = Infinity;
  /** What is told of now: its cells, and the point over its roof. */
  let on: { cells: ReadonlySet<CellKey>; top: Vec3 } | null = null;

  const hide = (): void => {
    if (!on) return;
    on = null;
    tag.hidden = true;
  };
  const cellAt = (ray: { origin: Vec3; dir: Vec3 } | undefined): CellKey | null => {
    if (!ray) return null;
    const { world, shape } = o.plans(), pick = pickCell(ray, world, shape.terrain);
    // (A field lies on the ground: the square over the ground hit.)
    return !pick || pick.hit === 'water' ? null : pick.hit === 'block' ? pick.cell : pick.target;
  };
  const show = (cell: CellKey | null): void => {
    if (cell === null) return hide();
    const { shape } = o.plans(), id = shape.structureAt.get(cell) ?? null, st = id === null ? undefined : shape.structures.get(id);
    const x = o.empire().tells?.(cell, id, st?.cells ?? [cell]);
    if (!x) return hide();
    // (Over the highest of it, by the middle of its ground: a field of many squares by the one pointed at.)
    const wide = x.cells.length > 24 ? [cell] : x.cells;
    let y = 0, sx = 0, sz = 0;
    for (const c of wide) [y, sx, sz] = [Math.max(y, keyY(c)), sx + keyX(c) + 0.5, sz + keyZ(c) + 0.5];
    on = { cells: new Set([cell, ...x.cells, ...(st?.cells ?? [])]), top: [sx / wide.length, (y + 1) * CELL_H + ROOF, sz / wide.length] };
    const text = tellsText(x), why = whyText(x, o.empire().boat.repaired);
    if (tag.textContent !== text + why.join('')) tag.replaceChildren(el('span', { text }), ...why.map((w) => el('small', { text: w })));
    tag.hidden = false;
  };

  return {
    el: tag,
    at(x, y = 0) {
      if (x === null) {
        // (A finger lifted ends a hover too: the tap's label stays its time.)
        pointer = null;
        if (until === Infinity) hide();
        return;
      }
      if (pointer && Math.hypot(pointer.x - x, pointer.y - y) < STILL) return;
      pointer = { x, y };
      since = performance.now();
      asked = false;
      until = Infinity;
      if (!on) return;
      const c = cellAt(o.screenToRay(x, y));
      if (c === null || !on.cells.has(c)) hide();
      else asked = true;
    },
    tap(ray) {
      show(cellAt(ray));
      asked = true;
      until = on ? performance.now() + TAPPED : Infinity;
    },
    frame({ free, clear }) {
      if (!free) {
        hide();
        since = performance.now();
        asked = false;
        return;
      }
      const now = performance.now();
      if (on && now > until) hide();
      if (!asked && pointer && now - since > REST) {
        asked = true;
        show(cellAt(o.screenToRay(pointer.x, pointer.y)));
      }
      if (!on) return;
      if (!clear()) return hide();
      const [x, y] = o.worldToScreen(on.top), at = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      if (tag.style.transform !== at) tag.style.transform = at;
    },
    told: () => on?.cells ?? null,
    dispose: () => tag.remove(),
  };
}
