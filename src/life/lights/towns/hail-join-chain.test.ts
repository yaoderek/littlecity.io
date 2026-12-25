// (Neighbours 09) The hail→join chain as a player plays it, seeds 7 and 12: the prepared scene `ready=hail-from-missions`
// opened as the shell opens it, the Missions naming the nearest town, her pier's word "Talk to <name>" once the boat is in
// reach, E (the act) hailing her, the line ticked, then "Ask <name> to join you: 800 gold" (said short of gold, E telling
// so), the gold earned by playing on, E again: she joins, and that line is ticked too.
import '@/life/lights/towns/grow';
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { addLines } from '@/i18n';
import { loadContentRules } from '@/empire/lights/shared/content';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { keyX, keyY, keyZ } from '@/core/grid';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { allActs, offered, ringed, type ActWorld } from '../sea/acts';
import townsLines from '../sea/acts/towns.lines';
import { groundAt, noteSighted, pierOf, TOWN_REACH, useTownsAtSea } from './hail';
import { MISSIONS_OFF } from './hail-from-missions.scene';
import { townStepDone, townTodo } from './town-step';
import stepLines from './town-step.lines';
import { townStops, todoDone } from '@/ui/lights/guide/todo';
import { factsAt } from '@/ui/lights/guide/steps';

addLines(townsLines.byLang);
addLines(stepLines.byLang);

