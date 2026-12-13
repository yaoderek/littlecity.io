// The ground fight sized by test (order 09a): 300 seeds of each fight, no hands, on the pure core (`groundStep`).
// Only GROUND.fells was moved to make these hold.
import { describe, expect, it } from 'vitest';
import { squadNamed } from './squads';
import { freshGarrison, type GarrisonClaim } from './garrisons';
import { groundStep, type GroundWorld, type Trooper } from './ground.rules';
import type { SquadAshore } from './define';

const SEEDS = 300;

/** One fight to the end: her squads (kinds by name) storm the garrison from (x0, 0); true when it is beaten. */
export function fight(kinds: string[], g: GarrisonClaim, seed: number, from = { x: -8, z: 0 }): boolean {
  const troops = kinds.map((k, i) => {
    const kind: SquadAshore = squadNamed(k)!.ashore;
    const at = { x: from.x, z: from.z + i };
    return { id: i + 1, men: kind.men, x: at.x, z: at.z, from: at, order: { kind: 'storm', garrison: g.id }, way: [], back: false, kind } as Trooper & { kind: SquadAshore };
  });
  const w: GroundWorld = { troops, claims: [g], states: { [g.id]: freshGarrison() } };
  const gone = new Set<number>();
  for (let t = 0; t < 900; t += 0.5) {
    const r = groundStep(w, t, 0.5, seed);
    if (w.states[g.id]!.beaten) return true;
    for (const id of r.home) gone.add(id);
    w.troops = w.troops.filter((tr) => !gone.has(tr.id) && !tr.back);
    if (w.troops.length === 0) return false;
  }
  return false;
}

const rate = (kinds: string[], g: GarrisonClaim): number => {
  let won = 0;
  for (let seed = 1; seed <= SEEDS; seed++) if (fight(kinds, g, seed)) won++;
  return won / SEEDS;
};

const fort = (men: number): GarrisonClaim => ({ id: 'fort', x: 3, z: 0, men, wall: 'timber', gate: { x: 0, z: 0 } });
const ironWall: GarrisonClaim = { id: 'iron-wall', x: 3, z: 0, men: 20, wall: 'iron', gate: { x: 0, z: 0, open: true } };

describe('the ground fight, sized (300 seeds)', () => {
  it('two spears beat 16 men behind a timber gate 4 times in 5', () => {
    expect(rate(['spears', 'spears'], fort(16))).toBeGreaterThanOrEqual(0.8);
  });
  it('two spears lose to 20 men 3 times in 5', () => {
    expect(rate(['spears', 'spears'], fort(20))).toBeLessThanOrEqual(0.4);
  });
  it('two spears with ladders beat 20 men 3 times in 5', () => {
    expect(rate(['spears', 'spears', 'ladders'], fort(20))).toBeGreaterThanOrEqual(0.6);
  });
  it("three squads over a bridge beat the Iron Wall's 20 men 3 times in 5", () => {
    expect(rate(['spears', 'spears', 'archers'], ironWall)).toBeGreaterThanOrEqual(0.6);
  });
  it('rates, for the record', () => {
    const r = [rate(['spears', 'spears'], fort(16)), rate(['spears', 'spears'], fort(20)), rate(['spears', 'spears', 'ladders'], fort(20)), rate(['spears', 'spears', 'archers'], ironWall)];
    console.log('ground sizing:', r.map((x) => x.toFixed(2)).join(' / '));
    expect(r.every((x) => x >= 0 && x <= 1)).toBe(true);
  });
});
