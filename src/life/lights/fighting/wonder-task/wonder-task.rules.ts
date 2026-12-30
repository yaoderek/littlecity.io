// What is to be done at a wonder (Wonders 02; Derek, 2026-12-27: "it should be very obvious what to do and where to do it").
// One rule for all of them. Pure. Owner: Wonders.
//
//   won lights it   the last gun, chain or bell done, its light comes on by itself (`lightUp`), a moment after
//                   (`lightsAfter`). One already won when the save was loaded lights as a ship of hers next comes near.
//   the task        for the wonder whose waters she is in: what is wanted now (`Task`), what still stands to be shot
//                   (`marks`, ./wonder-task.show.ts marks each), and what she lacks, if she cannot yet.
//
// A wonder with a fight of its own says its words, its count and its targets itself (../wonder-fights/fights.ts); the
// Iron City has a row of its own (../iron-city) and gives only its targets. Nothing is saved here.

import { atHelmOf, shipsSeen } from '@/empire/lights/fighting/foes';
import { fromEdge, lightOfSlot } from '@/empire/lights/lighthouses/around';
import { defineRules } from '@/empire/lights/shared/content';
import { SLOTS, type WonderSlot } from '@/world/big/chart';
import chainLines from '../../lighthouses/chain.lines';
import { WALLED } from '../../wonders/walled-city/plan';
import lastLines from '../last-battle/last-battle.lines';
import { lastBattleOf } from '../last-battle/last-battle.rules';
import { fightOf, gunsOn, matches, shipsNow, type Mark } from '../wonder-fights/fights';
import { gunsFound, gunsStanding, standingGuns } from '../wonder-guns/wonder-guns.rules';

export const TASK = {
  /** Columns past a wonder's edge that are its waters: as far as its name and its film reach (src/empire/jobs/helm.ts WONDER.reach). */
  waters: 90,
  /** So much farther for the Great Lighthouse, seen from so far (src/life/lights/sea/first-sight TALLER). */
  great: 70,
  /** The same of the Iron City, which says its own. */
  own: 'iron-city',
  /** Seconds from the last gun to its light: "conquered" is read first. */
  after: 2.5,
  /** Columns past its edge from which one won in an old save lights for a ship of hers. */
  old: 50,
} as const;

/** What is wanted: its light, its guns, its own fight's; or what she lacks: six wonders, a gun, a hull that stands a blow. */
export type TaskKind = 'light' | 'guns' | 'fight' | 'asleep' | 'no-guns' | 'too-small';

export interface Task {
  slot: string;
  /** Its light's id. */
  light: string;
  kind: TaskKind;
  /** So many done, of so many (guns, chains, wonders lit). */
  n: number;
  of: number;
  /** A fight's own words. */
  says?: string;
  hint?: string;
  /** What stands to be shot. */
  marks: readonly Mark[];
}

export interface WonderTask {
  /** What is to be done at the wonder whose waters (x, z) is in, or null: none, or it is lit. */
  at(x: number, z: number): Task | null;
}

const NONE: readonly Mark[] = [];

