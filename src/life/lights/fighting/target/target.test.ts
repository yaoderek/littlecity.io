// Her fleet's target (Fighting 17): T picks the enemy ship nearest the crosshair, again the next in sight, with
// nothing near the crosshair none (`choose`); her ships close on the one picked and fire on it first, even past where they would
// take up a fight by themselves; beaten, it is let go; the teaching line's flag is saved; the scenes open as the shell
// opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { tellHer, type FoeClaim } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import duel from '../duel/duel.rules';
import fleet, { FLEET_FIGHT, FOCUS } from '../fleet/fleet.rules';
import { fleetSea } from '../fleet/fleet.sea';
import sinkingScene from '../fleet/fleet-sinking.scene';
import targetScene, { PICKED } from './fleet-target.scene';
import { choose, PICK } from './pick';
import { FULL } from '../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

/** Two unarmed hulks lying still: `near` 12 columns off her bow, `far` 30 off it (past where her ships fight by themselves). */
const hulks = defineRules<{ taken: Record<string, number> }, { taken: Record<string, number> }>({
  name: 'hulks',
  read: () => ({ taken: {} }),
  install({ ctx, bag }) {
    const at: Record<string, { x: number; z: number }> = { 'hulks-near': { x: 100.5, z: 88.5 }, 'hulks-far': { x: 100.5, z: 70.5 } };
    ctx.claimFoes('hulks', () => Object.entries(at).filter(([id]) => (bag.taken[id] ?? 0) < 6).map(([id, p]): FoeClaim => ({ id, ...p, heading: 90, hits: 6, taken: bag.taken[id] ?? 0, afloat: true, long: 4, beam: 1.4 })), (id) => {
      bag.taken[id] = (bag.taken[id] ?? 0) + 1;
    });
    return { api: bag };
  },
});

describe('her fleet’s target (Fighting 17)', () => {
  test('T: the ship nearest the crosshair; again, the next in sight; nothing near, none', () => {
    const seen = [{ id: 'a', d: 40 }, { id: 'b', d: 120 }, { id: 'c', d: 500 }];
    expect(choose(null, seen)).toBe('a');
    expect(choose('c', seen)).toBe('a');
    expect(choose('a', seen)).toBe('b');
    expect(choose('b', [{ id: 'b', d: 10 }, { id: 'a', d: 90 }])).toBe('a');
    // Only hers in sight, pressed again over it: it stays.
    expect(choose('a', [{ id: 'a', d: 5 }])).toBe('a');
    // Nothing near the crosshair: none.
    expect(choose(null, [{ id: 'c', d: PICK.near + 1 }])).toBeNull();
    expect(choose('c', [{ id: 'c', d: PICK.near + 50 }, { id: 'd', d: PICK.near + 80 }])).toBeNull();
    expect(choose('a', [])).toBeNull();
  });

  test('her ships close on the one picked and fire on it first, though it lies past where they would fight by themselves', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], more: [hulks] });
    const ctx = w.ctx(), f = w.f, h = contentOf(w.e, hulks)!;
    const her = { x: 100.5, z: 100.5, heading: 0, craft: { kind: 'first' as const, ship: null } };
    w.f.lay(1, 96.5, 104.5, 0);
    w.f.lay(2, 104.5, 104.5, 0);
    const run = (s: number): void => {
      for (let i = 0; i < s * 10; i++) {
        tellHer(ctx, her);
        w.run(0.1);
      }
    };
    run(1);
    expect(30).toBeGreaterThan(FLEET_FIGHT.engage);
    expect(30).toBeLessThan(FOCUS.reach);
    // An unarmed hulk 30 off: no fight of theirs by themselves; picked, every ship of hers takes it on.
    expect(f.focus('hulks-nope')).toBe(false);
    expect(f.focus('hulks-far')).toBe(true);
    expect(f.focused).toBe('hulks-far');
    run(0.5);
    expect(f.ships().filter((s) => !s.helm && s.out).map((s) => s.order)).toEqual([{ kind: 'fire', foe: 'hulks-far' }, { kind: 'fire', foe: 'hulks-far' }]);
    run(40);
    // Beaten: let go, and her ships come back to her line.
    expect(h.taken['hulks-far']).toBe(6);
    expect(f.focused).toBeNull();
    // T with nothing: none.
    expect(f.focus(null)).toBe(true);
    expect(f.focused).toBeNull();
    // The line that teaches it is said once in a game: saved.
    expect(f.taught).toBe(false);
    f.teach();
    const saved = JSON.parse(JSON.stringify(w.e.snapshot())) as { content: { fleet: unknown } };
    expect(fleet.read(saved.content.fleet).taught).toBe(true);
    expect(contentOf(w.e, duel)).toBeTruthy();
  }, 60_000);

  test.runIf(FULL)('its scenes open as the shell opens them: at her helm, the foes near, the picked brig made her target', () => {
    for (const sc of [targetScene, sinkingScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      expect(r.look, sc.id).toMatchObject({ on: 'boat' });
      let took = 0;
      r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
      expect(took).toBe(1);
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { ships: { kind: string }[]; content: Record<string, { brigs?: Record<string, { pair: string }>; hits?: Record<string, number> }> };
      if (sc === targetScene) {
        expect(saved.ships.map((s) => s.kind)).toEqual(['frigate', 'galleon', 'cog']);
        expect(Object.values(saved.content['red-pair']?.brigs ?? {}).filter((b) => b.pair === 'west')).toHaveLength(2);
        expect(PICKED).toBe('red-pair-west-1');
      } else expect(Object.entries(saved.content.duel?.hits ?? {}).some(([k, n]) => k.startsWith('galleon') && n === 13)).toBe(true);
    }
  }, 240_000);
});
