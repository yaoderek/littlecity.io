// The next goal, always in the Missions (Home 33): the ship she builds next and what is missing for her, "Cog: 240 more gold,
// 6 more Blocks", "Frigate: 900 more gold to unlock". The ladder is the shipyard's: a cog, a frigate, a galleon, an ironclad, the one after the best she has. Owner: Home.

import type { Empire } from '../api';
import works from '../works/blockworks.lines';
import { goldText } from '../words';
import lines from './next-ship.lines';

export const LADDER = ['cog', 'frigate', 'galleon', 'ironclad'] as const;
export type NextKind = (typeof LADDER)[number];

export interface NextShip {
  kind: NextKind;
  /** (Home 37) Her kind is still to be unlocked: `gold` is what that costs, and her Blocks come after. */
  locked: boolean;
  /** What is asked for next, and what is short of it. */
  gold: number;
  blocks: number;
  shortGold: number;
  shortBlocks: number;
}

/** The next ship of the ladder, or null (no yard, no ship of hers yet: the guide's own steps lead; or she has them all). */
export function nextShip(e: Pick<Empire, 'gold' | 'blocks' | 'ships' | 'yards'>): NextShip | null {
  const ships = e.ships(), yards = e.yards();
  if (!ships.length || !yards.length) return null;
  const best = Math.max(-1, ...ships.map((s) => (LADDER as readonly string[]).indexOf(s.kind)));
  const kind = LADDER[best + 1];
  if (!kind) return null;
  const offer = yards[0]!.offers.find((o) => o.kind === kind);
  if (!offer) return null;
  const locked = offer.unlock > 0, gold = locked ? offer.unlock : offer.price, blocks = locked ? 0 : offer.blocks;
  return { kind, locked, gold, blocks, shortGold: Math.max(0, Math.ceil(gold - e.gold)), shortBlocks: Math.max(0, blocks - e.blocks) };
}

/** Its line: her name and what is missing to unlock her or to build her, or that she can be. */
export function nextShipText(name: string, n: NextShip): string {
  const missing = [
    ...(n.shortGold > 0 ? [works.line('blockworks.short-gold', { n: goldText(n.shortGold) })] : []),
    ...(n.shortBlocks > 0 ? [works.line('blockworks.short-blocks', { n: n.shortBlocks })] : []),
  ].join(lines.line('next-ship.and'));
  const said = n.locked ? (missing ? lines.line('next-ship.to-unlock', { missing }) : lines.line('next-ship.ready-unlock')) : missing || lines.line('next-ship.ready');
  return lines.line('next-ship.goal', { ship: name, missing: said });
}
