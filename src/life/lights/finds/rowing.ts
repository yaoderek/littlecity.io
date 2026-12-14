// (Sea 17) The salvage boat as others ask after it, plain and kept here so they need not load the finds' drawing:
// the act (../sea/acts/salvage.act.ts) offers nothing while the boat is away and says when no road is clear; the
// shell hands Esc here while the boat is away (it is called back); a ship's sail is drawn down while she heaves to.
// Written by ./finds.system.ts only. Nothing here is saved.

let away: string | null = null;
let heaving = false;
let recalled = false;
let blocked: ReadonlySet<string> = new Set();

/** The wreck her boat is away to now, or null. */
export function salvageAway(): string | null {
  return away;
}

/** She lies hove to while her boat is away (her sail down, her helm not answering). */
export function heavingTo(): boolean {
  return heaving;
}

/** No clear road for the boat from her to this wreck now. */
export function noRoad(id: string): boolean {
  return blocked.has(id);
}

/** Esc while the boat is away: it is called back (true: Esc was taken). */
export function recallSalvage(): boolean {
  if (away === null) return false;
  recalled = true;
  return true;
}

/** ./finds.system.ts: what it is doing now. */
export const rowingNow = {
  set(id: string | null, heave: boolean): void {
    away = id;
    heaving = id !== null && heave;
    if (id === null) recalled = false;
  },
  blocked(ids: ReadonlySet<string>): void {
    blocked = ids;
  },
  /** A recall asked for since last looked (taken once). */
  takeRecall(): boolean {
    const r = recalled;
    recalled = false;
    return r;
  },
};
