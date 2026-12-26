// What the game says of itself to its music and its loops (Look 05): read, never changed. Owner: Look.
//
// Everything is the rules' own (the duel, the kraken, the guns, the rough sea) through what they already tell their
// drawings; nobody had to be asked to call us. What cannot be read there is claimed through ./hooks.ts (`bossAt`).

import { rainSheets, sheetNear } from '@/render/rain-sheets';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { enemy, type Foe } from '@/empire/lights/fighting/foes';
import type { LifeStage, Signals } from '@/life/api';
import type { Terrain } from '@/core/world';
import { raidsOf } from '@/life/raid/raids';
import { empireOf } from '../empire';
import conquest from '../fighting/conquest/conquest.rules';
import townAttack from '../fighting/town-attack/town-attack.rules';
import duel from '../fighting/duel/duel.rules';
import kraken from '../fighting/kraken/kraken.rules';
import gun from '../sea/acts/gun.rules';
import { roughSeaOf } from '../sea/hostile/rough-sea/acting';
import whirlpool from '../sea/hostile/whirlpool/whirlpool.rules';
import { watersOf, type Waters } from '../sea/life/waters';
import { seaOf } from '../sea/show';
import { bossesOf, hushedOf } from './hooks';
import type { Scene, Threat } from './which';

/** Whose foes have the boss's music: a kraken's arms, a serpent, the Iron Fleet; and the guns of these wonders. */
export const GREAT_FOES: readonly string[] = ['kraken', 'serpent', 'iron-fleet', 'fight-colossus', 'fight-floating-isles', 'fight-cathedral'];
export const GREAT_GUNS: readonly string[] = ['wgun-iron-city-', 'wgun-great-lighthouse-'];
export const isGreat = (f: Pick<Foe, 'id' | 'owner'>): boolean => GREAT_FOES.includes(f.owner) || GREAT_GUNS.some((g) => f.id.startsWith(g));

/** A hit of hers on an armed foe is a fight for this long (seconds). */
const STRUCK = 3;
/** A foe within this many columns of her may soon be a fight: its music is made ready. */
const NEAR = 60;
/** The deep is uneasy this far from the nearest light (columns); nearer home it is only open sea. */
const DARK = 30;

/** The sea and the air where the player listens, 0–1 each. */
export interface Weather {
  /** Her way, 0 still to 1 at full speed and over. */
  speed: number;
  rough: number;
  storm: number;
  wind: number;
  rain: number;
  /** How loud the rain falls here: as `rain`, but in a storm it swells as a sheet comes over and thins between two (Sea 41). */
  patter: number;
  /** The rim of a whirlpool: 0 far off to 1 at it. */
  pull: number;
}

export interface Facts {
  scene: Scene;
  threat: Threat;
  /** A fight may be coming: a lesser one, a great one, none. */
  near: 'fight' | 'boss' | null;
  weather: Weather;
  /** Something dreadful draws near: no calm music (./hooks.ts `hushAt`). */
  hush: boolean;
}

export interface FactReader {
  /** A few times a second. `x`, `z`: where the player listens. */
  read(dt: number, signals: Signals, x: number, z: number): Facts | null;
  /** A win from elsewhere (a raid thrown back). */
  won(): void;
  /** The map as it is now (its depths). */
  land(terrain: Terrain): void;
}

/** How loud a storm's rain is between two sheets, of its full. */
const PATTER = 0.22;
type WeatherNow = { cloud: number; rain: number; gust: number } | undefined;

