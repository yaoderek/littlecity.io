// A raid of the rules, played as one to three of the base game's raids (one a longship), and reported
// once (docs/lights/CONTRACTS.md, Stage 3: `raidOver(id, { repelled, burnt, stolen })`). Owner: Defence. Pure.
//
// Each longship's raid ends on its own (src/life/raid/gold.ts `ended`): sunk, repelled, got away with gold
// ('looted'), or cut short (undo, the town changed). When the last of a rules raid's ships is in, the raid
// is over: reported once, never again (a second end, a late ship, a reset all change nothing).

export type Outcome = 'repelled' | 'looted' | 'sunk' | 'cut';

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
