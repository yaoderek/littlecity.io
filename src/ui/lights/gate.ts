// The player's hand through the Empire (design 7.1; CONTRACTS Stage 1). Owner: Interface.
//
// Every edit of the player's hand goes to a `Game` that asks the game's own rules first (the mist's
// `mayBuild` among them: src/world/world.ts setBuildGate), then `empire.allows(edits)`, and applies what it
// returns (the longest affordable part of a run). A special piece not yet held is bought as it is placed
// (buySpecial), so a click on the town with a Stall in hand is the purchase. `allows` spends nothing (the
// Empire reads what was spent from the world it is shown next), so the ghost asks it too.

import type { Game } from '@/app/game';
import { inColumnBounds, key, keyX, keyY, keyZ } from '@/core/grid';
import { isWhole } from '@/core/whole';
import type { Edit, EditResult, World } from '@/core/world';
import { MIST_REFUSAL } from '@/empire/light';
import { deltaBetween } from '@/world/delta';
import type { Empire, SpecialPiece } from './api';
import { lastLaid, type Standing } from './take-back';
import { goldBlockLeft } from './tray';
import { SPECIAL } from './words';

/** The reason a refused edit carries: the interface shows the Empire's refusal instead of a line. */
export const LIGHTS_REFUSED = 'lights gate';

export type LightsRefusal = { why: 'blocks' } | { why: 'gold'; price: number } | { why: 'special'; piece: SpecialPiece | null };

/**
 * What going from `now` to `to` puts into the town, as edits the Empire can price: every block that is new
 * or of another kind, every fence or wall that is new, (Slice 04e) every Garden square that is new. (Other floors and
 * what is taken away cost nothing.)
 */
export function editsToReach(now: World, to: World): Edit[] {
  const out: Edit[] = [];
  // (Platform 33) What lies between the two is known (@/world/delta): an undo is a few cells, not 78,000 sorted for it.
  const d = deltaBetween(now, to);
  // Lower cells first: a block's price can depend on the one under it. (Of one level, in the order they were placed.)
  const cells = d ? d.cells.filter((c) => to.blocks.has(c)).sort((a, b) => keyY(a) - keyY(b) || to.blocks.get(a)!.seq - to.blocks.get(b)!.seq) : [...to.blocks.keys()].sort((a, b) => keyY(a) - keyY(b));
  for (const cell of cells) {
    const b = to.blocks.get(cell)!;
    const was = now.blocks.get(cell);
    if (!was) out.push({ type: 'placeBlock', cell, kind: b.kind, color: isWhole(b.kind) ? b.color : 'auto', from: null });
    else if (was.kind !== b.kind) out.push({ type: 'setKind', cell, kind: b.kind });
  }
  for (const edge of d ? d.edges : to.edges.keys()) {
    const kind = to.edges.get(edge);
    if (kind && !now.edges.has(edge)) out.push({ type: 'placeEdge', edge, kind });
  }
  // (Slice 04e) Garden squares cost Blocks too (four for one: src/life/lights/home/bread/bread.rules.ts): an undo that
  // lays them back asks for them like any.
  for (const cell of d ? d.cells : to.floors.keys()) if (to.floors.get(cell) === 'garden' && now.floors.get(cell) !== 'garden') out.push({ type: 'placeFloor', cell, floor: 'garden' });
  return out;
}

/** The special piece an edit places, if any. */
const specialOf = (e: Edit): SpecialPiece | null => (e.type === 'placeBlock' && SPECIAL.has(e.kind) ? (e.kind as SpecialPiece) : null);

/** The last reason the game's own rules (the mist among them) gave a preview's question, or null. */
let lastRule: string | null = null;
/** Whether the preview just asked about was refused by the mist (the ghost then shows no wire cube: art-1 fix 13). */
export const refusedByMist = (reason: string | null = lastRule): boolean => reason === MIST_REFUSAL;

/** (Home 43) …and by any rule of the game's: nothing goes there, so nothing is said of what it would earn. */
export const refusedByRule = (): boolean => lastRule !== null;

/** (Home 36) Light reaches this column (`level`: its ground's): the game's own word, for it says no to a House in the dark, and why. */
export function litColumn(game: Pick<Game, 'can'>, x: number, z: number, level: number): boolean {
  if (!inColumnBounds(x, z)) return false;
  const v = game.can({ type: 'placeBlock', cell: key(x, level, z), kind: 'house', color: 'auto', from: null });
  return v.ok || v.reason !== MIST_REFUSAL;
}

/** (Home 18) The square nothing is ever laid on: the landing's fire. */
export function keptSquare(fire: { x: number; z: number } | null, x: number, z: number): boolean {
  return !!fire && x === Math.floor(fire.x) && z === Math.floor(fire.z);
}

/**
 * (Home 06b5) `fire`: the landing's fire (columns). Nothing is ever laid on its square: a tap there is the fire's
 * (guide/index.ts), and a run or a drag over it leaves that square out. Before, a House in hand laid on the fire
 * at every tap the guide asked of the fire.
 *
 * (Platform 33) `looked`: has the Empire look at the town as it is now, if it has yet to (it does a frame after an edit):
 * asked before anything is paid for or put back. The ghost's question does without: a frame late, it asks again.
 */
