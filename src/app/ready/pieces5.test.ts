// A town that joined is hers, and still hers after a reload.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveShape } from '@/resolve/index';
import { JOIN } from '@/empire/lights/neighbours/tuning';
import { setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import { runLights, type LightsBoot } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe('an ally', () => {
  test('on the rules\' joined the town\'s light is the player\'s: its clearing is the player\'s land, kept so after a reload', () => {
    const boot: LightsBoot = readyBoot(new URLSearchParams('empire=new&ready=trader'), NOW, []);
    const town = boot.plan.towns[0]!;
    // WRITTEN (as the rules would have it once she is friendly, her price in hand: Neighbours 02): standing 80.
    const snap = boot.state.empire as { played: number; gold: number; towns: Record<string, { met: boolean; standing: number; friendlySince?: number }> };
    snap.towns[town.id] = { ...(snap.towns[town.id] ?? { met: true, standing: 80 }), standing: 80, friendlySince: 0 };
    snap.gold = Math.max(snap.gold, JOIN.prices[0]);
    snap.played = Math.max(snap.played, 700);
    // Seen (so its light is in the field), as the trader's call has it.
    boot.seen[Math.round(town.x) + Math.round(town.z) * boot.plan.size] = 1;
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    // (A column of it that no light of hers reaches: Firstlight's may take in the town's middle.)
    let [tx, tz] = [Math.round(town.x), Math.round(town.z)];
    for (let k = 0; k < 24 && run.landClear(tx, tz); k++) [tx, tz] = [Math.round(town.x + 10 * Math.cos((k * Math.PI) / 12)), Math.round(town.z + 10 * Math.sin((k * Math.PI) / 12))];
    expect(run.landMask.theirs!(tx, tz), 'theirs before').toBe(true);
    expect(run.landClear(tx, tz)).toBe(false);
    expect(run.empire.askToJoin(town.id)).toBe(true);
    expect(run.landMask.theirs!(tx, tz), 'the player\'s after').toBe(false);
    expect(run.landClear(tx, tz)).toBe(true);
    expect(run.lights.find((l) => l.id === `town:${town.id}`)?.town).toBeUndefined();
    // A reload: the joined town is the player's from the start.
    const again = { ...boot, state: { ...boot.state, empire: run.empire.snapshot() } };
    const run2 = runLights(again, boot.world, shape, () => {}, () => NOW + 600);
    expect(run2.landClear(tx, tz)).toBe(true);
    expect(run2.landMask.theirs!(tx, tz)).toBe(false);
  });
});
