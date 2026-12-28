// (Home 31) The pointer resting on a building of hers in the town: a small label over it with its name and what it makes
// ("Shop · 14 gold a minute", "Homes: 4 people", "Tower · Defends"). Owner: UI.
//
// After a short rest of the pointer, gone at once as it leaves the building; on a phone, a tap. Never while a piece is in
// hand, a card is open or the map is up, nor over what has its own tag (a block works, the market, the shipyard, her
// ships). The label is the shipyard's (`.lc-yard-tag`), and lets every click through;
// (Fighting 40) one with an offer on it (a gun's upgrade) has a button, and waits for the pointer to come to it. What it says is the rules'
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
import { contentOf } from '@/empire/lights/shared/content';
import makersLines from '@/life/lights/towns/makers/makers.lines';
import makersRules, { isMaker, type MakerNow } from '@/life/lights/towns/makers/makers.rules';
import { roadsText } from './roads-ui';
import lines from './tells.lines';
import { makesText, trim } from './works-ui';

/** The pointer still this long, a moment (ms); it may tremble this much (px); a tap's label stays up this long (ms). */
const REST = 380, STILL = 4, TAPPED = 3200;
/** The roof above a building's highest cell (world units). */
const ROOF = 0.75;

/** (Fighting 40) What a click on the building told of buys: a gun's next step. */
export interface TellsOffer {
  label: string;
  /** What it gains, in a few words. */
  gain: string;
  can: boolean;
  /** True: bought. */
  act(): boolean;
}
/** (Fighting 40) An offer's label waits this long (ms) for the pointer on its way from the building up to it. */
const GRACE = 420;

export interface TellsUi {
  readonly el: HTMLElement;
  /** (Fighting 40) A click at the pointer on the building whose offer is up: taken, the offer is bought (or she is short of gold). */
  click(ray: { origin: Vec3; dir: Vec3 }): boolean;
  /** Its label is up with an offer, and the pointer is on the building. */
  offers(): boolean;
  at(x: number | null, y?: number): void;
  /** A tap at (x, y) that nothing else took: its label, or none. */
  tap(ray: { origin: Vec3; dir: Vec3 }): void;
  /** `free`: nothing in hand, no card open; `clear` (asked only when a label is up or due): no other tag under the pointer. */
  frame(o: { free: boolean; clear(): boolean }): void;
  /** (Home 39) The squares of the building whose label is up; null: none. */
  told(): ReadonlySet<CellKey> | null;
  dispose(): void;
}

/** (Sea 54) What it makes for her ships, and how many lie in store. '' while it has nothing to make. */
export function makesFor(kind: string, m: MakerNow | null): string {
  if (!m || m.idle || !isMaker(kind)) return '';
  if (kind === 'charthouse' && m.has >= m.most) return makersLines.line('makers.chart-waits');
  return makersLines.line(`makers.${kind}`, { n: trim(m.every / 60), has: m.has, most: m.most });
}

/** The label's words. */
export function tellsText(x: Tells): string {
  if (x.people > 0) return lines.line('tells.people', { n: x.people });
  const name = x.kind === 'keep' || x.kind === 'tower' || x.kind === 'wall' ? lines.line(`tells.${x.kind}`) : kindName(x.kind);
  const does = x.defends ? lines.line('tells.defends') : x.blocks > 0 ? makesText({ gold: 0, blocks: x.blocks }) : x.gold > 0 ? lines.line('tells.gold', { n: rateNumber(x.gold) }) : '';
  return does ? `${name} · ${does}` : name;
}

/**
 * (Home 38) Why it pays what it pays, under its name: "12 areas, 1 town, 2 lighthouses: ×2.8"; before the first of any, what
 * would make it more. '' for what pays no gold, and while she has not sailed yet.
 */
