// The recipes the logbook's To try shows (Home 05, 05c; split off the Empire's almanac when it was cut, Slice 03b).
// Owner: Home. Each combination not yet found is drawn as the game draws the finished building, with how to
// make it (its Blocks where they go, each kind in the game's own colours) and the Blocks it brings.

import { prizeNow, recipeOf } from '@/empire/lights/home/discover';
import { discoveryPays } from '@/empire/lights/home/rules';
import { BEFORE_GOLD, PENCIL as PLOT } from '@/empire/lights/home/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { COLLECTION } from '@/guide/collection';
import firstShape, { PAY, SHAPE_ENTRY, shapeOfEntry, type Shape } from '@/life/lights/home/first-shape/first-shape.rules';
import type { RecipePiece } from '@/life/lights/shore/pencil';
import blockKinds, { type BlockKinds } from '@/life/lights/home/block-kinds/block-kinds.rules';
import { PALETTE, RAMPS } from '@/style/palette';
import { pictureUrl } from '../guide';
import type { Empire } from './api';
import './recipes.css';

type RecipeEmpire = Pick<Empire, 'suggestions' | 'knows' | 'teach' | 'snapshot'>;

// Each kind of Block in the game's own colours (src/style/palette.ts, as the tray's pictures use them): its
// walls and its top, so a House reads as a House (plaster under a red roof), a Tower as a Tower (stone under
// blue), a Dock as timber; what lies flat is its ground's colour.
const STONE = PALETTE.stone, WOOD = PALETTE.wood;
const BLOCK: Readonly<Record<string, readonly [wall: string, top: string]>> = {
  house: [RAMPS.wall[0]!, RAMPS.roof[0]!],
  auto: [RAMPS.wall[0]!, RAMPS.roof[0]!],
  tower: [STONE, RAMPS.roof[1]!],
  arch: [STONE, RAMPS.stone[4]!],
  wall: [STONE, RAMPS.stone[4]!],
  pillar: [PALETTE.marble, PALETTE.marble],
  marble: [PALETTE.marble, PALETTE.marble],
  stairs: [RAMPS.stone[1]!, STONE],
  dock: [RAMPS.wood[3]!, WOOD],
  brickworks: [PALETTE.brick, RAMPS.roof[0]!],
  factory: [PALETTE.brick, RAMPS.roof[1]!],
  sawpit: [RAMPS.wood[3]!, RAMPS.roof[3]!],
  quarry: [RAMPS.stone[1]!, STONE],
  marketpost: [PALETTE.red, WOOD],
  greatmarket: [PALETTE.brick, STONE],
  drydock: [STONE, WOOD],
  seafort: [STONE, RAMPS.stone[4]!],
  boatyard: [RAMPS.wall[5]!, RAMPS.roof[3]!],
  fishmarket: [PALETTE.white, RAMPS.roof[1]!],
  countinghouse: [PALETTE.brick, RAMPS.roof[4]!],
  glassworks: [PALETTE.brick, PALETTE.glass],
  exchange: [PALETTE.marble, RAMPS.roof[3]!],
  mint: [STONE, PALETTE.yellow],
  rocketworks: [PALETTE.brick, PALETTE.red],
  charthouse: [PALETTE.marble, RAMPS.roof[3]!],
  runway: [PALETTE.plaza, PALETTE.red],
  fence: [RAMPS.wood[3]!, WOOD],
};
const FLAT: Readonly<Record<string, string>> = { garden: PALETTE.garden, field: PALETTE.yellow, path: PALETTE.path, plaza: PALETTE.plaza, floor: PALETTE.grass };
const shade = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
};

/**
 * A recipe drawn as its Blocks where they go: each a small box in pencil and its kind's colours (BLOCK), seen
 * from the corner, numbered on its top in the order it is set down (`numbers`); a piece that lies flat is a
 * tile of its ground's colour.
 */
