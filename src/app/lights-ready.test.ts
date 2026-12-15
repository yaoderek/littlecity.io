// Prepared scenes (src/app/lights-ready.ts): each is built headlessly, opened as the shell opens an empire
// (runLights over the boot, the town's plans shown it, a few frames played with the sky), and checked for
// what it promises in its first seconds. Rules and recipes change under these scenes: when one of these
// fails, the scene no longer shows what its card says, and the scene (not the test) is what to mend.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import type { Empire } from '@/empire/lights-api';
import { createVoyage } from '@/empire/voyage/voyage';
import { FIND_REACH } from '@/world/big/finds';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { applyEdit, canApply, setBuildGate } from '@/world/world';
import { landingsOf, planRaid, raidField } from '@/life/raid/site';
import { CUT_SCENES, FOUND, readyBoot, readyScene, SCENES, type SceneId } from './lights-ready';
import { runLights, skyNow, type LightsBoot, type LightsRun } from './lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

/** The scene opened as the shell opens it: the rules from the boot's snapshot, shown the town and its dressing. */
function open(boot: LightsBoot): { run: LightsRun; e: Empire; frames(seconds: number): void; clock: () => number } {
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  let phase = (boot.state.sky as { phase: number }).phase;
  const frames = (seconds: number): void => {
    for (let i = 0; i < seconds * 4; i++) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
  };
  frames(0.5);
  return { run, e: run.empire, frames, clock: () => clock };
}

const scene = (id: SceneId, q = '') => readyBoot(new URLSearchParams(`empire=new&ready=${id}${q}`), NOW, []);

