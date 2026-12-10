// What the town's life needs to draw the fights (CONTRACTS Stage 5a). Owner: Battle. The shell gives it with
// `useBattle(stage, show)` (./start.ts); ./battle.system.ts draws from it. Free build never has one.

import type { LifeStage } from '@/life/api';
import type { Expedition } from './expedition';
import type { FortSite } from './fort';
import type { FightEvent, SeaFight } from './fight';

export interface BattleShow {
  /** The expedition under way, or null. */
  x: Expedition | null;
  /** A fight at home (their assault met by the player's warships), or null. */
  home: SeaFight | null;
  /** The stand-in fort to draw (the Nations owner's draws itself), and whether its beacon burns. */
  fort: FortSite | null;
  lit: boolean;
  /** The player's colour (tabards, the banner). */
  colour: string;
  /** The flagship's aim ring on the water (where the guns will throw), and whether they bear. */
  aim: { x: number; z: number; ok: boolean } | null;
  /** The ground's height (world y) at a point: land, else the sea's. */
  groundY(x: number, z: number): number;
  /** What happened at sea, after it is drawn (the helm's captions: "A hit!", "Sunk!"). */
  heard?(e: FightEvent, sea: SeaFight): void;
}

const shows = new WeakMap<LifeStage, BattleShow>();
export function useBattle(stage: LifeStage, show: BattleShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}
export function battleOf(stage: LifeStage): BattleShow | null {
  return shows.get(stage) ?? null;
}
