// A town that is cross with her, and one that is grateful (Neighbours 10), at its pier. Pure. Owner: Neighbours. What it
// remembers is the neighbours' (src/empire/lights/neighbours/memory.ts); here is what it does about it by itself:
//
//   its guns    (Derek, 2026-12-25: "the cannon should always be there, but it should only be hostile to you if you attack
//               them … put on a raised platform so I can know where it is") cannons on stone batteries along its front, there from
//               the start and at peace: things of the town's (`town`), as its ships are. Fired on, the town fires them all at her for as
//               long as she goes on (`firesAt`): armed foes like any other (src/empire/lights/fighting/foes.ts), the duel's.
//   its ships   (World 30) a cog, a brig, more of them the bigger it is (./garrison.ts), at anchor before it. They fight and rest with
//               its cannons, never past its own waters, and lie at anchor again once she is out of sight.
//   it falls    (Derek, 2026-12-25: "if you kill their cannon, their territory should just become yours") every cannon down and
//               every ship sunk: the town is hers from then on, as one that was paid to join is, with some gold by what it had.
//   thanks      she comes by a town that owes her thanks: `comesBy`.
//
// Its bag (`state.content.mood`): `down`, when each guard was lost (seconds of play). It is made good MOOD.back seconds later, with her
// away. The hits on one that still stands are not saved. (Joined, a town's guards stay: they are hers then, and nobody's foe.)

import { key } from '@/core/grid';
import { herOf, HER_STALE, type FoeClaim } from '@/empire/lights/fighting/foes';
import { comesBy, fellTo, firesAt, gamesOn, TOWN_GUNS, wrongTown } from '@/empire/lights/neighbours/memory';
import { joinTown } from '@/empire/lights/neighbours/rules';
import { stageOf } from '@/empire/lights/sea/pay';
import { defineRules } from '@/empire/lights/shared/content';
import { GUARD, garrisonOf, hullOfGuard, type Garrisoned, type Guarded, type GuardKind, type Mooring } from './garrison';

export const MOOD = {
  /** Its gun: how far it fires, how slowly it is laid and loaded (townspeople, not gunners), what it takes. */
  reach: 28, lay: 2.4, wait: 6, reload: 7,
  /** (World 30) A town with several: each reaches less far, so that one end of its front can be fought at a time. */
  many: { reach: 23, wait: 4, reload: 6.5 },
  /** Seconds of play before a guard lost is made good; columns off she must be then, and for its ships to lie at anchor again; past which they are nobody's concern. */
  back: 1200, away: 110, asleep: 120,
  /** Gold for a town taken, for each of its guards and each stage of its water (none for one cannon alone). */
  spoils: 60,
  /** The battery it stands on (world units: how high, how wide at its top), and its mouth over that. */
  high: 1.7, wide: 0.85, mouth: 0.62,
  /** Seconds the crew take to man it. */
  out: 1.2,
} as const;

export interface TownGun {
  id: string;
  town: string;
  x: number;
  z: number;
  /** The ground its battery stands on (world units). */
  y: number;
  /** Seconds of play since when it is manned against her; null: at peace. */
  since: number | null;
  taken: number;
  hits: number;
  reach: number;
}
export interface TownGuard {
  id: string;
  town: string;
  kind: GuardKind;
  x: number;
  z: number;
  heading: number;
  since: number | null;
  taken: number;
  hits: number;
  sunk: boolean;
}

export interface Mood {
  /** Every town's gun that stands, at peace or not: the same objects while they do. */
  guns(): readonly TownGun[];
  /** (World 30) The guard ships of the towns about her, those just sunk too. */
  ships(): readonly TownGuard[];
  /** Guns shot down, till they are made good. */
  downs(): readonly TownGun[];
  /** Gold for taking this town by force. */
  pays(town: string): number;
  /** What is left of a town that is fighting her; null: none is, or it is at peace. */
  left(town: string): { guns: TownGun[]; ships: TownGuard[] } | null;
  /** Towns taken by force since the game was opened, in order. */
  fell(): readonly string[];
}

