// The Red Fort, number 6 of the chain (docs/studio/areas/lighthouses.md, "The ten"): the Red Sails' fort, its
// great beacon kept dark at its heart, won by war and never bought. Two guards, beaten one after the other:
//
//   their ships   five longships (Fighting's armed foe, ../../fighting/foes/longship/longship.rules.ts) lying at
//                 their berths by the fort's jetty; their home water a circle round the harbour, so they come out
//                 to her ships as hers come near, and are fought by the fleet's rules as they are. Sunk ones stay
//                 sunk (kept here as well as in the longships' bag). All five down, the harbour is open.
//   the fort      its garrison, the squads' `red-fort` claim at its gate (MEN men behind a timber wall and a shut
//                 gate, `ctx.claimGarrison`), stormed by her squads landed on its beach (../../fighting/squads/).
//
// Both beaten, the Red Sails are beaten at once (`state.nations['red-sails'].beaten`, as the old fight's
// `fortTaken` sets it): the chain reads a fort whose nation is beaten as lit, so the relight is free and at once,
// with the four gifts (its great light, the fort's 60, comes by the `beaten` event; the lit water by the sea's
// rules); a raid of theirs under way is closed, and no assault ever comes again (Fighting's war reads `beaten`).
//
// Where things are is the world's (src/world/big/nations.ts `WorldNation`): its gate, its berths, the harbour's
// mouth. The rules never see the world's plan, so whoever has it hands it over once with `site(...)` (the show at
// boot, a scene when it is made), and it is kept in the bag.
//
// Its bag (`state.content['red-fort']`): `site` (once handed over), `sunk` (which of the five lie sunk), `open` (all
// five down), `told` (the open harbour's line said), `beaten` (both down and the nation beaten). An old save has
// none: dead and untouched, and laid afresh once the site is handed over. A save in which the old fight already
// beat them reads `beaten` at once and lays nothing.
//
// On a world with no Red Sails fort (number 6 a plain headland), it is a plain lighthouse at CHAIN.six.

import { key } from '@/core/grid';
import { garrisonBeaten } from '@/empire/lights/fighting/rules';
import type { LighthouseClaim, LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { beaten as allSunk, layLongships } from '../../fighting/foes/longship/longship.rules';
import { garrisonsOf } from '../../fighting/squads/garrisons';

/** Its number in the chain, its nation, its band of longships and its garrison (both `red-fort`). */
export const N = 6;
export const NATION = 'red-sails' as const;
export const BAND = 'red-fort';
export const GARRISON = 'red-fort';
/**
 * Their ships and their men (docs/studio/areas/lighthouses.md, "The ten": 5 longships, 20 men). (Lighthouses 08c)
 * Twelve men, not twenty: her two squads of spears with ladders (16 men) lost to twenty more often than not
 * (ground.sizing: 3 in 5 won), and the plain play, both landed and storming, is to win the gate in 2 to 4 minutes,
 * losing a few men. The squads' fighting rules are not changed; the claim is made afresh each session, so a save
 * from before has twelve at its gate.
 */
export const SHIPS = 5;
export const MEN = 12;
/** Their home water reaches this many columns past the farthest of the berths, the mouth and the landing. */
export const PAST = 12;

/** What the world says of the fort, as much of `WorldNation` as is read. */
export interface FortWorld {
  x: number;
  z: number;
  gate: { x: number; z: number };
  berths: readonly { x: number; z: number; yaw: number }[];
  mouth: { x: number; z: number };
  landing: { x: number; z: number };
  /** (08b) Its piers (drawn by the nation, not built): the longships lie off their planks. */
  piers?: readonly { x: number; z: number; dx: number; dz: number; n: number }[];
}

/** Where things are, kept: the fort's middle, its gate, their berths (heading as the sea's), their home water. */
export interface FortSite {
  middle: { x: number; z: number };
  gate: { x: number; z: number };
  berths: { x: number; z: number; heading: number }[];
  home: { x: number; z: number; r: number };
  /** (08b) The piers' columns (none in a save from before). */
  piers?: { x: number; z: number }[];
}

export interface RedFortBag {
  site: FortSite | null;
  sunk: number[];
  /** Which berth each ship of the band was laid at (the band is laid without the sunk ones). */
  laid: number[];
  open: boolean;
  told: boolean;
  beaten: boolean;
}

export interface RedFort extends LighthouseHandle {
  /** Where things are (null until handed over). */
  site(): FortSite | null;
  /** Hands over where things are (once: later calls do nothing). Lays their ships and claims the garrison. */
  settle(world: FortWorld): void;
  /** Their five ships are down: the harbour is open to her squads. */
  open(): boolean;
  /** The open harbour's line wants saying (once in a save); `tell()` marks it said. */
  untold(): boolean;
  tell(): void;
  /** Both beaten: the Red Sails are beaten, the fort is hers. */
  beaten(): boolean;
  /** Their ships still afloat. */
  afloat(): number;
}

const fin = (...v: unknown[]): boolean => v.every((x) => typeof x === 'number' && Number.isFinite(x));
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const at = (x: unknown): { x: number; z: number } | null => {
  const o = rec(x);
  return fin(o.x, o.z) ? { x: o.x as number, z: o.z as number } : null;
};

/** The site from the world's fort. Pure. */
export function siteOf(w: FortWorld): FortSite {
  const middle = { x: w.x + 0.5, z: w.z + 0.5 };
  const berths = w.berths.slice(0, SHIPS).map((b) => ({ x: b.x, z: b.z, heading: headingOf(Math.sin(b.yaw), Math.cos(b.yaw)) }));
  const mouth = { x: w.mouth.x + 0.5, z: w.mouth.z + 0.5 }, landing = { x: w.landing.x + 0.5, z: w.landing.z + 0.5 };
  const pts = [...berths, mouth, landing];
  const c = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, z: pts.reduce((a, p) => a + p.z, 0) / pts.length };
  const r = Math.max(...pts.map((p) => Math.hypot(p.x - c.x, p.z - c.z))) + PAST;
  const piers = (w.piers ?? []).flatMap((p) => Array.from({ length: Math.max(0, Math.min(16, p.n)) }, (_, i) => ({ x: p.x + p.dx * i, z: p.z + p.dz * i })));
  return { middle, gate: { x: w.gate.x, z: w.gate.z }, berths, home: { ...c, r }, piers };
}

