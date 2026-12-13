// The ground fight (order 09a): orders as ships take them, walls and gates, volleys by the seed, falling back,
// nobody gone for good, a ship's gun and the powers at a fort.
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { garrisonBeaten } from '@/empire/lights/fighting/rules';
import { SQUAD } from '@/empire/lights/tuning';
import { play } from '@/empire/lights/testing';
import { GUN } from '@/life/lights/sea/acts/gun.rules';
import { squadNamed } from './squads';
import { beaten, freshGarrison, type GarrisonClaim } from './garrisons';
import ground, { GROUND, groundStep, standing, type GroundWorld, type Trooper } from './ground.rules';
import type { SquadAshore } from './define';
import { withBarracks } from './testing';

beforeAll(async () => {
  await loadContentRules();
});

type T = Trooper & { kind: SquadAshore };
const trooper = (id: number, kind: string, x: number, z = 0, storm: string | null = 'fort'): T => {
  const k = squadNamed(kind)!.ashore;
  return { id, men: k.men, x, z, from: { x, z }, order: storm ? { kind: 'storm', garrison: storm } : null, way: [], back: false, kind: k };
};
const fort = (o: Partial<GarrisonClaim> = {}): GarrisonClaim => ({ id: 'fort', x: 3, z: 0, men: 16, wall: 'timber', gate: { x: 0, z: 0 }, ...o });
const world = (troops: T[], g: GarrisonClaim): GroundWorld => ({ troops, claims: [g], states: { [g.id]: freshGarrison() } });
/** Steps the world until `until` says so (or `most` seconds); the seconds it took. */
const run = (w: GroundWorld, until: () => boolean, most = 300, seed = 1, dt = 0.25): number => {
  for (let t = 0; t < most; t += dt) {
    groundStep(w, t, dt, seed);
    if (until()) return t + dt;
  }
  return Infinity;
};

describe('the ground fight, pure (09a)', () => {
  test('a squad marches 1.5 columns a second', () => {
    const tr = trooper(1, 'spears', 0, 0, null);
    tr.order = { kind: 'march', x: 15, z: 0 };
    const w = world([tr], fort({ x: 100, gate: { x: 100, z: 0 } }));
    expect(run(w, () => tr.order === null)).toBeCloseTo(10, 0);
    expect(tr.x).toBeCloseTo(15, 5);
  });

  test('a wall stops a squad; a gate takes one squad 20 s to break, two squads 10 s', () => {
    for (const [n, s] of [[1, 20], [2, 10], [3, 10]] as const) {
      const g = fort({ men: 1 });
      const w = world(Array.from({ length: n }, (_, i) => trooper(i + 1, 'spears', -2, i * 0.5)), g);
      const took = run(w, () => w.states.fort!.open);
      expect(took).toBeCloseTo(s, 0);
      // Shut, nobody was met: nobody fell.
      expect(w.troops.every((tr) => tr.men === 8)).toBe(true);
    }
  });

  test("ladders: over a timber wall in 10 s, the gate open from inside 10 s later; never over iron", () => {
    const w = world([trooper(1, 'ladders', -2)], fort({ men: 1 }));
    expect(run(w, () => w.states.fort!.open)).toBeCloseTo(20, 0);
    // A timber wall with no gate: only ladders go in.
    const none = world([trooper(1, 'spears', -2)], fort({ men: 1, gate: null }));
    expect(run(none, () => none.states.fort!.open, 120)).toBe(Infinity);
    const iron = world([trooper(1, 'ladders', -2)], fort({ men: 1, wall: 'iron' }));
    // Iron: the ladders are no help, but a squad still breaks a gate (here, the ladders alone: they are a squad).
    expect(run(iron, () => iron.states.fort!.open)).toBeCloseTo(20, 0);
  });

  test('within 2 columns they fight every 3 s; the rolls are by the seed; a squad down to 2 falls back to where it landed', () => {
    const a = world([trooper(1, 'spears', -2)], fort({ men: 30, gate: { x: 0, z: 0, open: true } }));
    const b = world([trooper(1, 'spears', -2)], fort({ men: 30, gate: { x: 0, z: 0, open: true } }));
    run(a, () => a.troops[0]!.back);
    run(b, () => b.troops[0]!.back);
    expect(a.troops[0]!.men).toBe(b.troops[0]!.men);
    expect(a.troops[0]!.men).toBeLessThanOrEqual(GROUND.fallBack);
    expect(a.states.fort!.volleys).toBeGreaterThan(0);
    // Back at its landing point it is in `home`.
    let home: number[] = [];
    for (let t = 300; t < 320 && home.length === 0; t += 0.25) home = groundStep(a, t, 0.25, 1).home;
    expect(home).toEqual([1]);
  });

  test('with no order a squad holds and fights what comes within 2 columns', () => {
    const near = world([trooper(1, 'spears', -1.5, 0, null)], fort({ men: 3, wall: 'none', gate: null, x: 0 }));
    expect(run(near, () => near.states.fort!.beaten)).toBeLessThan(60);
    const far = world([trooper(1, 'spears', -3, 0, null)], fort({ men: 3, wall: 'none', gate: null, x: 0 }));
    expect(run(far, () => far.states.fort!.volleys > 0, 60)).toBe(Infinity);
    expect(far.troops[0]!.x).toBe(-3);
  });

  test('archers fell from 4 columns off and are not felled while another squad of hers is met', () => {
    const g = fort({ men: 40, gate: { x: 0, z: 0, open: true } });
    const w = world([trooper(1, 'archers', -6), trooper(2, 'spears', -6, 1)], g);
    run(w, () => w.troops[1]!.back, 600);
    expect(Math.hypot(w.troops[0]!.x, w.troops[0]!.z)).toBeCloseTo(4, 1);
    expect(w.troops[0]!.men).toBe(6);
    // Alone, they are.
    const alone = world([trooper(1, 'archers', -6)], g);
    run(alone, () => alone.troops[0]!.back, 600);
    expect(alone.troops[0]!.men).toBeLessThanOrEqual(GROUND.fallBack);
  });

  test("a garrison's fallen stand again 600 s after they fell", () => {
    const g = fort();
    const st = { ...freshGarrison(), fell: [0, 0, 100] };
    expect(standing(g, st, 10)).toBe(13);
    expect(standing(g, st, 600)).toBe(15);
    expect(standing(g, st, 700)).toBe(16);
  });
});