export const TOWN_GUARDS = 'town-guards';
interface MoodBag { down: Record<string, number> }
interface Held { town: string; x: number; z: number; guns: TownGun[]; ships: TownGuard[]; at: ReadonlyMap<string, Mooring>; home: Garrisoned['home']; drilled: boolean; awake: boolean }

export default defineRules<MoodBag, Mood>({
  name: 'mood',
  read(saved) {
    const down = (saved && typeof saved === 'object' ? (saved as { down?: unknown }).down : null) ?? {};
    return { down: Object.fromEntries(Object.entries(down as object).filter(([k, v]) => k.length < 80 && typeof v === 'number' && Number.isFinite(v))) };
  },
  install({ ctx, bag }) {
    const all = new Map<string, Held>();
    const fell: string[] = [];
    let guns: TownGun[] = [], downs: TownGun[] = [], ships: TownGuard[] = [];
    const isDown = (id: string): boolean => bag.down[id] !== undefined;
    const sort = (): void => {
      const every = [...all.values()];
      guns = every.flatMap((h) => h.guns.filter((g) => !isDown(g.id)));
      downs = every.flatMap((h) => h.guns.filter((g) => isDown(g.id)));
      ships = every.flatMap((h) => (h.awake ? h.ships : []));
    };
    const pays = (h: Held): number => (h.ships.length ? MOOD.spoils * (h.guns.length + h.ships.length) * stageOf(ctx.s, h.x, h.z) : 0);
    const lost = (h: Held, id: string): void => {
      bag.down[id] = ctx.s.played;
      sort();
      ctx.emit('changed', null);
      if (ctx.townOf(h.town).joined || [...h.guns, ...h.ships].some((g) => !isDown(g.id))) return;
      // Its last is lost: the town is hers.
      fellTo(ctx, h.town);
      fell.push(h.town);
      if (pays(h)) ctx.payGold(pays(h), key(Math.round(h.x), 0, Math.round(h.z)), 'discovery');
      joinTown(ctx, h.town);
    };
    const hit = (g: TownGun | TownGuard | undefined, ship: boolean): void => {
      // (A stray ball in a fight the town asked for: ../ports/deeds.rules.ts.)
      if (!g || isDown(g.id) || ctx.townOf(g.town).joined || (g.since === null && gamesOn(ctx, g.town))) return;
      g.taken++;
      wrongTown(ctx, g.town, { x: g.x, z: g.z });
      if (g.taken < g.hits) return;
      if (ship) (g as TownGuard).sunk = true;
      lost(all.get(g.town)!, g.id);
    };
    /** A town's practised crews, its cannons' and its ships', take turns at her. */
    const crew = (town: string): { drilled?: true; turns?: string } => (all.get(town)!.drilled ? { drilled: true, turns: town } : {});
    const mans = (since: number | null): boolean => since !== null && ctx.s.played - since >= MOOD.out;
    let wait = 0;
    ctx.claimFoes(
      TOWN_GUNS,
      () =>
        guns.map(
          (g): FoeClaim => ({
            ...(g.since === null ? { town: g.town } : {}),
            id: g.id, x: g.x, z: g.z, r: 0.8, hits: g.hits, taken: g.taken, afloat: true, heading: null, moves: 'drift', muzzle: g.y + MOOD.high + MOOD.mouth,
            ...(mans(g.since) ? { armed: { reach: g.reach, lay: MOOD.lay, ...(g.reach === MOOD.reach ? { wait: MOOD.wait, reload: MOOD.reload } : { wait: MOOD.many.wait, reload: MOOD.many.reload }), round: true, ...crew(g.town) } } : {}),
          }),
        ),
      (id) => hit(guns.find((q) => q.id === id), false),
    );
    ctx.claimFoes(
      TOWN_GUARDS,
      () =>
        ships.filter((g) => !g.sunk).map((g): FoeClaim => {
          const [long, beam] = hullOfGuard(g.kind), { armed, speed } = GUARD[g.kind];
          return {
            ...(g.since === null ? { town: g.town } : {}),
            id: g.id, x: g.x, z: g.z, r: g.kind === 'cog' ? 1.2 : 1.6, long, beam, heading: g.heading, hits: g.hits, taken: g.taken, afloat: true,
            ...(mans(g.since) ? { armed: { ...armed, ...crew(g.town) }, moves: 'hunt', speed, home: all.get(g.town)!.home } : { moves: 'drift' }),
          };
        }),
      (id) => hit(ships.find((q) => q.id === id), true),
      {
        moved(id, x, z, heading) {
          const g = ships.find((q) => q.id === id);
          if (g && !g.sunk) Object.assign(g, { x, z, heading });
        },
      },
    );
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return false;
        wait = 0.25;
        const at = herOf(ctx), now = ctx.s.played, her = at && now - at.at <= HER_STALE ? at : null;
        if (her) comesBy(ctx, her.x, her.z);
        let changed = false;
        for (const t of ctx.townList) {
          let h = all.get(t.id);
          if (!h) {
            if (!ctx.world || !ctx.isWater) continue;
            const g = garrisonOf(ctx, t as Guarded), reach = g.guns.length > 1 ? MOOD.many.reach : MOOD.reach;
            h = {
              town: t.id, x: t.x, z: t.z, home: g.home, drilled: g.drilled, awake: false, at: new Map(g.ships.map((q) => [`${TOWN_GUARDS}-${q.id}`, q])),
              guns: g.guns.map((q) => ({ id: `${TOWN_GUNS}-${q.id}`, town: t.id, x: q.x, z: q.z, y: q.y, since: null, taken: 0, hits: q.hits, reach })),
              ships: g.ships.map((q) => ({ id: `${TOWN_GUARDS}-${q.id}`, town: t.id, kind: q.kind, x: q.x, z: q.z, heading: q.heading, since: null, taken: 0, hits: q.hits, sunk: false })),
            };
            for (const q of h.ships) q.sunk = isDown(q.id);
            all.set(t.id, h);
            changed = true;
          }
          const far = her ? Math.hypot(her.x - t.x, her.z - t.z) : Infinity, awake = far < MOOD.asleep;
          if (awake !== h.awake) [h.awake, changed] = [awake, true];
          const up = firesAt(ctx, t.id) && !ctx.townOf(t.id).joined;
          for (const g of [...h.guns, ...h.ships]) {
            if (isDown(g.id)) {
              g.since = null;
              if (far < MOOD.away || now - bag.down[g.id]! < MOOD.back) continue;
              delete bag.down[g.id];
              g.taken = 0;
              if ('sunk' in g) g.sunk = false;
              changed = true;
            }
            if (up) g.since ??= now;
            // (Left in peace again: mended.)
            else if (g.since !== null) [g.since, g.taken] = [null, 0];
            const moor = far >= MOOD.away && h.at.get(g.id);
            if (moor) Object.assign(g, { x: moor.x, z: moor.z, heading: moor.heading });
          }
        }
        if (changed) sort();
        return false;
      },
      api: {
        guns: () => guns,
        ships: () => ships,
        downs: () => downs,
        pays: (town) => (all.has(town) ? pays(all.get(town)!) : 0),
        left(town) {
          const h = all.get(town), on = (g: TownGun | TownGuard): boolean => !isDown(g.id) && g.since !== null;
          if (!h) return null;
          const [g, q] = [h.guns.filter(on), h.ships.filter(on)];
          return g.length + q.length ? { guns: g, ships: q } : null;
        },
        fell: () => fell,
      },
    };
  },
});
