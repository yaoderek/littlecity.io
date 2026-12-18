// (World 15) The way west from home (./stilt-shallows.scene.ts), as the shell opens it: her boat a short way west of
// home's island, her bow west, Pelican Key on the Stilt Keys ahead.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import sc from './stilt-shallows.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => setMapSize(48));

describe('the way west, as the shell opens it', () => {
  test('her boat a short way west of home, bow west, Pelican Key ahead within a short sail', () => {
    const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
    expect(r.look).toMatchObject({ on: 'boat' });
    const f = r.boot.plan.landing.fire;
    expect(r.look.x).toBeLessThan(f.x - 40);
    expect(Math.abs(r.look.z - f.z)).toBeLessThan(30);
    const key = r.boot.plan.places!.find((p) => p.id === 'pelican-key')!;
    expect(Math.hypot(key.x - r.look.x, key.z - r.look.z)).toBeLessThan(80);
    const v = r.boot.state.voyage as { heading: number };
    // Her bow west (@/empire/voyage/sailing `headingOf`: 0 north, 90 west).
    expect(Math.abs(((v.heading - 90 + 540) % 360) - 180)).toBeLessThan(45);
  }, 240_000);
});
