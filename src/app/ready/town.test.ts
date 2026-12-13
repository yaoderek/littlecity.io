// (Platform 08.) `ready=town` (src/app/lights-ready.ts `town`): its fish and its felled trees are paid as the
// game pays them, through the rules' `jobPaid` (two goes at each on the scene's last town day, a stump for each
// tree, the catch's gold in the purse). What is still WRITTEN by hand is the purse itself: `grant({ gold: 1200,
// blocks: 120 })` before the town is built and `grant({ setGold: 400, setBlocks: 12 })` as the scene opens;
// both lines are in lights-ready.ts, which this order does not touch (its Result's Asks).
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { readyBoot, Stage, town } from '../lights-ready';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

interface Kept {
  gold: number;
  jobs: { day: number; goes: Record<string, number> };
  stumps: { at: number; back: number }[];
}

describe('ready=town', () => {
  test('its fishing and felling were paid through jobPaid', () => {
    const st = new Stage(7);
    town(st);
    const s = st.e.snapshot() as unknown as Kept;
    expect(s.jobs.goes.fishing).toBe(2);
    expect(s.jobs.goes.felling).toBe(2);
    expect(s.stumps).toHaveLength(2);
    // One more go at each pays as a third go does, not as a first: the rules counted the scene's.
    const gold = st.e.gold;
    const third = st.e.jobPaid('fishing', 0.8, s.stumps[0]!.at as never);
    expect(third.gold).toBeGreaterThan(0);
    expect(st.e.gold).toBe(gold + third.gold);
    expect((st.e.snapshot() as unknown as Kept).jobs.goes.fishing).toBe(3);
    // A felled tree's stump cannot be felled again until it grows back.
    expect(st.e.jobPaid('felling', 0.8, s.stumps[0]!.at as never)).toEqual({ gold: 0, blocks: 0 });
  });

  test('through the address the goes and the stumps are in the record', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=town'), 1_800_000_000_000, []);
    const s = boot.state.empire as unknown as Kept;
    expect(s.jobs.goes).toMatchObject({ fishing: 2, felling: 2 });
    expect(s.stumps).toHaveLength(2);
  });
});
