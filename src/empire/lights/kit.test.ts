// Sea order 02, the boat's kit: the mend paid in gold, the oil, the spyglass and the grapnel bought once each
// and kept; old saves (written before the kit) load with it all aboard.
import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { createEmpire, type Empire, type Find } from '../lights-api';
import { BOAT_REPAIR, FAR_SIGHT, KIT } from './tuning';

const FINDS: Find[] = [
  { id: 'w1', kind: 'wreck', x: 90, z: 90, landmass: 0 },
  { id: 't1', kind: 'timber', x: 95, z: 90, landmass: 0 },
  { id: 'f1', kind: 'fragment', x: 99, z: 90, landmass: 0 },
];

function inChapter3(gold: number): Empire {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, gold }, 0);
  e.setFinds(FINDS);
  return e;
}

describe('the mend and the kit', () => {
  test('the mend costs 150 gold and no blocks', () => {
    const e = inChapter3(BOAT_REPAIR);
    const blocks = e.blocks;
    expect(e.boat.cost).toBe(150);
    expect(e.repairBoat()).toBe(true);
    expect(e.gold).toBe(0);
    expect(e.blocks).toBe(blocks);
  });

  test('oil 60, glass 80, grapnel 80: each bought once, only for a mended boat, only with the gold', () => {
    expect(KIT).toEqual({ oil: 60, glass: 80, grapnel: 80 });
    const e = inChapter3(BOAT_REPAIR + 60 + 80 + 80 + 5);
    expect(e.fitOut('oil')).toBe(false); // not mended
    e.repairBoat();
    expect(e.kit).toEqual({ oil: false, glass: false, grapnel: false });
    expect(e.fitOut('oil')).toBe(true);
    expect(e.fitOut('oil')).toBe(false); // once
    expect(e.fitOut('glass')).toBe(true);
    expect(e.fitOut('grapnel')).toBe(true);
    expect(e.gold).toBe(5);
    expect(e.kit).toEqual({ oil: true, glass: true, grapnel: true });
    const poor = inChapter3(BOAT_REPAIR + 59);
    poor.repairBoat();
    expect(poor.fitOut('oil')).toBe(false);
    expect(poor.gold).toBe(59);
  });

  test('with no oil she cannot cast off; with no grapnel the wreck and the timber say so (a fragment needs none)', () => {
    const e = inChapter3(BOAT_REPAIR + 200);
    expect(e.castOff()).toBe('unmended');
    e.repairBoat();
    expect(e.castOff()).toBe('no-oil');
    e.fitOut('oil');
    expect(e.castOff()).toBeNull();
    for (const f of FINDS) e.found(f.id);
    expect(e.salvageWhy('w1')).toBe('no-grapnel');
    expect(e.salvageWhy('t1')).toBe('no-grapnel');
    expect(e.salvage('w1')).toBeNull();
    expect(e.salvageWhy('f1')).toBeNull();
    expect(e.salvage('f1')).not.toBeNull();
    e.fitOut('grapnel');
    expect(e.salvageWhy('w1')).toBeNull();
    expect(e.salvage('w1')).not.toBeNull();
    expect(e.salvageWhy('w1')).toBe('done');
  });

  test('far sight is 90, or 180 with the glass', () => {
    const e = inChapter3(BOAT_REPAIR + 80);
    e.repairBoat();
    expect(e.farSight()).toBe(FAR_SIGHT.plain);
    expect(FAR_SIGHT).toEqual({ plain: 90, glass: 180 });
    e.fitOut('glass');
    expect(e.farSight()).toBe(180);
  });
});

describe('saved', () => {
  test('the kit, the sea lights and the sunk hulls come back', () => {
    const e = inChapter3(BOAT_REPAIR + 60 + 1000);
    e.repairBoat();
    e.fitOut('oil');
    e.addSeaLight({ id: 'lightship', x: 40, z: 50, reach: 20 });
    const id = e.sink({ kind: 'first', ship: null, x: 70, z: 80 });
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.kit).toEqual({ oil: true, glass: false, grapnel: false });
    expect(back.seaLights()).toEqual([{ id: 'lightship', x: 40, z: 50, reach: 20 }]);
    expect(back.sunk()).toEqual(e.sunk());
    expect(back.sunk()[0]).toMatchObject({ id, kind: 'first', x: 70, z: 80 });
    // (Slice 03) A save from when a hull could be raised and towed: her `raised` is read and dropped.
    const old = JSON.parse(JSON.stringify(e.snapshot())) as { sea: { sunk: Record<string, unknown>[] } };
    old.sea.sunk[0]!.raised = true;
    const raised = createEmpire(1, old, 0);
    expect(raised.sunk()).toEqual(e.sunk());
    expect(raised.sunk()[0]).not.toHaveProperty('raised');
    // A later hull takes a fresh id.
    expect(back.sink({ kind: 'first', ship: null, x: 1, z: 1 })).toBeGreaterThan(id);
  });

  test('a save written before the kit (2026-12-13, its boat mended) loads with all three pieces aboard', () => {
    const old = JSON.parse(readFileSync(new URL('./sea/fixtures/save-2026-12-13.json', import.meta.url), 'utf8')) as Record<string, unknown>;
    expect(old.sea).toBeUndefined();
    expect(old.boatRepaired).toBe(true);
    const e = createEmpire(1, old, 0);
    expect(e.boat.repaired).toBe(true);
    expect(e.chapter).toBe(old.chapter);
    expect(e.gold).toBe(old.gold);
    expect(e.kit).toEqual({ oil: true, glass: true, grapnel: true });
    expect(e.castOff()).toBeNull();
    expect(e.sunk()).toEqual([]);
    // An unmended one loads with none.
    const fresh = createEmpire(1, { ...old, boatRepaired: false }, 0);
    expect(fresh.kit).toEqual({ oil: false, glass: false, grapnel: false });
  });

  test('a broken sea part never stops a save loading', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    for (const sea of [7, 'x', [], { kit: 3, seaLights: [{ id: 2 }, null], sunk: [{ kind: 'raft' }, { kind: 'cog', x: 'a' }], nextSunk: -4 }]) {
      const e = createEmpire(1, { ...base, sea }, 0);
      expect(e.kit.oil).toBe(false);
      expect(e.sunk().every((h) => h.kind === 'cog' && h.x === 0)).toBe(true);
    }
  });
});
