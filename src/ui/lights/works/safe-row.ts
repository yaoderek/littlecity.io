// How safe her gold is, in plain words (Fighting 34), in the gold's card and over the gold itself: how often raiders would get
// away with it, what guards it, and what would help most. The rules say it (town-attack `safety`). Owner: Fighting.
import { contentOf } from '@/empire/lights/shared/content';
import lines from '@/life/lights/fighting/town-attack/town-attack.lines';
import rules from '@/life/lights/fighting/town-attack/town-attack.rules';
import type { GoldSafety } from '@/life/lights/fighting/town-attack/thieves';
import { el } from '../../dom';
import type { Empire } from '../api';

export const safetyNow = (e: Empire): GoldSafety | null => contentOf(e, rules)?.safety() ?? null;

export const safeText = (s: GoldSafety): string => lines.line(`town-attack.safe-${s.is}`);
/** What guards it, each with how many: "Guarding it: Cannons 2, Towers 1". Empty: nothing does. */
export function guardText(s: GoldSafety): string {
  const bits = ([['cannon', s.cannons], ['mortar', s.mortars], ['tower', s.towers], ['wall', s.walls], ['ship', s.ships]] as const).flatMap(([k, n]) => (n > 0 ? [lines.line(`town-attack.safe-${k}`, { n })] : []));
  return bits.length ? lines.line('town-attack.safe-by', { what: bits.join(' · ') }) : '';
}

/** Its row in the gold's card. Null: no raid has come yet. */
export function safeRow(e: Empire): HTMLElement | null {
  const s = safetyNow(e);
  if (!s) return null;
  const by = guardText(s);
  return el('div', { class: 'lc-safe-row', attrs: { 'data-safe': s.is } }, [
    el('strong', { text: lines.line('town-attack.safe') }),
    el('p', { class: 'lc-safe-is', text: safeText(s) }),
    ...(by ? [el('p', { text: by })] : []),
    ...(s.next ? [el('p', { text: lines.line(`town-attack.safe-next-${s.next}`) })] : []),
  ]);
}
