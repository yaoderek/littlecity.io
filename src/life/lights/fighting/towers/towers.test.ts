// (World 11) The lookout towers: each laid on its ground with its guns and hittable from the water; they keep apart;
// a tower sees her, calls and is taken when its guns fall (its stores float out, its water is lit, its place done),
// every third a pay chest; an old or broken bag opens; the scenes open as the shell opens them.
import { PAY } from '@/empire/lights/sea/pay';
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { CELL_H, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import type { World } from '@/core/world';
import { createEmpire } from '@/empire/lights/empire';
import places from '@/empire/lights/places/places.rules';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { hullFits, headingOf } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { checkLines } from '@/i18n/content';
import { readyBoot } from '@/app/lights-ready';
import { inNear, SLOTS, slotBox } from '@/world/big/chart';
import { EMPIRE_SIZE, generateEmpireWorld, LANDING, type EmpireWorld } from '@/world/big/empire-world';
import { REGIONS } from '@/world/big/regions';
import { LOOKOUT, TOWER_WATCH, TOWERS } from '@/world/big/towers';
import { MUZZLE_Y, raise, SHOT, shotOf } from '../blast/arc';
import { gunSea } from '../guns/sea';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import wonderGuns, { ARMOUR, armourOf, WGUN } from '../wonder-guns/wonder-guns.rules';
import wreckage from '../wreckage/wreckage.rules';
import lines from './towers.lines';
import towers, { answerTowerCalls, TOWER, type TowerCall } from './towers.rules';
import { OFF, REACH_OFF, SCENE_TOWER } from './off-tower.scene';
import { NEAR_TOWER } from './tower-near.scene';
import { FULL } from '../../../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

let made: EmpireWorld | null = null;
const world = (): EmpireWorld => (made ??= generateEmpireWorld(7, { landing: LANDING }));
const NOW = 1_800_000_000_000;

describe('the lookout towers on the chart', () => {
  test('every tower is laid on its ground with its guns, and her ball from open water strikes each gun', () => {
    const g = world();
    const H = g.terrain.height;
    const ground = (x: number, z: number): number => H[Math.floor(x) + Math.floor(z) * EMPIRE_SIZE] ?? 0;
    const { solid } = solidOf(EMPIRE_SIZE, H, []);
    const laid = (g.plan.places ?? []).filter((p) => p.kind === LOOKOUT);
    expect(laid.map((p) => p.id).sort()).toEqual(TOWERS.map((t) => t.id).sort());
    for (const t of TOWERS) {
      const p = laid.find((q) => q.id === t.id)!;
      expect(ground(t.x, t.z), t.id).toBeGreaterThanOrEqual(3);
      const guns = p.cells.filter((c) => g.world.blocks.get(c)?.kind === 'cannon');
      expect(guns.length, t.id).toBe(t.guns);
      // From open water within her long gun's reach, aimed at each gun, the ball comes down on
      // the tower or the rock under it: within the gun's hull and the blast's circle.
      let spots = 0;
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        for (let r = 6; r <= 14; r++) {
          const x = t.x + 0.5 + Math.cos(a) * r, z = t.z + 0.5 + Math.sin(a) * r;
          if (!hullFits(solid, x, z, 0) || !hullFits(solid, x, z, 90)) continue;
          const ok = guns.every((c) => {
            const gx = keyX(c) + 0.5, gz = keyZ(c) + 0.5, gy = (keyY(c) + 0.5) * CELL_H;
            const s = shotOf(g.world, x, z, gx, gz, MUZZLE_Y, gy, ground, raise(g.world, x, z, { x: gx, y: gy, z: gz }, ground).lob);
            return !s || Math.hypot(s.x - gx, s.z - gz) <= TOWER_WATCH.gunR + SHOT.ships;
          });
          if (ok) spots++;
          break;
        }
      }
      expect(spots, t.id).toBeGreaterThanOrEqual(4);
    }
  }, 120_000);

  test('the towers keep apart, clear of the wonders and the regions’ places, and over the sea lanes', () => {
    for (const [i, a] of TOWERS.entries()) {
      for (const b of TOWERS.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThanOrEqual(40);
      for (const s of SLOTS) {
        const [x0, z0, x1, z1] = slotBox(s);
        expect(s.round ? Math.hypot(a.x - s.x, a.z - s.z) - s.across / 2 : Math.max(x0 - a.x, a.x - x1, z0 - a.z, a.z - z1), `${a.id} ${s.id}`).toBeGreaterThanOrEqual(20);
      }
      for (const r of REGIONS) for (const p of r.places) expect(Math.hypot(p.x - a.x, p.z - a.z), `${a.id} ${p.id}`).toBeGreaterThanOrEqual(22);
      expect(inNear(a.x, a.z), a.id).toBe(false);
    }
    expect(new Set(TOWERS.map((t) => t.id)).size).toBe(TOWERS.length);
    expect(TOWERS.length).toBeGreaterThanOrEqual(30);
  });
});

/** Her gun's sea over the chart's world, with the places, the guns of blocks, the towers and the wreckage. */
function towerSea() {
  let ctx: Ctx | null = null;
  const land = defineRules({
    name: 'tower-land',
    read: () => ({}),
    install({ ctx: c }) {
      ctx = c;
      c.world = world().world;
      return {};
    },
  });
  const sea = gunSea({ more: [land, places, wonderGuns, towers, wreckage] });
  const api = contentOf(sea.e, towers)!;
  const tower = (id: string) => world().plan.places!.find((p) => p.id === id)!;
  /** Its guns blasted: each cannon rubble. */
  const blast = (id: string): void => {
    const w = ctx!.world!;
    const blocks = new Map(w.blocks);
    for (const c of tower(id).cells) if (blocks.get(c)?.kind === 'cannon') blocks.set(c, { ...blocks.get(c)!, ruin: 3 });
    ctx!.world = { ...w, blocks } as World;
  };
  return { sea, api, tower, blast, ctx: () => ctx! };
}

describe('a tower’s watch and its taking', () => {
  test('it sees her within its sight, calls once, and is taken when its guns fall: stores out, water lit, place done', () => {
    const { sea, api, tower, blast, ctx } = towerSea();
    const p = tower(SCENE_TOWER);
    const calls: TowerCall[] = [];
    answerTowerCalls(ctx(), (c) => void calls.push(c));
    Object.assign(sea.her, { x: p.x + 0.5 + TOWER_WATCH.sight + 4, z: p.z + 0.5 });
    sea.run(WGUN.look + 1);
    expect(api.seen(p.id)).toBe(false);
    Object.assign(sea.her, { x: p.x + 0.5 + OFF, z: p.z + 0.5 });
    sea.run(1);
    expect(api.seen(p.id)).toBe(true);
    expect(api.watching(p.id)).toBe(true);
    // (The Stacks' north tower, 52 columns off, sees her too: each calls once.)
    expect(calls.filter((c) => c.tower === p.id).length).toBe(1);
    expect(api.news.filter((n) => n.id === p.id).map((n) => n.what)).toEqual(['seen']);
    expect(api.next(p.x, p.z)?.id).toBe(p.id);
    const n = calls.length;
    sea.run(5);
    expect(calls.length).toBe(n);

    const afloat = (): number => contentOf(sea.e, wreckage)!.afloat.length;
    const before = afloat();
    blast(p.id);
    sea.run(1);
    expect(api.taken(p.id)).toBe(true);
    expect(api.watching(p.id)).toBe(false);
    expect(contentOf(sea.e, places)!.done(p.id)).toBe(true);
    const snap = sea.e.snapshot() as { sea: { seaLights: { id: string; reach: number }[] }; content: { towers: { taken: string[] } } };
    expect(snap.sea.seaLights.find((l) => l.id === `place:${p.id}`)?.reach).toBe(TOWER.lit);
    expect(snap.content.towers.taken).toEqual([p.id]);
    // Its two guns' wreckage and its stores.
    expect(afloat() - before).toBe(3);
    expect(contentOf(sea.e, wreckage)!.afloat.some((w) => Object.values(PAY.towers).some((t) => w.gold === t.gold && w.blocks === t.blocks))).toBe(true);
    // The Missions point at the next tower that saw her: the Stacks' north one.
    expect(api.next(p.x, p.z)?.id).toBe('stacks-north');
    expect(api.count()).toEqual({ taken: 1, toChest: TOWER.chest.every - 1 });
  }, 120_000);

  test('every third tower taken floats out the watch’s pay chest', () => {
    const { sea, api, blast } = towerSea();
    const ids = TOWERS.slice(0, TOWER.chest.every).map((t) => t.id);
    for (const id of ids) blast(id);
    sea.run(WGUN.look + 1);
    expect(ids.every((id) => api.taken(id))).toBe(true);
    expect(api.news.filter((n) => n.what === 'chest').length).toBe(1);
    expect(contentOf(sea.e, wreckage)!.afloat.some((w) => w.blocks === PAY.towerChest.blocks)).toBe(true);
    expect((sea.e.snapshot() as { content: { towers: { chests: number } } }).content.towers.chests).toBe(1);
  }, 120_000);

  test('(Fighting 16) its guns are armoured: a near one-gun tower’s few strikes, the far ones’ more the further from home', () => {
    const near = TOWERS.filter((t) => t.guns === 1), far = TOWERS.filter((t) => t.guns === 2);
    for (const t of near) expect(armourOf(t), t.id).toBe(ARMOUR.near);
    for (const t of far) expect(armourOf(t), t.id).toBeGreaterThanOrEqual(ARMOUR.far.from);
    const d = (t: { x: number; z: number }): number => Math.hypot(t.x - ARMOUR.home.x, t.z - ARMOUR.home.z);
    const sorted = [...far].sort((a, b) => d(a) - d(b));
    expect(armourOf(sorted.at(-1)!)).toBeGreaterThan(armourOf(sorted[0]!));
    expect(armourOf(sorted.at(-1)!)).toBeLessThanOrEqual(ARMOUR.far.most);
  });

  test('(Fighting 16) a strike short of its armour is a chip on its face (her ball by it too); the last strike is the blast at the gun; kept in the bag', () => {
    const { sea, tower, ctx } = towerSea();
    const p = tower(SCENE_TOWER);
    Object.assign(sea.her, { x: p.x + 0.5 + OFF - 8, z: p.z + 0.5 });
    sea.run(WGUN.look + 1);
    const wg = contentOf(sea.e, wonderGuns)!;
    const guns = wg.standing(p.id);
    expect(guns.length).toBe(2);
    const g = guns[0]!, armour = g.armour!;
    expect(armour).toBe(armourOf(TOWERS.find((t) => t.id === SCENE_TOWER)!));
    // Strikes through the foes' registry, as her balls and her fleet's are told: chips on its face, toward her.
    const before = wg.blasts.length;
    for (let i = 0; i < armour; i++) strikeFoe(ctx(), g.id);
    expect(wg.struck(g.id)).toEqual({ taken: armour, armour });
    const chips = wg.blasts.slice(before);
    expect(chips).toHaveLength(armour);
    for (const c of chips) {
      expect(c.power).toBe(ARMOUR.chip);
      expect(c.y).toBeCloseTo(g.muzzle - ARMOUR.under * CELL_H);
      expect(Math.hypot(c.x - g.x, c.z - g.z)).toBeCloseTo(ARMOUR.before);
      expect(Math.hypot(c.x - sea.her.x, c.z - sea.her.z)).toBeLessThan(Math.hypot(g.x - sea.her.x, g.z - sea.her.z));
    }
    // Her ball come down by it while it has armour: the other gun's chip, not a blast where it fell.
    const other = guns[1]!;
    expect(wg.shield(other.x + 0.5, other.z)).toMatchObject({ power: ARMOUR.chip });
    expect(wg.shield(g.x + 0.3, g.z + 0.2)?.power ?? null).toBe(ARMOUR.chip);
    expect(wg.shield(g.x + ARMOUR.r + 6, g.z + ARMOUR.r + 6)).toBeNull();
    // The strike that spends its armour: the blast at the cannon itself.
    strikeFoe(ctx(), g.id);
    expect(wg.blasts.at(-1)).toMatchObject({ x: g.x, y: g.muzzle, z: g.z, power: ARMOUR.last });
    // Kept: a load reads the strikes back.
    const snap = sea.e.snapshot() as { content: { 'wonder-guns': { struck: Record<string, number> } } };
    expect(snap.content['wonder-guns'].struck[g.id]).toBe(armour);
    const again = createEmpire(3, { ...snap, content: { ...snap.content, 'wonder-guns': { struck: { [g.id]: 5, bad: 'x' } } } } as never, 0, [wonderGuns]);
    expect((again.snapshot() as typeof snap).content['wonder-guns'].struck).toEqual({ [g.id]: 5 });
  }, 120_000);

  test('a missing or broken bag opens as nothing seen or taken', () => {
    const base = createEmpire(3, null, 0, [places, towers]).snapshot() as Record<string, unknown>;
    for (const bag of [undefined, null, 7, 'x', { seen: 'a', taken: [1, null, 'ok'], chests: -3 }]) {
      const e = createEmpire(3, { ...base, content: { towers: bag } } as never, 0, [places, towers]);
      const api = contentOf(e, towers)!;
      expect(api.seen('greycrown')).toBe(false);
      expect(api.count().taken).toBe(bag && typeof bag === 'object' ? 1 : 0);
    }
  });

  test('its words are in all nine languages', () => {
    expect(checkLines(lines, new Set())).toEqual([]);
  });
});

describe.runIf(FULL)('the towers’ scenes', () => {
  test.each([['tower', OFF], ['tower-taken', OFF], ['tower-reach', REACH_OFF]] as const)('%s: her galleon at the helm off the Needle’s tower, her bow to it', async (scene, off) => {
    await loadContentRules();
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=7`), NOW, []);
    const p = (boot.plan.places ?? []).find((q) => q.id === SCENE_TOWER)!;
    expect(p).toBeTruthy();
    const v = boot.state.voyage as { craft: number; ships: Record<string, { x: number; z: number; heading: number }> };
    const at = v.ships[String(v.craft)]!;
    const d = Math.hypot(at.x - (p.x + 0.5), at.z - (p.z + 0.5));
    expect(d).toBeGreaterThanOrEqual(off - 3);
    expect(d).toBeLessThanOrEqual(Math.min(off + 3, TOWER_WATCH.sight));
    const turn = Math.abs(((headingOf(p.x + 0.5 - at.x, p.z + 0.5 - at.z) - at.heading + 540) % 360) - 180);
    expect(turn).toBeLessThan(2);
    const content = (boot.state.empire as { content: Record<string, { taken?: string[]; done?: string[] }> }).content;
    const guns = p.cells.filter((c) => boot.world.blocks.get(c)?.kind === 'cannon').length;
    if (scene === 'tower-taken') {
      expect(content.towers?.taken).toEqual([SCENE_TOWER]);
      expect(content.places?.done).toContain(SCENE_TOWER);
      expect(guns).toBe(0);
    } else expect(guns).toBe(2);
  }, 200_000);
});

describe.runIf(FULL)('(Fighting 16) the strong tower’s scene', () => {
  test('tower-strong: her frigate at the helm in the Needle’s sight, a galleon and a frigate with her, all upgraded', async () => {
    await loadContentRules();
    const boot = readyBoot(new URLSearchParams('empire=new&ready=tower-strong&seed=7'), NOW, []);
    const p = (boot.plan.places ?? []).find((q) => q.id === SCENE_TOWER)!;
    const v = boot.state.voyage as { craft: number; ships: Record<string, { x: number; z: number; heading: number }> };
    const at = v.ships[String(v.craft)]!;
    expect(Math.hypot(at.x - (p.x + 0.5), at.z - (p.z + 0.5))).toBeLessThanOrEqual(TOWER_WATCH.sight);
    const e = boot.state.empire as { ships: { id: number; kind: string }[]; sea: { up: Record<string, { hull: number; guns: number }> } };
    expect(e.ships.map((s) => s.kind)).toEqual(['frigate', 'galleon', 'frigate']);
    expect(e.ships.find((s) => s.id === v.craft)?.kind).toBe('frigate');
    expect(Object.values(e.sea.up).every((l) => l.hull === 2 && l.guns === 2)).toBe(true);
    expect(p.cells.filter((c) => boot.world.blocks.get(c)?.kind === 'cannon')).toHaveLength(2);
  }, 200_000);

  test('tower-near: her first boat at the helm in a near one-gun tower’s sight, its gun with the near armour', async () => {
    await loadContentRules();
    const boot = readyBoot(new URLSearchParams('empire=new&ready=tower-near&seed=7'), NOW, []);
    const p = (boot.plan.places ?? []).find((q) => q.id === NEAR_TOWER.id)!;
    const v = boot.state.voyage as { x: number; z: number; craft?: unknown };
    expect(Math.hypot(v.x - (p.x + 0.5), v.z - (p.z + 0.5))).toBeLessThanOrEqual(TOWER_WATCH.sight);
    expect(p.cells.filter((c) => boot.world.blocks.get(c)?.kind === 'cannon')).toHaveLength(1);
    expect(armourOf(TOWERS.find((t) => t.id === NEAR_TOWER.id)!)).toBe(ARMOUR.near);
  }, 200_000);
});
