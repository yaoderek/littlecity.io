// Sea order 02, the boat's kit: the mend paid in gold, the lamp oil bought once and kept; old saves (written
// before the kit) load with it aboard. (Slice 03 cut the spyglass and the grapnel: an old save's are dropped.)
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

  test('oil 60: bought once, only for a mended boat, only with the gold', () => {
    expect(KIT).toEqual({ oil: 60 });
    const e = inChapter3(BOAT_REPAIR + 60 + 5);
    expect(e.fitOut('oil')).toBe(false); // not mended
    e.repairBoat();
    expect(e.kit).toEqual({ oil: false });
    expect(e.fitOut('oil')).toBe(true);
    expect(e.fitOut('oil')).toBe(false); // once
    expect(e.gold).toBe(5);
    expect(e.kit).toEqual({ oil: true });
    const poor = inChapter3(BOAT_REPAIR + 59);
    poor.repairBoat();
    expect(poor.fitOut('oil')).toBe(false);
    expect(poor.gold).toBe(59);
  });

  test('with no oil she cannot cast off; a seen wreck, the timber and a fragment are salvaged with nothing more aboard', () => {
    const e = inChapter3(BOAT_REPAIR + 200);
    expect(e.castOff()).toBe('unmended');
    e.repairBoat();
    expect(e.castOff()).toBe('no-oil');
    e.fitOut('oil');
    expect(e.castOff()).toBeNull();
    expect(e.salvageWhy('w1')).toBe('unseen');
    for (const f of FINDS) e.found(f.id);
    for (const id of ['w1', 't1', 'f1']) {
      expect(e.salvageWhy(id)).toBeNull();
      expect(e.salvage(id)).not.toBeNull();
      expect(e.salvageWhy(id)).toBe('done');
    }
  });

  test('far sight is 90 for every craft', () => {
    const e = inChapter3(BOAT_REPAIR);
    e.repairBoat();
    expect(FAR_SIGHT).toBe(90);
    expect(e.farSight()).toBe(90);
    expect(e.farSight(3)).toBe(90);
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
    expect(back.kit).toEqual({ oil: true });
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

  test('a save written before the kit (2026-12-13, its boat mended) loads with her oil aboard', () => {
    const old = JSON.parse(readFileSync(new URL('./sea/fixtures/save-2026-12-13.json', import.meta.url), 'utf8')) as Record<string, unknown>;
    expect(old.sea).toBeUndefined();
    expect(old.boatRepaired).toBe(true);
    const e = createEmpire(1, old, 0);
    expect(e.boat.repaired).toBe(true);
    expect(e.chapter).toBe(old.chapter);
    expect(e.gold).toBe(old.gold);
    expect(e.kit).toEqual({ oil: true });
    expect(e.castOff()).toBeNull();
    expect(e.sunk()).toEqual([]);
    // An unmended one loads with none.
    const fresh = createEmpire(1, { ...old, boatRepaired: false }, 0);
    expect(fresh.kit).toEqual({ oil: false });
  });

  test('(Slice 03) a save with the spyglass and the grapnel aboard, and a sunk hull holding them, loads with them dropped', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const sunk = [{ id: 1, kind: 'first', ship: null, x: 5, z: 6, kit: { oil: true, glass: true, grapnel: true }, hold: {} }];
    const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, sea: { kit: { oil: true, glass: true, grapnel: true }, seaLights: [], sunk, nextSunk: 2, sailed: true } }, 0);
    expect(e.kit).toEqual({ oil: true });
    expect(e.sunk()[0]!.kit).toEqual({ oil: true });
    expect(e.farSight()).toBe(90);
    expect(JSON.stringify(e.snapshot())).not.toMatch(/grapnel|glass/);
    const none = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, sea: { kit: { oil: false, glass: true, grapnel: true }, seaLights: [], sunk: [], nextSunk: 1, sailed: false } }, 0);
    expect(none.kit).toEqual({ oil: false });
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