export function drawBlocks(pieces: readonly RecipePiece[], numbers: boolean): string {
  if (pieces.length === 0) return '';
  const A = 16, H = 13;
  const px = (x: number, y: number, z: number): [number, number] => [(x - z) * A, (x + z) * A * 0.5 - y * H];
  const order = pieces.map((p, i) => ({ p, i })).sort((a, b) => Number(b.p.flat) - Number(a.p.flat) || a.p.x + a.p.z - (b.p.x + b.p.z) || a.p.y - b.p.y);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const out: string[] = [];
  const pts = (list: [number, number][]): string => {
    for (const [x, y] of list) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    return list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  };
  // (Numbers only where they help: a recipe of a few Blocks. Counted over the Blocks, not the tiles.)
  const nth = new Map<number, number>();
  let n = 0;
  pieces.forEach((p, i) => void (!p.flat && !p.side && p.kind !== 'tree' && nth.set(i, ++n)));
  const numbered = numbers && n <= 9;
  for (const { p, i } of order) {
    if (p.side) {
      // A fence or wall: a low board along that side of its square, in its own colour.
      const [ax, az, bx, bz] = p.side === 'E' ? [p.x + 1, p.z, p.x + 1, p.z + 1] : [p.x, p.z + 1, p.x + 1, p.z + 1];
      const c = (BLOCK[p.kind] ?? BLOCK.fence!)[0];
      out.push(`<polygon data-kind="${p.kind}" points="${pts([px(ax, p.y + 1, az), px(bx, p.y + 1, bz), px(bx, p.y + 1.5, bz), px(ax, p.y + 1.5, az)])}" fill="${c}"/>`);
      continue;
    }
    if (p.flat) {
      const c = FLAT[p.kind] ?? FLAT.floor!;
      out.push(`<polygon data-kind="${p.kind}" points="${pts([px(p.x, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x, p.y + 1, p.z + 1)])}" fill="${c}"/>`);
      continue;
    }
    if (p.kind === 'tree') {
      // A tree is a tree: a round crown on its trunk.
      const [bx, by] = px(p.x + 0.5, p.y, p.z + 0.5);
      pts([[bx - 12, by - 30], [bx + 12, by + 1]]);
      out.push(`<path data-kind="tree" d="M${bx.toFixed(1)} ${by.toFixed(1)} v-10" fill="none" stroke="${PALETTE.trunk}" stroke-width="3.4" stroke-linecap="round"/><circle data-kind="tree" cx="${bx.toFixed(1)}" cy="${(by - 18).toFixed(1)}" r="11" fill="${PALETTE.leafDark}" stroke="#5b5550" stroke-width="1.6"/>`);
      continue;
    }
    const [c, lid] = BLOCK[p.kind] ?? BLOCK.house!;
    const top = pts([px(p.x, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x, p.y + 1, p.z + 1)]);
    const left = pts([px(p.x, p.y + 1, p.z + 1), px(p.x + 1, p.y + 1, p.z + 1), px(p.x + 1, p.y, p.z + 1), px(p.x, p.y, p.z + 1)]);
    const right = pts([px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x + 1, p.y, p.z + 1), px(p.x + 1, p.y, p.z)]);
    out.push(`<polygon points="${left}" fill="${c}"/><polygon points="${right}" fill="${shade(c, 0.86)}"/><polygon data-kind="${p.kind}" points="${top}" fill="${lid}"/>`);
    if (numbered) {
      const [tx, ty] = px(p.x + 0.5, p.y + 1, p.z + 0.5);
      out.push(`<text x="${tx.toFixed(1)}" y="${(ty + 3.6).toFixed(1)}" text-anchor="middle" class="lc-recipe-n">${nth.get(i)}</text>`);
    }
  }
  const pad = 3;
  return `<svg class="lc-recipe-draw" viewBox="${(x0 - pad).toFixed(1)} ${(y0 - pad).toFixed(1)} ${(x1 - x0 + pad * 2).toFixed(1)} ${(y1 - y0 + pad * 2).toFixed(1)}" aria-hidden="true">${out.join('')}</svg>`;
}

