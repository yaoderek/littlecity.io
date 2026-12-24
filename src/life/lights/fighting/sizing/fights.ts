// The fights sized (Fighting 29): each as the game lays it, for ./captain.sea.ts's captains. Tests only.
import { foesOf, type FoeArms } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import ironFleet, { isIronShip } from '../foes/iron-fleet/iron-fleet.rules';
import longship from '../foes/longship/longship.rules';
import navy, { isNavy } from '../foes/grey-navy/grey-navy.rules';
import redPair, { isRedPair } from '../foes/red-pair/red-pair.rules';
import sloop from '../foes/sloop/sloop.rules';
import { ARMOUR, armourOf, WGUN } from '../wonder-guns/wonder-guns.rules';
import { TOWERS } from '@/world/big/towers';
import { MUSTER, moreFor } from '../foes/muster';
import { SEA, type FightDef, type Hers } from './captain.sea';

/** Ahead of her (she looks toward smaller z): columns off, columns to her starboard. */
const at = (ahead: number, right = 0): { x: number; z: number } => ({ x: SEA.x + right, z: SEA.z - ahead });
const water = { x: SEA.x, z: SEA.z - 20, r: 150 };
const away = { x: SEA.x, z: SEA.z - 160 };

/** A tower's guns with no tower: foes that never move, armed and armoured as a lookout's (their hull TOWER_WATCH.gunR). */
function towerGuns(guns: number, armour: number, arms: FoeArms): ContentRules {
  const list = Array.from({ length: guns }, (_, i) => ({ id: `tower-${i}`, ...at(24, i * 4 - (guns - 1) * 2), taken: 0 }));
  return defineRules({
    name: 'test-tower',
    read: () => ({}),
    install({ ctx }) {
      for (const g of list) g.taken = 0;
      ctx.claimFoes(
        'test-tower',
        () => list.filter((g) => g.taken <= armour).map((g) => ({ id: g.id, x: g.x, z: g.z, r: 1.4, hits: armour + 1, taken: g.taken, afloat: true, heading: 90, armed: arms, moves: 'drift' as const })),
        (id) => void list.find((g) => g.id === id)!.taken++,
      );
      return {};
    },
  }) as ContentRules;
}
const wgun: FoeArms = { reach: WGUN.reach, lay: WGUN.lay, wait: WGUN.wait, reload: WGUN.reload };
const tower = (name: string, guns: number, armour: number, arms: FoeArms = wgun): FightDef => ({
  name,
  rules: [towerGuns(guns, armour, arms)],
  lay: () => {},
  left: (_e, ctx) => foesOf(ctx).filter((f) => f.id.startsWith('tower-') && f.afloat).map((f) => f.id),
});

/** The ships more her fleet's strength brings out (../foes/muster.ts), astern of the rest. */
const more = <K extends string>(steps: readonly number[], strength: number, kind: K) => Array.from({ length: moreFor(steps, strength) }, (_, i) => ({ kind, ...at(46, i * 9 - 9), heading: 180 }));

const FAR = { armour: armourOf(TOWERS.find((t) => t.id === 'the-needle')!), arms: WGUN.far };

