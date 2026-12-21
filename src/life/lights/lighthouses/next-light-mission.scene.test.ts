// (Neighbours 09b) `ready=next-light-mission` opened as the shell opens it: chapter 4 at the helm 20 columns off Wreckers'
// Rock, 1 to 3 lit, and the Missions' line for the next lighthouse names it with its price and its guard under it (the
// tick and the next line on a relight: ../../../ui/lights/guide/next-light.test.ts).
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { addLines } from '@/i18n';
import { loadContentRules } from '@/empire/lights/shared/content';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import lightLines from '@/ui/lights/guide/next-light.lines';
import { lightDone, litLights, nextLight } from '@/ui/lights/guide/next-light';
import chainLines from './chain.lines';
import { N } from './wreckers-rock/wreckers-rock.rules';
import { FAR } from './wreckers-rock/wreckers-rock.scene';

addLines(chainLines.byLang);
addLines(lightLines.byLang);

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe('ready=next-light-mission', () => {
  test("chapter 4, 20 columns off Wreckers' Rock: the Missions name it, its price and its guard", () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=next-light-mission&seed=7'), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolver.poll()!.dressing);
    run.frame(0.25);
    const e = run.empire;
    expect(e.chapter).toBe(4);
    const rock = e.lighthouses().find((l) => l.n === N)!;
    const v = boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(v.x - rock.x, v.z - rock.z)).toBeGreaterThan(FAR - 4);
    const l = nextLight(e)!;
    expect(l).toMatchObject({ id: `next-light-${N}`, act: 'relight', block: 'guarded', at: { x: rock.x, z: rock.z } });
    expect(l.text).toBe("Relight Wreckers' Rock: 1,200 gold");
    expect(l.hint).toBe('Their ship guards it: beat it first.');
    expect(lightDone(l.id, litLights(e))).toBe(false);
    expect([1, 2, 3].every((n) => litLights(e).has(n))).toBe(true);
  });
});
