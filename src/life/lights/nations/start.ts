// The nations, put together for the shell (CONTRACTS Stage 5a). Owner: Nations.
//
// The shell (src/app/main.ts, marked) calls `startNations` once the empire, the sea and the interface are up,
// `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - tells the rules where the forts are (`setNations`, at once);
//   - watches for the player coming near: from chapter 6 (and FIRST_LOOK seconds after the empire opens), the first
//     time the player's light or an explored swath lies within NOTICE_REACH of a nation's waters, the rules'
//     `notice(id)`; if it is news, the moment plays
//     once: a horn across the water, their watchfires flare, the harbour's sails stir (./nations.system.ts);
//   - plays an assault: on the rules' `assault` event, its longships cast off from their berths and sail a way
//     over open water from their harbour's mouth to a point well inside the raid's plan box round the town,
//     where the Defence owner's raid takes them over (`LightsRaids.assault`, src/life/lights/raid); its end goes
//     to the rules' `assaultOver` once. If the raid finds nowhere to land, they sail home again;
//   - gives the map the forts (once explored, or once they have noticed the player: a drawn fort and its name) and
//     the fleets' sails (`marks()`), and the ships near the view to part the cloud (`lamps()`);
//   - (Neighbours 06) for each nation with an entry (./<name>/, found by ./entries.ts): her notice by her entry's
//     chapter and reach; before it, once a friendly or neutral town has warned of her, her smudge on the map;
//     after it, until her first assault, her watcher: one longship from her harbour to the edge of the player's
//     light, lying to there in sight of the shore (sailing home when the assault comes).

import type { Empire, EmpireEvents, Nation, NationId } from '@/empire/lights-api';
import { t } from '@/i18n';
import { horn } from '@/life/raid/sound.system';
import { holdAudio } from '@/life/sound/context';
import { noiseBuffer } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import type { LightsRaids, RaidReport } from '@/life/lights/raid/raid.system';
import { RAID } from '@/style/raid';
import { distanceToLand, seaPath } from '@/world/big/finds';
import { NOTICE_REACH, type WorldNation } from '@/world/big/nations';
import type { WorldPlan } from '@/world/big/empire-world';
import { lyingAt, MOMENT } from './nations.system';
import { harbourShow, smooth, Voyage, Way, withinNotice, type Pt } from './plan';
import { fleetHull, useNations, type FleetShow, type NationsShow } from './show';
import { seaOf } from '../sea/show';
import { entryOf, nationIn } from './entries';
import type { LifeStage } from '@/life/api';

/** From this chapter on a nation can notice the player (design 11.2: the nations are chapter 6's). */
export const NOTICE_CHAPTER = 6;
/** The raid takes the fleet over this far (columns, straight) from the town's treasury: well inside its plan box. */
export const HAND_OVER = 32;
/** Their ships keep this much open water round them on their way (columns to the nearest land). */
const WAY_CLEAR = 3;
/**
 * Seconds after the empire opens before a nation looks for the player: a game reopened with the player already near
 * them (chapter 6 begun while away, or a town met by their waters) has the moment once the player is looking.
 */
export const FIRST_LOOK = 10;
/** Their ships part the cloud only within this of the view's middle. */
const LAMP_NEAR = 70;
/**
 * (Neighbours 06) Her watcher lies to at the first open water of the player's light (a clear column of the light
 * field) within WATCH_FAR of the town; where none is, at WATCH_NEAR of it: off the shore, in sight of it.
 */
export const WATCH_FAR = 90;
export const WATCH_NEAR = HAND_OVER + 12;

/** (Neighbours 06) When a nation notices the player: her entry's chapter and reach, or today's (no entry). */
export function noticeOf(id: NationId): { chapter: number; reach: number } {
  return entryOf(id)?.notices ?? { chapter: NOTICE_CHAPTER, reach: NOTICE_REACH };
}

