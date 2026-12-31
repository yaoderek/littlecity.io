// (Platform 44) The world every new Empire opens in, written down (src/world/big/baked.ts). Run by tools/build-empire-beta.mjs.
import '@/life/lights/towns/grow';
import { loadContentRules } from '@/empire/lights/shared/content';
import { loadContentShows } from '@/life/discover';
import { THE_WORLD } from '@/app/lights';
import { packWorld, unpackWorld } from '@/world/big/baked';
import { generateEmpireWorldSoon, LANDING } from '@/world/big/empire-world';

/** Made as the page makes it (src/app/lights.ts bootOf): its content there first. */
export async function bake(): Promise<Uint8Array> {
  await Promise.all([loadContentRules(), loadContentShows()]);
  const g = await generateEmpireWorldSoon(THE_WORLD, { landing: LANDING }, Promise.resolve()), file = packWorld(g, LANDING);
  // (Never shipped unread: the page opens what is read here.)
  const plain = (_: string, v: unknown): unknown =>
    v instanceof Map ? [...(v as Map<unknown, unknown>)]
    : ArrayBuffer.isView(v) ? Buffer.from(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength).toString('base64')
    : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v;
  const read = unpackWorld(file.slice().buffer, THE_WORLD, LANDING);
  for (const k of ['world', 'terrain', 'plan', 'ports'] as const) if (JSON.stringify(read?.[k], plain) !== JSON.stringify(g[k], plain)) throw new Error(`the world read back is not the world made: its ${k}`);
  return file;
}
