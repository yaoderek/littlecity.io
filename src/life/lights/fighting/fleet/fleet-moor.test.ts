// (Sea 35, Derek 2026-12-20) Fleet command by mooring. Leaving the helm far from home: the ship she leaves and her
// fleet lie where they are, still, over a full minute and through a reload; nothing sails anyone home. A moored ship
// never moves by herself; taking her helm or casting her off unmoors her. An unmoored ship within FLEET.join of the
// ship at the helm comes to her and follows; out of range she waits. Old saves load, no ship lost.
//
// The bug, as the fleet had it before: her ship in hand had no record, so let go far out the fleet put her back at her
// home mooring (`out: false`, x and z at home) and Ships glided her there across the world; and every ship of hers at
// home cast off and sailed out to wherever she was.
import { beforeAll, describe, expect, test } from 'vitest';
import { tellHer } from '@/empire/lights/fighting/foes';
import { loadContentRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { FLEET, type FleetShipView } from './fleet.rules';
import { fleetSea, HOME, type FleetSea } from './fleet.sea';

beforeAll(async () => {
  await loadContentRules();
});

/** Her at the helm of `craft` from (x, z), `heading`, `pace` columns a second (0: lying still); told each tick while `on`. */
function helm(w: FleetSea, craft: { kind: string; ship: number | null }, x: number, z: number, heading: number, pace = 2) {
  const her = { x, z, heading, pace, last: w.now(), on: true };
  const tell = (t: number): void => {
    const [dx, dz] = directionOf(her.heading);
    her.x += dx * her.pace * (t - her.last);
    her.z += dz * her.pace * (t - her.last);
    her.last = t;
    if (her.on) tellHer(w.ctx(), { x: her.x, z: her.z, heading: her.heading, craft: craft as never });
  };
  tell(w.now());
  return {
    her,
    tell,
    /** Escape: told no more. */
    leave: () => void (her.on = false),
  };
}

const COG1 = { kind: 'cog', ship: 1 };
const pos = (w: FleetSea): Record<string, [number, number]> => Object.fromEntries(w.f.ships().map((s) => [s.key, [Math.round(s.x * 100) / 100, Math.round(s.z * 100) / 100]]));
const view = (w: FleetSea, key: string): FleetShipView => w.f.ships().find((s) => s.key === key)!;

describe('leaving the helm far from home (Sea 35)', () => {
  test('her cog, sailed 150 columns out and let go: she lies where the helm left her, never back at home, over a minute', () => {
    const w = fleetSea();
    // (The bug: taken at home, her ship had no record of the fleet's; let go, she was put back at her home mooring.)
    const h = helm(w, COG1, HOME.x + 150, HOME.z, 270, 0);
    w.run(2, h.tell);
    h.leave();
    w.run(1);
    const left = view(w, 'cog-1');
    expect(left.out).toBe(true);
    expect(left.lies).toBe('sea');
    expect(Math.hypot(left.x - (HOME.x + 150), left.z - HOME.z)).toBeLessThan(0.5);
    const at = pos(w);
    w.run(60);
    expect(pos(w)).toEqual(at);
  });

  test('her two followers far out: let go, they stop near her and lie still; the ships at home never sail out to her', () => {
    const w = fleetSea();
    const far = { x: HOME.x + 150, z: HOME.z };
    w.f.lay(2, far.x - 6, far.z - 3, 270);
    w.f.lay(3, far.x - 6, far.z + 3, 270);
    const home = pos(w);
    const h = helm(w, COG1, far.x, far.z, 270, 1.6);
    w.run(10, h.tell);
    expect(view(w, 'cog-2').following && view(w, 'cog-3').following).toBe(true);
    // The first boat lies at home, moored: she never casts off to sail 150 columns out to her.
    expect(view(w, 'first').out).toBe(false);
    expect(pos(w).first).toEqual(home.first);
    h.her.pace = 0;
    w.run(1, h.tell);
    h.leave();
    w.run(3);
    const at = pos(w);
    for (const k of ['cog-2', 'cog-3']) {
      expect(view(w, k).lies, k).toBe('sea');
      expect(Math.hypot(at[k]![0] - h.her.x, at[k]![1] - h.her.z), k).toBeLessThan(16);
    }
    w.run(60);
    expect(pos(w)).toEqual(at);
  });

  test('let go near home, unmoored: they lie where they are (nothing sails anyone home)', () => {
    const w = fleetSea({ cast: true });
    const h = helm(w, { kind: 'first', ship: null }, HOME.x + 1, HOME.z - 4, 270, 1.8);
    w.run(20, h.tell);
    h.her.heading = 90;
    w.run(18, h.tell);
    h.leave();
    w.run(3);
    const at = pos(w);
    w.run(40);
    expect(pos(w)).toEqual(at);
    expect(w.f.ships().filter((s) => s.ship !== 'first').every((s) => s.out && s.lies === 'sea')).toBe(true);
  });

  test('through a reload: the ship she left far out and her followers lie where they were', () => {
    const w = fleetSea();
    const far = { x: HOME.x + 150, z: HOME.z };
    w.f.lay(2, far.x - 6, far.z - 3, 270);
    const h = helm(w, COG1, far.x, far.z, 270, 0);
    w.run(3, h.tell);
    h.leave();
    w.run(2);
    const at = pos(w);
    const saved = w.e.snapshot() as { content: unknown };
    const again = fleetSea({ saved: { content: JSON.parse(JSON.stringify(saved.content)) } });
    again.run(30);
    expect(pos(again)['cog-1']).toEqual(at['cog-1']);
    expect(pos(again)['cog-2']).toEqual(at['cog-2']);
    expect(view(again, 'cog-1').lies).toBe('sea');
  });
});

describe('mooring and fleet command (Sea 35)', () => {
  test('a moored ship never moves: not when she sails another ship off past her, not on a reload', () => {
    const w = fleetSea();
    const dock = { x: HOME.x + 80, z: HOME.z };
    w.f.tie(2, dock.x, dock.z + 2, 0, dock);
    const at = pos(w)['cog-2'];
    expect(view(w, 'cog-2').lies).toBe('moored');
    // She sails her cog right past her and on: the moored one stays.
    const h = helm(w, COG1, dock.x - 10, dock.z - 3, 270, 2);
    w.run(30, h.tell);
    expect(pos(w)['cog-2']).toEqual(at);
    expect(view(w, 'cog-2').following).toBe(false);
    const saved = w.e.snapshot() as { content: unknown };
    const again = fleetSea({ saved: { content: JSON.parse(JSON.stringify(saved.content)) } });
    const h2 = helm(again, COG1, dock.x - 5, dock.z - 3, 270, 2);
    again.run(20, h2.tell);
    expect(pos(again)['cog-2']).toEqual(at);
    expect(view(again, 'cog-2').lies).toBe('moored');
  });

  test('ships at home are moored: she sails off and they stay home; cast off, they join her', () => {
    const w = fleetSea();
    const home = pos(w);
    const h = helm(w, COG1, HOME.x + 3, HOME.z - 4, 270, 1.6);
    w.run(15, h.tell);
    for (const k of ['first', 'cog-2', 'cog-3']) {
      expect(view(w, k).lies, k).toBe('home');
      expect(pos(w)[k], k).toEqual(home[k]);
    }
    // Cast off (E at her): she unmoors where she lies and, within reach of the helm, joins.
    h.her.pace = 0;
    expect(w.f.loose(2)).toBe(true);
    w.run(25, h.tell);
    expect(view(w, 'cog-2').following).toBe(true);
    expect(view(w, 'cog-2').lies).toBe('with');
    expect(Math.hypot(view(w, 'cog-2').x - h.her.x, view(w, 'cog-2').z - h.her.z)).toBeLessThan(16);
  });

  test('(Sea 39) pointed at from afar and told to join, moored at home or lying at sea, she comes however far she is', () => {
    const w = fleetSea();
    const at = { x: HOME.x + FLEET.join + 26, z: HOME.z };
    w.f.lay(3, at.x + FLEET.join + 20, at.z, 0);
    const h = helm(w, COG1, at.x, at.z, 270, 0);
    w.run(3, h.tell);
    expect(view(w, 'cog-2').lies).toBe('home');
    expect(view(w, 'cog-3').lies).toBe('sea');
    expect(w.f.loose(2)).toBe(true);
    expect(w.f.loose(3)).toBe(true);
    w.run(70, h.tell);
    for (const k of ['cog-2', 'cog-3']) {
      expect(view(w, k).lies, k).toBe('with');
      expect(Math.hypot(view(w, k).x - at.x, view(w, k).z - at.z), k).toBeLessThan(16);
    }
    // With her already: nothing to do.
    expect(w.f.loose(2)).toBe(false);
  });

  test('taking the helm of a moored ship unmoors her; moored at home she reads "home"', () => {
    const w = fleetSea();
    w.f.tie(2, HOME.x + 2, HOME.z + 1, 0);
    expect(view(w, 'cog-2').lies).toBe('home');
    const h = helm(w, { kind: 'cog', ship: 2 }, HOME.x + 2, HOME.z + 1, 270, 1);
    w.run(3, h.tell);
    h.leave();
    w.run(2);
    expect(view(w, 'cog-2').lies).toBe('sea');
  });

  test(`unmoored ships within FLEET.join (${FLEET.join}) of her join and follow; out of range they wait, still, till she comes near`, () => {
    const w = fleetSea();
    const at = { x: HOME.x + 100, z: HOME.z };
    w.f.lay(2, at.x + FLEET.join - 6, at.z, 0);
    w.f.lay(3, at.x + FLEET.join + 30, at.z, 0);
    const waiting = pos(w)['cog-3'];
    const h = helm(w, COG1, at.x, at.z, 0, 0);
    w.run(20, h.tell);
    expect(view(w, 'cog-2').lies).toBe('with');
    expect(Math.hypot(view(w, 'cog-2').x - at.x, view(w, 'cog-2').z - at.z)).toBeLessThan(16);
    expect(view(w, 'cog-3').lies).toBe('sea');
    expect(pos(w)['cog-3']).toEqual(waiting);
    // She sails toward the far one: once within range, she comes too.
    h.her.heading = 270;
    h.her.pace = 2;
    w.run(30, h.tell);
    expect(view(w, 'cog-3').following).toBe(true);
  });
});

describe('none is lost, none is walled in (2026-12-31)', () => {
  test('a ship with a faster lead keeps with her however far she falls behind, and catches up', () => {
    const w = fleetSea();
    w.f.lay(2, 20.5, 60.5, 270);
    const h = helm(w, COG1, 14, 60.5, 270, 5);
    let far = 0;
    w.run(32, (t) => {
      h.tell(t);
      far = Math.max(far, Math.hypot(view(w, 'cog-2').x - h.her.x, view(w, 'cog-2').z - h.her.z));
    });
    expect(far).toBeGreaterThan(FLEET.leave);
    h.her.pace = 0;
    w.run(90, h.tell);
    expect(Math.hypot(view(w, 'cog-2').x - h.her.x, view(w, 'cog-2').z - h.her.z)).toBeLessThan(FLEET.hurry.from);
  });

  test('a ship raised beside a wall is set down in open water she can sail from; one an older save left inside it is freed', () => {
    const wall = (x: number, z: number): boolean => x >= 100 && x < 112;
    const w = fleetSea({ land: wall });
    w.f.layClear(2, 103, 60.5, 270, { x: 97, z: 60.5 });
    expect(view(w, 'cog-2').x).toBeLessThan(99);
    w.f.lay(3, 105.5, 90.5, 270);
    w.run(1);
    expect(wall(view(w, 'cog-3').x - 1, 90) || wall(view(w, 'cog-3').x + 1, 90)).toBe(false);
  });
});

describe('old saves (Sea 35)', () => {
  test('a ship going home in an old save lies at home; one on her way to another pier lies moored where she was; one out lies at sea', () => {
    const w = fleetSea();
    const saved = w.e.snapshot() as { content: Record<string, unknown> };
    const fl = JSON.parse(JSON.stringify(saved.content.fleet)) as { out: Record<string, unknown> };
    fl.out = {
      'cog-1': { x: 120.5, z: 90.5, heading: 10, order: { kind: 'home' } },
      'cog-2': { x: 140.5, z: 90.5, heading: 20, order: { kind: 'home', at: { x: 150, z: 90 } } },
      'cog-3': { x: 160.5, z: 100.5, heading: 30, order: null },
    };
    const again = fleetSea({ saved: { content: { ...saved.content, fleet: fl } } });
    again.run(10);
    expect(view(again, 'cog-1').lies).toBe('home');
    expect(view(again, 'cog-2').lies).toBe('moored');
    expect(pos(again)['cog-2']).toEqual([140.5, 90.5]);
    expect(view(again, 'cog-3').lies).toBe('sea');
    expect(pos(again)['cog-3']).toEqual([160.5, 100.5]);
    expect(again.f.ships()).toHaveLength(4);
  });
});
