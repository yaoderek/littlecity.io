// The ranks in the player's words (design 6.4): their names, and each line of what the next one needs.
// Owner: Interface. The numbers and the rules are the ledger's (src/empire/tuning.ts, src/empire/rank.ts).

import type { Rank } from '@/empire/api';
import type { RankNeed } from '@/empire/rank';
import { ENTRIES } from '@/guide/entries';
import { t } from '@/i18n';

/** The rank's name, on screen beside the coins. */
export function rankName(rank: Rank): string {
  return [t('Landing'), t('Hamlet'), t('Village'), t('Town'), t('City'), t('Capital')][rank]!;
}

const entryName = (id: string): string => {
  const e = ENTRIES.find((x) => x.id === id);
  return e ? t(e.name) : id;
};

/** One line of what the next rank needs, with how far along it is when it counts ("35 people (now 23)"). */
export function needWords(need: RankNeed): string {
  switch (need.id) {
    case 'people':
      return t('{n} people (now {have})', { n: need.want, have: need.have });
    case 'people-all':
      return t('{n} people on all your islands (now {have})', { n: need.want, have: need.have });
    case 'staffed-stall':
      return t('A market stall with somebody at it');
    case 'shop':
      return t('A shop');
    case 'wheat-field':
      return t('A wheat field');
    case 'inn':
      return t('An inn');
    case 'quay':
      return t('A quay');
    case 'ship':
      return t('A ship launched from your shipyard');
    case 'keep-or-temple':
      return t('{a} or {b}', { a: entryName('keep'), b: entryName('temple') });
    case 'islands':
      return t('{n} islands settled (now {have})', { n: need.want, have: need.have });
    case 'port':
      return t('A container port');
    case 'colonies-village':
      return t('Three colonies that are villages: 35 people, a chapel, a shop and a wheat field each (now {have} of {n})', { n: need.want, have: need.have });
    case 'galleon':
      return t('A galleon launched');
    case 'keep-hint':
      // Not a need of the next rank: after a raid got away with coins, while no sound keep stands (design 6.6).
      return t('A keep would guard your coins');
    default:
      // chapel, town-hall, market-cross: the almanac's own names.
      return entryName(need.id);
  }
}
