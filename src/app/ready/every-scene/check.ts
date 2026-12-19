// Every prepared scene on the landing a new Empire gets (Platform 06): each listed scene and each scene file,
// opened as the shell opens it (src/app/lights-ready.test.ts: the rules from the boot's snapshot, shown the
// town and its dressing, a few frames played with the sky), on seeds 7, 1, 23 and 12. Cut into files by seed and
// half the list so that each finishes in about two minutes alone (ten or more on a busy machine).
//
// (Platform 32) In the full run only (`npm run check:full`): the gate opens no prepared scene by the hundred. The browser
// smoke test opens the list of scenes (tests/e2e/smoke-empire.e2e.test.ts).
//
//   no scene throws;
//   the landing is the one a new Empire gets on that seed, and sound (../../../life/lights/opening/sound.ts);
//   every home of the player's is lived in (none their people cannot reach: since Home 12c, every home however it lies).
//
// What each scene promises is held by its own test.
import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { generateLanding, LANDING, landingOnChart } from '@/world/big/empire-world';
import { faults } from '@/life/lights/opening/sound';
import { roofSpot } from '@/ui/lights/guide/spot';
import { FOUND, readyBoot, SCENES } from '../../lights-ready';
import { runLights, skyNow } from '../../lights';
import { FULL } from '../../../../tests/helpers/tier';

const NOW = 1_800_000_000_000;

/** Every scene the list shows, by its address's name. */
export const ALL: readonly string[] = [...SCENES.filter((s) => !s.stub).map((s) => s.id), ...FOUND.map((s) => s.id)];

function open(id: string, seed: number): { boot: ReturnType<typeof readyBoot> } {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=${seed}`), NOW, []);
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
  return { boot };
}

/** The test for one seed and one part of the list (`part` of `of`). */
export function everyScene(seed: number, part: number, of: number): void {
  afterAll(() => {
    setBuildGate(null);
    setMapSize(48);
  });
  const ids = ALL.filter((_id, i) => i % of === part);
  test.runIf(FULL)(`seed ${seed}, scenes ${ids.join(', ')}: open on the new Empire's sound landing`, () => {
    const land = generateLanding(seed, { landing: LANDING });
    expect(faults({ terrain: land.terrain, landing: land.landing, blocks: land.blocks.keys(), seed }, roofSpot)).toEqual([]);
    const bad: string[] = [];
    for (const id of ids) {
      let o: ReturnType<typeof open>;
      try {
        o = open(id, seed);
      } catch (e) {
        bad.push(`${id} throws: ${(e as Error).stack?.split('\n').slice(0, 3).join(' ')}`);
        continue;
      }
      if (o.boot.state.landing !== LANDING) bad.push(`${id}: landing ${String(o.boot.state.landing)}`);
      if (JSON.stringify(o.boot.plan.landing) !== JSON.stringify(landingOnChart(land.landing))) bad.push(`${id}: not the new Empire's landing`);
    }
    expect(bad).toEqual([]);
  }, 900_000);
}