export function reachText(x: Tells, sails: boolean): string {
  if (!x.reach) return '';
  const { towns, lights, areas, times } = x.reach;
  if (towns + lights + areas === 0) return sails ? lines.line('tells.reach-none') : '';
  // (Sea 49: one rule, said one way; what is nought is left out.)
  const what = [areas && lines.line('tells.areas', { n: areas }), towns && lines.line('tells.towns', { n: towns }), lights && lines.line('tells.lights', { n: lights })].filter((s): s is string => !!s);
  return lines.line('tells.reach', { k: trim(times), what: what.join(lines.line('tells.and')) });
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

export function createTellsUi(o: { empire(): Empire; plans(): { world: World; shape: ShapePlan }; worldToScreen(p: Vec3): readonly [number, number]; screenToRay(x: number, y: number): { origin: Vec3; dir: Vec3 } | undefined; offer?(cell: CellKey): TellsOffer | null; pointed?(cell: CellKey | null): void }): TellsUi {
  const tag = el('div', { class: 'lc-yard-tag lc-tells', attrs: { 'data-ui': 'tells', hidden: '' } });
  let pointer: { x: number; y: number } | null = null;
  let since = 0, asked = false, until = Infinity, priced = 0;
  /** What is told of now: its cells, and the point over its roof. */
  let on: { cells: ReadonlySet<CellKey>; top: Vec3; cell: CellKey; offer: TellsOffer | null } | null = null;
  /** The pointer is on the label itself; when the label goes, unless it comes to it. */
  let over = false, leaving = Infinity;
  tag.addEventListener('pointerenter', () => ((over = true), (leaving = Infinity)));
  tag.addEventListener('pointerleave', () => ((over = false), (leaving = performance.now() + GRACE)));

  const hide = (): void => {
    leaving = Infinity;
    over = false;
    if (!on) return;
    on = null;
    tag.hidden = true;
    o.pointed?.(null);
  };
  /** The pointer has left the building: its label goes at once, or with an offer on it in a moment. */
  const leave = (): void => {
    if (!on?.offer) return hide();
    if (!over && leaving === Infinity) leaving = performance.now() + GRACE;
  };
  const buy = (): void => {
    if (!on?.offer?.act()) return;
    // (The next step is not offered under the same click.)
    hide();
    asked = true;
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
    on = { cells: new Set([cell, ...x.cells, ...(st?.cells ?? [])]), top: [sx / wide.length, (y + 1) * CELL_H + ROOF, sz / wide.length], cell, offer: x.defends ? (o.offer?.(cell) ?? null) : null };
    draw(x);
    tag.hidden = false;
    priced = performance.now();
    [leaving, over] = [Infinity, false];
    o.pointed?.(cell);
  };
  const draw = (x: Tells): void => {
    if (!on) return;
    const makes = makesFor(x.kind, contentOf(o.empire(), makersRules)?.now(x.kind) ?? null);
    const text = tellsText(x), why = [...(makes ? [makes] : []), ...whyText(x, o.empire().boat.repaired)], f = on.offer, said = `${text}|${why.join('|')}|${f?.label}|${f?.can}`;
    if (tag.dataset['said'] === said) return;
    tag.dataset['said'] = said;
    const up = f && el('button', { class: `lc-text-btn lc-tells-up${f.can ? '' : ' lc-tells-short'}`, text: f.label, attrs: { type: 'button', 'data-ui': 'tells-up' }, on: { click: buy } });
    tag.classList.toggle('lc-tells-offers', !!f);
    tag.replaceChildren(el('span', { text }), ...why.map((w) => el('small', { text: w })), ...(up ? [up, el('small', { text: f.gain })] : []));
  };

  return {
    el: tag,
    at(x, y = 0) {
      if (x === null) {
        // (A finger lifted ends a hover too: the tap's label stays its time.)
        pointer = null;
        if (until === Infinity) leave();
        return;
      }
      if (pointer && Math.hypot(pointer.x - x, pointer.y - y) < STILL) return;
      pointer = { x, y };
      since = performance.now();
      asked = false;
      until = Infinity;
      if (!on) return;
      const c = cellAt(o.screenToRay(x, y));
      if (c === null || !on.cells.has(c)) leave();
      else [asked, leaving] = [true, Infinity];
    },
    click(ray) {
      if (!on?.offer) return false;
      const c = cellAt(ray);
      if (c === null || !on.cells.has(c)) return false;
      buy();
      return true;
    },
    offers: () => !!on?.offer && leaving === Infinity,
    tap(ray) {
      show(cellAt(ray));
      asked = true;
      until = on ? performance.now() + (on.offer ? TAPPED * 2 : TAPPED) : Infinity;
    },
    frame({ free, clear }) {
      if (!free) {
        hide();
        since = performance.now();
        asked = false;
        return;
      }
      const now = performance.now();
      if (on && (now > until || (now > leaving && !over))) hide();
      if (!asked && pointer && now - since > REST) {
        asked = true;
        show(cellAt(o.screenToRay(pointer.x, pointer.y)));
      }
      if (!on) return;
      // (Gold comes in while she looks at it: the button lights as it is enough.)
      if (on.offer && now - priced > 500) {
        priced = now;
        const f = o.offer?.(on.cell) ?? null;
        if (!f) return hide();
        if (f.can !== on.offer.can) {
          on.offer = f;
          tag.querySelector('.lc-tells-up')?.classList.toggle('lc-tells-short', !f.can);
        }
      }
      if (!clear()) return hide();
      const [x, y] = o.worldToScreen(on.top), at = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      if (tag.style.transform !== at) tag.style.transform = at;
    },
    told: () => on?.cells ?? null,
    dispose: () => tag.remove(),
  };
}
