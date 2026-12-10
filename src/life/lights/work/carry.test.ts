// Every working link carried (carry.ts, carry.system.ts): a carrier per link with `carried` > 0 and none
// where it is 0; the right load out and back; a handcart on a cart link, parked while she waits; the
// departures at the rules' pace; stacks of waiting loads grown and taken one at a time; the caps and the
// waking reach; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { ChainLink, Producer } from '@/empire/lights-api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../../testing/stage';
import { useEmpire } from '../empire';
import { fakeEmpire } from '../testing/fake';
import { carriedLinks, departEvery, loadBack, loadOut, stackOf, stackStep, WAKE } from './carry';
import carry, { carryOn } from './carry.system';
import { CARRIED_LEGS, planShut, vetoesOf } from './shut';

const A = key(12, 1, 20), B = key(24, 1, 20);
const link = (o: Partial<ChainLink> = {}): ChainLink => ({ from: 'windmill@1', to: 'bakery@2', fromAt: A, toAt: B, good: 'flour', steps: 12, share: 1, rate: 0.1, cart: false, made: 1.5, carried: 1.5, ...o });
const prod = (k: string, at: number, waiting = 0): Producer => ({ key: k, kind: k.split('@')[0] as Producer['kind'], at, rate: 0.3, staffed: true, worker: A, waiting });

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.path(10, 20, 30, 20);
  b.house(14, 21);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

function run(links: ChainLink[] | null, producers: Producer[] = []) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = carry.create(ctx);
  carry.sync!(st, town(), null, ctx);
  const e = links ? Object.assign(fakeEmpire({ producers }), { links: () => links }) : null;
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) carry.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { rec, e, step, on: () => carryOn(rec.stage)! };
}

describe('carrying, the pure part', () => {
  test('departures at the rules\' pace: one load every 60 ÷ carried s, a cart\'s three every 180 ÷ carried; none at 0', () => {
    expect(departEvery({ carried: 1.5, cart: false })).toBeCloseTo(40);
    expect(departEvery({ carried: 1.5, cart: true })).toBeCloseTo(120);
    expect(departEvery({ carried: 0, cart: false })).toBe(Infinity);
  });

  test('the right load: the good out, nothing back; a full handcart out, the empty one back', () => {
    expect(loadOut(link({ good: 'loaves' }))).toBe('tray');
    expect(loadOut(link({ good: 'apples' }))).toBe('apples');
    expect(loadBack(link())).toBeNull();
    expect(loadOut(link({ cart: true }))).toBe('cart-3');
    expect(loadBack(link({ cart: true }))).toBe('cart');
  });

  test('a carrier for every link carried, none at 0, nearest the view first, within the cap and the waking reach', () => {
    const far = link({ from: 'a@1', fromAt: key(200, 1, 200), toAt: key(210, 1, 200) });
    const idle = link({ from: 'b@1', carried: 0 });
    const near = link();
    expect(carriedLinks([far, idle, near], { x: 18, z: 20 }, 16).map((l) => l.from)).toEqual(['windmill@1']);
    expect(carriedLinks([far, near], null, 16).length).toBe(2);
    expect(carriedLinks([far, near], null, 1).length).toBe(1);
    expect(WAKE).toBeGreaterThan(20);
  });

  test('stacks: a source\'s own good at its door, what reaches a seller at its counter; at most six; a step at a time', () => {
    const l = link();
    expect(stackOf(prod('windmill@1', A, 4), [l])).toEqual({ n: 4, load: 'sack' });
    expect(stackOf(prod('bakery@2', B, 9), [l])).toEqual({ n: 6, load: 'sack' });
    expect(stackOf(prod('bakery@2', B, 0), [l])).toBeNull();
    expect(stackStep(2, 5)).toBe(3);
    expect(stackStep(5, 2)).toBe(4);
  });

  test('in Empire the base town\'s own carrying legs are not offered (the carriers carry the links), work at the source is', () => {
    const v = vetoesOf([]);
    for (const tag of CARRIED_LEGS) expect(planShut(v, 'bread', [{ cell: A, door: null, tag }])).toBe(true);
    expect(planShut(v, 'bread', [{ cell: A, door: null, tag: 'bread:bake' }])).toBe(false);
  });
});

describe('carriers in the town', () => {
  test('Free build: nobody', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('one carrier walks the link with her sack, sets it down, comes back, and goes again at the pace', () => {
    const { step, on } = run([link()], [prod('windmill@1', A), prod('bakery@2', B)]);
    step(1);
    expect(on().carriers.length).toBe(1);
    step(10);
    const out = on().carriers[0]!;
    expect(out.phase).toBe('go');
    expect(out.load).toBe('sack');
    step(30);
    expect(on().trips).toBeGreaterThanOrEqual(1);
    step(80);
    // About every 40 s: two or three trips in two minutes.
    expect(on().trips).toBeGreaterThanOrEqual(2);
    expect(on().trips).toBeLessThanOrEqual(4);
  });

  test('a paved link: a handcart of three loads out and the empty one back', () => {
    const { step, on } = run([link({ cart: true, carried: 3 })]);
    step(12);
    const c = on().carriers[0]!;
    expect(c.cart).toBe(true);
    expect(['cart-3', 'cart', null]).toContain(c.load);
    let sawFull = false;
    for (let i = 0; i < 60; i++) {
      step(1);
      if (on().carriers[0]?.load === 'cart-3') sawFull = true;
    }
    expect(sawFull).toBe(true);
  });

  test('a link that stops: she walks home in at the source\'s door, and is gone', () => {
    const { e, step, on } = run([link()]);
    step(15);
    (e as unknown as { links: () => ChainLink[] }).links = () => [];
    step(1);
    expect(on().carriers[0]!.phase).toBe('home');
    step(40);
    expect(on().carriers.length).toBe(0);
  });

  test('loads waiting stack up one at a time and go down one at a time', () => {
    const p = prod('windmill@1', A, 5);
    const { e, step, on } = run([link({ carried: 0.5 })], [p, prod('bakery@2', B)]);
    step(0.8);
    expect(on().stacks['windmill@1']).toBe(1);
    step(4);
    expect(on().stacks['windmill@1']).toBe(5);
    e!.list.producers = [{ ...p, waiting: 1 }, prod('bakery@2', B)];
    step(1.2);
    // One at a time: not all gone at once.
    expect(on().stacks['windmill@1']).toBeGreaterThanOrEqual(3);
    expect(on().stacks['windmill@1']).toBeLessThanOrEqual(4);
    step(4);
    expect(on().stacks['windmill@1']).toBe(1);
  });

  test('two towns: each link carried between its own two doors, nothing crossing between the towns', () => {
    const far = { from: 'mill@9', to: 'bakery@9', fromAt: key(26, 1, 40), toAt: key(30, 1, 40) };
    const { step, on } = run([link(), link(far)]);
    let crossed = false;
    for (let i = 0; i < 90; i++) {
      step(1);
      for (const c of on().carriers) {
        const home = c.link.startsWith('mill@9') ? { z: 40 } : { z: 20 };
        if (Math.abs(c.z - (home.z + 0.5)) > 6) crossed = true;
      }
    }
    expect(on().carriers.length).toBe(2);
    expect(crossed).toBe(false);
  });
});