export const FIGHTS = {
  longship: {
    name: 'a longship',
    rules: [longship],
    lay: (e) => contentOf(e, longship)!.lay('t', [{ ...at(24), heading: 180 }], water),
    left: (_e, ctx) => foesOf(ctx).filter((f) => f.owner === 'longship' && f.afloat).map((f) => f.id),
  },
  sloop: {
    name: 'a wreckers’ sloop',
    rules: [sloop],
    lay: (e) => contentOf(e, sloop)!.lay('t', at(24).x, at(24).z, 180, water),
    left: (_e, ctx) => foesOf(ctx).filter((f) => f.owner === 'sloop' && f.afloat && f.taken < f.hits).map((f) => f.id),
  },
  pair: {
    name: 'a Red Sails pair',
    rules: [redPair],
    lay: (e) => contentOf(e, redPair)!.lay('t', { route: [at(28), at(28, 40)], cove: away, water, brigs: [{ ...at(28, -3), heading: 180 }, { ...at(31, 5), heading: 180 }] }),
    left: (e, ctx) => foesOf(ctx).filter((f) => isRedPair(f.id) && f.afloat && ['hunt', 'run'].includes(contentOf(e, redPair)!.brig(f.id.slice('red-pair-'.length))!.mode)).map((f) => f.id),
  },
  court: {
    name: 'a Grey Court patrol',
    rules: [navy],
    lay: (e, strength) =>
      contentOf(e, navy)!.lay('t', {
        route: [at(30), at(30, 40)],
        harbour: away,
        water,
        ships: [{ kind: 'line', ...at(32), heading: 180 }, { kind: 'frigate', ...at(28, -8), heading: 180 }, { kind: 'frigate', ...at(28, 8), heading: 180 }, { kind: 'frigate', ...at(40, 3), heading: 180 }, ...more(MUSTER.court, strength, 'frigate' as const)],
      }),
    left: (e, ctx) => foesOf(ctx).filter((f) => isNavy(f.id) && f.afloat && contentOf(e, navy)!.ship(f.id.slice('grey-navy-'.length))!.mode === 'line').map((f) => f.id),
  },
  iron: {
    name: 'an Iron Fleet squadron',
    rules: [ironFleet],
    lay: (e, strength) =>
      contentOf(e, ironFleet)!.lay('t', {
        route: [at(34), at(34, 40)],
        berth: away,
        water,
        ships: [{ kind: 'ironclad', ...at(33), heading: 180 }, { kind: 'turret', ...at(34, -9), heading: 180 }, { kind: 'ironclad', ...at(34, 9), heading: 180 }, { kind: 'turret', ...at(44, 3), heading: 180 }, ...more(MUSTER.iron, strength, 'turret' as const)],
      }),
    left: (e, ctx) => foesOf(ctx).filter((f) => isIronShip(f.id) && f.afloat && contentOf(e, ironFleet)!.ship(f.id.slice('iron-fleet-'.length))!.mode === 'line').map((f) => f.id),
  },
  near: tower('a near tower (one gun)', 1, ARMOUR.near),
  far: tower('a far tower (two guns)', 2, FAR.armour, FAR.arms),
} satisfies Record<string, FightDef>;
export type FightId = keyof typeof FIGHTS;

const L = (n: number) => ({ hull: n, guns: n, sails: n });
/** Her fleets, the poorest first: each tier's fit fleet is the next one's weak one. */
export const HERS = {
  boat: { name: 'her first boat', ships: ['first'] },
  cogs: { name: 'two cogs', ships: ['cog', 'cog'], up: L(1) },
  frigate: { name: 'a frigate and two cogs', ships: ['frigate', 'cog', 'cog'], up: L(1) },
  three: { name: 'a galleon and two frigates', ships: ['galleon', 'frigate', 'frigate'], up: L(2) },
  led: { name: 'a frigate leading a galleon and a frigate', ships: ['frigate', 'galleon', 'frigate'], up: L(2) },
  five: { name: 'a galleon and four frigates, fitted', ships: ['galleon', 'frigate', 'frigate', 'frigate', 'frigate'], up: L(3), gear: ['heavy', 'plating', 'copper'] },
} satisfies Record<string, Hers>;
export type HersId = keyof typeof HERS;

/** Each fight against a weak, a fit and a strong fleet. */
export const AGAINST: Record<FightId, readonly [HersId, HersId, HersId]> = {
  longship: ['boat', 'cogs', 'frigate'],
  near: ['boat', 'cogs', 'frigate'],
  sloop: ['boat', 'cogs', 'frigate'],
  pair: ['boat', 'frigate', 'three'],
  far: ['cogs', 'three', 'five'],
  court: ['frigate', process.env.LED ? 'led' : 'three', 'five'],
  iron: ['three', 'five', 'five'],
};
