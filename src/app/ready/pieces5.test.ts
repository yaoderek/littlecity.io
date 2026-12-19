// Stage 5a's pieces, played as the shell plays them (`runLights` over the prepared scenes of ./pieces5.ts):
//
//   bridges    a span of five to the islet lights its own way (each square a light of reach 3), clears the
//              cloud over the islet's near end, costs nothing, and joins it to the town's walking graph; taken
//              up, the light goes back to the cloud and the islet is an island again (a house built there meanwhile
//              keeps its own light: a house within 45 of a great light always does). A span of nine costs 40 gold
//              for each square past six, taken when laid and given back when taken up.
//   barracks   cut with the squads (Slice 03): its old link opens the town.

import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import { runLights, type LightsBoot } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

// (Platform 32) ready=bridge's two tests cut: since World 12's harbour home its bridgeSpot finds no islet site off the shore
// (scene rot, for the Pieces owner). The bridge's rules are src/empire/lights/war.test.ts's.

describe('ready=barracks (cut, Slice 03)', () => {
  test('its old link opens the town', () => {
    const say: string[] = [];
    const a = readyBoot(new URLSearchParams('empire=new&ready=barracks'), NOW, say);
    const b = readyBoot(new URLSearchParams('empire=new&ready=town'), NOW, []);
    expect(say.join(' ')).not.toContain('No prepared scene');
    expect(a.state).toEqual(b.state);
  });
});

describe('an ally', () => {
  test('on the rules\' joined the town\'s light is the player\'s: its clearing is the player\'s land, kept so after a reload', () => {
    const boot: LightsBoot = readyBoot(new URLSearchParams('empire=new&ready=trader'), NOW, []);
    const town = boot.plan.towns[0]!;
    // WRITTEN (as the rules would have it once she is friendly, her price in hand: Neighbours 02): standing 80, 800 gold.
    const snap = boot.state.empire as { played: number; gold: number; towns: Record<string, { met: boolean; standing: number; friendlySince?: number }> };
    snap.towns[town.id] = { ...(snap.towns[town.id] ?? { met: true, standing: 80 }), standing: 80, friendlySince: 0 };
    snap.gold = Math.max(snap.gold, 800);
    snap.played = Math.max(snap.played, 700);
    // Seen (so its light is in the field), as the trader's call has it.
    boot.seen[Math.round(town.x) + Math.round(town.z) * boot.plan.size] = 1;
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    const [tx, tz] = [Math.round(town.x), Math.round(town.z)];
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
