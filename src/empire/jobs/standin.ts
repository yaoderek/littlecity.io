// A stand-in for the empire's `jobPaid` (docs/lights/CONTRACTS.md, Stage 1) until the Rules owner's
// `createEmpire` is wired into the shell: the jobs' tests, the dev page, and the shell meanwhile. Owner: Jobs.
//
// Its pay is a guess at the design's numbers, not the rules: fishing pays gold (3 to 40 by quality),
// felling pays blocks (2 to 6 by quality); after five goes of a job it pays half (the taper of design 9
// is the Rules owner's; the jobs only show what comes back).

import type { CellKey } from '@/core/grid';
import type { JobsEmpire } from './types';

export interface StandInEmpire extends JobsEmpire {
  gold: number;
  blocks: number;
  readonly paid: { job: string; quality: number; at: CellKey; gold: number; blocks: number }[];
}

export function standInEmpire(): StandInEmpire {
  const kept: Record<string, unknown> = {};
  const goes = new Map<string, number>();
  const me: StandInEmpire = {
    gold: 0,
    blocks: 0,
    paid: [],
    jobPaid(job, quality, at) {
      const q = Math.max(0, Math.min(1, quality));
      const n = goes.get(job) ?? 0;
      goes.set(job, n + 1);
      const k = n >= 5 ? 0.5 : 1;
      const gold = job === 'fishing' ? Math.max(1, Math.round((3 + 37 * q) * k)) : 0;
      const blocks = job === 'felling' ? Math.max(1, Math.round((2 + 4 * q) * k)) : 0;
      me.gold += gold;
      me.blocks += blocks;
      me.paid.push({ job, quality: q, at, gold, blocks });
      return { gold, blocks };
    },
    kept: () => kept,
  };
  return me;
}
