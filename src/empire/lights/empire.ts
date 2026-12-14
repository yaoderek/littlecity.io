// The empire's rules (design 7): createEmpire() returns the `Empire` of src/empire/lights-api.ts that the
// town, the interface and the shell use. Owner: Rules (Platform keeps the assembly).
//
// It only assembles: the rules live by area in shared/, home/, sea/, fighting/ and neighbours/ (README.md),
// and then each piece of content's, found by file name (`*.rules.ts`, shared/content.ts), sorted by name.
//
// Pure: it never reads the clock, the DOM or storage. Time comes in through tick(now, play), the town
// through see(); what it holds is plain data, given out by snapshot() and taken back by createEmpire().

import { type EdgeKey } from '@/core/grid';
import { COLLECTION } from '@/guide/collection';
import { type Empire, type EmpireDebug, type EmpireEvents, type Find, IDEAS, type Producer } from '../lights-api';
import { HOME_BAG } from './home/ideas';
import { fightingApi, installFighting } from './fighting/rules';
import { homeApi, installHome } from './home/rules';
import { installLighthouses, lighthousesApi } from './lighthouses/rules';
import { installNeighbours, neighboursApi } from './neighbours/rules';
import { installSea, seaApi } from './sea/rules';
import { clockApi, installClock } from './shared/clock';
import { foundRules, installContent, keepApis, type ContentRules } from './shared/content';
import type { Ctx } from './shared/context';
import { installLedger, ledgerApi } from './shared/ledger';
import { installLight, lightApi } from './shared/light';
import { installLook } from './shared/look';
import { installProgress, progressApi } from './shared/progress';
import { readState } from './shared/state';
import { START_HAPPINESS } from './tuning';

export { newState, readState, type LightsState } from './shared/state';
export { coinOf } from './shared/ledger';
export { happinessFactor } from './home/rules';

type Listener = (p: unknown) => void;

/** `content`: the content's rules to install (by default every `*.rules.ts` the boot loaded). */
export function createEmpire(seed: number, saved: unknown | null, now: number, content: readonly ContentRules[] = foundRules()): Empire {
  const s = readState(saved, seed, now);
  const listeners = new Map<keyof EmpireEvents, Set<Listener>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => {
    const set = listeners.get(e);
    if (set) for (const fn of [...set]) fn(p);
  };

  // What the last see() found, and the rules every area installs (shared/context.ts).
  const ctx = {
    s,
    emit,
    world: null,
    spent: null,
    found: [],
    homes: 0,
    homesAll: 0,
    homeList: [],
    isWater: null,
    bridgeSquares: new Set<number>(),
    barracksList: [],
    owner: null,
    ownerWorld: null,
    ownerMask: null,
    ownerKey: '',
    yardList: [],
    homeTownsAt: [],
    houseTown: new Map<number, number>(),
    producerTown: new Map<string, number>(),
    countsIn: [],
    townHappy: [],
    townPeople: [],
    waiting: new Map<string, number>(),
    bigNow: [],
    bigOn: {},
    plazaSize: new Map<number, number>(),
    chapelAt: null,
    trees: [],
    walks: { nav: null, at: new Map(), door: new Map() },
    lastMask: null,
    findsById: new Map<string, Find>(),
    townList: [],
    pencilled: null,
    firstHome: null,
    flags: 0,
    natural: new Set<EdgeKey>(s.naturalEdges),
    list: [],
    byKey: new Map<string, Producer>(),
    allLinks: [],
    linksOf: null,
    links: [],
    rate: 0,
    happiness: START_HAPPINESS,
    wants: { food: null, green: null, fun: null, pride: null, safety: null },
    counts: { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0 },
    lastPlay: null,
    lastNow: null,
    awaySeconds: saved && s.now < now ? (now - s.now) / 1000 : 0,
    halls: 0,
    warehouses: 0,
    seen: false,
  } as unknown as Ctx;
  installLedger(ctx);
  installProgress(ctx);
  installLight(ctx);
  installLook(ctx);
  installClock(ctx);
  installHome(ctx);
  installSea(ctx);
  installFighting(ctx);
  installNeighbours(ctx);
  installLighthouses(ctx);
  const contentApis = installContent(ctx, content);

  // What is not any one area's: listening, the look, and the save.
  const own: Partial<Empire> = {
    on(e, fn) {
      let set = listeners.get(e);
      if (!set) listeners.set(e, (set = new Set()));
      set.add(fn as Listener);
      return () => void set.delete(fn as Listener);
    },
    see: ctx.see,
    snapshot: () => structuredClone(s),
    debug: debugHooks(ctx),
  };
  const empire = assemble([ledgerApi(ctx), progressApi(ctx), lightApi(ctx), clockApi(ctx), homeApi(ctx), seaApi(ctx), fightingApi(ctx), neighboursApi(ctx), lighthousesApi(ctx), own]);
  keepApis(empire, contentApis);
  return empire;
}

/**
 * (Platform 10) The playtest panel's hooks (`Empire.debug`): called only by the shell's debug mode (src/app/debug.ts).
 * They write the state as a prepared scene does (src/app/lights-ready.ts, WRITTEN): gold, the Blocks brought in,
 * the almanac's found list, Home's bag of ideas (HOME_BAG: `once`, `flagOffered`), and one Flag owned.
 */
function debugHooks(ctx: Ctx): EmpireDebug {
  const s = ctx.s;
  return {
    topUp(gold, blocks) {
      let up = false;
      if (Number.isFinite(gold) && s.gold < gold) {
        s.gold = gold;
        up = true;
      }
      const left = ctx.blocksLeft();
      if (Number.isFinite(blocks) && left < blocks) {
        s.blocksIn += Math.ceil(blocks - left);
        up = true;
      }
      if (up) ctx.emit('changed', null);
      return up;
    },
    openAll() {
      for (const e of COLLECTION) if (!s.discovered.includes(e.id)) s.discovered.push(e.id);
      const bag = s.content[HOME_BAG];
      const b = (bag && typeof bag === 'object' ? bag : {}) as { once?: unknown; flagOffered?: boolean };
      const once = Array.isArray(b.once) ? (b.once as unknown[]) : [];
      for (const idea of IDEAS) if (!once.includes(idea)) once.push(idea);
      s.content[HOME_BAG] = Object.assign(b, { once, flagOffered: true });
      if (ctx.held('flag') < 1) ctx.givePiece('flag', 1 - ctx.held('flag'));
      ctx.emit('changed', null);
    },
  };
}

/** The empire: every area's part, getters kept as getters (never read while assembling). */
function assemble(parts: Partial<Empire>[]): Empire {
  const empire = {} as Empire;
  for (const part of parts) Object.defineProperties(empire, Object.getOwnPropertyDescriptors(part));
  return empire;
}
