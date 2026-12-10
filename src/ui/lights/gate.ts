// The player's hand through the Empire (design 7.1; CONTRACTS Stage 1). Owner: Interface.
//
// Every edit of the player's hand goes to a `Game` that asks the game's own rules first (the mist's
// `mayBuild` among them: src/world/world.ts setBuildGate), then `empire.allows(edits)`, and applies what it
// returns. A special piece not yet paid for is bought as it is placed (buySpecial), so a click on the town
// with a Stall in hand is the purchase: nothing is ever bought and left lying unplaced. `allows` pays; the
// ghost's `can` must not, so it only checks that a Blocks piece is not held with none left.

import type { Game } from '@/app/game';
import type { Edit, EditResult } from '@/core/world';
import type { Empire, SpecialPiece } from './api';
import { SPECIAL, STRUCTURAL } from './words';

/** The reason a refused edit carries: the interface shows the Empire's refusal instead of a line. */
export const LIGHTS_REFUSED = 'lights gate';

export type LightsRefusal = { why: 'blocks' } | { why: 'special'; piece: SpecialPiece | null };

/** The special piece an edit places, if any. */
const specialOf = (e: Edit): SpecialPiece | null => (e.type === 'placeBlock' && SPECIAL.has(e.kind) ? (e.kind as SpecialPiece) : null);
/** Whether an edit places a piece that costs Blocks. */
const takesBlocks = (e: Edit): boolean => (e.type === 'placeBlock' && STRUCTURAL.has(e.kind)) || e.type === 'placeEdge';

export function lightsGame(game: Game, empire: () => Empire, refused: (r: LightsRefusal) => void): Game {
  const no: EditResult = { ok: false, reason: LIGHTS_REFUSED };
  /** Asks the Empire about edits the game would take (buying a special piece in them if need be); null if refused. */
  const ask = (edits: readonly Edit[]): readonly Edit[] | null => {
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
      refused({ why: 'blocks' });
      return null;
    }
    // A run may be cut to what the Blocks pay for; what is allowed is paid for, and placed.
    return answer.edits.length > 0 ? answer.edits : null;
  };
  return Object.create(game, {
    can: {
      value(e: Edit): EditResult {
        const v = game.can(e);
        if (!v.ok) return v;
        return takesBlocks(e) && empire().blocks <= 0 ? no : v;
      },
    },
    edit: {
      value(e: Edit): EditResult {
        const v = game.can(e);
        if (!v.ok) return v;
        const ok = ask([e]);
        return ok && ok[0] ? game.edit(ok[0]) : no;
      },
    },
    editAll: {
      value(edits: readonly Edit[]): number {
        if (edits.length === 0) return 0;
        const ok = ask(edits);
        return ok ? game.editAll(ok) : 0;
      },
    },
    editRun: {
      value(edits: readonly Edit[]): number {
        if (edits.length === 0) return 0;
        const ok = ask(edits);
        return ok ? game.editRun(ok) : 0;
      },
    },
  }) as Game;
}
