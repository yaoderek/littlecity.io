// Helpers for Fighting's raid scenes' tests (not a test file; it opens the scenes as the shell does, so it
// reads the shell). A scene opened as the shell opens it (src/app/ready/every-scene/check.ts): the rules from the boot's
// snapshot, shown the town, played with the sky; then played on, touched, until its raid sets out.

// eslint-disable-next-line no-restricted-imports -- tests only: opens the scene as the shell does
import { readyBoot } from '@/app/lights-ready';
// eslint-disable-next-line no-restricted-imports -- tests only: plays it as the shell does
import { runLights, skyNow, type LightsRun } from '@/app/lights';
import type { EmpireEvents } from '@/empire/lights-api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { skyAt } from '@/empire/lights/sky';

const NOW = 1_800_000_000_000;

export interface OpenedRaid {
  run: LightsRun;
  boot: ReturnType<typeof readyBoot>;
  /** The sky when the page opened. */
  sky: ReturnType<typeof skyAt>;
  /** Seconds after the page opened that the raid set out (null: it did not within a minute). */
  after: number | null;
  raid: EmpireEvents['raid'] | null;
  /** Her homes nobody reaches when the page opened (the every-scene check wants none). */
  unreached: number;
}

export function openRaid(id: string, seed = 7): OpenedRaid {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  const unreached = run.empire.unreached().length;
  const play = boot.state.play as number;
  const sky = skyAt(play);
  let phase = (boot.state.sky as { phase: number }).phase;
  let raid: EmpireEvents['raid'] | null = null;
  let after: number | null = null;
  run.empire.on('raid', (p) => (raid ??= p));
  run.empire.touched(play);
  for (let i = 0; i < 4 * 60 && raid === null; i++) {
    clock += 250;
    phase = (phase + 0.25 / 480) % 1;
    const k = skyNow(phase);
    run.empire.sky(k.part, k.progress);
    run.frame(0.25);
    if (raid !== null) after = (i + 1) / 4;
  }
  return { run, boot, sky, after, raid, unreached };
}