export function lightsGame(game: Game, empire: () => Empire, refused: (r: LightsRefusal) => void, fire: () => { x: number; z: number } | null = () => null, looked: () => void = () => {}): Game {
  const no: EditResult = { ok: false, reason: LIGHTS_REFUSED };
  const onFire = (e: Edit): boolean => {
    // (The dev site's gold block pays once: there is no second.)
    if (e.type === 'placeBlock' && e.kind === 'goldblock') return !goldBlockLeft(empire());
    if (e.type !== 'placeBlock' && e.type !== 'placeFloor' && e.type !== 'setKind') return false;
    return keptSquare(fire(), keyX(e.cell), keyZ(e.cell));
  };
  /** (Sea 31) Is the next one of this special piece's price there: its Blocks if it is priced in Blocks, else its gold. */
  const affords = (piece: SpecialPiece | null): boolean => {
    if (!piece) return false;
    const e = empire();
    const offer = e.specials().find((s) => s.piece === piece);
    if (!offer) return false;
    const inBlocks = e.priceInBlocks?.(piece) ?? null;
    return inBlocks !== null ? e.blocks >= inBlocks : e.gold >= offer.price;
  };
  const clear = (edits: readonly Edit[]): readonly Edit[] => (edits.some(onFire) ? edits.filter((e) => !onFire(e)) : edits);
  /** Asks the Empire about edits the game would take (buying a special piece in them if need be); null if refused. */
  const ask = (edits: readonly Edit[]): readonly Edit[] | null => {
    // (Land costs nothing, whatever was spent: a square dug does not have the last one looked at first.)
    if (edits.some((e) => e.type !== 'land')) looked();
    const e = empire();
    let answer = e.allows(edits);
    if (!answer.ok && answer.why === 'special') {
      const piece = edits.map(specialOf).find((p) => p !== null) ?? null;
      if (piece && e.buySpecial(piece)) answer = e.allows(edits);
      if (!answer.ok) {
        refused({ why: 'special', piece });
        return null;
      }
    }
    if (!answer.ok) {
      // (Home 41: a Dock she has not the gold for said "No blocks left".)
      refused(answer.why === 'gold' ? { why: 'gold', price: e.bridgePrice?.(edits) ?? 0 } : { why: 'blocks' });
      return null;
    }
    // A run may be cut to what the Blocks pay for; what is allowed is paid for, and placed.
    return answer.edits.length > 0 ? answer.edits : null;
  };
  const laidLast = (): Standing | null => (game.batching ? null : lastLaid(game.world, empire().pieces?.(game.world) ?? []));
  /** Undo and redo put back what the Blocks (and the held pieces) still pay for, or nothing at all. */
  const travel = (way: 'undo' | 'redo'): boolean => {
    looked();
    // (Home 40) A town opened again keeps no steps: an undo takes up what she laid last.
    if (way === 'undo' && game.canUndo === false) {
      const last = laidLast();
      return last !== null && (game.goBack?.(last.cells.map((cell) => ({ type: 'eraseBlock', cell }))) ?? false);
    }
    const to = game.peek?.(way);
    // (Home 40) The rules' own word on the whole of it (without one, a test's empire: piece by piece, as an edit is asked).
    const said = to ? empire().affords?.(to) : undefined;
    if (said) {
      if (!said.ok) {
        refused(said.why === 'special' ? { why: 'special', piece: said.piece ?? null } : { why: 'blocks' });
        return false;
      }
    } else if (to) {
      const edits = editsToReach(game.world, to);
      if (edits.length > 0) {
        const answer = empire().allows(edits);
        if (!answer.ok || answer.edits.length < edits.length) {
          refused(!answer.ok && answer.why === 'special' ? { why: 'special', piece: edits.map(specialOf).find((p) => p !== null) ?? null } : { why: 'blocks' });
          return false;
        }
      }
    }
    return way === 'undo' ? game.undo() : game.redo();
  };
  return Object.create(game, {
    canUndo: { get: () => game.canUndo || (!game.batching && (empire().pieces?.(game.world).length ?? 0) > 0) },
    undo: { value: () => travel('undo') },
    redo: { value: () => travel('redo') },
    can: {
      value(e: Edit): EditResult {
        if (onFire(e)) return no;
        const v = game.can(e);
        lastRule = v.ok ? null : v.reason;
        if (!v.ok) return v;
        // A special piece not held is shown as it will be placed: bought on the click, if its price is there.
        // (Sea 31, Derek 2026-12-16: "I click on a windmill … it doesn't preview the windmill itself when I'm hovering over
        // the ground.") A piece priced in Blocks (the Windmill since Slice 04e, the Stall since 04d: `priceInBlocks`) is
        // asked of the Blocks, as `buySpecial` asks; before, every special asked the gold, so with the gold short the
        // ghost said no though the click would buy it.
        const answer = empire().allows([e]);
        if (answer.ok) return answer.edits.length > 0 ? v : no;
        if (answer.why === 'special') return affords(specialOf(e)) ? v : no;
        return no;
      },
    },
    edit: {
      value(e: Edit): EditResult {
        if (onFire(e)) return no;
        const v = game.can(e);
        if (!v.ok) return v;
        const ok = ask([e]);
        return ok && ok[0] ? game.edit(ok[0]) : no;
      },
    },
    editAll: {
      value(all: readonly Edit[]): number {
        const edits = clear(all);
        if (edits.length === 0) return 0;
        const ok = ask(edits);
        return ok ? game.editAll(ok) : 0;
      },
    },
    editRun: {
      value(all: readonly Edit[]): number {
        const edits = clear(all);
        if (edits.length === 0) return 0;
        const ok = ask(edits);
        return ok ? game.editRun(ok) : 0;
      },
    },
  }) as Game;
}
