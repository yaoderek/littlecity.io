// The lookout towers' watch and their taking (World 11; Derek, 2026-12-16: "small lookout towers in the mountains
// that you have to go defeat. You should always be on edge"). Pure.
//
// The towers are places of the chart (@/world/big/towers: kind `lookout`), their guns of blocks fought as a guarded
// wonder's (../wonder-guns: they turn to her, fire on her within WGUN.reach, and a ball of hers on the tower is a
// blast on it). What is added here:
//
// - THE WATCH. A tower standing (a gun of it standing) SEES her when one of her ships comes within its sight
//   (TOWER_WATCH.sight): the first time, it is `seen` for good (its brazier flares, drawn by ./towers.show.ts; it
//   is on her map from then on), and it CALLS: every call is told to whoever answers (`answerTowerCalls`; no one
//   does yet: the Grey Court's navy is a later order's) and kept a minute in `calls`. A tower calls again once she
//   has been out of its sight TOWER.recall seconds and comes back.
// - THE TAKING. A tower whose guns were found and none stands is TAKEN, hers for good: "Tower taken" (said by the
//   show), its brazier out, its place done (so a kept Empire's outer sea laid anew lays it without its guns:
//   @/world/big/relay.ts), its water lit a little (a sea light `place:<id>` of TOWER.lit columns: a foothold in the
//   mist), its land lit and hers to build on (Home 43), and its stores float out at its foot (PAY.towers, a pickup: ../wreckage), beside its
//   guns' own wreckage. Every TOWER.chest.every towers taken, the watch's pay chest floats out with them (TOWER.chest).
//
// Its bag (`state.content.towers`): the towers seen and taken, in order, and the chests paid. Nothing else is
// saved: a missing or broken bag reads as nothing seen or taken; ids no longer on the chart are kept, quiet.

import { PAY, towerPay } from '@/empire/lights/sea/pay';
import { shipsSeen } from '@/empire/lights/fighting/foes';
import { placesOf } from '@/empire/lights/places/places.rules';
import { takenLight } from '@/empire/lights/places/taken';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { addLights } from '@/empire/lights/shared/light';
import type { WorldPlace } from '@/world/big/places';
import { LOOKOUT, TOWER_WATCH, towerSite, type People } from '@/world/big/towers';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { gunsFound, gunsStanding } from '../wonder-guns/wonder-guns.rules';

export const TOWER = {
  /** Seconds between two looks round. */
  every: 0.25,
  /** The water lit round a tower taken (columns): its foothold in the mist. */
  lit: 18,
  /** Every `every` towers taken, the watch's pay chest floats out too. */
  chest: { every: 3 },
  /** Seconds out of a tower's sight after which it calls again when she comes back. */
  recall: 90,
  /** Seconds a fresh happening (seen, taken, a chest) is kept for the show to say. */
  fresh: 20,
} as const;

/** A tower's call: which, where, at whom (her ship's middle), when (seconds of play). */
export interface TowerCall {
  tower: string;
  x: number;
  z: number;
  people: People;
  her: { x: number; z: number };
  at: number;
}

/** Something that happened at a tower in play, for the show to say once. */
export interface TowerNews {
  id: string;
  what: 'seen' | 'taken' | 'chest';
  at: number;
  /** A chest: how many towers taken now. */
  n?: number;
}

export interface TowersBag {
  /** Towers that have seen her, in the order seen. */
  seen: string[];
  /** Towers taken, in the order taken. */
  taken: string[];
  /** Pay chests floated out. */
  chests: number;
}

export interface Towers {
  /** Every lookout tower of the chart. */
  all(): readonly WorldPlace[];
  /** It has seen her (once, for good). */
  seen(id: string): boolean;
  /** It is hers. */
  taken(id: string): boolean;
  /** Its brazier is up: it stands and sees her now. */
  watching(id: string): boolean;
  /** How many taken, and how many more to the next chest. */
  count(): { taken: number; toChest: number };
  /** The tower the Missions point at: the nearest to (x, z) of those seen and not taken (null: none). */
  next(x: number, z: number): WorldPlace | null;
  /** What happened in play, the last TOWER.fresh seconds'. */
  readonly news: readonly TowerNews[];
  /** Calls made, the last minute's. */
  readonly calls: readonly TowerCall[];
}

type Answer = (call: TowerCall) => void;
const answers = new WeakMap<Ctx, Set<Answer>>();

/**
 * A clean hook for whoever comes when a tower calls (the Grey Court's navy, a later order). Returns the unregister.
 * Each call is handed over once, when it is made.
 */
export function answerTowerCalls(ctx: Ctx, answer: Answer): () => void {
  let set = answers.get(ctx);
  if (!set) answers.set(ctx, (set = new Set()));
  set.add(answer);
  return () => void set.delete(answer);
}

const strings = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length < 64))] : []);

