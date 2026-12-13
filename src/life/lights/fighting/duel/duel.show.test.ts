// No raid while she fights (Fighting, order 05b): the holds the duel's show keeps on the raids.

import { beforeAll, describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import { FIGHT_OVER, holdRaids, publishRings, type Holds } from './duel.show';
import duel from './duel.rules';

function fake(): { calls: [string, boolean][]; holdRaids(why: string, on: boolean): void } {
  const calls: [string, boolean][] = [];
  return { calls, holdRaids: (why, on) => void calls.push([why, on]) };
}
const fresh = (): Holds => ({ helm: false, fight: false, quiet: 0 });
const idle = { helm: false, shot: false, pressed: false };

describe('holdRaids', () => {
  it('holds for the helm while a helm is taken, said once each way', () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, idle);
    expect(e.calls).toEqual([]);
    holdRaids(e, h, 0.1, { ...idle, helm: true });
    holdRaids(e, h, 0.1, { ...idle, helm: true });
    expect(e.calls).toEqual([['helm', true]]);
    holdRaids(e, h, 0.1, idle);
    expect(e.calls).toEqual([['helm', true], ['helm', false]]);
  });

  it("holds for the fight from a foe's first shot, not from its ring", () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, { helm: true, shot: false, pressed: true });
    expect(e.calls).toEqual([['helm', true]]);
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    expect(e.calls).toEqual([['helm', true], ['fight', true]]);
  });

  it('keeps the fight held while a foe bears, and lifts it FIGHT_OVER seconds after the last one stopped', () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    for (let t = 0; t < 30; t += 0.5) holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: true });
    expect(h.fight).toBe(true);
    for (let t = 0; t < FIGHT_OVER - 0.5; t += 0.5) holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: false });
    expect(h.fight).toBe(true);
    // (A ring again before the time is up: the quiet starts over.)
    holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: true });
    for (let t = 0; t < FIGHT_OVER - 0.5; t += 0.5) holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: false });
    expect(h.fight).toBe(true);
    holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: false });
    expect(h.fight).toBe(false);
    expect(e.calls).toEqual([['helm', true], ['fight', true], ['fight', false]]);
  });

  it('the fight outlasts the helm: leaving the helm under fire lifts only the helm', () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    holdRaids(e, h, 0.1, { helm: false, shot: false, pressed: true });
    expect(e.calls).toEqual([['helm', true], ['fight', true], ['helm', false]]);
    expect(h.fight).toBe(true);
  });
});

describe('the page handle, window.__lc.duelRings (05e)', () => {
  beforeAll(async () => {
    await loadContentRules();
  }, 60_000);

  it("gives each foe's ring as { foe, r, in, closing }, and `in` counts down to the shot", () => {
    const content = [duel, gun, sloop];
    const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold: 400, content: { gun: { fitted: true } } }, 0, content);
    e.setFire(20, 20);
    e.setWater((x, z) => x >= 0 && z >= 0 && x < 400 && z < 400);
    const d = contentOf(e, duel)!, g = contentOf(e, gun)!, sl = contentOf(e, sloop)!;
    // She lies still, heading north; the sloop 8 columns off her beam, its side to her.
    const her = { x: 200.5, z: 200.5, heading: 0, craft: { kind: 'first' as const, ship: null } };
    sl.lay('w', 208.5, 200.5, 0, { x: 204.5, z: 200.5, r: 60 });
    const lc = ((globalThis as { __lc?: Record<string, unknown> }).__lc = {});
    publishRings([]);
    expect(lc).toEqual({ duelRings: [] });
    e.tick(0, 0);
    let last: number | null = null, shots = 0, counted = 0;
    for (let i = 1; i <= 300 && shots < 1; i++) {
      const t = i / 10;
      g.her(her);
      e.tick(t * 1000, t);
      publishRings(d.rings());
      const rings = (lc as { duelRings: unknown[] }).duelRings as Array<Record<string, unknown>>;
      const fired = d.balls.some((b) => b.foe === 'sloop-w' && Math.abs(b.fired - t) < 1e-6);
      if (fired) {
        // It fires when its count reaches nought (the tick before, a tenth or less was left).
        expect(last).not.toBeNull();
        expect(last!).toBeLessThanOrEqual(0.1 + 1e-6);
        shots++;
      }
      if (!rings.length) {
        last = null;
        continue;
      }
      expect(rings).toHaveLength(1);
      const r = rings[0]!;
      expect(Object.keys(r).sort()).toEqual(['closing', 'foe', 'in', 'r']);
      expect(r.foe).toBe('sloop-w');
      expect(typeof r.closing).toBe('boolean');
      expect(r.r as number).toBeGreaterThanOrEqual(0.5 - 1e-9);
      expect(r.r as number).toBeLessThanOrEqual(3 + 1e-9);
      expect(r.in as number).toBeGreaterThanOrEqual(0);
      // Between shots it only counts down, a tenth a tick.
      if (last !== null && !fired) {
        expect(r.in as number).toBeCloseTo(Math.max(0, last - 0.1), 6);
        counted++;
      }
      last = r.in as number;
    }
    expect(shots).toBe(1);
    expect(counted).toBeGreaterThan(20); // (the first shot comes `lay`, 3 s, after its side first bears)
  });
});