describe('the ground fight in the Empire (09a)', () => {
  /** A barracks, a squad of spears ready, a fort of `men` claimed by a content; the ground's api and the context. */
  function setup(men = 3, wall: 'none' | 'timber' | 'iron' = 'timber', gate: { x: number; z: number; open?: boolean } | null = { x: 0, z: 0 }) {
    let kept: Ctx | null = null;
    const claimer = defineRules<Record<string, never>, null>({
      name: 'zz-claimer',
      read: () => ({}),
      install: ({ ctx }) => {
        kept = ctx;
        ctx.claimGarrison('fort', { x: 3, z: 0 }, men, wall, gate);
        return { api: null };
      },
    });
    const { e, at } = withBarracks(SQUAD.price + 100, [ground, claimer]);
    const [b] = e.barracks();
    expect(e.train(b!.key)).toBe(true);
    const t = play(e, 125, at);
    const g = contentOf(e, ground)!;
    return { e, t, g, ctx: () => kept!, squad: e.squads()[0]!.id };
  }

  test('claimGarrison and beaten: a squad over a bridge, picked, storms the gate and takes the fort', () => {
    const { e, t, g, ctx, squad } = setup();
    expect(beaten(ctx(), 'fort')).toBe(false);
    expect(beaten(ctx(), 'nobody')).toBe(false);
    expect(g.cross(squad, -6, 0)).toBe(true);
    expect(e.squads()[0]!.state).toBe('ashore');
    expect(g.marchTo(1, 1)).toBe(0); // none picked
    expect(g.pick(squad)).toBe(true);
    expect(g.storm('nobody')).toBe(0);
    expect(g.storm('fort')).toBe(1);
    expect(g.order(squad)).toEqual({ kind: 'storm', garrison: 'fort' });
    let u = play(e, 60, t);
    expect(g.garrisons()[0]!.open).toBe(true);
    u = play(e, 120, u);
    expect(garrisonBeaten(ctx(), 'fort')).toBe(true);
    // The fort taken, the squad comes back to the bridge and home; it is saved and loads beaten.
    const snap = e.snapshot() as { content: Record<string, unknown> };
    expect((snap.content['@garrisons'] as Record<string, { beaten: boolean }>).fort!.beaten).toBe(true);
    play(e, GROUND.mend + 30, u);
    expect(e.squads()[0]!.state).toBe('ready');
  });

  test('a squad that falls back is home and whole 300 s of play later, free', () => {
    const { e, t, g, squad } = setup(60, 'none', null);
    g.cross(squad, -2, 0);
    g.pick(squad);
    g.storm('fort');
    let u = t;
    for (let i = 0; i < 200 && e.squads()[0]!.state === 'ashore' && g.mending(squad) === null; i++) u = play(e, 2, u);
    expect(g.mending(squad)).toBeGreaterThan(GROUND.mend - 5);
    const gold = e.snapshot() as { gold: number };
    u = play(e, GROUND.mend - 10, u);
    expect(e.squads()[0]!.state).toBe('ashore');
    play(e, 15, u);
    expect(e.squads()[0]!.state).toBe('ready');
    expect((e.snapshot() as { gold: number }).gold).toBeGreaterThanOrEqual(gold.gold);
    expect(g.troops()).toEqual([]);
  });

  test("a ship's gun fells one man a hit in reach with no iron between; a Bomb or the Big One breaks a timber gate at once, never iron", () => {
    const { g } = setup(3);
    expect(g.gunHit('fort', 3 + GUN.reach + 1, 0)).toBe(false);
    expect(g.gunHit('fort', 3 + GUN.reach - 1, 0)).toBe(true);
    expect(g.garrisons()[0]!.standing).toBe(2);
    expect(g.blast('cannon', 0, 0)).toBe(false);
    expect(g.blast('bomb', 10, 0)).toBe(false);
    expect(g.blast('bomb', 1, 0)).toBe(true);
    expect(g.garrisons()[0]!.open).toBe(true);
    const iron = setup(3, 'iron');
    expect(iron.g.gunHit('fort', 4, 0)).toBe(false);
    expect(iron.g.blast('big-one', 0, 0)).toBe(false);
    expect(iron.g.garrisons()[0]).toMatchObject({ standing: 3, open: false });
  });
});
