// The gate on edits, as the interface uses it (design 9.3, CONTRACTS 3.3). Owner: Interface.
//
// Every edit of the player's hand already runs inside `collector.hand()` (../interface.ts); in Empire those
// edits go to a `Game` that asks `gate.allows(edits)` first and applies what it returns. Free build is given
// the game itself. The game's own rules are asked first, so a piece that could not go there anyway is
// refused for that reason, as in Free build; only a legal edit is put to the gate.

import type { Game } from '@/app/game';
import type { Edit, EditResult } from '@/core/world';
import type { EmpireGate, Refusal } from '@/empire/api';
import { t } from '@/i18n';

/** What a refused edit says in the game's own words (a refusal the gate gave, shown by the interface instead). */
export const GATE_REFUSED = 'empire gate';

/** The short line by the cursor for a refusal that is not about stock (design 6.1: never a box). */
export function refusalLine(r: Refusal): string {
  switch (r.why) {
    case 'stock':
      return t('None left: buy more on its button');
    case 'channel':
      return t('Too deep to build here');
    case 'unsettled':
      return t('Plant your Flag here first');
    case 'no-ship':
      return t('Your ship must be here to plant the Flag');
    case 'foreign':
      return t('This island is not yours to build on');
    case 'keep':
      return t('That has to stay');
    case 'rank':
      return t('Not yet: your town must grow first');
  }
}

/**
 * The game as the player's hand sees it in Empire. `refused` hears every refusal the gate gives (the
 * interface shows it); the result the caller sees is a refusal whose reason is GATE_REFUSED.
 */
export function gatedGame(game: Game, gate: EmpireGate, refused: (r: Refusal) => void): Game {
  const no: EditResult = { ok: false, reason: GATE_REFUSED };
  /** Asks the gate about edits the game would take; null when it refuses them all. */
  const ask = (edits: readonly Edit[], partial: boolean): readonly Edit[] | null => {
    const answer = gate.allows(edits);
    if (!answer.ok) {
      refused(answer.refusal);
      return null;
    }
    if (partial || answer.edits.length === edits.length) return answer.edits;
    // All or nothing (a piece taking a tree's place, a Level): what stopped it is the first edit left out.
    const rest = gate.allows(edits.slice(answer.edits.length));
    refused(rest.ok ? { why: 'rank' } : rest.refusal);
    return null;
  };
  return Object.create(game, {
    can: {
      value(e: Edit): EditResult {
        const v = game.can(e);
        if (!v.ok) return v;
        return gate.allows([e]).ok ? v : no;
      },
    },
    edit: {
      value(e: Edit): EditResult {
        const v = game.can(e);
        if (!v.ok) return v;
        const ok = ask([e], false);
        return ok ? game.edit(ok[0]!) : no;
      },
    },
    editAll: {
      value(edits: readonly Edit[]): number {
        const ok = ask(edits, false);
        return ok ? game.editAll(ok) : 0;
      },
    },
    editRun: {
      value(edits: readonly Edit[]): number {
        if (edits.length === 0) return 0;
        const ok = ask(edits, true);
        return ok ? game.editRun(ok) : 0;
      },
    },
  }) as Game;
}