export interface NationsHost {
  stage: LifeStage;
  plan: WorldPlan;
  height: Uint8Array;
  empire: Empire;
  /** The light field's mask: a byte a column (0 unknown, 1 seen, 2 clear) and its version. */
  mask(): { bytes: Uint8Array; version: number; size: number };
  /** Seen (explored or clear) at a column. */
  seen(x: number, z: number): boolean;
  /** The Defence owner's raids on the stage (the hand-over), or null. */
  raids(): LightsRaids | null;
  /** Where the raid will make for (the town's treasury), columns, or null (then the landing's fire). */
  treasury(): { x: number; z: number } | null;
  /** The view's middle (columns), for the lamps. */
  centre(): { x: number; z: number };
  /** The player's colour (a palette index of RAMPS.wall): their banner over a taken fort. */
  colour(): number;
}

export interface Nations {
  readonly show: NationsShow;
  frame(dt: number): void;
  /** The forts on the map (explored ones) and the assault fleets' sails. A stamp that changes when they do. */
  marks(): { forts: { id: string; x: number; z: number; name: string; beaten: boolean }[]; sails: { x: number; z: number; heading: number }[]; smudges: { id: string; x: number; z: number }[] };
  readonly marksKey: string;
  /** Their ships under way near the view, to part the cloud round them (the Ships owner's lamps). */
  lamps(): { x: number; z: number; heading: number }[];
  /** Dev and scenes: plays the noticed moment again (the rules untouched). */
  moment(id?: NationId): void;
  dispose(): void;
}

/** Degrees, 0 north (−z), growing to the west: a way's heading as the map's marks take it. */
export const headingOf = (dx: number, dz: number): number => (Math.atan2(-dx, -dz) * 180) / Math.PI;

/** The fort's name on the map and its card. */
export function fortName(id: NationId): string {
  return id === 'red-sails' ? t('The Red Sails’ fort') : id;
}

let hornAudio: { ac: AudioContext; master: GainNode; noise: AudioBuffer } | null = null;
/** Their horn across the water (the raid's own great ox horn, the long call). Off when the player turned sound off. */
function soundHorn(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  if (!hornAudio) {
    const ac = holdAudio();
    const master = ac.createGain();
    master.connect(ac.destination);
    hornAudio = { ac, master, noise: noiseBuffer(ac, 0x7a1d) };
  }
  hornAudio.master.gain.value = 0.55 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  if (hornAudio.ac.state === 'suspended') void hornAudio.ac.resume();
  horn(hornAudio, true);
}

/**
 * The common way of an assault: from the harbour's mouth over open water toward the town, to the first point
 * within HAND_OVER of `to` (or the first `goal` column), columns → world points, rounded at the corners, and how
 * far the ships may spread at each point along it (0 in the narrows, 1 in open sea). Null if no way.
 */
export function assaultWay(
  height: Uint8Array,
  size: number,
  from: { x: number; z: number },
  to: { x: number; z: number },
  goal: (c: number) => boolean = (c) => Math.hypot((c % size) - to.x, Math.floor(c / size) - to.z) <= HAND_OVER,
): { way: Way; opening: (s: number) => number } | null {
  const dl = distanceToLand(height, size, 16);
  const edge = (c: number): number => Math.min(c % size, Math.floor(c / size), size - 1 - (c % size), size - 1 - Math.floor(c / size));
  const open = (c: number): boolean => height[c] === 0 && dl[c]! >= WAY_CLEAR && edge(c) >= 6;
  const start = from.x + from.z * size;
  const cols = seaPath(size, dl, (c) => c === start || open(c), start, goal);
  if (!cols || cols.length < 2) return null;
  // Every third column, then rounded.
  const pts: Pt[] = cols.filter((_, i) => i % 3 === 0 || i === cols.length - 1).map((c) => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 }));
  const way = new Way(smooth(pts, 2));
  const opening = (s: number): number => {
    const p = way.at(s);
    const c = Math.floor(p.x) + Math.floor(p.z) * size;
    return Math.max(0, Math.min(1, ((dl[c] ?? 0) - 4) / 8));
  };
  return { way, opening };
}

/**
 * (Neighbours 06) Her watcher's way: as an assault's from her harbour's mouth toward the town, to the first open
 * water of the player's light (`light`: the light field's bytes, 2 clear) within WATCH_FAR of it, else WATCH_NEAR.
 */