export function readFacts(stage: LifeStage): FactReader {
  let wins = 0, struck = 0, listIn = 0;
  let near: Facts['near'] = null;
  let waters: Waters | null = null;
  const seen = new WeakSet<object>();
  const conquered = new Set<string>();
  let krakens: number | null = null;
  /** Each time something new is in a list the rules keep a few seconds. */
  const fresh = <T extends object>(list: readonly T[], fn: (x: T) => void): void => {
    for (const x of list) {
      if (seen.has(x)) continue;
      seen.add(x);
      fn(x);
    }
  };
  return {
    won: () => void wins++,
    land: (terrain) => void (waters = terrain.shelf ? watersOf(terrain) : null),
    read(dt, signals, x, z) {
      const e = empireOf(stage) as unknown as Empire | null;
      if (!e) return null;
      const show = seaOf(stage);
      const v = show?.voyage ?? null;
      const helm = !!v?.helm;
      const d = contentOf(e, duel), k = contentOf(e, kraken), g = contentOf(e, gun), r = roughSeaOf(stage), w = contentOf(e, whirlpool);

      // ── the fight ──
      const rings = d?.rings() ?? [];
      let foes: readonly Foe[] | null = null;
      const all = (): readonly Foe[] => (foes ??= g?.foes() ?? []);
      let boss = false, nearly = 0;
      const after = (id: string): void => {
        const f = all().find((o) => o.id === id);
        if (!f) return;
        if (isGreat(f)) boss = true;
        // (A wonder's gun is claimed with hits past counting: it is never nearly beaten.)
        if (f.hits > 0) nearly = Math.max(nearly, f.taken / f.hits);
      };
      for (const o of rings) after(o.foe);
      struck = Math.max(0, struck - dt);
      if (g)
        fresh(g.falls, (f) => {
          if (!f.hit || !f.foe) return;
          if (f.sank) wins++;
          const o = all().find((q) => q.id === f.foe);
          if (o?.armed && enemy(o)) struck = STRUCK;
        });
      if (d) fresh(d.told, (o) => void (o.what === 'strikes' && wins++));
      for (const c of contentOf(e, conquest)?.fresh ?? []) {
        const key = `${c.id}@${c.at}`;
        if (conquered.has(key)) continue;
        conquered.add(key);
        wins++;
      }
      const beast = k?.now ?? null;
      if (k) {
        if (krakens !== null && k.won > krakens) wins++;
        krakens = k.won;
      }
      if (beast) {
        const severed = beast.arms.filter((a) => a.taken >= beast.armOf).length;
        nearly = Math.max(nearly, (severed + (beast.head.of > 0 ? (beast.head.taken / beast.head.of) * 3 : 0)) / (beast.arms.length + 3));
      }
      const claimed = bossesOf(stage);
      const raid = raidsOf(stage).current;
      const ashore = !helm && !!raid && (raid.beat === 'landing' || raid.beat === 'ashore');
      // (Their sails are in sight and nobody has landed: the wait for it, as when a gun is laid on her.)
      const coming = !helm && raid?.beat === 'sighted';
      const hull = d?.hull();
      const blows = (helm && ((d?.balls.length ?? 0) > 0 || !!d?.grapnels || struck > 0)) || (!!beast && !beast.ending) || claimed.up || ashore;
      // Ships off her town: the wait while they come in, then their guns (as she is hunted herself, it is her own fight).
      const siege = helm ? null : (contentOf(e, townAttack)?.now ?? null);
      const off = siege && !siege.over ? siege.ships.filter((s) => s.mode === 'waits' || s.mode === 'comes' || s.mode === 'fires') : [];
      const threat: Threat = {
        on: blows || coming || off.length > 0 || (helm && rings.length > 0),
        blows: blows || (off.length > 0 && !!siege?.fired),
        foes: helm ? rings.length : off.filter((s) => s.mode === 'fires').length,
        boss: boss || (!!beast && !beast.ending) || claimed.up,
        hurt: helm && hull && hull.of > 0 ? Math.min(1, hull.hits / hull.of) : 0,
        nearly: Math.max(nearly, claimed.nearly),
        wins: wins + claimed.beaten,
        lost: !!d?.sinking,
      };

      // ── what may be coming (now and then: every foe is listed) ──
      listIn -= dt;
      if (listIn <= 0) {
        listIn = 1;
        near = null;
        if (helm && v)
          for (const f of all()) {
            if (!f.armed || !enemy(f) || !f.afloat || Math.hypot(f.x - v.boat.x, f.z - v.boat.z) > NEAR) continue;
            near = isGreat(f) ? 'boss' : (near ?? 'fight');
            if (near === 'boss') break;
          }
        else if (raid) near = 'fight';
      }

      // ── the sea and the air ──
      const rough = r?.roughAt(x, z) ?? 0, storm = r?.stormAt(x, z) ?? 0;
      const sheets = rainSheets();
      const pool = w?.nearest(x, z) ?? null;
      const pull = pool ? Math.max(0, Math.min(1, 1 - pool.d / 26)) : 0;
      const air = (signals as { weather?: WeatherNow }).weather;
      return {
        scene: { helm, night: signals.time.isNight, deep: helm && (rough > 0.35 || storm > 0.2 || pull > 0.5 || (waters?.band(x, z) === 'deep' && (v?.darkAt(x, z) ?? 0) > DARK)) },
        threat,
        near: beast || claimed.up ? 'boss' : off.length > 0 ? 'fight' : hushedOf(stage) ? 'boss' : near,
        hush: hushedOf(stage),
        weather: {
          speed: helm && v ? Math.min(1.3, Math.abs(v.boat.speed) / 2.6) : 0,
          rough: Math.max(rough, pull * 0.8),
          storm,
          wind: Math.min(1, Math.max(signals.wind(x, z).strength, air?.gust ?? 0)),
          rain: Math.min(1, Math.max(air?.rain ?? 0, storm)),
          patter: Math.min(1, sheets ? Math.max(sheets.plain, storm * (PATTER + (1 - PATTER) * sheetNear(sheets, x, z))) : (air?.rain ?? 0)),
          pull,
        },
      };
    },
  };
}
