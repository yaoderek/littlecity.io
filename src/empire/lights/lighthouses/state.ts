// Lighthouses' part of the save (`LightsState.chain`): the lighthouses whose fight for them has begun.
// Owner: Lighthouses. Plain data only; readChain never throws: a missing or broken part reads as empty.

export interface ChainState {
  /** Ids of the lighthouses whose taking has begun (contested while still dark). */
  begun: string[];
}

export function newChain(): ChainState {
  return { begun: [] };
}

/** Lighthouses' part of a saved state read back (absent in saves before the chain: empty). */
export function readChain(saved: unknown): ChainState {
  const c = newChain();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return c;
  const begun = (saved as Record<string, unknown>).begun;
  if (Array.isArray(begun)) for (const id of begun) if (typeof id === 'string' && !c.begun.includes(id)) c.begun.push(id);
  return c;
}
