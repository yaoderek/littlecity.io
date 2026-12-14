// What one more building would change (Home 06c), as it is drawn. Owner: Home. While a Stall or a Windmill is
// held over a square, thin pencil lines run from that square to each taker and each home it would feed
// (./reach.ts says who), in the marked square's own pencil (src/ui/lights/guide/guide.css): ink, dashed, a
// light halo, a small gold dot where each line ends. They come with the hover and go when the piece is set
// down, put back, or the pointer leaves the ground. Nothing is drawn, worked out or projected while nothing
// productive is held (the frame returns at once); with one held, who it feeds is worked out again only when
// the square, the town or its producers change, and at most five lines are placed each frame.
//
//                 ·  ·  ·
//            ·              ·            a line bows up a little between its ends, like a load carried
//   [held] ·                  ● a home

import { CELL_H, keyX, keyY, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { Terrain, World } from '@/core/world';
import type { Producer } from '@/empire/lights-api';
import type { ShapePlan } from '@/resolve/plan';
import { pickCell } from '../../pick';
import { anchorOfKey, HELD_PRODUCER, homeCells, MOST_LINES, reachOf, type Reached } from './reach';
import './reach.css';

const NS = 'http://www.w3.org/2000/svg';

export interface ReachLines {
  readonly el: SVGSVGElement;
  /** Once a frame: the item in hand (null: none, or the hand is idle) and the pointer on the canvas (null: not over it). */
  frame(item: string | null, pointer: { x: number; y: number } | null): void;
  /** Who the lines run to now (tests, the console). */
  debug(): { piece: string | null; at: CellKey | null; to: readonly Reached[] };
}

export function createReachLines(o: {
  game: { readonly world: World; readonly terrain: Terrain; readonly shape: ShapePlan };
  producers(): readonly Producer[];
  worldToScreen(p: Vec3): readonly [number, number];
  screenToRay(x: number, y: number): { origin: Vec3; dir: Vec3 };
}): ReachLines {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'lc-reach');
  svg.setAttribute('data-ui', 'reach-lines');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('hidden', '');
  const paths: SVGPathElement[] = [];
  const dots: SVGCircleElement[] = [];
  for (let i = 0; i < MOST_LINES; i++) {
    const p = document.createElementNS(NS, 'path');
    const d = document.createElementNS(NS, 'circle');
    d.setAttribute('r', '3.5');
    svg.append(p, d);
    paths.push(p);
    dots.push(d);
  }
  let shown = false;
  let piece: string | null = null;
  let at: CellKey | null = null;
  let to: Reached[] = [];
  let key = '';
  let homesOf: { shape: ShapePlan | null; cells: CellKey[]; producers: readonly Producer[] | null } = { shape: null, cells: [], producers: null };

  const hide = (): void => {
    if (!shown) return;
    shown = false;
    svg.setAttribute('hidden', '');
    piece = at = null;
    to = [];
    key = '';
  };
  /** The square the held piece would stand on, under the pointer. */
  const squareAt = (x: number, y: number): CellKey | null => {
    const pick = pickCell(o.screenToRay(x, y), o.game.world, o.game.terrain);
    if (!pick || pick.hit === 'water') return null;
    return pick.target !== NO_CELL ? pick.target : null;
  };
  const point = (c: CellKey, lift: number): readonly [number, number] => o.worldToScreen([keyX(c) + 0.5, (keyY(c) + lift) * CELL_H, keyZ(c) + 0.5]);

  return {
    el: svg,
    frame(item, pointer) {
      const kind = item ? HELD_PRODUCER[item] : undefined;
      if (!kind || !pointer) return hide();
      const square = squareAt(pointer.x, pointer.y);
      if (square === null) return hide();
      const producers = o.producers();
      const shape = o.game.shape;
      if (homesOf.shape !== shape || homesOf.producers !== producers) {
        const anchors = new Set(producers.map((p) => anchorOfKey(p.key)));
        homesOf = { shape, cells: homeCells(shape, anchors), producers };
        key = '';
      }
      const k = `${kind}|${square}`;
      if (k !== key) {
        key = k;
        piece = item;
        at = square;
        to = reachOf(kind, square, producers, homesOf.cells);
      }
      if (to.length === 0) {
        if (shown) svg.setAttribute('hidden', '');
        shown = false;
        return;
      }
      if (!shown) {
        shown = true;
        svg.removeAttribute('hidden');
      }
      const [ax, ay] = point(square, 0.05);
      for (let i = 0; i < MOST_LINES; i++) {
        const r = to[i];
        const path = paths[i]!, dot = dots[i]!;
        if (!r) {
          path.setAttribute('d', '');
          dot.setAttribute('hidden', '');
          continue;
        }
        const [bx, by] = point(r.at, r.who === 'home' ? 0.6 : 0.05);
        const len = Math.hypot(bx - ax, by - ay);
        const bow = Math.min(60, len * 0.2);
        path.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2 - bow).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
        dot.removeAttribute('hidden');
        dot.setAttribute('cx', bx.toFixed(1));
        dot.setAttribute('cy', by.toFixed(1));
      }
    },
    debug: () => ({ piece, at, to }),
  };
}
