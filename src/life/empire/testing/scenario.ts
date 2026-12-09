// Empire pictures from scenarios (scenarios/empire/). A scenario cannot reach the stage, and the
// picture page (tools/shot) never attaches an empire, so a scenario that wants one says so with a
// RULE of its own: `empireScenario(...)` registers a fake empire for it and returns a rule that does
// nothing but leave its id in the plan's trace. The scenario system (scenario.system.ts) sees that id
// when the town is synced and attaches the fake. Scenario rules exist only in their scenario, so no
// other town (Free build included) ever gets one.
//
//   const marker = empireScenario('empire-purses', (town) => fakeEmpire({ earners: earnersOf(town) }));
//   export default scenario({ name: 'empire-purses', rules: [marker], ... });
//
// `script` runs every frame with the fake and the seconds since it was attached, to make things happen
// on cue (a rank reached, a sale, a raid due). `warp` steps the fake and the empire systems ahead by
// that many seconds before the first picture (things that take a while: the gift ship's crates).

import { neighbor, type CellKey } from '@/core/grid';
import type { Earner, EarnerKind } from '@/empire/api';
import { defineRule, type Rule } from '@/resolve/engine/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { FakeEmpire } from './fake';
import type { LifeStage } from '@/life/api';

export interface EmpireScenario {
  make(town: { shape: ShapePlan; dressing: DressingPlan }): FakeEmpire;
  script?(e: FakeEmpire, t: number, stage: LifeStage): void;
}

const registry = new Map<string, EmpireScenario>();

/** Registers a scenario's fake empire; returns the marker rule to put in the scenario's `rules`. */
export function empireScenario(name: string, make: EmpireScenario['make'], script?: EmpireScenario['script']): Rule {
  const id = `X-E01.${name}`;
  registry.set(id, { make, ...(script ? { script } : {}) });
  return defineRule({ id, part: 'decoration', tier: 1, priority: -100000, find: () => [], apply: () => {} });
}

/** The empire a synced town asks for, if any. */
export function scenarioFor(dressing: DressingPlan | null): EmpireScenario | null {
  if (!dressing || registry.size === 0) return null;
  for (const t of dressing.trace) {
    if (!t.rule.startsWith('X-E01.')) continue;
    const s = registry.get(t.rule);
    if (s) return s;
  }
  return null;
}

/** Roles that earn (design 6.2), for a fake appraisal: the role and the earner it stands for. */
const ROLE_EARNER: Record<string, EarnerKind> = {
  'market-stall': 'stall',
  'fish-stall': 'stall',
  'flower-stall': 'stall',
  shop: 'shop',
  'bridge-shop': 'shop',
  inn: 'inn',
  smithy: 'smithy',
  barn: 'barn',
  'mill-house': 'windmill',
  windmill: 'windmill',
  watermill: 'watermill',
  greenhouse: 'greenhouse',
  bandstand: 'bandstand',
  theatre: 'theatre',
};

/**
 * Earners for a town as a fake appraisal sees them: each structure whose role earns, at its door's
 * step (a stall: its counter). Rates are the design's base rates; `unstaffed` lists kinds nobody works.
 */
export function earnersOf(town: { shape: ShapePlan; dressing: DressingPlan }, unstaffed: readonly EarnerKind[] = []): Earner[] {
  const out: Earner[] = [];
  const rates: Partial<Record<EarnerKind, number>> = { stall: 20, shop: 30, inn: 60, windmill: 10, smithy: 30, barn: 12, watermill: 30, greenhouse: 12, bandstand: 40, theatre: 40 };
  const { shape } = town;
  for (const [sid, r] of shape.roles) {
    const kind = ROLE_EARNER[r.role];
    const s = shape.structures.get(sid);
    if (!kind || !s) continue;
    const anchor = Math.min(...s.cells);
    let at: CellKey = anchor;
    if (s.kind !== 'stall') {
      const door = (shape.featuresByStructure.get(sid) ?? []).find((f) => f.type === 'door' && f.cell !== undefined && f.dir !== undefined);
      if (door) at = neighbor(door.cell!, door.dir!);
      else at = neighbor(anchor, 2);
    }
    out.push({ key: `${kind}@${anchor}`, kind, anchor, at, rate: rates[kind] ?? 10, staffed: !unstaffed.includes(kind), damaged: false });
  }
  return out;
}
