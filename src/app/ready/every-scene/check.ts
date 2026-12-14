// Every prepared scene on the landing a new Empire gets (Platform 06): each listed scene and each scene file,
// opened as the shell opens it (src/app/lights-ready.test.ts: the rules from the boot's snapshot, shown the
// town and its dressing, a few frames played with the sky), on seeds 7, 1, 23 and 12. Cut into files by seed and
// half the list so that each finishes in about two minutes.
//
//   no scene throws;
//   the landing is the one a new Empire gets on that seed, and sound (../../../life/lights/opening/sound.ts);
//   every home of the player's is lived in (none their people cannot reach), but over-the-water's four (on seed 12, none).
//
// What each scene promises is held by its own test.
import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { generateLanding, LANDING } from '@/world/big/empire-world';
import { faults } from '@/life/lights/opening/sound';
import { roofSpot } from '@/ui/lights/guide/spot';
import { FOUND, readyBoot, SCENES } from '../../lights-ready';
import { runLights, skyNow } from '../../lights';

const NOW = 1_800_000_000_000;

/** Every scene the list shows, by its address's name. */
export const ALL: readonly string[] = [...SCENES.filter((s) => !s.stub).map((s) => s.id), ...FOUND.map((s) => s.id)];

/**
 * Homes their people cannot reach, as each scene is made, by seed (over-the-water's are across the channel; on seed
 * 12 its people reach every one). Sea 19h: counted per seed, as each was measured.
 */
const UNREACHED: Record<string, Readonly<Record<number, number>>> = { 'over-the-water': { 1: 4, 7: 4, 12: 0, 23: 4 } };

function open(id: string, seed: number): { unreached: number; boot: ReturnType<typeof readyBoot> } {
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
  return { unreached: run.empire.unreached().length, boot };
}

/** The test for one seed and one part of the list (`part` of `of`). */
export function everyScene(seed: number, part: number, of: number): void {
  afterAll(() => {
    setBuildGate(null);
    setMapSize(48);
  });
  const ids = ALL.filter((_id, i) => i % of === part);
  test(`seed ${seed}, scenes ${ids.join(', ')}: open on the new Empire's sound landing, every home lived in`, () => {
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
      if (JSON.stringify(o.boot.plan.landing) !== JSON.stringify(land.landing)) bad.push(`${id}: not the new Empire's landing`);
      if (o.unreached !== (UNREACHED[id]?.[seed] ?? 0)) bad.push(`${id}: ${o.unreached} homes nobody reaches`);
    }
    expect(bad).toEqual([]);
  }, 230_000);
}
