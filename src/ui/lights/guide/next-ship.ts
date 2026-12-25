// The next goal, always in the Missions (Home 33): the ship she builds next and what is missing for her, "Cog: 240 more gold,
// 6 more Blocks". The ladder is the shipyard's: a cog, a frigate, a galleon, an ironclad, the one after the best she has. Owner: Home.

import type { Empire } from '../api';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import works from '../works/blockworks.lines';
import { goldText } from '../words';
import lines from './next-ship.lines';

export const LADDER = ['cog', 'frigate', 'galleon', 'ironclad'] as const;
export type NextKind = (typeof LADDER)[number];

export interface NextShip {
  kind: NextKind;
  /** Her price at the yard, and what is short of it. */
  gold: number;
  blocks: number;
  shortGold: number;
  shortBlocks: number;
  /** What else stands in the way: a bigger yard, or (the ironclad's iron works) the Iron City. */
  needs: 'yard' | 'iron-city' | null;
}

/** The next ship of the ladder, or null (no yard, no ship of hers yet: the guide's own steps lead; or she has them all). */
export function nextShip(e: Pick<Empire, 'gold' | 'blocks' | 'ships' | 'yards'>): NextShip | null {
  const ships = e.ships(), yards = e.yards();
  if (!ships.length || !yards.length) return null;
  const best = Math.max(-1, ...ships.map((s) => (LADDER as readonly string[]).indexOf(s.kind)));
  const kind = LADDER[best + 1];
  if (!kind) return null;
  const at = [...yards].sort((a, b) => (b.tier ?? 0) - (a.tier ?? 0));
  // (The ironclad is on a yard's card only once the Iron City is hers.)
  const offer = at.flatMap((y) => y.offers).find((o) => o.kind === kind);
  if (!offer) return { kind, gold: SHIPS[kind].price, blocks: shipBlocks(kind), shortGold: Math.max(0, SHIPS[kind].price - e.gold), shortBlocks: Math.max(0, shipBlocks(kind) - e.blocks), needs: 'iron-city' };
  const blocks = offer.blocks ?? 0, tier = Math.max(...at.map((y) => y.tier ?? 0));
  return { kind, gold: offer.price, blocks, shortGold: Math.max(0, Math.ceil(offer.price - e.gold)), shortBlocks: Math.max(0, blocks - e.blocks), needs: tier < SHIPS[kind].slip ? 'yard' : null };
}

/** Its line: her name and what is missing, or that she can be built. */
export function nextShipText(name: string, n: NextShip): string {
  const missing = [
    ...(n.shortGold > 0 ? [works.line('blockworks.short-gold', { n: goldText(n.shortGold) })] : []),
    ...(n.shortBlocks > 0 ? [works.line('blockworks.short-blocks', { n: n.shortBlocks })] : []),
    ...(n.needs ? [lines.line(n.needs === 'yard' ? 'next-ship.yard' : 'next-ship.iron-city')] : []),
  ];
  return lines.line('next-ship.goal', { ship: name, missing: missing.length ? missing.join(lines.line('next-ship.and')) : lines.line('next-ship.ready') });
}
