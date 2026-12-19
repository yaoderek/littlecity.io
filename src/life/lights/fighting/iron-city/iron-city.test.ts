// The siege of the Iron City (World 13): its guns split three ways by where each stands, each ring outranging every
// other gun in the world; the guns' rules looking through three boxes for it, the inner ring the wonder's own; a
// broken bag read as nothing; and its four scenes opening as the shell opens them, set up as each says.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { keyX, keyZ, type CellKey } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { wonderOf } from '@/world/big/wonders';
import '@/life/lights/wonders/make';
import { NAVY } from '../foes/grey-navy/grey-navy.rules';
import { FLEET } from '../foes/iron-fleet/iron-fleet.rules';
import { guardedBoxes, WGUN } from '../wonder-guns/wonder-guns.rules';
import { IRON_GUNS, ironBoxes } from './iron-guns';
import siege from './iron-city.rules';
import cityScene, { HER_FLEET } from './iron-city.scene';
import fleetScene from './iron-fleet.scene';
import breachScene from './iron-breach.scene';
import lightScene, { IRON_LIGHT } from './iron-light.scene';
import farScene from './iron-far.scene';
import { FULL } from '../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

describe('the Iron City’s guns', () => {
  test('every cannon of the city is in exactly one ring: two on the gate, eleven on the wall, eight on the inner ring', () => {
    const w = wonderOf('iron-city')!;
    const boxes = ironBoxes();
    const by: Record<string, number> = {};
    for (const [c, b] of w.blocks) {
      if (b.kind !== 'cannon') continue;
      const x = boxes[0]!.box[0] + keyX(c as CellKey), z = boxes[0]!.box[1] + keyZ(c as CellKey);
      const mine = boxes.filter((bx) => bx.pick(x, z));
      expect(mine.length).toBe(1);
      by[mine[0]!.id] = (by[mine[0]!.id] ?? 0) + 1;
    }
    expect(by).toEqual({ 'iron-city-gate': 2, 'iron-city-wall': 11, 'iron-city': 8 });
  });

  test('each ring outranges, outpaces and outhits the other guns of the world; the inner ring hardest of all', () => {
    for (const g of Object.values(IRON_GUNS)) {
      expect(g.arms.reach).toBeGreaterThan(Math.max(WGUN.reach, NAVY.kinds.line.arms.reach));
      expect(g.arms.reload).toBeLessThan(WGUN.reload);
      expect(g.arms.power).toBeGreaterThanOrEqual(2);
      expect(g.armour).toBeGreaterThan(2);
    }
    expect(IRON_GUNS.inner.arms.reach).toBeGreaterThan(FLEET.kinds.turret.arms.reach);
    expect(IRON_GUNS.inner.arms.power).toBeGreaterThan(IRON_GUNS.wall.arms.power!);
  });

  test('the guns’ rules look through the three boxes, each with its arms and armour; the slot’s plain box is gone', () => {
    const boxes = guardedBoxes(7).filter((b) => b.id.startsWith('iron-city'));
    expect(boxes.map((b) => b.id).sort()).toEqual(['iron-city', 'iron-city-gate', 'iron-city-wall']);
    for (const b of boxes) {
      expect(b.arms).toBeDefined();
      expect(b.armour).toBeGreaterThan(0);
      expect(b.pick).toBeDefined();
    }
  });

  test('a broken bag reads as nothing done', () => {
    for (const junk of [null, 3, 'x', [], { seen: 'yes', boom: 1 }]) expect(siege.read(junk)).toEqual({ seen: false, boom: false, stores: false, treasury: false });
    expect(siege.read({ seen: true, boom: true, stores: true, treasury: false })).toEqual({ seen: true, boom: true, stores: true, treasury: false });
  });
});

describe.runIf(FULL)('the Iron City’s scenes', () => {
  test('they open as the shell opens them: her upgraded fleet at the helm by the city, set up as each says', () => {
    for (const sc of [cityScene, fleetScene, breachScene, lightScene, farScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      expect(r.look, sc.id).toMatchObject({ on: 'boat' });
      const d = Math.hypot(r.look.x - 856, r.look.z - 440);
      expect(d, sc.id).toBeLessThan(sc === farScene ? 170 : 130);
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { ships: { kind: string }[]; content: Record<string, Record<string, unknown>>; gold?: number };
      expect(saved.ships.map((s) => s.kind).sort(), sc.id).toEqual([...HER_FLEET].sort());
      const bag = saved.content['iron-city'] as { boom?: boolean } | undefined;
      if (sc === breachScene || sc === lightScene) expect(bag?.boom, sc.id).toBe(true);
      else expect(bag?.boom ?? false, sc.id).toBe(false);
      if (sc === fleetScene) {
        const ships = Object.values((saved.content['iron-fleet']?.ships ?? {}) as Record<string, { x: number; z: number }>);
        expect(ships.filter((s) => Math.hypot(s.x - r.look.x, s.z - r.look.z) < FLEET.sight + 24).length).toBeGreaterThanOrEqual(3);
      }
      if (sc === lightScene) {
        // Inside the wall, by the light's foot.
        expect(d).toBeLessThan(44);
        expect(saved.gold).toBeGreaterThanOrEqual(IRON_LIGHT.gold);
      }
      let took = 0;
      r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
      expect(took).toBe(1);
    }
  }, 240_000);
});
