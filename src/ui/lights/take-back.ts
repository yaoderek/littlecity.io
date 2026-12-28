// What she takes back, and what comes back of it (Home 40). Owner: Home (src/ui/lights).
//
// Derek, 2026-12-25: "Undoing a build should give you the block back, especially on a house or on a special building, like
// right-clicking on the right special building should give you the block."
//
//   which    a building is what is drawn, not the squares it stands on: her pieces as boxes in the world as high as their
//            drawings, a building laid whole (or a Lighthouse of three storeys) one thing. The nearest under the pointer is
//            the one meant; a tree or a hill before it hides it.
//   back     what a taking back gives flies from where it stood to its place on the bar as a small picture: a special
//            building's own, a Block for each Block. It is hers at once; the pictures only tell it.

import { below, CELL_H, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { PlacedKind } from '@/core/kinds';
import type { Vec3 } from '@/core/mat4';
import { isWhole, wholeAt } from '@/core/whole';
import type { World } from '@/core/world';
import { slipCells } from '@/empire/lights/sea/boatyard';
import type { LifeStage } from '@/life/api';
import { rayBox, type Box3 } from '@/life/lights/ships/yard-hover';
import { soundAt } from '@/life/lights/sound/hooks';
import { deltaBetween } from '@/world/delta';
import { el } from '../dom';
import { icon } from '../icons';
import { drawerOf, type ItemId } from '../pieces';
import { blockIcon } from './block-icon';
import { SPECIAL } from './words';
import './take-back.css';

/** One building of hers: every cell that goes when it is taken back, and how it stands in the world. */
export interface Standing {
  kind: PlacedKind;
  cell: CellKey;
  cells: readonly CellKey[];
  boxes: readonly Box3[];
}

/** How high each is drawn over the floor of its top storey (world units); one laid whole: over its ground, square by square from its middle out. */
const HIGH: Partial<Record<PlacedKind, number>> = { stall: 1.25, fountain: 1.1, cannon: 0.95, longgun: 1.1, greatgun: 1.15, mortar: 0.85, greatmortar: 1, monument: 2.1, windmill: 1.9, lighthouse: 1.8 };
const WHOLE_HIGH: Partial<Record<PlacedKind, readonly [middle: number, edge: number]>> = {
  sawpit: [1.05, 1.05], quarry: [1.4, 1.4], brickworks: [1.95, 1.95], factory: [2.2, 2.2], marketpost: [1.25, 1.25], countinghouse: [3.2, 3.2],
  glassworks: [2.2, 2.2], exchange: [3.9, 2.7], mint: [3, 2.9], rocketworks: [2, 1.8], charthouse: [2.7, 2.6], fishmarket: [2.7, 2.3], boatyard: [1.8, 1.4], greatmarket: [5, 3.4], drydock: [2.1, 1.7], seafort: [6, 3], runway: [0.7, 0.7],
};
/** These stand storey on storey and are one building. */
const STACKS = new Set<PlacedKind>(['windmill', 'lighthouse']);
/** A roof over the top storey of a house: this much in from its walls, this high. */
const EAVES = 0.12, ROOF = 0.6;

const box = (c: CellKey, high: number, inset = 0, from = 0): Box3 => {
  const x = keyX(c), y = keyY(c) * CELL_H, z = keyZ(c);
  return { x0: x + inset, y0: y + from, z0: z + inset, x1: x + 1 - inset, y1: y + high, z1: z + 1 - inset };
};

/** Her buildings as they stand: `hers` her own pieces of this world. Ruins are left to the click on their own square. */
export function standingOf(world: World, hers: readonly CellKey[]): Standing[] {
  const out: Standing[] = [], seen = new Set<CellKey>();
  // (Those laid whole first: a Boatyard's slip is its own, not so many Docks.)
  const whole = (c: CellKey): boolean => isWhole(world.blocks.get(c)?.kind ?? '');
  for (const c of [...hers.filter(whole), ...hers.filter((c) => !whole(c))]) {
    const b = world.blocks.get(c);
    if (!b || seen.has(c) || b.kind === 'tree') continue;
    if (isWhole(b.kind)) {
      const cells = wholeAt(world.blocks, c), [middle, edge] = WHOLE_HIGH[b.kind] ?? [1.2, 1.2];
      let x = 0, z = 0;
      for (const k of cells) [x, z] = [x + (keyX(k) + 0.5) / cells.length, z + (keyZ(k) + 0.5) / cells.length];
      for (const k of cells) seen.add(k);
      const boxes = cells.map((k) => box(k, Math.hypot(keyX(k) + 0.5 - x, keyZ(k) + 0.5 - z) < 1.3 ? middle : edge));
      // (Sea 43) A Boatyard's slip came with it, and goes with it.
      const first = cells.find((k) => world.blocks.get(k)!.color === 0);
      const slip = b.kind === 'boatyard' && first !== undefined ? slipCells(first, b.rot).filter((k) => world.blocks.get(k)?.kind === 'dock') : [];
      for (const k of slip) seen.add(k);
      out.push({ kind: b.kind, cell: c, cells: [...cells, ...slip], boxes: [...boxes, ...slip.map((k) => box(k, CELL_H))] });
    } else if (STACKS.has(b.kind)) {
      const x = keyX(c), z = keyZ(c), at = (y: number): CellKey | null => (y < 0 ? null : world.blocks.get(key(x, y, z))?.kind === b.kind ? key(x, y, z) : null);
      let foot = keyY(c), top = foot;
      while (at(foot - 1) !== null) foot--;
      while (at(top + 1) !== null) top++;
      const cells: CellKey[] = [];
      for (let y = top; y >= foot; y--) cells.push(key(x, y, z));
      for (const k of cells) seen.add(k);
      out.push({ kind: b.kind, cell: key(x, foot, z), cells, boxes: [box(key(x, foot, z), (top - foot) * CELL_H + HIGH[b.kind]!)] });
    } else {
      const over = world.blocks.has(key(keyX(c), keyY(c) + 1, keyZ(c))), high = HIGH[b.kind];
      const boxes = [box(c, high ?? CELL_H)];
      if (high === undefined && !over && b.kind === 'house') boxes.push(box(c, CELL_H + ROOF, EAVES, CELL_H));
      out.push({ kind: b.kind, cell: c, cells: [c], boxes });
    }
  }
  return out;
}

/** The nearest of them a ray meets before `limit` (world units along it), or null. */
export function standingUnder(all: readonly Standing[], ray: { origin: Vec3; dir: Vec3 }, limit = Infinity): Standing | null {
  const l = Math.hypot(...ray.dir) || 1;
  const o = { x: ray.origin[0], y: ray.origin[1], z: ray.origin[2] }, d = { x: ray.dir[0] / l, y: ray.dir[1] / l, z: ray.dir[2] / l };
  let best: Standing | null = null, near = limit + 0.02;
  for (const s of all)
    for (const b of s.boxes) {
      const t = rayBox(o, d, b);
      if (t !== null && t < near) [best, near] = [s, t];
    }
  return best;
}

/** The last thing she laid that stands, or null: what an undo takes up when nothing is kept of how the town came to be (a town opened again). */
export function lastLaid(world: World, hers: readonly CellKey[]): Standing | null {
  let last: CellKey | null = null, seq = -Infinity;
  for (const c of hers) {
    const b = world.blocks.get(c);
    if (b && !b.ruin && b.kind !== 'tree' && b.seq > seq) [last, seq] = [c, b.seq];
  }
  return last === null ? null : (standingOf(world, hers).find((s) => s.cells.includes(last!)) ?? null);
}

/** What went between two worlds: her special buildings by kind and place, and the places of the rest of her pieces. */
export function wentBetween(was: World, now: World, hers: (b: { seq: number }) => boolean, all: () => readonly CellKey[]): { specials: { kind: PlacedKind; at: CellKey }[]; blocks: CellKey[] } {
  const out = { specials: [] as { kind: PlacedKind; at: CellKey }[], blocks: [] as CellKey[] };
  for (const c of deltaBetween(was, now)?.cells ?? all()) {
    const b = was.blocks.get(c);
    if (!b || b.ruin || now.blocks.get(c)?.seq === b.seq || !hers(b)) continue;
    // (A storey on its own kind was a Block.)
    if (!SPECIAL.has(b.kind) || (STACKS.has(b.kind) && was.blocks.get(below(c))?.kind === b.kind)) out.blocks.push(c);
    else if (!isWhole(b.kind) || b.color === 0) out.specials.push({ kind: b.kind, at: c });
  }
  return out;
}

const FLY_MS = 620, GAP_MS = 55, SIZE = 36;
/** The most pictures at once: a street undone is a handful of Blocks, not a swarm. */
const MOST = 9;

export interface TakeBack {
  readonly el: HTMLElement;
  /** Her building under this ray, nearer than what the click's own pick met; null: none. */
  under(world: World, ray: { origin: Vec3; dir: Vec3 }, limit?: number): Standing | null;
  /** These come back to the bar, from where they stood. */
  specials(all: readonly { kind: PlacedKind; at: CellKey }[]): void;
  blocks(n: number, from: readonly CellKey[]): void;
  dispose(): void;
}

export function createTakeBack(o: {
  stage: LifeStage;
  /** Her own pieces of a world. */
  hers(world: World): readonly CellKey[];
  worldToScreen(p: Vec3): readonly [number, number];
  root(): HTMLElement | null;
  tray(): HTMLElement | null;
}): TakeBack {
  const layer = el('div', { class: 'lc-take-back', attrs: { 'data-ui': 'take-back', 'aria-hidden': 'true' } });
  let known: { world: World; all: Standing[] } | null = null;
  let free = 0, gone = false;
  const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = (n: Element | null | undefined): HTMLElement | null => (n && n.getClientRects().length > 0 ? (n as HTMLElement) : null);
  const bump = (n: HTMLElement): void => {
    n.classList.remove('lc-bump');
    void n.offsetWidth;
    n.classList.add('lc-bump');
  };
  /** One picture from a place in the town to a place on the bar; `i`: its turn in the row of them. */
  const fly = (pic: string, from: CellKey, to: () => HTMLElement | null, i: number): void => {
    const target = to(), root = o.root();
    if (!target || !root) return;
    const landed = (): void => {
      if (gone) return;
      const n = to();
      if (n) bump(n);
      soundAt(o.stage, 'hammer', null, { gain: 0.7, rate: 1.25 + 0.05 * (i % 6) });
    };
    const now = performance.now(), wait = Math.max(0, free - now);
    free = now + wait + GAP_MS;
    if (reduced()) return void window.setTimeout(landed, wait);
    const b = root.getBoundingClientRect(), r = target.getBoundingClientRect();
    const [x0, y0] = o.worldToScreen([keyX(from) + 0.5, (keyY(from) + 0.6) * CELL_H, keyZ(from) + 0.5]);
    const x1 = r.left - b.left + r.width / 2, y1 = r.top - b.top + r.height / 2;
    const n = el('div', { class: 'lc-take-back-pic', html: pic });
    layer.append(n);
    const at = (x: number, y: number, s: number, turn = 0): string => `translate(${(x - SIZE / 2).toFixed(1)}px, ${(y - SIZE / 2).toFixed(1)}px) scale(${s}) rotate(${turn}deg)`;
    const lean = i % 2 ? 9 : -9;
    const a = n.animate(
      [
        { transform: at(x0, y0, 0.3), opacity: 0, easing: 'cubic-bezier(0.2, 0.9, 0.4, 1.3)' },
        { transform: at(x0, y0 - 34, 1.35, lean), opacity: 1, offset: 0.3, easing: 'cubic-bezier(0.5, 0, 0.75, 0.6)' },
        { transform: at(x1, y1, 0.85), opacity: 1 },
      ],
      { duration: FLY_MS, delay: wait, fill: 'both' },
    );
    let done = false;
    const end = (): void => {
      if (done) return;
      done = true;
      n.remove();
      landed();
    };
    a.addEventListener('finish', end);
    window.setTimeout(end, wait + FLY_MS + 300);
  };
  const button = (kind: PlacedKind) => (): HTMLElement | null =>
    seen(o.tray()?.querySelector(`.lc-item[data-item="${kind}"]`)) ?? seen(o.tray()?.querySelector(`[role="tab"][data-drawer="${drawerOf(kind as ItemId, true)}"]`)) ?? seen(o.tray());
  const tile = (): HTMLElement | null => seen(o.tray()?.querySelector('[data-ui="blocks-open"]')) ?? seen(o.tray());
  return {
    el: layer,
    under(world, ray, limit) {
      if (known?.world !== world) known = { world, all: standingOf(world, o.hers(world)) };
      return standingUnder(known.all, ray, limit);
    },
    specials(all) {
      all.slice(0, MOST).forEach((s, i) => fly(icon(s.kind), s.at, button(s.kind), i));
    },
    blocks(n, from) {
      if (!from.length) return;
      for (let i = 0; i < Math.min(n, MOST); i++) fly(blockIcon('lc-icon'), from[i % from.length]!, tile, i);
    },
    dispose() {
      gone = true;
      layer.remove();
    },
  };
}
