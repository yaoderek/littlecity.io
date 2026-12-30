// (World 26) A kept Empire from before the ports: each is laid in it where the sea is empty, and nowhere she has built.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import { generateEmpireWorld, LANDING } from './empire-world';
import { layPorts, PORTS, refusePorts, type Kept } from './ports';

afterAll(() => setMapSize(48));

describe('the ports in a kept Empire', () => {
  const make = () => generateEmpireWorld(7, { landing: LANDING });
  /** The save: the sea without them, and a house of hers at (x, z). */
  const old = make(), none: Kept = { world: old.world, state: { ports: Object.fromEntries(PORTS.map((p) => [p.id, 0])) }, ground: [] };
  refusePorts(none, old);
  const save = (x: number, z: number): Kept => {
    const blocks = new Map(old.world.blocks), seq = old.world.nextSeq;
    blocks.set(key(x, 1, z), { ...[...blocks.values()][0]!, seq });
    return { world: { ...old.world, blocks, nextSeq: seq + 1 }, state: { empire: { baseSeq: seq } }, ground: [] };
  };
  const pieces = (k: Kept, p: (typeof PORTS)[number]): number => [...k.world.blocks.keys()].filter((c) => own.get(p.id)!.has(c)).length;
  const today = make(), own = new Map(today.ports!.map((p) => [p.id, new Set(p.blocks.map(([c]) => c))]));

  test('all of them, and nothing of hers moved', () => {
    const g = make(), kept = save(2, 2);
    refusePorts(kept, g);
    const laid = layPorts(kept, g, false);
    for (const p of PORTS) expect(pieces(laid, p), p.id).toBe(own.get(p.id)!.size);
    for (const [c, b] of kept.world.blocks) if (![...own.values()].some((o) => o.has(c))) expect(laid.world.blocks.get(c) ?? null).toEqual(today.world.blocks.has(c) || b.seq >= old.world.nextSeq ? b : null);
    expect(laid.state.ports).toEqual(Object.fromEntries(PORTS.map((p) => [p.id, p.version])));
    // (Opened again, nothing is laid twice.)
    expect(layPorts(laid, g, false)).toBe(laid);
  });

  test('one house of hers in a port’s waters: that one alone is left out, for good', () => {
    const p = PORTS[0]!, kept = save(p.x + 30, p.z + 40), g = make();
    refusePorts(kept, g);
    const laid = layPorts(kept, g, false);
    expect(g.plan.towns.some((t) => t.id === p.id)).toBe(false);
    expect((laid.state.ports as Record<string, number>)[p.id]).toBe(0);
    expect(laid.world.blocks.get(key(p.x + 30, 1, p.z + 40))!.seq).toBe(old.world.nextSeq);
    expect(g.ports!.length).toBe(PORTS.length - 1);
  });
});
