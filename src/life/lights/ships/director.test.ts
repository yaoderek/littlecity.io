import { describe, expect, test } from 'vitest';
import type { EmpireEvents, Ship, Yard } from '@/empire/lights-api';
import { Director, drawingOf, SKIFF_SCALE, type ShipsEmpire } from './director';

function fake(): ShipsEmpire & { list: Ship[]; yardList: Yard[]; fire<E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void } {
  const fns = new Map<string, ((p: unknown) => void)[]>();
  const e = {
    list: [] as Ship[],
    yardList: [{ key: 'yard@40', at: 40, slip: 6, offers: [], building: null }] as Yard[],
    ships: () => e.list,
    yards: () => e.yardList,
    on: ((ev: string, fn: (p: unknown) => void) => {
      fns.set(ev, [...(fns.get(ev) ?? []), fn]);
      return () => undefined;
    }) as ShipsEmpire['on'],
    fire: <E extends keyof EmpireEvents>(ev: E, p: EmpireEvents[E]) => fns.get(ev)?.forEach((f) => f(p)),
  };
  return e;
}

describe('the yard told the rules’ ships', () => {
  test('a ship building is the yard’s order, at the rules’ progress, in her drawing', () => {
    const e = fake();
    const d = new Director(e);
    expect(d.order(40)).toBeNull();
    e.list = [{ id: 3, kind: 'skiff', state: 'building', progress: 0.4, route: null, yard: 'yard@40' }];
    d.refresh();
    expect(d.order(40)).toMatchObject({ ship: 3, hull: 'cog', scale: SKIFF_SCALE, progress: 0.4, launch: false });
    expect(d.order(41)).toBeNull();
    expect(d.onSlip(3)).toBe(true);
    expect(drawingOf('galleon')).toEqual({ hull: 'galleon', scale: 1 });
  });

  test('launched: the yard launches her, she slides, and is handed over afloat once', () => {
    const e = fake();
    const d = new Director(e);
    e.list = [{ id: 3, kind: 'cog', state: 'idle', progress: 1, route: null, yard: 'yard@40' }];
    e.fire('launched', { ship: 3, kind: 'cog', yard: 'yard@40', at: 40 });
    d.refresh();
    expect(d.order(40)).toMatchObject({ ship: 3, launch: true, progress: 1 });
    expect(d.onSlip(3)).toBe(true);
    d.hooks.sliding!(40, 3);
    expect(d.order(40)).toBeNull();
    expect(d.onSlip(3)).toBe(true);
    expect(d.hooks.afloat({ ship: 3, yard: 40, x: 1, z: 2, yaw: 0, body: null, m: [] })).toBe(true);
    expect(d.onSlip(3)).toBe(false);
    expect(d.take(3)?.x).toBe(1);
    expect(d.take(3)).toBeNull();
  });

  test('a launch whose yard has gone is dropped: she is simply idle', () => {
    const e = fake();
    const d = new Director(e);
    e.list = [{ id: 3, kind: 'cog', state: 'idle', progress: 1, route: null, yard: 'yard@40' }];
    e.fire('launched', { ship: 3, kind: 'cog', yard: 'yard@40', at: 40 });
    e.yardList = [];
    d.refresh();
    expect(d.onSlip(3)).toBe(false);
  });
});

describe('ships parting the cloud', () => {
  test('at most three clearings, the nearest the view’s middle', async () => {
    const { nearestLamps, LAMPS } = await import('./start');
    const ships = [0, 50, 10, 30, 5].map((x) => ({ x, z: 0 }));
    expect(LAMPS).toBe(3);
    expect(nearestLamps(ships, 0, 0).map((s) => s.x)).toEqual([0, 5, 10]);
  });
});
