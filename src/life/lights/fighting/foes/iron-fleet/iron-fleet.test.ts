// The Iron Fleet (World 13), through createEmpire as the game runs it (the fleet's test sea, ../../fleet/fleet.sea.ts):
// its ships are armed foes that outrange and outhit the Grey Court's, their balls doing `power` hits each; a squadron
// sees her and fires; its damage is saved; a beaten ship steams home, mends and comes back; a ship sunk is gone for good
// and leaves its wreckage; a call brings a squadron; a broken bag never throws and the world's squadrons are laid only
// on the Empire's chart.
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import duel from '../../duel/duel.rules';
import { fleetSea } from '../../fleet/fleet.sea';
import wreckage from '../../wreckage/wreckage.rules';
import { NAVY } from '../grey-navy/grey-navy.rules';
import iron, { FLEET, ironMastsLost, isIronShip } from './iron-fleet.rules';
import { barOf } from './iron-fleet.show';

beforeAll(async () => {
  await loadContentRules();
});

const DT = 0.2;
const FIRST = { kind: 'first' as const, ship: null };

/** A sea with a squadron east of her (an ironclad and two turret ships), its berth far to the north-east. */
function sea(o: { taken?: number[]; ships?: { id: number; kind: string }[] } = {}) {
  const w = fleetSea({ ships: o.ships ?? [], seed: 3, more: [iron, wreckage], dt: DT, saved: { content: { gun: { fitted: true } } } });
  const f = contentOf(w.e, iron)!;
  f.lay('q', {
    route: [{ x: 140.5, z: 100.5 }, { x: 170.5, z: 100.5 }],
    berth: { x: 185.5, z: 20.5 },
    water: { x: 120, z: 100, r: 80 },
    ships: [
      { kind: 'ironclad', x: 140.5, z: 100.5, heading: 90, taken: o.taken?.[0] },
      { kind: 'turret', x: 132.5, z: 94.5, heading: 90, taken: o.taken?.[1] },
      { kind: 'turret', x: 132.5, z: 106.5, heading: 90, taken: o.taken?.[2] },
    ],
  });
  const her = { x: 60.5, z: 100.5, heading: 270, craft: FIRST };
  const ctx = w.ctx();
  const run = (s: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(s / DT); i++) {
      each?.();
      tellHer(ctx, her);
      w.run(DT);
    }
  };
  return { w, f, her, ctx, run, d: contentOf(w.e, duel)! };
}
const strike = (ctx: Parameters<typeof strikeFoe>[0], id: string, k: number): void => {
  for (let i = 0; i < k; i++) strikeFoe(ctx, `iron-fleet-${id}`);
};

