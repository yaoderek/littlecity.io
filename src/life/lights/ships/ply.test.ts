import { describe, expect, test } from 'vitest';
import { CARGO, CRUISE, HOME, Ply, THERE, type PlyState } from './ply';

function sail(ply: Ply, seconds: number, route: (t: number) => boolean, unloading: (t: number) => boolean = () => false): { states: PlyState[]; jumps: number; homes: number; theres: number } {
  const states: PlyState[] = [];
  let jumps = 0, homes = 0, theres = 0;
  let last = ply.p * ply.routeLength;
  for (let i = 0; i < seconds * 20; i++) {
    const t = i / 20;
    const was = ply.state;
    const r = ply.step(1 / 20, route(t), unloading(t));
    if (r.home) homes++;
    if (r.there) theres++;
    if (states[states.length - 1] !== ply.state) states.push(ply.state);
    // Never a jump along the route (the join leg's end is the route's start).
    const at = ply.p * (ply.state === 'joining' ? ply.joinLength : ply.routeLength);
    if (was === ply.state && Math.abs(at - last) > CRUISE / 20 + 1e-6) jumps++;
    last = at;
  }
  return { states, jumps, homes, theres };
}

describe('a cog on her route', () => {
  test('sent from the yard: joins at the quay, out, loads, home with her crates, and again', () => {
    const ply = new Ply(60, 8);
    // Her crew carry the crates ashore within 5 s of her coming in.
    let inAt = -1;
    const r = sail(ply, 160, () => true, (t) => {
      if (ply.state !== 'home' || ply.deck === 0) return false;
      if (inAt < 0) inAt = t;
      if (t - inAt > 5) {
        ply.deck = 0;
        inAt = -1;
      }
      return ply.deck > 0;
    });
    expect(r.states.slice(0, 6)).toEqual(['joining', 'out', 'there', 'back', 'home', 'out']);
    expect(r.jumps).toBe(0);
    expect(r.homes).toBeGreaterThanOrEqual(1);
    expect(r.theres).toBeGreaterThanOrEqual(1);
  });

  test('she waits at the quay until her crates are ashore', () => {
    const ply = new Ply(20, 0);
    ply.lie = 0;
    ply.deck = CARGO;
    // Her crew take 30 s to unload.
    const r = sail(ply, HOME + 15, () => true, () => true);
    expect(r.states).toEqual(['home']);
    ply.deck = 0;
    sail(ply, 1, () => true);
    expect(ply.state).toBe('out');
  });

  test('called home on her way out: she comes about smoothly and lies idle at the quay', () => {
    const ply = new Ply(60, 0);
    ply.lie = HOME;
    sail(ply, 12, () => true);
    expect(ply.state).toBe('out');
    const p = ply.p;
    const r = sail(ply, 60, () => false);
    expect(p).toBeGreaterThan(0.1);
    expect(r.jumps).toBe(0);
    expect(ply.state).toBe('idle');
    expect(ply.p).toBe(0);
  });

  test('lying at their pier THERE seconds, she comes home laden', () => {
    const ply = new Ply(10, 0);
    ply.lie = HOME;
    let laden = false;
    for (let i = 0; i < 20 * 60 && !laden; i++) {
      ply.step(1 / 20, true);
      if (ply.state === 'back') laden = ply.deck === CARGO;
    }
    expect(laden).toBe(true);
    expect(THERE).toBeGreaterThan(5);
  });
});