/** A kind the tray has no picture of: a tile of its ground's colour. */

/** How many of each kind a recipe takes, in the order they are first set down. */
export function kindsOf(pieces: readonly RecipePiece[]): { kind: string; n: number }[] {
  const out: { kind: string; n: number }[] = [];
  for (const p of pieces) {
    const k = p.kind === 'auto' ? 'house' : p.kind;
    const have = out.find((x) => x.kind === k);
    if (have) have.n++;
    else out.push({ kind: k, n: 1 });
  }
  return out;
}

/** The finished building's picture: the game's own drawing of it (the first shapes' are in their own folder). */
export function drawingUrl(entry: string): string {
  const shape = shapeOfEntry(entry);
  return shape ? `${import.meta.env.BASE_URL}guide/first/${shape}.webp` : pictureUrl(entry, true);
}

/**
 * The Blocks a Discovery brings when it is built as drawn (the rules' own sums: the first shapes' PAY; any
 * other, half its recipe's Blocks, 2 to 12, and before gold is known the first few 2 to 4). Built inside its
 * pencilled plot it brings half as much again; that is told when it comes, not promised here.
 */
export function paysOf(e: RecipeEmpire, entry: string, shapes: readonly Shape[] | null, made: number): number {
  if (shapeOfEntry(entry)) return (shapes?.length ?? 0) === 0 ? PAY.first : PAY.next;
  const found = COLLECTION.find((x) => x.id === entry);
  if (!found) return BEFORE_GOLD.prizeMin;
  const cost = recipeOf(found).blocks;
  return (discoveryPays(e, cost) ?? prizeNow(cost, { knowsGold: e.knows('gold'), sold: false, made })).blocks;
}

/** What `n` Blocks become when the building is made inside its pencilled plot: the rules' own half as much again, rounded up (`PENCIL.bonus`). */
export function plotPays(n: number): number {
  return Math.ceil(n * PLOT.bonus);
}

/**
 * The Blocks a pencilled plot's building brings (Home 05d: the plot's chip says it): what the logbook says of
 * it (`paysOf`), made in the plot. Null when the rules cannot be asked.
 */
export function plotPaysOf(e: Empire, entry: string): number | null {
  try {
    const shapes = contentOf(e, firstShape)?.found() ?? null;
    return plotPays(paysOf(e, entry, shapes, recipePages(e, shapes).made));
  } catch {
    return null;
  }
}

/** The combinations to try next (the logbook's three), everything found, and what is offered (pure but for the rules it reads). */
export function recipePages(e: RecipeEmpire, shapes: readonly Shape[] | null): { next: string[]; found: string[]; offered: string[]; made: number } {
  const firsts = shapes ? (['beside', 'top'] as const).filter((x) => !shapes.includes(x)).map((x) => SHAPE_ENTRY[x]) : [];
  let offered: string[] = firsts;
  let made: string[];
  try {
    // (Slice 04d) The tries bring new block kinds one at a time: a kind not on her bar yet is new.
    let kinds: BlockKinds | null = null;
    try {
      kinds = contentOf(e as Empire, blockKinds);
    } catch {
      kinds = null;
    }
    offered = [...firsts, ...e.suggestions(kinds ? { isNew: (k) => !kinds.shows(k) } : undefined).map((x) => x.entry)];
    const snap = e.snapshot() as { discovered?: unknown };
    made = Array.isArray(snap.discovered) ? snap.discovered.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    made = [];
  }
  return { next: offered.slice(0, 3), found: [...(shapes ?? []).map((x) => SHAPE_ENTRY[x]), ...made], offered, made: made.length };
}

/** The side of the screen a sheet takes: away from the fire, so the fire stays in sight (right when it is not known). */
export function sideFor(fireX: number | null, width: number): 'left' | 'right' {
  return fireX !== null && Number.isFinite(fireX) && fireX > width / 2 ? 'left' : 'right';
}