beforeAll(async () => {
  await loadContentRules();
});
afterEach(() => useTownsAtSea(null));
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=hail-from-missions&seed=${seed}`), NOW, []);
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  run.frame(0.25);
  return { boot, run, e: run.empire };
}

describe.each([7, 12])('hail then join, seed %i', (seed) => {
  test('the Missions name the nearest town; at her pier E hails her, the line ticks; then E asks her to join for her price and she joins', () => {
    const { boot, run, e } = open(seed);
    const plan = boot.plan;
    const size = plan.size;
    const towns = plan.towns ?? [];
    const town = towns[0]!;
    const n = neighboursOf(e);
    expect(e.chapter).toBe(4);
    expect(n.hailed(town.id)).toBe(false);
    // The towns at sea, as ./start.ts hands them in; in sight: as it notes them, by the light field's seen.
    const piers = new Map();
    for (const tw of towns) {
      const p = pierOf(tw, boot.world, boot.terrain.height, size);
      if (p) piers.set(tw.id, p);
    }
    const stand = groundAt(boot.world, boot.terrain.height, size);
    let bells = 0;
    useTownsAtSea({ empire: e, towns, piers, stand: (x, z) => stand(Math.floor(x), Math.floor(z)), bell: () => bells++ });
    const seen = (x: number, z: number): boolean => run.field.seen(x, z);
    const fire = plan.landing.fire;
    noteSighted(
      towns
        .filter((tw) => seen(Math.round(tw.x), Math.round(tw.z)) || seen(tw.berth.x, tw.berth.z))
        .sort((p, q) => Math.hypot(p.x - fire.x, p.z - fire.z) - Math.hypot(q.x - fire.x, q.z - fire.z))
        .map((tw) => tw.id),
    );
    // The Missions, ashore and at the helm: "Talk to <name>", how under it at the helm.
    const f = factsAt({ chapter: 4 });
    expect(townStops().map((s) => s.text(f))).toEqual([`Talk to ${town.name}`]);
    expect(townTodo()).toMatchObject({ text: `Talk to ${town.name}`, hint: 'Sail to the pier and press E.' });
    const hailId = townStops()[0]!.id;

    // The boat where the scene lays her: in sight of her pier, out of the hail's reach.
    const v = boot.state.voyage as { x: number; z: number; heading: number };
    const boat = { x: v.x, z: v.z, heading: v.heading };
    const told: string[] = [];
    const w = {
      empire: e,
      voyage: { boat },
      finds: [],
      status: () => ({ found: false, done: false }),
      mist: (x: number, z: number) => (seen(x, z) ? 1 : 0),
      town: () => false,
      tell: (l: string) => told.push(l),
    } as unknown as ActWorld;
    const acts = allActs();
    const ringNow = () => ringed(offered(acts, w).offers.filter((o) => o.act.name !== 'gun'), null);
    expect(Math.hypot(v.x - (town.berth.x + 0.5), v.z - (town.berth.z + 0.5))).toBeCloseTo(MISSIONS_OFF, 3);
    expect(ringNow()?.target.id).not.toBe(town.id);

    // She sails in: the shortest way by water her hull fits (a column at a time), till the pier's word is on her ring.
    const atSea: number[] = [];
    for (const c of boot.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    const { solid } = solidOf(EMPIRE_SIZE, boot.terrain.height, atSea);
    const fits = (c: number): boolean => [0, 45, 90, 135, 180, 225, 270, 315].some((a) => hullFits(solid, (c % size) + 0.5, Math.floor(c / size) + 0.5, a));
    const from = Math.floor(boat.x) + Math.floor(boat.z) * size;
    const prev = new Map<number, number>([[from, -1]]);
    const queue = [from];
    let goal = -1;
    while (queue.length && goal < 0) {
      const c = queue.shift()!;
      for (const d of [1, -1, size, -size]) {
        const q = c + d;
        if (prev.has(q) || !fits(q)) continue;
        prev.set(q, c);
        const x = (q % size) + 0.5, z = Math.floor(q / size) + 0.5;
        if (Math.hypot(x - (town.berth.x + 0.5), z - (town.berth.z + 0.5)) < 3) {
          goal = q;
          break;
        }
        queue.push(q);
      }
    }
    expect(goal).toBeGreaterThanOrEqual(0);
    const way: number[] = [];
    for (let c = goal; c >= 0; c = prev.get(c)!) way.unshift(c);
    for (const c of way) {
      if (ringNow()?.target.id === town.id) break;
      const x = (c % size) + 0.5, z = Math.floor(c / size) + 0.5;
      Object.assign(boat, { heading: headingOf(x - boat.x, z - boat.z) || boat.heading, x, z });
    }
    let o = ringNow();
    expect(o?.target.id).toBe(town.id);
    expect(o!.d).toBeLessThanOrEqual(TOWN_REACH);
    expect(o!.act.word(w, o!.target)).toBe(`Talk to ${town.name}`);

    // E: the bell, she is met and hailed; the hail's line is done (the Missions tick it as it leaves).
    expect(o!.act.do(w, o!.target)).toBe(true);
    expect(bells).toBe(1);
    expect(n.hailed(town.id)).toBe(true);
    expect(townStepDone(hailId)).toBe(true);
    expect(todoDone(f, hailId)).toBe(true);

    // The next line: ask her to join, for her price; at her pier the word is the same.
    const price = n.joinPrice(town.id)!;
    expect(townStops().map((s) => s.text(f))).toEqual([`Ask ${town.name} to join you: ${price.toLocaleString('en')} gold`]);
    const joinId = townStops()[0]!.id;
    o = ringNow();
    expect(o?.target.id).toBe(town.id);
    expect(o!.act.name).toBe('join');
    expect(o!.act.word(w, o!.target)).toBe(`Ask ${town.name} to join you: ${price.toLocaleString('en')} gold`);
    if (e.gold < price) {
      // Short of gold: E says so, and nothing is paid.
      expect(o!.act.do(w, o!.target)).toBe(false);
      expect(told).toEqual(['Not enough gold yet']);
      expect(townStops()).toHaveLength(1);
    }
    // Playing on till the gold is there (her town earning; at most an hour of play).
    for (let s = 0; s < 3600 && e.gold < price; s++) run.frame(1);
    expect(e.gold).toBeGreaterThanOrEqual(price);
    // Still askable: a town day's drift has not turned her away.
    o = ringNow();
    expect(o?.act.name).toBe('join');
    const joins: string[] = [];
    e.on('joined', (p) => joins.push(p.town));
    expect(o!.act.do(w, o!.target)).toBe(true);
    expect(joins).toEqual([town.id]);
    expect(townStepDone(joinId)).toBe(true);
    expect(todoDone(f, joinId)).toBe(true);
    // Nothing more asked of her at her pier, and her line has gone.
    expect(ringNow()?.target.id === town.id).toBe(false);
    expect(townStops().some((s) => s.id.startsWith(`town-${town.id}:`))).toBe(false);
  });
});
