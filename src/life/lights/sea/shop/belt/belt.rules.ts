// Her belt (Sea 43): the things from the Shop that are used at the helm, and what the new ones do. Pure. Owner: Sea.
//
// Every used item fitted to the ship at the helm (`USED` in src/empire/lights/sea/gear.ts) has a number key, by its slot's order.
//   kite      BELT.kite seconds at BELT.kitePace times her pace
//   anchor    BELT.anchor seconds: she loses way and swings round BELT.swing times as hard as her helm is put over
//   bell      lying still over a ship that sank: BELT.dives seconds, then its gold comes up. Once a wreck
//   mines     one dropped astern. Any enemy hull that touches it takes BELT.mineHits; BELT.mines lie at once, the oldest sinks
//   grapnel   the nearest enemy within BELT.grapnel and beaten down to BELT.weak of its hits: hauled alongside in BELT.haul
//             seconds, boarded for its gold (PAY.boarded: @/empire/lights/sea/pay), and sunk
//   smoke     BELT.smoke seconds unseen by every enemy. A shot of hers gives her away
//   decoy     a raft with a false sail left astern: while it floats every enemy within BELT.lure of it sees it and none of her ships
//   rocket    every ship of hers within BELT.call, moored or lying, sails to her (the fleet's own `loose`: ./belt.tag.ts)
// And two that work by themselves:
//   ram       run bow on into an enemy at BELT.ramPace or better: BELT.ramHits
//   maiden    the hit that would sink her leaves her half whole, once in GEAR_FX.maiden seconds (../../../fighting/duel `spareShips`)
//
// Its bag (`state.content.belt`): the sunken ships a bell has not been to (`below`), and when each ship's figurehead last saved her.
// What is under way (a kite up, mines, a raft) is a moment's, and not saved. Drawn by ./belt.show.ts.

import { PAY } from '@/empire/lights/sea/pay';
import { atHelmOf, blowFoe, claimShips, craftKey, enemy, foeById, foesOf, goneOf, hideShips, shipsSeen, slowFoe, strikeFoe, type Foe, type FoeCraft } from '@/empire/lights/fighting/foes';
import { craftUpKey } from '@/empire/lights/sea/upgrades';
import { fitted, GEAR_FX, gearOn, USED, type GearId } from '@/empire/lights/sea/gear';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, hullGap, headingOf, turnFrom, type HullBox } from '@/empire/voyage/sailing';
import { key as cellKey } from '@/core/grid';
import { mouthOf } from '../../../fighting/angler/mouth';
import { boxOfFoe, boxOfShip, hullLeft, mendShip, spareShips } from '../../../fighting/duel/duel.rules';

export const BELT = {
  kite: 6, kitePace: 1.7,
  anchor: 1.4, swing: 3.4, drag: 0.4,
  dives: 3.5, bell: 4.5, still: 0.9, below: 8, lies: 600, bellGold: 30, bellHit: 1.5,
  mines: 4, mineHits: 7, armed: 0.8, floats: 90, touch: 0.3,
  grapnel: 9, weak: 0.4, haul: 1.8, giant: 80,
  smoke: 8,
  decoy: 18, decoyHits: 10, lure: 26,
  call: 140,
  ramHits: 6, ramPace: 1.7, ramEach: 3, ramArc: 40,
} as const;
/** The raft's id among her ships, as the foes are told it (none of hers is ever numbered so high). */
const RAFT = 9_000_001;
const RAFT_CRAFT: FoeCraft = { kind: 'cog', ship: RAFT };

export interface BeltItem {
  id: GearId;
  /** Its number key. */
  n: number;
  /** How far ready again, 0 to 1. */
  ready: number;
  /** At work now. */
  on: boolean;
  /** There is something to use it on. */
  can: boolean;
}
export type BeltTold = { at: number; x: number; z: number } & (
  | { what: 'kite' | 'anchor' | 'smoke' | 'rocket' | 'dive' }
  | { what: 'mine' | 'raft-gone' }
  | { what: 'blast' | 'ram'; foe: string }
  | { what: 'plunder' | 'bell'; gold: number }
  | { what: 'saved'; key: string }
);
export interface Mine {
  n: number;
  x: number;
  z: number;
  at: number;
}
export interface Below {
  x: number;
  z: number;
  at: number;
  gold: number;
}

