// (Platform 44) The save guard: an Empire far along, opened while the drawings that come behind the start are not there, and kept at once,
// loses nothing: every rule reads its bag from the start, and a bag no rule here knows is written back as it was.
import { afterAll, expect, test, vi } from 'vitest';
import { setMapSize } from '@/core/grid';
import { allSystems } from '@/life/discover';
import { resolveShape } from '@/resolve/index';
import { toRecord } from '@/world/big/save';
import { setBuildGate } from '@/world/world';
import { bootLights, runLights, type Shelf } from './lights';

vi.mock('@/life/content-later', () => ({ default: {} }));
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test('a far-along save opened and kept at once, before the rest is in, and opened again: nothing lost', async () => {
  const rows = new Map<string, unknown>();
  const shelf: Shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (rec) => (rows.set(rec.id, structuredClone(rec)), true) };
  const far = (await bootLights(new URLSearchParams('empire=new&ready=last-outside'), 1))!;
  const empire = far.state.empire as Record<string, unknown>, content = empire.content as Record<string, unknown>;
  expect(Object.keys(content).length).toBeGreaterThan(20);
  content['not-in-this-build'] = { won: 3, at: [1, 2] };
  rows.set('main', structuredClone(toRecord('main', far.world, far.plan.size, far.seen, far.state, 1)));
  const open = async (now: number): Promise<{ state: Record<string, unknown>; blocks: ReadonlyMap<number, { kind: string }> }> => {
    const b = (await bootLights(new URLSearchParams('empire=1'), now, async () => shelf))!;
    expect([b.fresh, b.keeps]).toEqual([false, true]);
    expect(allSystems().some((s) => s.id === 'lights.fighting.kraken')).toBe(false);   // (the drawings are not in)
    const run = runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => now);
    run.flush();
    await new Promise((r) => setTimeout(r, 30));
    const kept = rows.get('main') as { state: Record<string, unknown> };
    return { state: structuredClone(kept.state.empire) as Record<string, unknown>, blocks: b.world.blocks };
  };
  const once = await open(2), twice = await open(3);
  // (The guns of places already taken go as the world is laid round her again, src/world/big/relay.ts: the scene had left them standing.)
  const gone = [...far.world.blocks].filter(([c, b]) => b.kind !== 'cannon' && !once.blocks.has(c)).map(([c, b]) => `${b.kind} ${b.color} ${b.rot} ${b.seq} at ${c}`);
  expect(gone).toEqual([]);
  expect([...twice.blocks.keys()]).toEqual([...once.blocks.keys()]);
  const bags = (s: Record<string, unknown>): Record<string, unknown> => s.content as Record<string, unknown>;
  expect(bags(once.state)['not-in-this-build']).toEqual({ won: 3, at: [1, 2] });
  for (const name of Object.keys(content)) expect(bags(once.state)[name], name).toEqual(content[name]);
  expect(bags(twice.state)).toEqual(bags(once.state));
  for (const k of Object.keys(empire)) expect(once.state, k).toHaveProperty(k);
});
