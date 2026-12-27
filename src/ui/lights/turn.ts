// R turns what stands (Home 40). Owner: Home (src/ui/lights).
//
// Derek, 2026-12-25: "You should be able to rotate buildings after placing them by hovering them and clicking R and also make
// it more obvious that R to rotate is like a mechanic."
//
//   what turns   a house, a stall and a windmill to their next side that a door or a counter can stand on, a cannon a
//                quarter, steps a quarter, a Dock's boards the other way, a building laid whole a quarter about its middle.
//                A Quarry keeps to its rock and a Boatyard to its slip.
//   the keys     by the pointer: "R turn" with something in hand that turns; over one of hers that stands, that and
//                "take back" with the mouse's right button.

import type { Game } from '@/app/game';
import { keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { isGun } from '@/core/guns';
import type { PlacedKind } from '@/core/kinds';
import { hasFront, isWhole, onWater, turnsWhole } from '@/core/whole';
import type { Edit, Front, Rot } from '@/core/world';
import type { Harbourside } from '@/empire/lights/home/great-sites';
import type { ShapePlan } from '@/resolve/plan';
import { readAim } from '@/rules/roles/cannon-aim';
import { readFront } from '@/rules/roles/ground-props';
import { applyEdit } from '@/world/world';
import { el } from '../dom';
import type { Standing } from './take-back';
import lines from './turn.lines';
import { turnedWhole } from './works/stamp';
import './turn.css';

export const turnsStanding = (kind: PlacedKind): boolean => hasFront(kind) || kind === 'dock' || kind === 'stairs' || (turnsWhole(kind) && kind !== 'boatyard');

/** The side the front of the structure at a cell stands on in a plan; null: none is drawn. */
function sideOf(shape: ShapePlan, cell: CellKey): Dir4 | null {
  const id = shape.structureAt.get(cell);
  if (id === undefined) return null;
  const door = shape.features.find((f) => f.type === 'door' && f.structure === id && (f.params as { main?: number } | undefined)?.main === 1);
  return door?.dir ?? readFront(shape.tags.get(id)) ?? null;
}

/** The edits that turn it, or null: there is no room for it any other way. */
export function turnEdits(s: Pick<Standing, 'kind' | 'cell'>, o: { game: Pick<Game, 'world' | 'terrain' | 'shape' | 'preview'>; kept(c: CellKey): boolean; harbour(shape: ShapePlan): Harbourside | null }): Edit[] | null {
  const { world, terrain, shape } = o.game, b = world.blocks.get(s.cell);
  if (!b || !turnsStanding(b.kind)) return null;
  if (b.kind === 'stairs') return [{ type: 'setRot', cell: s.cell, rot: ((b.rot + 1) & 3) as Rot }];
  const all = shape.structures.get(shape.structureAt.get(s.cell) ?? -1)?.cells ?? [s.cell];
  if (isGun(b.kind)) {
    const aim = readAim(shape.tags.get(shape.structureAt.get(s.cell) ?? -1)) ?? 8;
    return [{ type: 'turn', cell: s.cell, front: (((Math.round(aim / 4) + 1) & 3) + 1) as Front }];
  }
  if (b.kind === 'dock') {
    const xs = all.map(keyX), zs = all.map(keyZ), along = Math.max(...xs) - Math.min(...xs) > Math.max(...zs) - Math.min(...zs);
    const front: Front = (b.front ? b.front % 2 === 0 : along) ? 1 : 2;
    return all.filter((c) => world.blocks.get(c)?.kind === 'dock').map((cell) => ({ type: 'turn', cell, front }));
  }
  if (isWhole(b.kind)) {
    const harbour = onWater(b.kind) ? o.harbour(o.game.preview(applyEdit(world, terrain, { type: 'eraseBlock', cell: s.cell }))) : null;
    for (const by of [1, 2, 3]) {
      const edits = turnedWhole(s.cell, ((b.rot + by) & 3) as Dir4, world, terrain, shape.facts, o.kept, harbour);
      if (edits) return edits;
    }
    return null;
  }
  // The last of its blocks says where the front is (J06): that one is turned, to the next side the front really goes to.
  const cell = all.filter((c) => hasFront(world.blocks.get(c)?.kind ?? '')).reduce((a, c) => (world.blocks.get(c)!.seq > world.blocks.get(a)!.seq ? c : a), s.cell);
  const now = sideOf(shape, s.cell) ?? 1;
  for (const by of [1, 2, 3]) {
    const side = ((now + by) & 3) as Dir4, edit: Edit = { type: 'turn', cell, front: (side + 1) as Front };
    if (sideOf(o.game.preview(applyEdit(world, terrain, edit)), s.cell) === side) return [edit];
  }
  return null;
}

/** The mouse, its right button filled. */
const MOUSE = '<svg class="lc-mouse" viewBox="0 0 16 20" aria-hidden="true" focusable="false"><path d="M8 1.2 A6 6 0 0 1 14 7.2 V8.6 H8Z" fill="currentColor"/><rect x="2" y="1.2" width="12" height="17.4" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 1.2 V8.6 M2 8.6 H14" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

/** The words of the keys (the bottom left's too). */
export const turnWord = (): string => lines.line('turn.turn');
export const noRoom = (): string => lines.line('turn.no-room');

/** How long the pointer rests on a building of hers before its keys show, ms. */
const REST = 160;

export interface KeysTag {
  readonly el: HTMLElement;
  /** The pointer (canvas pixels; null: gone), and what the keys would do there. `now`: at once, not after a rest. */
  show(at: { x: number; y: number } | null, does?: { turn: boolean; back: boolean; of: CellKey | null; now?: boolean }): void;
}

export function createKeysTag(): KeysTag {
  const turn = el('span', { class: 'lc-key' }, [el('kbd', { text: 'R' }), el('span', { text: turnWord() })]);
  const back = el('span', { class: 'lc-key' }, [el('kbd', { html: MOUSE }), el('span', { text: lines.line('turn.back') })]);
  const tag = el('div', { class: 'lc-keys-tag', attrs: { 'data-ui': 'keys-tag', 'aria-hidden': 'true', hidden: '' } }, [turn, back]);
  let of: CellKey | null = null, since = 0;
  return {
    el: tag,
    show(at, does) {
      const now = performance.now();
      if (!at || !does || (!does.turn && !does.back)) {
        of = null;
        since = now;
        tag.hidden = true;
        return;
      }
      if (does.of !== of) [of, since] = [does.of, now];
      // (Home 41: under what the piece would make, or why it does not go there: it lay over the words. Over one that stands, not beside them.)
      const said = tag.parentElement?.querySelector('[data-ui="pays-tag"]:not([hidden])');
      const wait = !does.now && (!!said || now - since < REST);
      tag.hidden = wait;
      if (wait) return;
      turn.hidden = !does.turn;
      back.hidden = !does.back;
      const room = tag.parentElement?.clientWidth ?? Infinity, w = tag.offsetWidth;
      tag.style.transform = `translate(${Math.round(Math.max(8, Math.min(at.x + 20, room - w - 8)))}px, ${Math.round(at.y + (said ? 52 : 22))}px)`;
    },
  };
}