export function watchWay(height: Uint8Array, size: number, light: Uint8Array | null, from: { x: number; z: number }, to: { x: number; z: number }): ReturnType<typeof assaultWay> {
  const near = (c: number, r: number): boolean => Math.hypot((c % size) - to.x, Math.floor(c / size) - to.z) <= r;
  return assaultWay(height, size, from, to, (c) => near(c, WATCH_NEAR) || (light?.[c] === 2 && near(c, WATCH_FAR)));
}

/** Each ship's way out from her berth to the harbour's mouth (world points). */
function exitsOf(n: WorldNation, from: readonly number[]): Way[] {
  const mouth = { x: n.mouth.x + 0.5, z: n.mouth.z + 0.5 };
  return from.map((b) => {
    const p = n.berths[b]!;
    const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw);
    const pts = [{ x: p.x, z: p.z }, { x: p.x + sx * 4, z: p.z + cz * 4 }];
    if (Math.hypot(mouth.x - pts[1]!.x, mouth.z - pts[1]!.z) > 2) pts.push(mouth);
    else pts[1] = mouth;
    return new Way(pts);
  });
}

export function startNations(host: NationsHost): Nations {
  const { empire, plan, stage } = host;
  const nations: readonly WorldNation[] = plan.nations ?? [];
  const size = plan.size;
  try {
    empire.setNations(nations.map((n) => ({ id: n.id, x: n.x, z: n.z })));
  } catch (e) {
    console.error('lights: the empire’s nations failed', e);
  }
  let states: readonly Nation[] = empire.nations();
  let readIn = 0;
  const stateOf = (id: NationId): Nation | null => states.find((s) => s.id === id) ?? null;
  const show: NationsShow = {
    nations,
    state: stateOf,
    moment: new Map(),
    fleets: [],
    battleOut: new Map(),
    beatenAt: new Map(),
    colour: () => host.colour(),
    landed: new Set(),
  };
  useNations(stage, show);

  const play = (id: NationId): void => {
    show.moment.set(id, 0);
    soundHorn();
  };

  // ── her watcher (Neighbours 06) ──
  const watchers = new Map<NationId, FleetShow>();
  /** One longship out from her harbour to the edge of the player's light (at once: already lying there). */
  const watch = (n: WorldNation, atOnce: boolean): void => {
    if (watchers.has(n.id)) return;
    const m = host.mask();
    const path = watchWay(host.height, size, m.size === size ? m.bytes : null, n.mouth, host.treasury() ?? plan.landing.fire);
    if (!path) return;
    const st = stateOf(n.id);
    const busy = new Set(show.fleets.filter((f) => f.nation === n.id).flatMap((f) => f.from));
    const out = show.fleets.filter((f) => f.nation === n.id).reduce((a, f) => a + f.from.length, 0);
    const lying = lyingAt(n.berths.length, harbourShow(st, n.berths.length, n.hauls.length, out).ships, busy, show.battleOut.get(n.id) ?? 0);
    let b = -1;
    for (let i = n.berths.length - 1; i >= 0 && b < 0; i--) if (lying[i]) b = i;
    for (let i = 0; i < n.berths.length && b < 0; i++) if (!busy.has(i)) b = i;
    if (b < 0) return;
    const voyage = new Voyage(path.way, exitsOf(n, [b]), RAID.sail, { row: 0.9, delay: atOnce ? 0 : 2.5, opening: path.opening });
    if (atOnce) for (let i = 0; i < 2000 && !voyage.arrived; i++) voyage.step(0.5);
    const fleet: FleetShow = { id: -1 - nations.indexOf(n), nation: n.id, voyage, from: [b], handed: new Set(), watch: true };
    show.fleets.push(fleet);
    watchers.set(n.id, fleet);
  };
  let watchedOnce = false;
  /** Each frame the states are read: a watcher for each nation watching, home again once she is not. */
  const keepWatch = (): void => {
    for (const n of nations) {
      const api = nationIn(empire, n.id);
      const w = watchers.get(n.id);
      const on = !!api?.watching();
      if (on && !w && !watchedOnce) watch(n, true);
      else if (!on && w && !w.voyage.home) w.voyage.goHome();
    }
    watchedOnce = true;
  };

  // ── assaults ──
  const offAssault = empire.on('assault', (e: EmpireEvents['assault']) => {
    const n = nations.find((x) => x.id === e.nation);
    const raids = host.raids();
    const to = host.treasury() ?? plan.landing.fire;
    const path = n ? assaultWay(host.height, size, n.mouth, to) : null;
    if (!n || !path) {
      // Nowhere to sail from or to: the raid plays from where the rules say, as a raid out of the mist.
      if (raids) raids.assault({ id: e.id, ships: e.ships, raiders: e.raiders, from: e.from, warned: true, landsIn: e.landsIn }, { over: (r) => empire.assaultOver(e.id, r) });
      else empire.assaultOver(e.id, { repelled: true, burnt: 0, stolen: false });
      return;
    }
    // They cast off from the berths where ships lie now (the last first), then any free ones.
    const st = stateOf(n.id);
    const out = show.fleets.filter((f) => f.nation === n.id).reduce((a, f) => a + f.from.length, 0);
    const shown = harbourShow(st, n.berths.length, n.hauls.length, out).ships;
    const busy = new Set(show.fleets.filter((f) => f.nation === n.id).flatMap((f) => f.from));
    const lying = lyingAt(n.berths.length, shown, busy, show.battleOut.get(n.id) ?? 0);
    const ships = Math.max(1, Math.min(5, e.ships));
    const from: number[] = [];
    for (let i = n.berths.length - 1; i >= 0 && from.length < ships; i--) if (lying[i]) from.push(i);
    for (let i = 0; i < n.berths.length && from.length < ships; i++) if (!busy.has(i) && !from.includes(i)) from.push(i);
    const voyage = new Voyage(path.way, exitsOf(n, from), RAID.sail, { row: 0.9, delay: 4, opening: path.opening });
    const fleet: FleetShow = { id: e.id, nation: n.id, voyage, from, handed: new Set() };
    show.fleets.push(fleet);
    pending.set(e.id, { e, fleet, handed: false, to });
  });
  const pending = new Map<number, { e: EmpireEvents['assault']; fleet: FleetShow; handed: boolean; to: { x: number; z: number } }>();

  const handOver = (p: { e: EmpireEvents['assault']; fleet: FleetShow; handed: boolean; to: { x: number; z: number } }): void => {
    p.handed = true;
    const { e, fleet } = p;
    const end = fleet.voyage.way.at(fleet.voyage.way.length);
    const from = { x: Math.floor(end.x), z: Math.floor(end.z) };
    const raids = host.raids();
    const done = (r: RaidReport): void => {
      empire.assaultOver(e.id, r);
      pending.delete(e.id);
      // Those the raid never took (it found nowhere to land) sail home.
      if (fleet.handed.size < fleet.voyage.ships) fleet.voyage.goHome();
      else show.fleets.splice(show.fleets.indexOf(fleet), 1);
    };
    if (!raids) {
      done({ repelled: true, burnt: 0, stolen: false });
      return;
    }
    // Lands in about the time a longship takes from here to the beach (a little over: they may lie to a moment).
    const landsIn = (Math.hypot(end.x - p.to.x, end.z - p.to.z) * 1.5) / RAID.sail + 8;
    raids.assault({ id: e.id, ships: fleet.voyage.ships, raiders: e.raiders, from, warned: true, landsIn }, { made: (k) => fleet.handed.add(k), over: done });
  };

  // ── beaten ──
  const offBeaten = empire.on('beaten', (p: EmpireEvents['beaten']) => {
    show.beatenAt.set(p.nation, 0);
    readIn = 0;
  });
  const offChanged = empire.on('changed', () => (readIn = Math.min(readIn, 0.05)));
  for (const s of states) if (s.beaten) show.beatenAt.set(s.id, Infinity);

  let maskVersion = -1;
  let lookIn = FIRST_LOOK;
  let marksKey = '';
  const frame = (dt: number): void => {
    readIn -= dt;
    if (readIn <= 0) {
      readIn = 0.25;
      states = empire.nations();
      keepWatch();
    }
    // Noticed: from chapter 6, the first time the player comes within reach of their waters.
    lookIn -= dt;
    const due = lookIn <= 0 ? nations.filter((n) => empire.chapter >= noticeOf(n.id).chapter) : [];
    if (due.length > 0) {
      lookIn = 0.5;
      const m = host.mask();
      if (m.version !== maskVersion) {
        maskVersion = m.version;
        for (const n of due) {
          const s = stateOf(n.id);
          if (!s || s.noticed || s.beaten) continue;
          if (withinNotice(m.bytes, m.size, n.waters, noticeOf(n.id).reach) && empire.notice(n.id)) {
            play(n.id);
            readIn = 0;
            if (nationIn(empire, n.id)) watch(n, false);
          }
        }
      }
    }
    for (const [id, tt] of show.moment) {
      if (tt + dt > MOMENT + 0.5) show.moment.delete(id);
      else show.moment.set(id, tt + dt);
    }
    for (const [id, tt] of show.beatenAt) if (tt !== Infinity) show.beatenAt.set(id, tt + dt);
    // Their fleets under way; handed to the raid once they lie together at the way's end.
    for (const f of [...show.fleets]) {
      // (Sea 37) Round every other hull on the water.
      f.voyage.hulls ??= (k) => (seaOf(stage)?.voyage.afloat() ?? []).filter((h) => h.what !== fleetHull(f, k));
      f.voyage.step(dt);
      const p = pending.get(f.id);
      if (p && !p.handed && f.voyage.arrived) handOver(p);
      if (f.voyage.home && f.voyage.docked) {
        show.fleets.splice(show.fleets.indexOf(f), 1);
        // (Rowed home to her berth: the harbour has her lying there now.)
        for (const b of f.from) show.landed!.add(`${f.nation}:${b}`);
        if (watchers.get(f.nation) === f) watchers.delete(f.nation);
      }
    }
    const m = marks();
    marksKey = `${m.forts.map((f) => `${f.id}${f.beaten ? '+' : ''}`).join(',')}|${m.sails.map((s) => `${Math.round(s.x)},${Math.round(s.z)}`).join(';')}|${m.smudges.map((s) => s.id).join(',')}`;
  };

  const marks = (): ReturnType<Nations['marks']> => {
    const forts = nations.filter((n) => host.seen(n.x, n.z) || !!stateOf(n.id)?.noticed).map((n) => ({ id: n.id, x: n.x, z: n.z, name: fortName(n.id), beaten: !!stateOf(n.id)?.beaten }));
    const sails: { x: number; z: number; heading: number }[] = [];
    for (const f of show.fleets) {
      // One sail for a fleet, where its lead is (from the moment she leaves her berth until the raid has them all).
      if (f.handed.size >= f.voyage.ships) continue;
      for (let k = 0; k < f.voyage.ships; k++) {
        if (f.handed.has(k) || f.voyage.d[k]! <= 0) continue;
        const s = f.voyage.ship(k);
        const yaw = s.yaw;
        sails.push({ x: Math.floor(s.x), z: Math.floor(s.z), heading: headingOf(Math.sin(yaw), Math.cos(yaw)) });
        break;
      }
    }
    // Heard of (a friendly or neutral town warned of her), not yet met: her smudge on her side of the mist.
    const smudges = nations.filter((n) => nationIn(empire, n.id)?.heard() && !host.seen(n.x, n.z)).map((n) => ({ id: n.id, x: n.waters.x, z: n.waters.z }));
    return { forts, sails, smudges };
  };

  return {
    show,
    frame,
    marks,
    get marksKey() {
      return marksKey;
    },
    lamps() {
      const c = host.centre();
      const out: { x: number; z: number; heading: number }[] = [];
      for (const f of show.fleets) {
        for (let k = 0; k < f.voyage.ships; k++) {
          if (f.handed.has(k) || f.voyage.d[k]! <= 0) continue;
          const s = f.voyage.ship(k);
          if (Math.hypot(s.x - c.x, s.z - c.z) > LAMP_NEAR) continue;
          out.push({ x: s.x, z: s.z, heading: headingOf(Math.sin(s.yaw), Math.cos(s.yaw)) });
        }
      }
      return out;
    },
    moment(id = nations[0]?.id) {
      if (id) play(id);
    },
    dispose() {
      offAssault();
      offBeaten();
      offChanged();
      useNations(stage, null);
    },
  };
}