export default defineRules<TowersBag, Towers>({
  name: 'towers',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const chests = typeof o.chests === 'number' && Number.isFinite(o.chests) ? Math.max(0, Math.floor(o.chests)) : 0;
    return { seen: strings(o.seen), taken: strings(o.taken), chests };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let list: WorldPlace[] | null = null;
    const all = (): WorldPlace[] => (list ??= placesOf(ctx)?.all().filter((p) => p.kind === LOOKOUT) ?? []);
    let wait = 0;
    let news: TowerNews[] = [];
    let calls: TowerCall[] = [];
    /** Towers whose brazier is up now. */
    let watching = new Set<string>();
    /** When each tower last had her in sight (seconds of play), and whether it has called on this sighting. */
    const lastSaw = new Map<string, number>();
    addLights(ctx, () => (bag.taken.length ? all().filter((p) => bag.taken.includes(p.id)).map((p) => takenLight({ id: p.id, x: p.x, z: p.z })) : []));
    const isSeen = (id: string): boolean => bag.seen.includes(id);
    const isTaken = (id: string): boolean => bag.taken.includes(id);

    const take = (p: WorldPlace): void => {
      bag.taken.push(p.id);
      placesOf(ctx)?.finish(p.id);
      // (A light of that id already wider, a chart's or a scene's, is kept as it is.)
      const was = s.sea.seaLights.find((l) => l.id === `place:${p.id}`);
      s.sea.seaLights = s.sea.seaLights.filter((l) => l.id !== `place:${p.id}`);
      s.sea.seaLights.push({ id: `place:${p.id}`, x: p.x + 0.5, z: p.z + 0.5, reach: Math.max(TOWER.lit, was?.reach ?? 0) });
      // (Home 43) Its land is hers as an outpost's is: lit, and built on.
      ctx.emit('relit', { id: `place:${p.id}`, light: takenLight({ id: p.id, x: p.x, z: p.z }) });
      leaveWreck(ctx, p.x + 0.5, p.z + 0.5, towerPay(towerSite(p.id)));
      news.push({ id: p.id, what: 'taken', at: s.played });
      const due = Math.floor(bag.taken.length / TOWER.chest.every);
      if (due > bag.chests) {
        bag.chests = due;
        leaveWreck(ctx, p.x + 0.5, p.z + 0.5, { gold: Math.round(towerPay(towerSite(p.id)).gold * PAY.towerChest.times), blocks: PAY.towerChest.blocks });
        news.push({ id: p.id, what: 'chest', at: s.played, n: bag.taken.length });
      }
    };

    const call = (p: WorldPlace, her: { x: number; z: number }): void => {
      const c: TowerCall = { tower: p.id, x: p.x + 0.5, z: p.z + 0.5, people: towerSite(p.id)?.people ?? 'red-sails', her, at: s.played };
      calls.push(c);
      for (const a of answers.get(ctx) ?? []) {
        try {
          a(c);
        } catch (error) {
          console.error('lights: a tower call could not be answered', error);
        }
      }
    };

    return {
      tick(dt) {
        if ((wait -= dt) > 0) return false;
        wait = TOWER.every;
        const towers = all();
        if (!towers.length) return false;
        const ships = shipsSeen(ctx);
        let changed = false;
        const now = new Set<string>();
        for (const p of towers) {
          if (isTaken(p.id)) continue;
          const found = gunsFound(ctx, p.id);
          const standing = found ? gunsStanding(ctx, p.id) : 0;
          if (found > 0 && standing === 0) {
            take(p);
            changed = true;
            continue;
          }
          if (!standing) continue;
          let her: { x: number; z: number } | null = null, d = Infinity;
          for (const o of ships) {
            const dd = Math.hypot(o.x - (p.x + 0.5), o.z - (p.z + 0.5));
            if (dd < d) {
              d = dd;
              her = o;
            }
          }
          if (!her || d > TOWER_WATCH.sight) continue;
          now.add(p.id);
          if (!isSeen(p.id)) {
            bag.seen.push(p.id);
            news.push({ id: p.id, what: 'seen', at: s.played });
            changed = true;
          }
          const last = lastSaw.get(p.id);
          if (last === undefined || s.played - last > TOWER.recall) call(p, { x: her.x, z: her.z });
          lastSaw.set(p.id, s.played);
        }
        watching = now;
        if (news.length && news[0]!.at < s.played - TOWER.fresh) news = news.filter((n) => n.at >= s.played - TOWER.fresh);
        if (calls.length && calls[0]!.at < s.played - 60) calls = calls.filter((c) => c.at >= s.played - 60);
        if (changed) ctx.emit('changed', null);
        return changed;
      },
      api: {
        all,
        seen: isSeen,
        taken: isTaken,
        watching: (id) => watching.has(id),
        count: () => ({ taken: bag.taken.length, toChest: TOWER.chest.every - (bag.taken.length % TOWER.chest.every) }),
        next(x, z) {
          let best: WorldPlace | null = null, bd = Infinity;
          for (const p of all()) {
            if (!isSeen(p.id) || isTaken(p.id)) continue;
            const d = Math.hypot(p.x - x, p.z - z);
            if (d < bd) {
              bd = d;
              best = p;
            }
          }
          return best;
        },
        get news() {
          return news;
        },
        get calls() {
          return calls;
        },
      },
    };
  },
});
