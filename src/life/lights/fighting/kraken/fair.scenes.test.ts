// (Fighting 23) The prepared scenes of krakens fair open as the shell opens them: `kraken-spear` (her frigate at sea,
// two spears aboard, the kraken dealt at once at the helm) and `home-waters` (her armed first boat just inside the
// home harbour's line, bow out, a kraken prepared to rise just past the line and give up).
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FAIR, inBay } from './fair';
import spearScene, { SPEAR_SCENE } from './kraken-spear.scene';
import homeScene from './home-waters.scene';
import { FULL } from '../../../../../tests/helpers/tier';

type Saved = { content: { deck?: { prepared?: { name: string } }; kraken?: { prep?: string }; shop?: { open?: string[]; spears?: Record<string, number> }; gun?: { fitted: boolean } }; ships?: { id: number; kind: string }[] };

describe('krakens fair: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test.runIf(FULL)('kraken-spear: her frigate at sea with two spears aboard, the kraken dealt at once at the helm', () => {
    const r = readyScene(spearScene.from, 7, 1_700_000_000_000, [], spearScene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as Saved;
    expect(saved.content.deck?.prepared?.name).toBe('kraken');
    const frigate = saved.ships?.find((s) => s.kind === 'frigate');
    expect(frigate).toBeTruthy();
    expect(saved.content.shop?.open).toContain('spear');
    expect(saved.content.shop?.spears?.[String(frigate!.id)]).toBe(SPEAR_SCENE.spears);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  test.runIf(FULL)('home-waters: her armed boat just inside the line, bow out; a kraken prepared to rise past it and give up', () => {
    const r = readyScene(homeScene.from, 7, 1_700_000_000_000, [], homeScene);
    const v = r.boot.state.voyage as { x: number; z: number; heading: number };
    expect(v).toBeTruthy();
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as Saved;
    expect(saved.content.deck?.prepared?.name).toBe('kraken');
    expect(saved.content.kraken?.prep).toBe('shore');
    expect(saved.content.gun?.fitted).toBe(true);
    const bay = r.boot.plan.landing.bay ?? null;
    if (bay) {
      expect(inBay(bay, v.x, v.z)).toBe(true);
      // (A few columns inside the line, not deep in the bay.)
      const ol = Math.hypot(bay.out.x, bay.out.z);
      const u = ((v.x - bay.x - 0.5) * bay.out.x + (v.z - bay.z - 0.5) * bay.out.z) / ol;
      expect(u).toBeGreaterThan(bay.deep);
      expect(u).toBeLessThan(bay.deep + FAIR.mouth);
    }
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
