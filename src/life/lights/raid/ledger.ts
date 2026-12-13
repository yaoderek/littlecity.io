// A raid of the rules, played as one to three of the base game's raids (one a longship), and reported
// once (docs/lights/CONTRACTS.md, Stage 3: `raidOver(id, { repelled, burnt, stolen })`). Owner: Defence. Pure.
//
// Each longship's raid ends on its own (src/life/raid/gold.ts `ended`): sunk, repelled, got away with gold
// ('looted'), or cut short (undo, the town changed). When the last of a rules raid's ships is in, the raid
// is over: reported once, never again (a second end, a late ship, a reset all change nothing).

//
// Fighting 03a: `raidOver` may take the plan's outcome instead (src/empire/lights/fighting/raid-plan.ts) and
// answers the end line as `said`; `sayRaidEnd` below puts it into words (./raid.lines.ts).

import type { RaidSaid } from '@/empire/lights-api';
import lines from './raid.lines';

export type Outcome = 'repelled' | 'looted' | 'sunk' | 'cut';

/**
 * The end line in the player's language, from `RaidLoss.said`: what was saved, then what was lost. `pieceName`
 * names a building's kind in the player's language (the screen's own word for it).
 */
export function sayRaidEnd(said: readonly RaidSaid[], pieceName: (kind: string) => string): string {
  const num = (v: string | number | undefined): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  const out: string[] = [];
  for (const s of said) {
    const v = s.vars ?? {};
    if (s.key === 'raid.beatenOff') {
      const sunk = num(v.sunk), sea = num(v.sea), back = num(v.back);
      const bits = [
        ...(sunk > 0 ? [lines.line('raid.shipsSunk', { n: sunk })] : []),
        ...(sea > 0 ? [lines.line('raid.inSea', { n: sea })] : []),
        ...(back > 0 ? [lines.line('raid.drivenBack', { n: back })] : []),
      ];
      if (bits.length > 0) out.push(lines.line('raid.beatenOff', { what: bits.reduce((x, y) => lines.line('raid.and', { a: x, b: y })) }));
    } else if (s.key === 'raid.neverReached') out.push(lines.line('raid.neverReached', { piece: pieceName(String(v.piece ?? '')) }));
    else if (s.key === 'raid.lost') {
      const burnt = num(v.burnt), gold = num(v.gold);
      const bits = [...(burnt > 0 ? [lines.line('raid.burnt', { n: burnt })] : []), ...(gold > 0 ? [lines.line('raid.taken', { gold })] : [])];
      out.push(...(bits.length > 0 ? bits : [lines.line('raid.nothingLost')]));
    } else if (s.key === 'raid.nothingLost') out.push(lines.line('raid.nothingLost'));
    else if (s.key === 'raid.mendHow') out.push(lines.line('raid.mendHow'));
  }
  return out.reduce((a, b) => (a === '' ? b : lines.line('raid.join', { a, b })), '');
}

export interface RaidReport {
  /** Every ship sunk or driven off with nothing (none got away with gold). */
  repelled: boolean;
  /** Buildings burnt out in it. */
  burnt: number;
  /** A ship got away with gold from the treasury (the rules take the sum). */
  stolen: boolean;
}

/** What the ships' ends say, with the buildings burnt counted by the caller. */
export function reportOf(outcomes: readonly Outcome[], burnt: number): RaidReport {
  const stolen = outcomes.includes('looted');
  return { repelled: !stolen && outcomes.every((o) => o === 'sunk' || o === 'repelled'), burnt: Math.max(0, Math.floor(burnt)), stolen };
}

export class RaidLedger {
  private open = new Map<number, { left: number; outcomes: Outcome[] }>();
  private closed = new Set<number>();

  /** A rules raid begins with `ships` ships under way. False if it was begun (or over) already. */
  begin(id: number, ships: number): boolean {
    if (this.open.has(id) || this.closed.has(id)) return false;
    if (ships <= 0) {
      this.closed.add(id);
      return true;
    }
    this.open.set(id, { left: ships, outcomes: [] });
    return true;
  }

  /** One of its ships' raids is over. The outcomes of them all once the last is in (once); else null. */
  end(id: number, outcome: Outcome): Outcome[] | null {
    const r = this.open.get(id);
    if (!r) return null;
    r.outcomes.push(outcome);
    if (--r.left > 0) return null;
    this.open.delete(id);
    this.closed.add(id);
    return r.outcomes;
  }

  /** One of its ships never came (no beach to land on): one fewer to wait for. As `end`: the outcomes once the last is in. */
  less(id: number): Outcome[] | null {
    const r = this.open.get(id);
    if (!r) return null;
    if (--r.left > 0) return null;
    this.open.delete(id);
    this.closed.add(id);
    return r.outcomes;
  }

  /** Raids still under way. */
  get under(): number[] {
    return [...this.open.keys()];
  }

  /** Reported already (or begun with no ship). */
  over(id: number): boolean {
    return this.closed.has(id);
  }
}