function berthsIn(x: unknown): number[] {
  return Array.isArray(x) ? [...new Set(x.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < SHIPS))] : [];
}

function readSite(x: unknown): FortSite | null {
  const o = rec(x);
  const middle = at(o.middle), gate = at(o.gate), home = at(o.home);
  const r = rec(o.home).r;
  if (!middle || !gate || !home || !fin(r) || !Array.isArray(o.berths)) return null;
  const berths = o.berths.map((b) => rec(b)).filter((b) => fin(b.x, b.z, b.heading)).slice(0, SHIPS).map((b) => ({ x: b.x as number, z: b.z as number, heading: b.heading as number }));
  const piers = Array.isArray(o.piers) ? o.piers.map((p) => at(p)).filter((p): p is { x: number; z: number } => !!p).slice(0, 64) : [];
  return berths.length ? { middle, gate, berths, home: { ...home, r: r as number }, ...(piers.length ? { piers } : {}) } : null;
}

export default defineRules<RedFortBag, RedFort>({
  name: 'red-fort',
  read(saved) {
    const o = rec(saved);
    return {
      site: readSite(o.site),
      sunk: berthsIn(o.sunk),
      laid: berthsIn(o.laid),
      open: o.open === true,
      told: o.told === true,
      beaten: o.beaten === true,
    };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let me: LighthouseHandle | null = null;
    const fortHere = (): boolean => me?.place?.kind === 'fort';
    const nationBeaten = (): boolean => !!s.nations[NATION]?.beaten;
    const beaten = (): boolean => bag.beaten || nationBeaten();
    const claim: LighthouseClaim = {
      n: N,
      // (A world with no fort of theirs: number 6 is a plain headland, at the plain price and gift.)
      get name() {
        return fortHere() || !me ? 'red-fort' : 'red-fort-headland';
      },
      get gold() {
        return !me || fortHere() ? CHAIN.gold[N - 1]! : CHAIN.six;
      },
      carried: [],
      ready: () => !fortHere() || beaten(),
      gift: () => {
        const p = me?.place;
        if (p && !fortHere()) ctx.addBlocks(CHAIN.plainGift, key(p.x, 0, p.z), 'lighthouse');
      },
    };
    const handle: LighthouseHandle = ctx.claimLighthouse(claim);
    me = handle;

    const bandShips = (): { sunk: boolean; taken: number }[] =>
      ((s.content.longship as { bands?: Record<string, { ships?: { sunk: boolean; taken: number }[] }> } | undefined)?.bands?.[BAND]?.ships ?? []);

    /** Their ships laid at their berths, the sunk ones left out; their garrison claimed at the gate. */
    function lay(): void {
      const site = bag.site;
      if (!site || beaten()) return;
      // (One laid by a scene of the squads' own, squads-fort's 16 at the beacon, is left as it is.)
      if (!garrisonsOf(ctx).some((g) => g.id === GARRISON)) ctx.claimGarrison(GARRISON, site.middle, MEN, 'timber', site.gate);
      if (bag.open) return;
      if (bandShips().length > 0) return;
      // (Lighthouses 08b) Laid once the water is known, so they lie apart off the jetty (the tick lays them then).
      if (!ctx.isWater) return;
      const afloat = site.berths.map((b, i) => ({ b, i })).filter(({ i }) => !bag.sunk.includes(i));
      bag.laid = afloat.map(({ i }) => i);
      const planks = new Set((site.piers ?? []).map((p) => `${Math.floor(p.x)},${Math.floor(p.z)}`));
      layLongships(ctx, BAND, afloat.map(({ b }) => b), site.home, { off: (x, z) => planks.has(`${x},${z}`) });
    }
    lay();

    function win(): void {
      const n = ctx.nation(NATION);
      if (n.under) ctx.closeAssault(NATION, { repelled: true, burnt: 0, stolen: false });
      n.beaten = true;
      n.under = null;
      n.nextAt = null;
      bag.beaten = true;
      const fort = s.forts.find((f) => f.id === NATION);
      if (fort) ctx.emit('beaten', { nation: NATION, light: ctx.fortLight(fort) });
      ctx.owner = null;
      ctx.checkChapter();
      const id = handle.place?.id;
      if (id) ctx.lighthouseRelit(id);
      ctx.emit('changed', null);
    }

    return {
      api: {
        get place() {
          return handle.place;
        },
        state: () => handle.state(),
        given: (what) => handle.given(what),
        begin: () => handle.begin(),
        site: () => bag.site,
        settle(world) {
          if (bag.site || beaten() || !world || !fin(world.x, world.z, world.gate?.x, world.gate?.z) || !Array.isArray(world.berths) || world.berths.length === 0) return;
          bag.site = siteOf(world);
          lay();
          ctx.emit('changed', null);
        },
        open: () => bag.open || beaten(),
        untold: () => bag.open && !bag.told && !beaten(),
        tell() {
          bag.told = true;
        },
        beaten,
        afloat: () => (bag.open || beaten() ? 0 : bandShips().filter((x) => !x.sunk).length),
      },
      tick() {
        let changed = false;
        // Beaten by the old fight (an old save, or "Send the fleet" until it is retired): hers, nothing laid.
        if (!bag.beaten && nationBeaten()) {
          bag.beaten = true;
          return true;
        }
        if (bag.beaten || !bag.site || !fortHere() || handle.state() === 'lit') return changed;
        // (Laid again if the band is gone: the longships' rules came in after these, or their bag was lost.)
        if (!bag.open && bandShips().length === 0) lay();
        // Their ships: the sunk ones kept, each by its berth.
        const ships = bandShips();
        ships.forEach((x, k) => {
          const i = bag.laid[k];
          if (x.sunk && i !== undefined && !bag.sunk.includes(i)) {
            bag.sunk.push(i);
            changed = true;
          }
        });
        // Its taking begins at the first blow struck on either side of the fight.
        if (handle.state() === 'dead' && (ships.some((x) => x.sunk || x.taken > 0) || bag.sunk.length > 0)) {
          handle.begin();
          changed = true;
        }
        if (!bag.open && (bag.sunk.length >= bag.site.berths.length || (ships.length > 0 && allSunk(ctx, BAND)))) {
          bag.open = true;
          changed = true;
        }
        if (bag.open && garrisonBeaten(ctx, GARRISON)) {
          win();
          changed = true;
        }
        return changed;
      },
    };
  },
});
