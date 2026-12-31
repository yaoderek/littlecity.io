// (Platform 44) The world every new Empire opens in, as the beta's build wrote it down (src/world/big/baked.ts): the page sends
// for it before the game's own code (tools/empire-beta/start.js) and hands it over here. No such file (the dev site, a dev
// server), or it did not come: null, and the world is made as before.

import type { EmpireWorld } from '@/world/big/empire-world';
import { unpackWorld } from '@/world/big/baked';

interface Parts {
  worldSoon?: Promise<ArrayBuffer | null> | null;
}
const parts = (): Parts | undefined => (globalThis as { lcParts?: Parts }).lcParts;

/** The file is on its way: nobody need begin making the world. */
export const bakedComes = (): boolean => !!parts()?.worldSoon;

/** The world of `seed` landed as `landing`, if that is the one in the file (once: the file is let go). */
export async function bakedWorld(seed: number, landing: number): Promise<EmpireWorld | null> {
  const p = parts(), soon = p?.worldSoon;
  if (!p || !soon) return null;
  p.worldSoon = null;
  try {
    const file = await soon;
    return file && unpackWorld(file, seed, landing);
  } catch {
    return null;
  }
}
