// Stage 5a's pieces, played as the shell plays them (`runLights` over the prepared scenes of ./pieces5.ts):
//
//   bridges    a span of five to the islet lights its own way (each square a light of reach 3), clears the
//              cloud over the islet's near end, costs nothing, and joins it to the town's walking graph; taken
//              up, the light goes back to the cloud and the islet is an island again (a house built there meanwhile
//              keeps its own light: a house within 45 of a great light always does). A span of nine costs 40 gold
//              for each square past six, taken when laid and given back when taken up.
//   barracks   cut with the squads (Slice 03): its old link opens the town.

import { afterAll, describe, expect, test } from 'vitest';
import { columnIndex, key, setMapSize } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import { BRIDGE_REACH } from '@/empire/light';
import { createDistrictResolver } from '@/resolve/districts';
import { resolveShape } from '@/resolve/index';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { islandOf } from '@/terrain/land';
import { applyEdit, canApply, setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import { runLights, type LightsBoot, type LightsRun } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

/** A scene opened as the shell opens it; edits made as the player's hand makes them (the gate, then the rules). */
function open(scene: string) {
  const boot: LightsBoot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}`), NOW, []);
  let clock = NOW + 300;
  let world: World = boot.world;
  // (Platform 15b) Worked out as the game works an Empire world out (src/app/game.ts): district by district, each in
  // its own box, taking the districts the scene worked out and handed on (Platform 14c). Not the whole 1024 world at
  // once: its shape on every edit and its dressing three times took 65 to 88 s, past the timeout.
  const resolver = createDistrictResolver(boot.terrain);
  let shape: ShapePlan = resolver.update(world);
  let dressing: DressingPlan = resolver.poll()!.dressing;
  const run: LightsRun = runLights(boot, world, shape, () => {}, () => clock);
  run.dressed(world, shape, dressing);
  const e = run.empire;
  const tick = (): void => {
    clock += 250;
    run.frame(0.25);
  };
  /** One edit as the hand makes it: false if the game, the light or the rules refuse it. */
  const edit = (ed: Edit): boolean | 'gold' => {
    if (!canApply(world, boot.terrain, ed).ok) return false;
    const a = e.allows([ed]);
    if (!a.ok) return a.why === 'gold' ? 'gold' : false;
    world = applyEdit(world, boot.terrain, ed);
    shape = resolver.update(world);
    run.update(world, shape);
    tick();
    return true;
  };
  const height = (x: number, z: number): number => islandOf(world, boot.terrain).height[columnIndex(x, z)]!;
  /** The walking graph of the world as it is now: the districts' dressing, joined (an unchanged world keeps its last). */
  let dressedWorld = world;
  const nav = (): DressingPlan['nav'] => {
    const r = resolver.poll();
    if (r && r.shape.world === world) [dressing, dressedWorld] = [r.dressing, world];
    if (dressedWorld !== world) throw new Error('the districts are not dressed for the world as it is');
    return dressing.nav;
  };
  return { boot, run, e, edit, tick, height, nav, world: () => world, shape: () => shape };
}

const arch = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 0, z), kind: 'arch', color: 'auto', from: null });
const erase = (x: number, z: number): Edit => ({ type: 'eraseBlock', cell: key(x, 0, z) });

/** The islet the scene raised: land at level 1 under the cloud, near the fire. */
function isletOf(o: ReturnType<typeof open>): [number, number][] {
  const f = o.boot.plan.landing.fire;
  const out: [number, number][] = [];
  for (let dz = -30; dz <= 30; dz++)
    for (let dx = -30; dx <= 30; dx++) {
      const x = f.x + dx, z = f.z + dz;
      if (o.height(x, z) > 0 && o.boot.terrain.height[columnIndex(x, z)] === 0) out.push([x, z]);
    }
  return out;
}

describe('ready=bridge', () => {
  test('a span of five to the islet: each square lights the next, the cloud draws back over the islet, nothing to pay; taken up, all as before', () => {
    const o = open('bridge');
    const islet = isletOf(o);
    expect(islet.length, 'the islet was raised').toBe(5);
    const tree = (x: number, z: number): boolean => o.world().blocks.get(key(x, 1, z))?.kind === 'tree';
    expect(islet.filter(([x, z]) => tree(x, z)), 'two trees on it').toHaveLength(2);
    expect(islet.every(([x, z]) => !o.run.landClear(x, z)), 'under the cloud').toBe(true);
    expect(o.e.gold).toBe(300);
    expect(o.e.blocks).toBe(20);
    // The span: the water between the nearest lit shore and the islet, found as the player sees it.
    const [ix, iz] = islet.reduce((a, c) => [a[0] + c[0] / islet.length, a[1] + c[1] / islet.length], [0, 0]);
    let span: [number, number][] = [];
    for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const row: [number, number][] = [];
      for (let k = 1; k <= 12; k++) {
        const x = Math.round(ix - ux! * (1 + k)), z = Math.round(iz - uz! * (1 + k));
        if (o.height(x, z) > 0) break;
        row.push([x, z]);
      }
      if (row.length === 5 && o.height(Math.round(ix - ux! * 7), Math.round(iz - uz! * 7)) > 0) span = row.reverse();
    }
    expect(span, 'five squares of water from the shore to the islet').toHaveLength(5);
    expect(o.e.bridgePrice(span.map(([x, z]) => arch(x, z)))).toBe(0);
    const before = o.run.field.version;
    const litBefore = span.map(([x, z]) => o.run.landClear(x, z));
    expect(litBefore[0], 'the first square can be laid').toBe(true);
    expect(litBefore.some((l) => !l), 'the far squares under the cloud before').toBe(true);
    for (const [x, z] of span) expect(o.edit(arch(x, z)), `an arch at ${x},${z}`).toBe(true);
    expect(o.run.field.version).toBeGreaterThan(before);
    // Every square lit, and the islet's near end within reach of the last square.
    for (const [x, z] of span) expect(o.run.landClear(x, z)).toBe(true);
    const [lx, lz] = span[span.length - 1]!;
    const near = islet.filter(([x, z]) => Math.hypot(x - lx, z - lz) <= BRIDGE_REACH);
    expect(near.length).toBeGreaterThan(0);
    for (const [x, z] of near) expect(o.run.landClear(x, z)).toBe(true);
    // (The town's steady income goes on meanwhile: the bridge's own charge is what is kept.)
    const charged = (): number => (o.e.snapshot() as { bridgeCharged: number }).bridgeCharged;
    expect(charged()).toBe(0);
    expect(o.e.gold).toBeGreaterThanOrEqual(300);
    // (Blocks: an Arch is one; the first stone bridge is a discovery of the almanac's, and pays its own prize.)
    // People walk it: the islet's ground and the town's are one part of the walking graph.
    const nav = o.nav();
    const node = (x: number, z: number): number => nav.nodeAt.get(key(x, o.height(x, z), z)) ?? -1;
    const [sx, sz] = [2 * span[0]![0] - span[1]![0], 2 * span[0]![1] - span[1]![1]];
    const shore = node(sx, sz), there = node(near[0]![0], near[0]![1]), deck = nav.nodeAt.get(key(lx, 1, lz)) ?? -1;
    expect(shore).toBeGreaterThanOrEqual(0);
    expect(deck, 'the arch deck is walked').toBeGreaterThanOrEqual(0);
    expect(there).toBeGreaterThanOrEqual(0);
    expect(nav.part[shore]).toBe(nav.part[there]);
    // Taken up: what the bridge lit goes back under the cloud, the islet is an island again.
    for (const [x, z] of [...span].reverse()) expect(o.edit(erase(x, z))).toBe(true);
    span.forEach(([x, z], i) => expect(o.run.landClear(x, z), `${x},${z}`).toBe(litBefore[i]));
    for (const [x, z] of near) expect(o.run.landClear(x, z)).toBe(false);
    // Laid again, a house built on the islet, and taken up once more: the house keeps its own light (any house
    // within 45 of a great light does), so the land round it stays the player's; it is cut off on foot.
    for (const [x, z] of span) expect(o.edit(arch(x, z))).toBe(true);
    const [hx, hz] = near.find(([x, z]) => !tree(x, z)) ?? islet.find(([x, z]) => !tree(x, z))!;
    expect(o.edit({ type: 'placeBlock', cell: key(hx, o.height(hx, hz), hz), kind: 'house', color: 'auto', from: null })).toBe(true);
    for (const [x, z] of [...span].reverse()) expect(o.edit(erase(x, z))).toBe(true);
    expect(o.run.landClear(hx, hz), 'the house on the islet keeps its light').toBe(true);
    const nav2 = o.nav();
    const n2 = (x: number, z: number): number => nav2.nodeAt.get(key(x, o.height(x, z), z)) ?? -1;
    const islet2 = islet.find(([x, z]) => (x !== hx || z !== hz) && n2(x, z) >= 0)!;
    expect(nav2.part[n2(sx, sz)]).not.toBe(nav2.part[n2(islet2[0], islet2[1])]);
    expect(charged()).toBe(0);
  });

  test('a span of nine: squares past six cost 40 gold each, taken when laid and given back when taken up; the light withdrawn', () => {
    const o = open('bridge');
    const islet = new Set(isletOf(o).map(([x, z]) => `${x},${z}`));
    const f = o.boot.plan.landing.fire;
    // Nine squares of open water straight out from lit shore at level 1, water either side, away from the islet, its
    // far end in the dark.
    let span: [number, number][] | null = null;
    for (let r = 1; r < 30 && !span; r++)
      for (let dz = -r; dz <= r && !span; dz++)
        for (let dx = -r; dx <= r && !span; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const x = f.x + dx, z = f.z + dz;
          if (o.height(x, z) !== 1 || !o.run.landClear(x, z)) continue;
          for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const row: [number, number][] = [];
            for (let k = 1; k <= 10; k++) {
              const sx = x + ux * k, sz = z + uz * k;
              const ok = [0, 1, -1].every((p) => o.height(sx + uz * p, sz + ux * p) === 0 && ![...islet].some((c) => c === `${sx + uz * p},${sz + ux * p}`));
              if (!ok) break;
              row.push([sx, sz]);
            }
            // (Slice 04: the first fire lights 20 round, built up to 29) Its far end out of the light before it is laid.
            if (row.length >= 10 && o.run.landClear(row[0]![0], row[0]![1]) && !o.run.landClear(row[8]![0], row[8]![1])) {
              span = row.slice(0, 9);
              break;
            }
          }
        }
    expect(span, 'nine squares of open water from the lit shore').not.toBeNull();
    expect(o.e.bridgePrice(span!.map(([x, z]) => arch(x, z)))).toBe(3 * 40);
    const charged = (): number => (o.e.snapshot() as { bridgeCharged: number }).bridgeCharged;
    const gold0 = o.e.gold;
    span!.forEach(([x, z], i) => {
      expect(o.edit(arch(x, z)), `square ${i + 1}`).toBe(true);
      expect(charged(), `owed after square ${i + 1}`).toBe(Math.max(0, i + 1 - 6) * 40);
    });
    // (The town's steady income goes on meanwhile: a few gold over the nine edits.)
    const gold1 = o.e.gold;
    expect(gold0 - gold1).toBeGreaterThan(100);
    expect(gold0 - gold1).toBeLessThanOrEqual(120);
    const [ex, ez] = span![8]!;
    const beyond: [number, number] = [ex + (ex - span![7]![0]) * 2, ez + (ez - span![7]![1]) * 2];
    expect(o.run.landClear(...beyond), 'lit two squares past the end').toBe(true);
    for (const [x, z] of [...span!].reverse()) expect(o.edit(erase(x, z))).toBe(true);
    expect(charged()).toBe(0);
    expect(o.e.gold - gold1).toBeGreaterThanOrEqual(120);
    expect(o.run.landClear(ex, ez)).toBe(false);
    expect(o.run.landClear(...beyond)).toBe(false);
  });
});

describe('ready=barracks (cut, Slice 03)', () => {
  test('its old link opens the town', () => {
    const say: string[] = [];
    const a = readyBoot(new URLSearchParams('empire=new&ready=barracks'), NOW, say);
    const b = readyBoot(new URLSearchParams('empire=new&ready=town'), NOW, []);
    expect(say.join(' ')).not.toContain('No prepared scene');
    expect(a.state).toEqual(b.state);
  });
});

describe('an ally', () => {
  test('on the rules\' joined the town\'s light is the player\'s: its clearing is the player\'s land, kept so after a reload', () => {
    const boot: LightsBoot = readyBoot(new URLSearchParams('empire=new&ready=trader'), NOW, []);
    const town = boot.plan.towns[0]!;
    // WRITTEN (as the rules would have it once she is friendly, her price in hand: Neighbours 02): standing 80, 800 gold.
    const snap = boot.state.empire as { played: number; gold: number; towns: Record<string, { met: boolean; standing: number; friendlySince?: number }> };
    snap.towns[town.id] = { ...(snap.towns[town.id] ?? { met: true, standing: 80 }), standing: 80, friendlySince: 0 };
    snap.gold = Math.max(snap.gold, 800);
    snap.played = Math.max(snap.played, 700);
    // Seen (so its light is in the field), as the trader's call has it.
    boot.seen[Math.round(town.x) + Math.round(town.z) * boot.plan.size] = 1;
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    const [tx, tz] = [Math.round(town.x), Math.round(town.z)];
    expect(run.landMask.theirs!(tx, tz), 'theirs before').toBe(true);
    expect(run.landClear(tx, tz)).toBe(false);
    expect(run.empire.askToJoin(town.id)).toBe(true);
    expect(run.landMask.theirs!(tx, tz), 'the player\'s after').toBe(false);
    expect(run.landClear(tx, tz)).toBe(true);
    expect(run.lights.find((l) => l.id === `town:${town.id}`)?.town).toBeUndefined();
    // A reload: the joined town is the player's from the start.
    const again = { ...boot, state: { ...boot.state, empire: run.empire.snapshot() } };
    const run2 = runLights(again, boot.world, shape, () => {}, () => NOW + 600);
    expect(run2.landClear(tx, tz)).toBe(true);
    expect(run2.landMask.theirs!(tx, tz)).toBe(false);
  });
});