export default defineRules<Record<string, never>, WonderTask>({
  name: 'wonder-task',
  read: () => ({}),
  install({ ctx }) {
    const isLit = (slot: string): boolean => ctx.lighthouseLit(lightOfSlot(slot));
    /** Its light stands in the world. */
    const has = (slot: string): boolean => ctx.lighthouseList().some((l) => l.id === lightOfSlot(slot));
    const conquered = (slot: string): boolean => (ctx.s.content.conquest as { won?: string[] } | undefined)?.won?.includes(slot) ?? false;
    /** Something held it, and is beaten; false: it holds still, or nothing ever did. */
    const beaten = (s: WonderSlot): boolean => {
      const f = fightOf(ctx, s.id);
      if (f) return f.won();
      return s.guarded && gunsStanding(ctx, s.id) === 0 && (gunsFound(ctx, s.id) > 0 || conquered(s.id));
    };
    /** Those seen held in this session: won now, not in an old save. */
    const held = new Set<string>();
    const since = new Map<string, number>();

    const marksOf = (slot: string): readonly Mark[] => {
      const f = fightOf(ctx, slot);
      if (f) return f.marks?.() ?? f.targets?.() ?? NONE;
      return standingGuns(ctx).filter((g) => g.wonder === slot).map((g) => ({ id: g.id, x: g.x, y: g.muzzle + 0.6, z: g.z }));
    };
    const taskOf = (s: WonderSlot): Task | null => {
      const light = lightOfSlot(s.id), t = { slot: s.id, light, n: 0, of: 0, marks: NONE };
      if (s.id === 'great-lighthouse') {
        const { lit, need, awake } = ctx.lightsLit();
        // (Fighting 52) Awake, and its battle not won: what is to be broken now.
        const war = lastBattleOf(ctx);
        if (awake && war && !war.won) return { ...t, kind: 'fight', says: WALLED ? lastLines.line('last-battle.towers') : war.act > 3 ? chainLines.line('chain.light') : lastLines.line(war.act > 2 ? 'last-battle.shield' : war.act > 1 ? 'last-battle.field' : 'last-battle.gate'), ...(WALLED || war.act === 2 ? war.posts() : {}), marks: war.marks(shipsNow(ctx)[0] ?? s) };
        return awake ? { ...t, kind: 'light' } : { ...t, kind: 'asleep', n: lit, of: need };
      }
      const f = fightOf(ctx, s.id);
      // (Its guns are not found yet: nothing is known.)
      if (!f && s.guarded && !gunsFound(ctx, s.id) && !conquered(s.id)) return null;
      // (Won just now, it lights by itself; won in an old save and dark, she is sent to it, and it lights as she comes near.)
      if (f ? f.won() : ctx.placeWon(light)) return beaten(s) && held.has(s.id) ? null : { ...t, kind: 'light' };
      const marks = marksOf(s.id);
      if (f) {
        // (It wakes for the ship at the helm alone.)
        const c = f.count?.() ?? { n: 0, of: 0 }, her = shipsNow(ctx)[0]?.craft, able = !her || f.awake() || matches(ctx, her);
        return { ...t, ...c, marks, kind: able ? 'fight' : gunsOn(ctx, her) > 0 ? 'too-small' : 'no-guns', ...(f.says ? { says: f.says() } : {}), ...(f.hint ? { hint: f.hint() } : {}) };
      }
      const of = gunsFound(ctx, s.id), n = of - gunsStanding(ctx, s.id);
      if (!of) return null;
      const ships = shipsNow(ctx).filter((o) => fromEdge(s, o.x, o.z) <= TASK.waters);
      // (A missile, too, brings a gun down.)
      const able = !ships.length || ships.some((o) => o.craft.kind === 'submersible' || gunsOn(ctx, o.craft) > 0);
      return { ...t, n, of, marks, kind: able ? 'guns' : 'no-guns' };
    };

    return {
      tick(dt) {
        let changed = false;
        for (const s of SLOTS) {
          // (The Iron City lights its own, once it stands before her: ../iron-city.)
          if (s.id === 'great-lighthouse' || s.id === TASK.own || isLit(s.id) || !has(s.id)) continue;
          if (!beaten(s)) {
            if (!conquered(s.id) && (fightOf(ctx, s.id) ? true : gunsStanding(ctx, s.id) > 0)) held.add(s.id);
            since.delete(s.id);
            continue;
          }
          if (held.has(s.id)) {
            const t = (since.get(s.id) ?? 0) + dt;
            since.set(s.id, t);
            if (t < (fightOf(ctx, s.id)?.lightsAfter ?? TASK.after)) continue;
          } else if (!atHelmOf(ctx) || !shipsSeen(ctx).some((o) => fromEdge(s, o.x, o.z) <= TASK.old)) continue;
          if (ctx.lightUp(lightOfSlot(s.id))) changed = true;
        }
        return changed;
      },
      api: {
        at(x, z) {
          let best: WonderSlot | null = null, bd: number = TASK.waters;
          for (const s of SLOTS) {
            const d = fromEdge(s, x, z) - (s.id === 'great-lighthouse' ? TASK.great : 0);
            if (d <= bd && !isLit(s.id) && has(s.id)) [best, bd] = [s, d];
          }
          return best && taskOf(best);
        },
      },
    };
  },
});
