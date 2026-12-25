// One test over the prepared scenes (Platform 34): a sample of them, spread over the whole list, each opened as the shell
// opens it and played a few frames without throwing. Every scene in the full run (LC_FULL=1). A scene has no test of its own.
import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { FOUND, readyBoot, SCENES } from '../lights-ready';
import { runLights, skyNow } from '../lights';
import { FULL, sized } from '../../../tests/helpers/tier';

const NOW = 1_800_000_000_000;
const ALL: readonly string[] = [...SCENES.filter((s) => !s.stub).map((s) => s.id), ...FOUND.map((s) => s.id)];
const SAMPLE = 8;
const ids = FULL ? ALL : Array.from({ length: SAMPLE }, (_, i) => ALL[Math.floor((i * ALL.length) / SAMPLE)]!);

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test.each(ids)('%s opens and plays', (id) => {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=7`), NOW, []);
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  let phase = (boot.state.sky as { phase: number } | undefined)?.phase ?? 0.3;
  for (let i = 0; i < 2; i++) {
    clock += 250;
    phase = (phase + 0.25 / 480) % 1;
    const k = skyNow(phase);
    run.empire.sky(k.part, k.progress);
    run.frame(0.25);
  }
  expect(run.empire.gold).toBeGreaterThanOrEqual(0);
  expect(run.empire.blocks).toBeGreaterThanOrEqual(0);
}, sized(60_000, 120_000));
