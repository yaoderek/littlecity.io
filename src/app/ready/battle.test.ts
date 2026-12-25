// An old save taken mid-expedition (the fight deleted since) opens with the fight forgotten.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire } from '@/empire/lights/empire';
import { foundRules, loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import type { LightsBoot } from '../lights';

beforeAll(async () => {
  await loadContentRules();
});

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

const scene = (id: string): LightsBoot => readyBoot(new URLSearchParams(`empire=new&ready=${id}`), NOW, []);

describe('a save from before the new fight', () => {
  test('an old save taken mid-landing opens with the fight forgotten: her ships at home, whole, its squads dropped', { timeout: 120_000 }, () => {
    const boot = scene('fleet');
    const snap = boot.state.empire as { ships: { id: number }[]; squads?: unknown; nextSquad?: number; expedition: unknown };
    // The old fight's fields (before order 06d deleted it, and the squads before Slice 03): the expedition under way,
    // its squads ashore.
    snap.squads = [1, 2].map((id, i) => ({ id, barracks: 'barracks', town: 'landing', state: 'ashore', ship: snap.ships[i + 1]?.id ?? null, startedAt: 0 }));
    snap.nextSquad = 3;
    snap.expedition = { nation: 'red-sails', ships: snap.ships.map((s) => s.id), squads: [1, 2], phase: 'landing' };
    const e = createEmpire(7, JSON.parse(JSON.stringify(snap)), NOW, foundRules());
    expect(e.expedition()).toBeNull();
    expect(e.ships().filter((s) => s.kind === 'cog').map((s) => s.state)).toEqual(['idle', 'idle', 'idle']);
    const back = e.snapshot() as Record<string, unknown>;
    expect(back.squads).toBeUndefined();
    expect(back.nextSquad).toBeUndefined();
    expect(e.setFleet(e.ships()[1]!.id, true)).toBe(true);
  });
});
