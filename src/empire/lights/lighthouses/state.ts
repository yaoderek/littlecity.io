// Lighthouses' part of the save (`LightsState.chain`): the lighthouses whose fight for them has begun.
// Owner: Lighthouses. Plain data only; readChain never throws: a missing or broken part reads as empty.
// (Slice 01: what an old save had carried out to one, or aboard on the way, is read past and dropped: nothing is
// carried any more, and a half-carried price is simply unlit.)

export interface ChainState {
  /** Ids of the lighthouses whose taking has begun (contested while still dark). */
  begun: string[];
  /** (Home 41) The light the Missions name, till it is lit (absent: none named yet). */
  goal?: string;
}

export function newChain(): ChainState {
  return { begun: [] };
}

const rec = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);

/** Lighthouses' part of a saved state read back (absent in saves before the chain: empty). */
export function readChain(saved: unknown): ChainState {
  const c = newChain();
  const begun = rec(saved)?.begun;
  if (Array.isArray(begun)) for (const id of begun) if (typeof id === 'string' && !c.begun.includes(id)) c.begun.push(id);
  const goal = rec(saved)?.goal;
  if (typeof goal === 'string') c.goal = goal;
  return c;
}
