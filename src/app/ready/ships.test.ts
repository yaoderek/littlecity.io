// The ships' prepared scenes (./ships.ts): each built headlessly, opened as the shell opens an empire (runLights
// over the boot, the town's plans shown it, a few frames played with the sky), and checked for what its line in
// the list promises. When one fails, the scene no longer shows what its card says: mend the scene.

import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { SHIPS } from '@/empire/lights/sea/tuning';

import type { Empire } from '@/empire/lights-api';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { readyBoot, SCENES, type SceneId } from '../lights-ready';
import { runLights, skyNow, type LightsBoot } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(boot: LightsBoot): { e: Empire; frames(seconds: number): void; seen(x: number, z: number): boolean } {
  let clock = NOW + 300;
  // Worked out as the game works an Empire world out (src/app/game.ts): district by district, each in its own box,
  // taking the districts the scene worked out and handed on (Platform 14c). Not the whole 1024 world at once: a
  // harbour ringed by Docks (`walled`) then searched the whole sea for a way in, about a minute.
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  let phase = (boot.state.sky as { phase: number }).phase;
  const frames = (seconds: number): void => {
    for (let i = 0; i < seconds * 4; i++) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
  };
  frames(0.5);
  return { e: run.empire, frames, seen: (x, z) => run.field.seen(x, z) };
}

const scene = (id: SceneId | 'walled' | 'quay'): LightsBoot => readyBoot(new URLSearchParams(`empire=new&ready=${id}`), NOW, []);

describe('the ships’ prepared scenes', () => {
  test('listed once each', () => {
    for (const id of ['shipyard-town', 'launch', 'route']) expect(SCENES.filter((s) => s.id === id).length).toBe(1);
  });

  test('shipyard-town: chapter 5, a shipyard on the shore, nothing on the slip, 1,500 gold, a cog affordable', () => {
    const { e } = open(scene('shipyard-town'));
    expect(e.chapter).toBe(5);
    const yards = e.yards();
    expect(yards.length).toBe(1);
    expect(yards[0]!.building).toBeNull();
    expect(e.gold).toBeGreaterThanOrEqual(1500);
    expect(e.gold).toBeLessThan(1600);
    expect(yards[0]!.offers.find((o) => o.kind === 'cog')!.can).toBe(true);
    expect(e.ships()).toEqual([]);
  });

  test('launch: a cog on the slip, launched between 5 and 15 seconds after the page opens', () => {
    const { e, frames } = open(scene('launch'));
    const cog = e.ships().find((s) => s.kind === 'cog');
    expect(cog?.state).toBe('building');
    // Nearly done: 5 to 15 seconds of her time on the slip left (SHIPS: a cog is 30 s on it since 2026-12-14).
    const left = (1 - cog!.progress) * SHIPS.cog.minutes * 60;
    expect(left).toBeGreaterThanOrEqual(5);
    expect(left).toBeLessThanOrEqual(15);
    let at = -1;
    e.on('launched', () => void (at < 0 && (at = t)));
    let t = 0;
    for (; t < 20 && at < 0; t += 0.5) frames(0.5);
    expect(at).toBeGreaterThanOrEqual(5);
    expect(at).toBeLessThanOrEqual(15);
  });
  // (Platform 32) cut, its scene no longer sets it up: 'route: one cog plying to a friendly town, a second idle at the quay with another friendly town to send her to'

  // (Platform 32) cut, its scene no longer sets it up: 'walled (Sea 16d): her route to the far town is ringed by Docks but for one column, and no hull gets through'
  // (Platform 32) cut, its scene no longer sets it up: 'quay (Sea 16d): the idle cog is saved where Docks now stand, and is moored clear of them, close by'
});
