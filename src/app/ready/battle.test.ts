// An old save taken mid-expedition (the fight deleted since) opens through the shell with the fight forgotten.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { loadContentRules } from '@/empire/lights/shared/content';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import { runLights, type LightsBoot } from '../lights';

beforeAll(async () => {
  await loadContentRules();
});

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

/** Opened as the shell opens it. */
function open(boot: LightsBoot): Empire {
  const clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  return run.empire;
}

const scene = (id: string): LightsBoot => readyBoot(new URLSearchParams(`empire=new&ready=${id}`), NOW, []);

describe('a save from before the new fight', () => {
  test('an old save taken mid-landing opens through the shell with the fight forgotten: her ships at home, whole, its squads dropped', { timeout: 120_000 }, () => {
    const boot = scene('fleet');
    const snap = boot.state.empire as { ships: { id: number }[]; squads?: unknown; nextSquad?: number; expedition: unknown };
    // The old fight's fields (before order 06d deleted it, and the squads before Slice 03): the expedition under way,
    // its squads ashore, and the shell's record of a prepared moment it took up once.
    snap.squads = [1, 2].map((id, i) => ({ id, barracks: 'barracks', town: 'landing', state: 'ashore', ship: snap.ships[i + 1]?.id ?? null, startedAt: 0 }));
    snap.nextSquad = 3;
    snap.expedition = { nation: 'red-sails', ships: snap.ships.map((s) => s.id), squads: [1, 2], phase: 'landing' };
    boot.state.battle = { ready: 'landing' };
    const e = open(boot);
    expect(e.expedition()).toBeNull();
    expect(e.ships().filter((s) => s.kind === 'cog').map((s) => s.state)).toEqual(['idle', 'idle', 'idle']);
    const back = e.snapshot() as Record<string, unknown>;
    expect(back.squads).toBeUndefined();
    expect(back.nextSquad).toBeUndefined();
    expect(e.setFleet(e.ships()[1]!.id, true)).toBe(true);
  });
});