export interface Belt {
  items(): BeltItem[];
  /** Uses it. 'wait': not ready again; 'no': nothing to use it on; 'none': she has it not. */
  use(id: GearId): 'ok' | 'wait' | 'no' | 'none';
  /** What a kite or an anchor does to her pace and her turn now. */
  readonly pace: number;
  readonly turn: number;
  /** She has a ram, and it is ready to strike again. */
  readonly ramming: boolean;
  readonly kite: boolean;
  readonly dragging: boolean;
  readonly smoking: boolean;
  readonly mines: readonly Mine[];
  readonly raft: Readonly<{ x: number; z: number; heading: number; at: number; hits: number }> | null;
  readonly grapple: Readonly<{ foe: string; x: number; z: number; share: number }> | null;
  /** The bell going down: where, and how far through (0 to 1). */
  readonly diving: Readonly<{ x: number; z: number; share: number }> | null;
  /** Sunken ships a bell has not been to. */
  readonly below: readonly Below[];
  readonly told: readonly BeltTold[];
  /** (A prepared scene) A sunken ship there. */
  sunk(x: number, z: number, gold: number): void;
}

interface Bag {
  below: Below[];
  saved: Record<string, number>;
}
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export default defineRules<Bag, Belt>({
  name: 'belt',
  read(raw) {
    const o = rec(raw);
    const below = (Array.isArray(o.below) ? o.below : []).map(rec).filter((b) => fin(b.x) && fin(b.z) && fin(b.at) && fin(b.gold)).map((b) => ({ x: b.x as number, z: b.z as number, at: b.at as number, gold: b.gold as number })).slice(-BELT.below);
    const saved: Record<string, number> = {};
    for (const [k, v] of Object.entries(rec(o.saved))) if (fin(v) && /^(first|\d+)$/.test(k)) saved[k] = v;
    return { below, saved };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    /** When each item of each ship is ready again, and since when it has been loading. */
    const ready = new Map<string, number>();
    const at = { kite: -Infinity, anchor: -Infinity, smoke: -Infinity };
    let acting = '';
    let mines: Mine[] = [], nth = 0;
    let raft: { x: number; z: number; heading: number; at: number; hits: number } | null = null;
    let lured: ReadonlySet<string> = new Set();
    let grapple: { foe: string; x: number; z: number; from: number } | null = null;
    let diving: { b: Below; from: number } | null = null;
    let told: BeltTold[] = [];
    let was: { x: number; z: number; t: number } | null = null, pace = 0, quick = 0;
    let rammed = -Infinity, shots = -1;
    const falling = new Set<string>();

    const her = () => {
      const h = atHelmOf(ctx);
      return h?.craft && !goneOf(ctx, h.craft) ? { x: h.x, z: h.z, heading: h.heading, craft: h.craft, key: craftUpKey(h.craft)! } : null;
    };
    const now = (what: keyof typeof at, lasts: number): boolean => s.played - at[what] < lasts && acting !== '';
    const smoking = (): boolean => now('smoke', BELT.smoke);
    const tell = (t: BeltTold): void => void told.push(t);
    const near = (list: readonly Below[], x: number, z: number): Below | null => {
      let best: Below | null = null, d: number = BELT.bell;
      for (const b of list) if (Math.hypot(b.x - x, b.z - z) <= d) [best, d] = [b, Math.hypot(b.x - x, b.z - z)];
      return best;
    };
    /** The enemy a grapnel would take: beaten down, near, a ship and no giant. */
    const weak = (h: NonNullable<ReturnType<typeof her>>): Foe | null => {
      const me = boxOfShip(h);
      let best: Foe | null = null, d: number = BELT.grapnel;
      for (const f of foesOf(ctx)) {
        if (!enemy(f) || !f.afloat || f.passes || f.heading === null || f.hits > BELT.giant || f.hits - f.taken > f.hits * BELT.weak || Math.hypot(f.x - h.x, f.z - h.z) > 20) continue;
        const gap = hullGap(boxOfFoe(f), me);
        if (gap <= d) [best, d] = [f, gap];
      }
      return best;
    };
    const can = (id: GearId, h: NonNullable<ReturnType<typeof her>>): boolean => (id === 'grapnel' ? !grapple && weak(h) !== null : id === 'bell' ? !diving && pace <= BELT.still && near(bag.below, h.x, h.z) !== null : true);
    const working = (id: GearId): boolean => (id === 'kitesail' ? now('kite', BELT.kite) : id === 'anchor' ? now('anchor', BELT.anchor) : id === 'smoke' ? smoking() : id === 'decoy' ? raft !== null : id === 'grapnel' ? grapple !== null : id === 'bell' ? diving !== null : false);

    claimShips(ctx, 'belt-raft', () => (raft ? [{ craft: RAFT_CRAFT, x: raft.x, z: raft.z, heading: raft.heading }] : []));
    hideShips(ctx, 'belt', (k) => (acting === k && smoking()) || lured.has(k));
    spareShips(ctx, (c) => {
      const k = craftUpKey(c);
      if (k === null || !fitted(s.content.shop, k, 'maiden') || s.played - (bag.saved[k] ?? -Infinity) < GEAR_FX.maiden) return false;
      bag.saved[k] = s.played;
      const o = shipsSeen(ctx, true).find((q) => q.key === craftKey(c));
      tell({ what: 'saved', key: craftKey(c), at: s.played, x: o?.x ?? 0, z: o?.z ?? 0 });
      return true;
    });

    return {
      tick(dt) {
        let changed = false;
        const h = her(), k = h ? craftKey(h.craft) : '';
        // (Another ship's helm: what was up on the last one is let go.)
        if (k !== acting) {
          if (acting) [at.kite, at.anchor, at.smoke, grapple, diving] = [-Infinity, -Infinity, -Infinity, null, null];
          [acting, was, pace, quick, shots] = [k, null, 0, 0, -1];
        }
        if (h) {
          if (was && s.played > was.t) pace += (Math.hypot(h.x - was.x, h.z - was.z) / (s.played - was.t) - pace) * Math.min(1, dt * 8);
          was = { x: h.x, z: h.z, t: s.played };
          // (Her best pace of the last moment: she sees a hull ahead and loses way before she meets it.)
          quick = Math.max(pace, quick - dt * 2.2);
        }
        // A shot of hers gives her away.
        const fired = (s.content.gun as { shots?: number } | undefined)?.shots ?? 0;
        if (shots >= 0 && fired !== shots && smoking()) at.smoke = -Infinity;
        shots = fired;

        const foes = foesOf(ctx);
        // What sinks lies below for a bell.
        for (const f of foes) {
          if (!enemy(f) || f.passes || f.heading === null) continue;
          if (f.taken < f.hits) falling.delete(f.id);
          else if (!falling.has(f.id)) {
            falling.add(f.id);
            bag.below = [...bag.below, { x: f.x, z: f.z, at: s.played, gold: Math.round(BELT.bellGold + Math.min(60, f.hits) * BELT.bellHit) }].slice(-BELT.below);
            changed = true;
          }
        }
        if (bag.below.length && bag.below[0]!.at < s.played - BELT.lies) bag.below = bag.below.filter((b) => b.at >= s.played - BELT.lies);

        // The mines.
        if (mines.length) {
          mines = mines.filter((m) => {
            if (s.played - m.at > BELT.floats) return false;
            if (s.played - m.at < BELT.armed) return true;
            // (Into the Angler's open mouth with the sea, and off in there.)
            const maw = mouthOf(ctx), far = maw ? Math.hypot(maw.x - m.x, maw.z - m.z) : Infinity;
            if (maw && far < maw.reach) {
              if (far <= maw.r) {
                blowFoe(ctx, maw.foe, BELT.mineHits);
                tell({ what: 'blast', foe: maw.foe, x: m.x, z: m.z, at: s.played });
                changed = true;
                return false;
              }
              m.x += ((maw.x - m.x) / far) * maw.pull * dt;
              m.z += ((maw.z - m.z) / far) * maw.pull * dt;
              return true;
            }
            const box: HullBox = { x: m.x, z: m.z, heading: 0, long: 0.5, beam: 0.5 };
            const f = foes.find((q) => enemy(q) && q.afloat && !q.passes && q.taken < q.hits && Math.hypot(q.x - m.x, q.z - m.z) < 14 && hullGap(boxOfFoe(q), box) <= BELT.touch);
            if (!f) return true;
            for (let i = 0; i < BELT.mineHits; i++) if (!strikeFoe(ctx, f.id)) break;
            tell({ what: 'blast', foe: f.id, x: m.x, z: m.z, at: s.played });
            changed = true;
            return false;
          });
        }
        // The raft: every ball that finds it is counted here, and it is never one of her ships sunk.
        if (raft) {
          const hit = hullLeft(ctx, RAFT_CRAFT)?.hits ?? 0;
          if (hit > 0) {
            raft.hits += hit;
            mendShip(ctx, RAFT_CRAFT, hit);
          }
          if (raft.hits >= BELT.decoyHits || s.played - raft.at > BELT.decoy) {
            tell({ what: 'raft-gone', x: raft.x, z: raft.z, at: s.played });
            raft = null;
          }
        }
        if (raft) {
          const r = raft;
          lured = new Set(shipsSeen(ctx, true).filter((o) => o.craft.ship !== RAFT && Math.hypot(o.x - r.x, o.z - r.z) <= BELT.lure).map((o) => o.key));
        } else if (lured.size) lured = new Set();

        if (h) {
          // The ram.
          if (fitted(s.content.shop, h.key, 'ram') && quick >= BELT.ramPace && s.played - rammed >= BELT.ramEach) {
            const me = boxOfShip(h);
            const f = foes.find((q) => enemy(q) && q.afloat && !q.passes && q.taken < q.hits && Math.hypot(q.x - h.x, q.z - h.z) < 14 && Math.abs(turnFrom(h.heading, headingOf(q.x - h.x, q.z - h.z))) <= BELT.ramArc && hullGap(boxOfFoe(q), me) <= 0.6);
            if (f) {
              rammed = s.played;
              for (let i = 0; i < BELT.ramHits; i++) if (!strikeFoe(ctx, f.id)) break;
              const [fx, fz] = directionOf(h.heading);
              tell({ what: 'ram', foe: f.id, x: h.x + fx * (me.long / 2 + 0.3), z: h.z + fz * (me.long / 2 + 0.3), at: s.played });
              changed = true;
            }
          }
          if (grapple) {
            const f = foeById(ctx, grapple.foe);
            if (!f || !f.afloat || f.taken >= f.hits || Math.hypot(f.x - h.x, f.z - h.z) > 24) grapple = null;
            else {
              [grapple.x, grapple.z] = [f.x, f.z];
              slowFoe(ctx, f.id, 0.1, s.played + 0.5);
              if (s.played - grapple.from >= BELT.haul) {
                const gold = Math.round(PAY.boarded.least + f.hits * PAY.boarded.hit);
                for (let i = 0; i < f.hits; i++) if ((foeById(ctx, f.id)?.taken ?? f.hits) >= f.hits || !strikeFoe(ctx, f.id)) break;
                ctx.payGold(gold, cellKey(Math.max(0, Math.floor(f.x)), 0, Math.max(0, Math.floor(f.z))), 'salvage');
                tell({ what: 'plunder', gold, x: f.x, z: f.z, at: s.played });
                grapple = null;
                changed = true;
              }
            }
          }
          if (diving) {
            if (Math.hypot(diving.b.x - h.x, diving.b.z - h.z) > BELT.bell * 1.5) diving = null;
            else if (s.played - diving.from >= BELT.dives) {
              const b = diving.b;
              bag.below = bag.below.filter((q) => q !== b);
              ctx.payGold(b.gold, cellKey(Math.max(0, Math.floor(b.x)), 0, Math.max(0, Math.floor(b.z))), 'salvage');
              tell({ what: 'bell', gold: b.gold, x: b.x, z: b.z, at: s.played });
              diving = null;
              changed = true;
            }
          }
        }
        if (told.length && told[0]!.at < s.played - 6) told = told.filter((t) => t.at >= s.played - 6);
        return changed;
      },
      api: {
        items() {
          const h = her();
          if (!h) return [];
          const out: BeltItem[] = [];
          for (const id of gearOn(s.content.shop, h.key)) {
            const again = USED[id];
            if (again === undefined) continue;
            const left = (ready.get(`${h.key}|${id}`) ?? -Infinity) - s.played;
            out.push({ id, n: out.length + 1, ready: Math.max(0, Math.min(1, 1 - left / again)), on: working(id), can: can(id, h) });
          }
          return out;
        },
        use(id) {
          const h = her(), again = USED[id];
          if (!h || again === undefined || !fitted(s.content.shop, h.key, id)) return 'none';
          if ((ready.get(`${h.key}|${id}`) ?? -Infinity) > s.played) return 'wait';
          if (!can(id, h)) return 'no';
          ready.set(`${h.key}|${id}`, s.played + again);
          acting = craftKey(h.craft);
          const [fx, fz] = directionOf(h.heading), back = boxOfShip(h).long / 2 + 0.7;
          const t = { x: h.x, z: h.z, at: s.played };
          if (id === 'kitesail' || id === 'anchor' || id === 'smoke') {
            const what = id === 'kitesail' ? 'kite' : id;
            at[what] = s.played;
            tell({ what, ...t });
          } else if (id === 'rocket') tell({ what: 'rocket', ...t });
          else if (id === 'mines') {
            mines = [...mines, { n: ++nth, x: h.x - fx * back, z: h.z - fz * back, at: s.played }].slice(-BELT.mines);
            tell({ what: 'mine', x: h.x - fx * back, z: h.z - fz * back, at: s.played });
          } else if (id === 'decoy') raft = { x: h.x - fx * (back + 1.2), z: h.z - fz * (back + 1.2), heading: h.heading, at: s.played, hits: 0 };
          else if (id === 'grapnel') {
            const f = weak(h)!;
            grapple = { foe: f.id, x: f.x, z: f.z, from: s.played };
          } else if (id === 'bell') {
            diving = { b: near(bag.below, h.x, h.z)!, from: s.played };
            tell({ what: 'dive', ...t });
          }
          return 'ok';
        },
        get pace() {
          return (now('kite', BELT.kite) ? BELT.kitePace : 1) * (now('anchor', BELT.anchor) ? BELT.drag : 1);
        },
        get turn() {
          return now('anchor', BELT.anchor) ? BELT.swing : 1;
        },
        get ramming() {
          const h = her();
          return h !== null && s.played - rammed >= BELT.ramEach && fitted(s.content.shop, h.key, 'ram');
        },
        get kite() {
          return now('kite', BELT.kite);
        },
        get dragging() {
          return now('anchor', BELT.anchor);
        },
        get smoking() {
          return smoking();
        },
        get mines() {
          return mines;
        },
        get raft() {
          return raft;
        },
        get grapple() {
          return grapple && { foe: grapple.foe, x: grapple.x, z: grapple.z, share: Math.min(1, (s.played - grapple.from) / BELT.haul) };
        },
        get diving() {
          return diving && { x: diving.b.x, z: diving.b.z, share: Math.min(1, (s.played - diving.from) / BELT.dives) };
        },
        get below() {
          return bag.below;
        },
        get told() {
          return told;
        },
        sunk: (x, z, gold) => void (bag.below = [...bag.below, { x, z, at: s.played, gold }].slice(-BELT.below)),
      },
    };
  },
});
