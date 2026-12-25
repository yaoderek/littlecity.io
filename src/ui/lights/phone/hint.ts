// (Look 04) What the guide says on a phone: its step in one line of at most five words, for a finger (the note over the
// tray, ../guide/index.ts). Which step is up, when it is done and what it points at are the guide's own: only the words
// are here. A piece asked for and not yet in hand is always "Pick the …"; squares pale on the ground, "Fill the pale
// squares"; Blocks short, how many. Owner: Look.

import type { Facts, Step, Target } from '../guide/steps';
import lines from './phone-hint.lines';

type Key = Parameters<typeof lines.line>[0];

const PICK: Readonly<Record<string, Key>> = {
  house: 'phone-hint.pick-house',
  dock: 'phone-hint.pick-dock',
  tree: 'phone-hint.pick-tree',
  garden: 'phone-hint.pick-garden',
  plaza: 'phone-hint.pick-plaza',
  windmill: 'phone-hint.pick-windmill',
  stall: 'phone-hint.pick-stall',
  cannon: 'phone-hint.pick-cannon',
};
/** A step's line once its piece is in hand (or it asks for none). */
export const SHORT: Readonly<Record<string, Key>> = {
  roof: 'phone-hint.house',
  'house-2': 'phone-hint.house-2',
  almanac: 'phone-hint.almanac',
  missions: 'phone-hint.missions',
  stall: 'phone-hint.anywhere',
  'stall-empty': 'phone-hint.squares',
  more: 'phone-hint.more',
  'bread-field': 'phone-hint.squares',
  'bread-mill': 'phone-hint.squares',
  'bread-bakery': 'phone-hint.squares',
  'earn-shop': 'phone-hint.squares',
  'earn-stall': 'phone-hint.anywhere',
  'earn-bakery': 'phone-hint.squares',
  'bread-sold': 'phone-hint.bread-sold',
  fell: 'phone-hint.fell',
  'boat-mend': 'phone-hint.mend-boat',
  dock: 'phone-hint.squares',
  'set-sail': 'phone-hint.boat',
  'bring-home': 'phone-hint.sail-out',
  'yard-gone': 'phone-hint.yard-gone',
  'yard-part': 'phone-hint.squares',
  'yard-next': 'phone-hint.squares',
  'yard-ship': 'phone-hint.yard',
  'yard-iron-works': 'phone-hint.squares',
  'yard-ironclad': 'phone-hint.yard',
  'fleet-helm': 'phone-hint.boat',
  'yard-grow': 'phone-hint.squares',
  'sail-out': 'phone-hint.sail-out',
  raid: 'phone-hint.raid',
  trader: 'phone-hint.trader',
  mend: 'phone-hint.burnt',
  'trader-wait': 'phone-hint.trader-wait',
  cannon: 'phone-hint.pick-cannon',
  town: 'phone-hint.town',
  light: 'phone-hint.light',
  cog: 'phone-hint.yard',
  grow: 'phone-hint.people',
};

const pieceIn = (ui: string | undefined): string | null => /data-item="([\w-]+)"/.exec(ui ?? '')?.[1] ?? null;
const uiOf = (t: Target): string | undefined => ('ui' in t ? t.ui : undefined);

/** The step's one line for a finger; null: a step with none of its own (its long words are said). */
export function phoneHint(s: Pick<Step, 'id' | 'point' | 'look'>, f: Facts): string | null {
  const key = SHORT[s.id];
  if (!key) return null;
  if (f.yard?.cramped && s.id.startsWith('yard-')) return lines.line('phone-hint.cramped');
  const points = s.point?.(f) ?? [];
  const look = typeof s.look === 'function' ? s.look(f) : s.look;
  const piece = pieceIn(look?.ui) ?? points.map((t) => pieceIn(uiOf(t))).find((x) => x) ?? null;
  const pick = piece && f.inHand !== piece ? PICK[piece] : undefined;
  if (pick) return lines.line(pick);
  if (points.some((t) => uiOf(t)?.includes('blocks-open'))) return lines.line('phone-hint.blocks', { n: (s.id.startsWith('earn-') ? f.earn?.short : s.id.startsWith('bread-') ? f.bread?.short : f.yard?.short) || 1 });
  if (s.id === 'boat-mend' && f.gold < f.boat.cost) return lines.line('phone-hint.mend-short', { n: Math.ceil(f.boat.cost - f.gold) });
  if (key === 'phone-hint.town') return f.town ? lines.line(key, { town: f.town.name }) : null;
  if (key === 'phone-hint.people') return lines.line(key, { n: Math.max(1, PEOPLE - f.people) });
  return lines.line(key);
}
/** The people chapter 5 asks for (../guide/steps.ts PEOPLE_5). */
const PEOPLE = 80;