describe('the Iron Fleet', () => {
  test('its ships are armed foes that outrange and outhit the Grey Court’s, sized as drawn', () => {
    const s = sea();
    const foes = foesOf(s.ctx).filter((f) => isIronShip(f.id));
    expect(foes.map((f) => f.id).sort()).toEqual(['iron-fleet-q-0', 'iron-fleet-q-1', 'iron-fleet-q-2']);
    // (The health bar knows them by the same names: her target and her last hit pick the right ship.)
    expect(barOf(s.f.inSight(140, 100))!.ships!.map((x) => x.id).sort()).toEqual(foes.map((f) => f.id).sort());
    const greyReach = Math.max(NAVY.kinds.frigate.arms.reach, NAVY.kinds.line.arms.reach);
    for (const f of foes) {
      expect(f.moves).toBe('drift');
      expect(f.armed!.reach).toBeGreaterThan(greyReach);
      expect(f.armed!.power).toBeGreaterThanOrEqual(2);
      expect(f.long! > 4.5 && f.beam! > 1.5).toBe(true);
    }
    expect(FLEET.kinds.ironclad.hits).toBeGreaterThan(NAVY.kinds.line.hits);
  });

  test('it sees her, comes on and fires: each ball that strikes her does its power in hits', () => {
    const s = sea();
    s.run(1);
    expect(s.f.squadrons.q!.fight).toBe(false);
    s.run(30, () => {
      if (!s.f.squadrons.q!.fight) s.her.x += 2.6 * DT;
    });
    expect(s.f.squadrons.q!.fight).toBe(true);
    // Its balls come down round her; any that strikes her does two or three hits, never one.
    let fell = 0, struck = false;
    s.run(25, () => {
      fell = Math.max(fell, s.d.falls.filter((f) => f.foe.startsWith('iron-fleet-')).length);
      const h = s.d.hull(FIRST);
      if (h.hits > 0) struck = true;
      if (h.hits > 0 && !h.sunk) expect(h.hits).toBeGreaterThanOrEqual(2);
    });
    expect(fell).toBeGreaterThan(0);
    expect(struck || s.d.hull(FIRST).sunk || !!s.d.sinking).toBe(true);
  });

  test('damage stays: its hits are saved and read back; masts go as it is hit', () => {
    const s = sea();
    strike(s.ctx, 'q-0', 100);
    expect(s.f.ship('q-0')!.taken).toBe(100);
    expect(s.f.ship('q-0')!.masts).toBe(ironMastsLost(100, FLEET.kinds.ironclad.hits));
    const snap = JSON.parse(JSON.stringify(s.w.e.snapshot())) as Record<string, unknown>;
    const again = fleetSea({ ships: [], seed: 3, more: [iron], saved: snap });
    expect(contentOf(again.e, iron)!.ship('q-0')!.taken).toBe(100);
  });

  test('beaten, a ship steams to its berth, mends there, and comes back', () => {
    const of = FLEET.kinds.turret.hits;
    const s = sea({ taken: [0, Math.ceil(of * (1 - FLEET.withdraw)) - 1, 0] });
    strike(s.ctx, 'q-1', 1);
    s.run(0.4);
    expect(s.f.ship('q-1')!.mode).toBe('home');
    s.her.x = 2;
    s.run(200);
    expect(['mend', 'rejoin', 'line']).toContain(s.f.ship('q-1')!.mode);
    s.run(FLEET.mend * of + 120);
    expect(s.f.ship('q-1')!.taken).toBe(0);
    expect(s.f.ship('q-1')!.mode).toBe('line');
  }, 60_000);

  test('sunk for good: its wreckage floats and the squadron counts it', () => {
    const s = sea();
    s.run(0.4);
    expect(s.f.count('q')).toMatchObject({ afloat: 3, of: 3 });
    const before = contentOf(s.w.e, wreckage)!.afloat.length;
    strike(s.ctx, 'q-1', FLEET.kinds.turret.hits);
    s.run(0.2);
    expect(s.f.ship('q-1')!.sunk).toBe(true);
    expect(foesOf(s.ctx).some((f) => f.id === 'iron-fleet-q-1')).toBe(false);
    expect(contentOf(s.w.e, wreckage)!.afloat.length - before).toBe(FLEET.kinds.turret.wreck.pieces);
    expect(s.f.count('q')).toMatchObject({ afloat: 2, of: 3 });
  });

  test('a call brings the squadron named toward the spot', () => {
    const s = sea();
    expect(s.f.call(120.5, 40.5, 'q')).toBe(true);
    expect(s.f.call(120.5, 40.5, 'none')).toBe(false);
    s.her.x = 2;
    const was = s.f.ship('q-0')!;
    s.run(10);
    const now = s.f.ship('q-0')!;
    expect(Math.hypot(now.x - 120.5, now.z - 40.5)).toBeLessThan(Math.hypot(was.x - 120.5, was.z - 40.5) - 5);
  });

  test('a broken bag reads as nothing; the world’s squadrons are laid only on the Empire’s chart', () => {
    for (const junk of [null, 3, 'x', { squadrons: 5, ships: { a: { kind: 'zz' } } }, { squadrons: { p: { route: [] } } }]) {
      const w = fleetSea({ ships: [], more: [iron], saved: { content: { 'iron-fleet': junk } } });
      const f = contentOf(w.e, iron)!;
      expect(f.ships()).toEqual([]);
      w.run(1);
      expect(f.laid).toBe(false);
    }
  });
});
