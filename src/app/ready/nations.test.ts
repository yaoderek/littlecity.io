// The nations' prepared scenes (./nations.ts): each built headlessly, opened as the shell opens an empire (runLights
// over the boot, the town's plans shown it, a few frames played with the sky), and checked for what its line in the
// list promises. When one fails, the scene no longer shows what its card says: mend the scene.

import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { withinNotice } from '@/life/lights/nations/plan';
import { FIRST_LOOK } from '@/life/lights/nations/start';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { NOTICE_REACH } from '@/world/big/nations';
import { setBuildGate } from '@/world/world';
import { readyScene, SCENES, type SceneId } from '../lights-ready';
import { runLights, skyNow, type LightsBoot, type LightsRun } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(boot: LightsBoot): { run: LightsRun; e: Empire; frames(seconds: number): void } {
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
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
  return { run, e: run.empire, frames };
}

const made = (id: SceneId) => readyScene(id, 7, NOW, []);

describe('the nations’ prepared scenes', () => {
  test('listed once each', () => {
    for (const id of ['redsails', 'noticed', 'assault']) expect(SCENES.filter((s) => s.id === id).length).toBe(1);
  });

  test('redsails: chapter 6 by day, noticed, the fort, harbour and outposts explored, the boat off their coast', () => {
    const r = made('redsails');
    const { run, e } = open(r.boot);
    const rs = r.boot.plan.nations[0]!;
    expect(e.chapter).toBe(6);
    expect(e.nations()[0]!.noticed).toBe(true);
    expect(e.nations()[0]!.beaten).toBe(false);
    // No assault for many minutes yet.
    expect(e.assaultDue ?? 0).toBeGreaterThan(600);
    for (const p of [{ x: rs.x, z: rs.z }, ...rs.outposts, ...rs.berths.map((b) => ({ x: Math.floor(b.x), z: Math.floor(b.z) }))]) expect(run.field.seen(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    // Explored, never the player's: the fort is not clear.
    expect(run.field.clear(rs.x, rs.z)).toBe(false);
    const boat = r.boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(boat.x - rs.x, boat.z - rs.z)).toBeLessThan(26);
    expect(skyNow((r.boot.state.sky as { phase: number }).phase).part).toBe('day');
    expect(Math.hypot(r.look.x - rs.x, r.look.z - rs.z)).toBeLessThan(12);
  });

  test('noticed: the same coast explored, not yet noticed at the open; they notice ten seconds in', () => {
    const r = made('noticed');
    const { run, e } = open(r.boot);
    const rs = r.boot.plan.nations[0]!;
    expect(e.chapter).toBe(6);
    expect(e.nations()[0]!.noticed).toBe(false);
    expect(run.field.seen(rs.x, rs.z)).toBe(true);
    const f = run.field;
    // Within their reach already: the nations' first look (FIRST_LOOK, ten seconds after the open) notices her.
    expect(withinNotice(f.bytes, f.size, rs.waters, NOTICE_REACH)).toBe(true);
    expect(FIRST_LOOK).toBe(10);
  });

  test('assault: noticed, their first assault sets out within five seconds of the open; the map thirty seconds in', () => {
    const r = made('assault');
    const { e, frames } = open(r.boot);
    expect(e.nations()[0]!.noticed).toBe(true);
    const out: number[] = [];
    e.on('assault', (p) => out.push(p.ships));
    frames(5);
    expect(out.length).toBe(1);
    expect(out[0]).toBeGreaterThanOrEqual(3);
    expect(r.after?.find((x) => x.camera)?.at).toBe(30);
  });
});