describe('prepared scenes', () => {
  test('the list: every scene once, none stubbed; an unknown one says where the list is', () => {
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    expect(SCENES.filter((s) => s.stub).map((s) => s.id)).toEqual([]);
    const say: string[] = [];
    const b = readyBoot(new URLSearchParams('empire=new&ready=nothing'), NOW, say);
    expect(b.keeps).toBe(false);
    expect(say[0]).toContain('scenes');
  });

  test('(Slice 03) a cut scene is gone from the list, and its old link opens the nearest kept scene', () => {
    const kept = new Set<string>([...SCENES.map((s) => s.id), ...FOUND.map((s) => s.id)]);
    for (const [cut, to] of Object.entries(CUT_SCENES)) {
      expect(kept.has(cut), cut).toBe(false);
      expect(kept.has(to), `${cut} -> ${to}`).toBe(true);
    }
    const say: string[] = [];
    const b = readyBoot(new URLSearchParams('empire=new&ready=take-on'), NOW, say);
    expect(say.join(' ')).not.toContain('No prepared scene');
    expect(b.state.empire).toBeTruthy();
  });

  test('night: chapter 1, one house, the first night just fallen, five spars on the sand to throw on', () => {
    const boot = scene('night');
    const sky = skyNow((boot.state.sky as { phase: number }).phase);
    expect(sky.part).toBe('night');
    expect(sky.progress).toBeLessThan(0.05);
    const { e, frames } = open(boot);
    expect(e.chapter).toBe(1);
    expect(e.homes).toBeGreaterThanOrEqual(1);
    expect(e.people).toBeGreaterThanOrEqual(1);
    expect(e.spars).toBe(5);
    expect(e.night).toBeGreaterThan(0);
    expect(e.glow).toBe(1);
    frames(10);
    expect(e.feedSpar()).toBe('barrel');
  });

  test('town: all of Round A in one place', () => {
    const boot = scene('town');
    const sky = skyNow((boot.state.sky as { phase: number }).phase);
    expect(['dawn', 'day']).toContain(sky.part);
    const { e, frames } = open(boot);
    const why = JSON.stringify({ people: e.people, homes: e.homes, producers: e.producers().map((p) => `${p.kind}:${p.worker === null ? 'shut' : 'open'}`) });
    expect(e.chapter, why).toBe(2);
    expect(e.people, why).toBeGreaterThanOrEqual(18);
    expect(e.producers().some((p) => p.kind === 'stall' && p.staffed && p.rate > 0), why).toBe(true);
    // (Home 12) Every place works the moment it stands: none shut, whatever the people.
    const shut = e.producers().filter((p) => p.worker === null && p.kind !== 'route');
    expect(shut, why).toEqual([]);
    for (const kind of ['shop', 'windmill', 'wheat-field', 'orchard'] as const) expect(e.producers().some((p) => p.kind === kind), `${kind} ${why}`).toBe(true);
    // Ripe bubbles at more than one size.
    const sizes = new Set(e.ripe().map((r) => r.size));
    expect(e.ripe().length, why).toBeGreaterThanOrEqual(1);
    expect(sizes.size, JSON.stringify(e.ripe())).toBeGreaterThanOrEqual(2);
    // Gold and blocks in hand: the fire can be fed and a block bought.
    expect(e.gold).toBeGreaterThanOrEqual(400);
    expect(e.blocks).toBeGreaterThanOrEqual(12);
    expect(e.fire.price).not.toBeNull();
    expect(e.gold).toBeGreaterThanOrEqual(e.fire.price!);
    expect(e.gold).toBeGreaterThanOrEqual(e.blockPrice(1));
    // One more tree and one more fish teaches each trade; the flag is held, not raised (2 of 3).
    const a = Object.fromEntries(e.apprentices().map((x) => [x.trade, x]));
    expect(a.woodcutter!.of - a.woodcutter!.done).toBe(1);
    expect(a.fisher!.of - a.fisher!.done).toBe(1);
    expect(e.goal.done).toBe(2);
    expect(e.specials().find((s) => s.piece === 'flag')?.held).toBe(1);
    // A settlers' boat due soon; an empty home for her.
    expect(e.homes).toBeGreaterThan(e.people);
    expect(e.boatDue).not.toBeNull();
    expect(e.boatDue!).toBeGreaterThan(5);
    expect(e.boatDue!).toBeLessThanOrEqual(25);
    // The market within two minutes, and the boat's settler moving in (Home 12: she opens nothing; all work).
    const sizesPeople = e.people;
    let market = false;
    for (let s = 0; s < 120 && !market; s += 2) {
      frames(2);
      market = e.bigDays().some((b) => b.kind === 'market');
    }
    expect(market).toBe(true);
    frames(30);
    expect(e.people).toBeGreaterThan(sizesPeople);
    expect(e.producers().filter((p) => p.kind !== 'route').every((p) => p.staffed && p.worker !== null), JSON.stringify(e.producers().map((p) => `${p.kind}:${p.worker}`))).toBe(true);
  });

  test('flag: the planted flag is a legal edit that meets chapter 2 and opens chapter 3', () => {
    const r = readyScene('flag', 7, NOW);
    expect(r.then?.flag).toBeDefined();
    const { run, e } = open(r.boot);
    expect(e.chapter).toBe(2);
    const edit = { type: 'placeBlock', cell: r.then!.flag, kind: 'flag', color: 'auto', from: null } as const;
    setBuildGate((x) => mayBuild(run.landMask, x));
    expect(canApply(r.boot.world, r.boot.terrain, edit)).toEqual({ ok: true });
    expect(e.allows([edit]).ok).toBe(true);
    const w = applyEdit(r.boot.world, r.boot.terrain, edit);
    run.update(w, resolveShape(w, r.boot.terrain));
    expect(e.chapter).toBe(3);
  });

  test('voyage: chapter 3, the boat mended at her berth, 1,200 gold, a wreck found and not salvaged', () => {
    const boot = scene('voyage');
    expect(['day']).toContain(skyNow((boot.state.sky as { phase: number }).phase).part);
    const { e } = open(boot);
    expect(e.chapter).toBe(3);
    expect(e.boat.repaired).toBe(true);
    expect(e.gold).toBeGreaterThanOrEqual(1200);
    const f = e.finds();
    expect(f.seen.some((id) => boot.plan.finds.find((x) => x.id === id)?.kind === 'wreck' && !f.salvaged.includes(id))).toBe(true);
  });

  test('beacon: the boat lies off the dead beacon, Relight offered, the gold to pay', () => {
    const boot = scene('beacon');
    const { run, e } = open(boot);
    expect(e.chapter).toBe(3);
    const beacon = boot.plan.finds.find((x) => x.kind === 'beacon')!;
    expect(e.finds().seen).toContain(beacon.id);
    expect(e.gold).toBeGreaterThanOrEqual(e.beaconPrice);
    const v = boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(v.x - beacon.x - 0.5, v.z - beacon.z - 0.5)).toBeLessThan(FIND_REACH);
    const voyage = createVoyage({ plan: boot.plan, height: boot.terrain.height, material: boot.terrain.material, atSea: [], field: run.field, rules: e, saved: v });
    voyage.step(0.1, { dirX: 1, dirZ: 0, strength: 0.3 });
    expect(voyage.offersRelight()).toBe(true);
    expect(voyage.relight()).toBeNull();
  });

  test('away: the town opened two hours on: the return pays at once', () => {
    const boot = scene('away');
    const left = (boot.state.empire as { gold: number }).gold;
    const { e } = open(boot);
    // The first look and tick paid it: the gold is far over what was left.
    expect(left).toBe(400);
    expect(e.gold).toBeGreaterThan(left + 500);
  });

  test('another seed: the plan turns to fit its landing and the town still opens in chapter 2', () => {
    const r = readyScene('town', 3, NOW);
    const { e } = open(r.boot);
    expect(e.chapter).toBe(2);
    expect(e.people).toBeGreaterThanOrEqual(12);
    expect(e.producers().some((p) => p.kind === 'stall' && p.staffed)).toBe(true);
  });

  test('&at= sets the sky of any scene', () => {
    const b = scene('night', '&at=day');
    expect(skyNow((b.state.sky as { phase: number }).phase).part).toBe('day');
  });

  test('the town is lit, on the terrace and beach by the fire (seed 7)', () => {
    const r = readyScene('town', 7, NOW);
    const { run } = open(r.boot);
    const fire = r.boot.plan.landing.fire;
    for (const [id, cols] of r.at) for (const [x, z] of cols) {
      expect(run.landClear(x, z), id).toBe(true);
      expect(Math.hypot(x - fire.x, z - fire.z), id).toBeLessThan(20);
    }
    expect(r.at.size).toBeGreaterThan(30);
  });

  test('trader: chapter 4, the town met, her trader in within 10 s with two deals, both of which can be done', () => {
    const boot = scene('trader');
    const { e, frames } = open(boot);
    const first = boot.plan.towns[0]!;
    expect(e.chapter).toBe(4);
    expect(e.towns()[0]).toMatchObject({ id: first.id, met: true });
    expect(e.gold).toBeGreaterThanOrEqual(600);
    const due = e.towns()[0]!.visitDue;
    expect(due).not.toBeNull();
    expect(due!).toBeLessThanOrEqual(10);
    frames(due! + 0.5);
    const here = e.traderHere();
    expect(here?.town).toBe(first.id);
    // The load is a staffed producer's (not fish caught by hand), and both deals go through.
    const load = here!.deals.find((d) => d.kind === 'buy-load')!;
    expect(load.kind === 'buy-load' && load.producer, JSON.stringify(here!.deals)).toBeTruthy();
    expect(e.deal(here!.town, 0).ok).toBe(true);
    expect(e.deal(here!.town, 1).ok).toBe(true);
  });

  test('raid-cannon: chapter 4, the town friendly, a Cannon placed, one Lightning, 300 gold; warned sails within 10 s', () => {
    const r = readyScene('raid-cannon', 7, NOW);
    const { run, e, frames } = open(r.boot);
    // They land on the player's own shore (never a survivor town's, whose doors outnumber the player's).
    const shape = resolveShape(r.boot.world, r.boot.terrain);
    const nav = resolveDressing(shape).nav;
    const own = (x: number, z: number): boolean => [-3, -2, -1, 0, 1, 2, 3].some((dz) => [-3, -2, -1, 0, 1, 2, 3].some((dx) => run.landClear(Math.floor(x) + dx, Math.floor(z) + dz)));
    expect(landingsOf(shape, nav, raidField(shape), true).some((l) => !own(l.x, l.z))).toBe(true);
    expect(landingsOf(shape, nav, raidField(shape), true, own).length).toBeGreaterThan(0);
    const fire = r.boot.plan.landing.fire;
    const site = planRaid(shape, nav, 1, { kind: 'landing', reachable: true, landOk: own, near: { x: fire.x + 0.5, z: fire.z + 0.5 } });
    expect(site && own(site.landings[0]!.x, site.landings[0]!.z)).toBe(true);
    expect(e.chapter).toBe(4);
    expect(e.towns()[0]?.stance).toBe('friendly');
    expect(e.gold).toBeGreaterThanOrEqual(300);
    expect(e.powers().find((p) => p.power === 'lightning')?.held).toBe(1);
    // The Cannon stands in the town (placed, not held).
    expect([...r.boot.world.blocks.values()].some((b) => b.kind === 'cannon')).toBe(true);
    expect(e.raidDue).not.toBeNull();
    expect(e.raidDue!).toBeLessThanOrEqual(10);
    let raid: { warned: boolean; raiders: number } | null = null;
    e.on('raid', (p) => (raid = p));
    e.touched(r.boot.state.play as number);
    frames(e.raidDue! + 1);
    expect(raid).not.toBeNull();
    expect(raid!.warned).toBe(true);
    expect(raid!.raiders).toBeLessThanOrEqual(4);
  });
});
