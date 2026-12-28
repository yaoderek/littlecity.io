// The Empire's sound (Look 05): hears what happens and plays it. Owner: Look.
//
//   what plays     ./which.ts (rules), ./score.ts (the music), ./desk.ts (the mix and the sounds), ./moments.ts
//   what happens   read off the rules each frame (the guns' balls and falls, the duel, the kraken, the storm's bolts),
//                  and the Empire's own events (./told.ts); the town and the shore round the listener (./around.ts);
//                  the page's buttons and cards (./doing.ts); what others add comes through ./hooks.ts
//
// Made at the player's first tap or key with sound on, never in Free build. The Free game's own sounds
// (src/life/sound) go on under it as ever, all but its made-up sea, wind and gull, which these recordings replace.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import type { GunPiece } from '@/core/guns';
import { onCannonSound } from '@/life/cannon/guns';
import { mischiefOf, type MischiefEvent } from '@/life/mischief/director';
import { quietBlasts } from '@/life/mischief/sound.system';
import type { RaidSound } from '@/life/raid/raid';
import { raidsOf } from '@/life/raid/raids';
import { quietRaid } from '@/life/raid/sound.system';
import { onGesture } from '@/life/sound/gesture';
import { quietBed } from '@/life/sound/sound.system';
import { SOUND_EVENT, soundOn } from '@/life/sound/volume';
import type { ShapePlan } from '@/resolve/plan';
import { empireOf, type TownEmpire } from '../empire';
import duel, { type Told } from '../fighting/duel/duel.rules';
import fleet from '../fighting/fleet/fleet.rules';
import kraken, { type KrakenTold } from '../fighting/kraken/kraken.rules';
import gun from '../sea/acts/gun.rules';
import missile from '../sea/missile/missile.rules';
import { flownOn } from '../sea/missile/pilot';
import mortar from '../sea/mortar/mortar.rules';
import roughSea from '../sea/hostile/rough-sea/rough-sea.rules';
import { seaOf } from '../sea/show';
import { farness } from '../view';
import { createAround, type Around } from './around';
import { BANK, LOOPS, type Group, type LoopId, type SoundId } from './bank';
import { createDesk, type Desk, type Ear } from './desk';
import { hearHands } from './doing';
import { readFacts, type FactReader, type Facts } from './facts';
import { hearStage, type Asked, type At, songOf } from './hooks';
import { lengthOf, notesOf, type MomentId } from './moments';
import { createScore, type Score } from './score';
import { createSong, type SongPlayer } from './song';
import { fightFile } from './pieces';
import { hearRelit } from './relit';
import { hearEvents, toldNow } from './told';
import { keepFight, keepPlace, type FightKeeper, type PlaceKeeper } from './which';

/** The rules are read this often for the music and the loops (seconds): well inside the second a fight has to start in. */
const READ = 0.12;
/** Farther than this (columns) a gun is heard as a far one. */
const FAR_GUN = 26;
/** The far thunder; and how fast its sound comes (columns a second), to follow the flash as thunder does. */
const FAR_BOLT = 45;
const SOUND_PACE = 26;
/** A ball for her that comes down within this (columns) is heard going by, `ball-past`'s loudest moment this long after it begins, just before it lands. */
const PAST = { near: 7, at: 0.45 } as const;
/** A foe's ball that strikes within this of her middle struck her. */
const HER = 3;
/** A blast on blocks is a ball's up to this power (./../fighting/blast/arc.ts SHOT.power): only what falls is heard of it. */
const BALL_POWER = 2;
/** The music steps back under a sound at her own ear: how far (dB), for how long (seconds). */
const UNDER: Partial<Record<SoundId, readonly [number, number]>> = { 'missile-ignite': [7, 1.6], 'missile-boom': [6, 0.8], 'blast-great': [16, 4] };

/** Seconds before a raid's next horn, bell … is heard. */
const RAID_APART = { horn: 5, bell: 8, crash: 0.8, cry: 2.5 } as const;

interface State {
  stage: LifeStage;
  desk: Desk | null;
  score: Score | null;
  song: SongPlayer | null;
  facts: FactReader;
  now: Facts | null;
  place: PlaceKeeper | null;
  fight: FightKeeper;
  off: (() => void)[];
  empire: TownEmpire | null;
  offEmpire: (() => void)[];
  seen: WeakSet<object>;
  readIn: number;
  /** Seconds to the next creak, gull, stroke of the yard's hammer. */
  creakIn: number;
  gullIn: number;
  workIn: number;
  n: number;
  throttle: number;
  steer: number;
  loading: boolean;
  gold: number | null;
  /** Nothing is "bought" for a moment after a block is set (its own sound said it). */
  setAt: number;
  momentTill: number;
  /** The lights as they are lit (./relit.ts). */
  relit: ReturnType<typeof hearRelit> | null;
  /** The moment now sounding is a mission's. */
  small: boolean;
  /** When each of a raid's sounds may be heard again (the audio's seconds). */
  raid: Partial<Record<RaidSound['type'], number>>;
  /** The last blasts heard: where, and when (the audio's seconds): the rules and the town both tell of one. */
  blasts: { x: number; z: number; t: number }[];
  /** The kraken's attacks heard so far. */
  attacks: number;
  helmFor: number;
  homeFor: number;
  fetched: boolean;
  /** … and the great beasts' sounds. */
  ready: boolean;
  /** The rules' own news has been read once. */
  told: boolean;
  hidden: boolean;
  room: boolean;
  /** Asked for while its file was still coming: played when it is here, unless that is too late. */
  late: { id: SoundId; at: At | null; o: Asked; t: number }[];
  around: Around;
  /** She has the helm (the anchor comes up, and goes down). */
  helm: boolean;
  /** Blocks set down or taken up a moment ago: a few of a great many are heard. */
  blocks: { n: number; t: number };
  /** Set down, and not yet known for what it is. */
  planted: CellKey[];
}

const LOOP_IDS = Object.keys(LOOPS) as LoopId[];
const CALM_NOW: FightKeeper['now'] = { phase: 'calm', piece: null, tense: false, second: false, did: null };

const states = new WeakMap<LifeStage, State>();

/** (The sound room, tests) The desk and the music of this stage, or null before the first gesture. */
export function soundOf(stage: LifeStage): { desk: Desk; score: Score; moment(id: MomentId): boolean; readonly facts: Facts | null; readonly fight: FightKeeper['now'] } | null {
  const st = states.get(stage);
  if (!st?.desk || !st.score) return null;
  return {
    desk: st.desk,
    score: st.score,
    moment: (id) => moment(st, id, true),
    get facts() {
      return st.now;
    },
    get fight() {
      return st.fight.now;
    },
  };
}

/** (The sound room, a film) Open: the game makes no sound of its own on this stage till it is shut; its music `quiet` seconds after. */
export function soundRoom(stage: LifeStage, on: boolean, quiet?: number): void {
  const st = states.get(stage);
  if (!st) return;
  st.room = on;
  st.score?.hold(on, quiet);
  if (on) for (const l of LOOP_IDS) st.desk?.loop(l, 0, 0.3);
}

type View = { getCamera?(): { zoom: number; yaw: number; target: readonly number[] }; getEyeCamera?(): { eye: readonly number[]; yaw: number } | null };
/** Where the player listens: the eye of a job, else what the town's view looks at. */
export function earNow(ear: Ear): void {
  const view = (globalThis as { __lc?: { view?: View } }).__lc?.view;
  const eye = view?.getEyeCamera?.() ?? null;
  const cam = eye ? null : view?.getCamera?.();
  const yaw = (((eye ?? cam)?.yaw ?? 0) * Math.PI) / 180;
  ear.rx = Math.cos(yaw);
  ear.rz = -Math.sin(yaw);
  if (eye) [ear.x, ear.y, ear.z, ear.far] = [eye.eye[0]!, eye.eye[1]!, eye.eye[2]!, 0];
  else if (cam) [ear.x, ear.y, ear.z, ear.far] = [cam.target[0]!, cam.target[1]! * CELL_H, cam.target[2]!, farness()];
}

/** At her helm the view stands well behind and over her; she is heard from aboard: this share of the way from her to the eye. */
const ABOARD = 0.22;
function aboard(st: State, ear: Ear): void {
  const v = seaOf(st.stage)?.voyage;
  if (!v?.helm || flownOn(st.stage)) return;
  ear.x = v.boat.x + (ear.x - v.boat.x) * ABOARD;
  ear.y *= ABOARD;
  ear.z = v.boat.z + (ear.z - v.boat.z) * ABOARD;
}

/** A small chance of its own, 0–1 (what is heard changes nothing in the game). */
const some = (st: State): number => {
  st.n = (st.n * 16807 + 11) % 2147483647;
  return st.n / 2147483647;
};
const between = (st: State, a: number, b: number): number => a + (b - a) * some(st);

/** What a hand does, what is built and who cheers is never lost to a file still coming, if it is here this soon (seconds). */
const WAITS: ReadonlySet<Group> = new Set(['work', 'crew', 'hand', 'farm', 'town', 'war', 'raiders', 'wreck', 'kraken', 'serpent', 'hits']);
const LATE = 1.6;
function play(st: State, id: SoundId, at: At | null, o: Asked = {}): void {
  const d = st.desk, g: Group = BANK[id].group;
  if (!d || st.room) return;
  if (WAITS.has(g) && !d.has(g)) {
    d.want(g);
    if (st.late.length < 12) st.late.push({ id, at, o, t: d.ac.currentTime });
    return;
  }
  if (!d.play(id, at, o)) return;
  // A big sound close by: the music steps back under it.
  const near = at ? Math.hypot(at.x - d.ear.x, at.z - d.ear.z) : 0, under = UNDER[id];
  if (under) d.dip(...under);
  else if (((id === 'blast' || id === 'ship-break' || id === 'fall-gives' || id === 'fall-lands') && near < 26) || (id === 'mortar' && near < 14) || id === 'her-hit') d.dip(6, 0.9);
  else if ((id === 'cannon' && near < 14) || (id === 'crumble' && near < 24)) d.dip(4, 0.5);
  else if (id === 'kraken-up' || id === 'kraken-call' || id === 'serpent-up' || id === 'serpent-call' || (id === 'thunder' && near < 40)) d.dip(5, 1.6);
}

/** What waited for its file: heard now it is here. */
function catchUp(st: State, d: Desk): void {
  if (!st.late.length) return;
  const t = d.ac.currentTime, list = st.late;
  st.late = [];
  for (const l of list) {
    const gone = t - l.t;
    if (gone > LATE + (l.o.wait ?? 0)) continue;
    if (d.has(BANK[l.id].group)) play(st, l.id, l.at, { ...l.o, wait: Math.max(0, (l.o.wait ?? 0) - gone) });
    else st.late.push(l);
  }
}

/** A block set down (or taken up): the knock of it; of a great many, a few, one after another. */
function block(st: State, cell: CellKey, set: boolean): void {
  if (!st.desk || !empireOf(st.stage)) return;
  const t = st.desk.ac.currentTime;
  if (t - st.blocks.t > 0.35) st.blocks = { n: 0, t };
  if (st.blocks.n++ >= 4) return;
  play(st, set ? 'set' : 'lift', { ...cellAt(cell), y: keyY(cell) * CELL_H }, { wait: 0.08 * (st.blocks.n - 1), gain: st.blocks.n > 1 ? 0.7 : 1 });
  if (set && st.planted.length < 4) st.planted.push(cell);
}
/** What was set down, now the town is worked out: a tree or a garden is dug in; a house brings the hammers. */
const DUG: ReadonlySet<string> = new Set(['tree', 'garden', 'field']);
const PLAIN: ReadonlySet<string> = new Set(['path', 'plaza', 'fence', 'goldblock', 'flag']);
function settle(st: State, shape: ShapePlan): void {
  if (!st.planted.length) return;
  const list = st.planted;
  st.planted = [];
  let dug = false;
  for (const c of list) {
    const id = shape.structureAt.get(c), kind = id === undefined ? undefined : shape.structures.get(id)?.kind;
    if (!kind) continue;
    if (!DUG.has(kind)) {
      if (!PLAIN.has(kind)) st.around.built(c);
    } else if (!dug) {
      dug = true;
      play(st, 'dig', cellAt(c), { wait: 0.15 });
    }
  }
}

/** (Fighting 40) Each gun of her town's own voice: the bigger, the lower and louder. */
const VOICE: Readonly<Record<GunPiece, Asked>> = { cannon: {}, longgun: { gain: 1.2, rate: 0.86 }, greatgun: { gain: 1.4, rate: 0.7 }, mortar: { gain: 0.9, rate: 0.66 }, greatmortar: { gain: 1.2, rate: 0.56 } };

/** A gun at a place: near a boom, far off a grumble over the water. */
function shot(st: State, at: At, o: Asked = {}): void {
  const d = st.desk;
  if (!d) return;
  play(st, Math.hypot(at.x - d.ear.x, at.z - d.ear.z) > FAR_GUN ? 'cannon-far' : 'cannon', at, o);
}

/** Something goes up at a place, once whoever tells of it. */
function blast(st: State, at: At, o: Asked = {}): void {
  const t = st.desk?.ac.currentTime ?? 0;
  st.blasts = st.blasts.filter((b) => t - b.t < 0.5);
  if (st.blasts.some((b) => Math.hypot(b.x - at.x, b.z - at.z) < 3)) return;
  st.blasts.push({ x: at.x, z: at.z, t });
  play(st, 'blast', at, o);
}

/** The town's own blasts: the missile's, a bomb's, a shell's; of a ball's, the stone that comes down after it. */
function townBlast(st: State, e: Extract<MischiefEvent, { type: 'blast' }>): void {
  const [x, y, z] = e.blast.point, at = { x, y, z };
  // (The missile's: she is there. Any other is heard from where it is.)
  if (e.nuke) play(st, 'blast-great', (e.size ?? 1) > 1 ? null : at);
  else if (e.blast.power > BALL_POWER) blast(st, at);
  else if (e.blast.hit.length > 1) play(st, 'crumble', at, { gain: Math.min(0.7, 0.2 + 0.05 * e.blast.hit.length), rate: 1.2, wait: 0.12 });
}

/** A raid ashore or off the town (the Free game's own words for it): its horn, the bell that answers, the keels on the beach, the axes. */
function raidSound(st: State, s: RaidSound): void {
  const t = st.desk?.ac.currentTime ?? 0, at = { x: s.x, z: s.z };
  if (s.type === 'splash') return play(st, 'splash', at);
  // (Each kind once at a time: a dozen men cry out at once.)
  if (t < (st.raid[s.type] ?? 0)) return;
  st.raid[s.type] = t + RAID_APART[s.type];
  if (s.type === 'horn') play(st, s.long ? 'war-horn-away' : 'war-horn', at);
  else if (s.type === 'bell') play(st, 'alarm', at, { wait: 1.8 });
  else if (s.type === 'crash') play(st, 'landing', at);
  else play(st, 'arms', at);
}

/** A ship goes down: her back breaks, then the sea closes over her. */
function founders(st: State, at: At | null, wait = 0): void {
  play(st, 'ship-break', at, { wait });
  play(st, 'sinking', at, { wait: wait + 2 });
}

function moment(st: State, id: MomentId, always = false): boolean {
  const { desk, score } = st;
  if (!desk || !score) return false;
  // (In a fight the music itself says how it goes: only her loss is said over it, and that ends it.)
  if (!always && (st.room || (id !== 'lost' && st.fight.now.phase === 'fight'))) return false;
  // (Her loss and her win have the orchestra, when a fight's music was on.)
  const { fight, closing } = score.now;
  if (!always && ((id === 'lost' && (fight || closing)) || (id === 'won' && closing))) return false;
  const t = desk.ac.currentTime;
  // (One at a time; but a mission's small notes never keep a greater thing's back.)
  if (t < st.momentTill && !always && (id === 'mission' || !st.small)) return false;
  if (!desk.notes(notesOf(id, score.key))) return false;
  st.momentTill = t + lengthOf(id);
  st.small = id === 'mission';
  if (!closing) desk.dip(9, lengthOf(id));
  return true;
}

/** What a list of the rules' holds that was not there before. */
function fresh<T extends object>(st: State, list: readonly T[], fn: (x: T) => void): void {
  for (const x of list) {
    if (st.seen.has(x)) continue;
    st.seen.add(x);
    fn(x);
  }
}

const cellAt = (c: CellKey): At => ({ x: keyX(c) + 0.5, z: keyZ(c) + 0.5 });

const TOLD: Partial<Record<KrakenTold['what'], [SoundId, Asked?]>> = {
  up: ['kraken-up'], blow: ['splash-big', { rate: 0.8 }], hit: ['hit-wood', { rate: 0.85 }], miss: ['splash-big', { rate: 0.75 }], sever: ['kraken-blow'],
  head: ['kraken-call'], won: ['kraken-call', { rate: 0.8 }], fled: ['kraken-call'], grab: ['kraken-warn'], squeeze: ['creak', { gain: 2.4, rate: 0.8 }],
  loose: ['splash-big'], ink: ['splash-big'], bite: ['hit-wood', { rate: 0.7 }], spear: ['rope', { gain: 1.6 }], speared: ['kraken-call', { rate: 1.12 }],
};
const DUEL: Partial<Record<Told['what'], [SoundId, Asked?]>> = { grapnels: ['rope', { gain: 2 }], cut: ['rope', { gain: 1.6 }], taken: ['bell'], boarded: ['hit-wood', { gain: 0.6 }] };

/** The fighting: read off the rules, each thing once. */
function fighting(st: State, e: Empire): void {
  const d = contentOf(e, duel), g = contentOf(e, gun), f = contentOf(e, fleet), k = contentOf(e, kraken), r = contentOf(e, roughSea), m = contentOf(e, mortar);
  const her = seaOf(st.stage)?.voyage.boat ?? null;
  const here = her ? { x: her.x, z: her.z } : null;
  // (`atHer`: a foe's ball. What it strikes is a ship of hers, whoever fired it.)
  const fall = (b: { x: number; z: number; hit: boolean; foe?: string; y?: number; stop?: { y: number }; stone?: object; sank?: boolean }, atHer = false): void => {
    const y = b.stop?.y ?? b.y, at: At = { x: b.x, z: b.z, ...(y === undefined ? {} : { y }) };
    const stone = b.hit ? !atHer && (b.y !== undefined || !!b.foe?.startsWith('wgun-') || !!b.foe?.startsWith('tower')) : (y !== undefined || !!seaOf(st.stage)?.voyage.solid(b.x, b.z));
    // (Aboard the ship that is struck it is another sound: under her feet.)
    if (atHer && b.hit && here && Math.hypot(b.x - here.x, b.z - here.z) < HER) play(st, 'her-hit', here);
    else play(st, stone ? 'hit-stone' : b.hit ? 'hit-wood' : 'splash-big', at, stone && !b.hit ? { gain: b.stone || b.stop ? 1 : 0.5 } : {});
    if (b.sank) {
      if (b.foe?.startsWith('wgun-')) play(st, 'crumble', at, { wait: 0.25 });
      else founders(st, at, 0.25);
    }
  };
  if (g) {
    let i = 0;
    fresh(st, g.balls, (b) => {
      // (A broadside: a few of its guns are heard, one after another.)
      const from = { x: b.fromX, z: b.fromZ, y: 0.6 }, o = { wait: 0.07 * i, gain: i ? 0.7 : 1 };
      if (i++ >= 4) return;
      if (b.gun === 'swivel') play(st, 'swivel', from, o);
      else shot(st, from, o);
    });
    fresh(st, g.falls, (b) => fall(b));
    // The crew has loaded: a small click under her hand.
    const aim = seaOf(st.stage)?.aim;
    if (aim && st.readIn <= 0) {
      const loading = (g.aim(aim)?.loaded ?? 0) > 0;
      if (st.loading && !loading) play(st, 'ready', null);
      st.loading = loading;
    }
  }
  if (d) {
    let i = 0;
    fresh(st, d.balls, (b) => {
      // (A fortress's guns are heavier than a ship's; the Iron City's are like nothing else.)
      const iron = b.foe.startsWith('wgun-iron');
      if (i < 2 && iron) play(st, 'iron-gun', { x: b.fromX, z: b.fromZ, y: 2 }, { wait: 0.08 * i });
      if (i++ < 3 && !iron) shot(st, { x: b.fromX, z: b.fromZ, y: 0.6 }, { wait: 0.08 * (i - 1), gain: i > 1 ? 0.7 : 1, rate: b.foe.startsWith('wgun-') ? 0.82 : 1 });
      if (here && i <= 2 && Math.hypot(b.x - here.x, b.z - here.z) < PAST.near) play(st, 'ball-past', here, { wait: Math.max(0, b.lands - b.fired - PAST.at), gain: 0.9 });
    });
    fresh(st, d.falls, (b) => fall(b, true));
    fresh(st, d.told, (o) => {
      if (o.what === 'sunk' || o.what === 'fleet-sunk') {
        founders(st, o.sunk ?? here);
        moment(st, 'lost');
      }
      const s = DUEL[o.what];
      if (s) play(st, s[0], here, s[1]);
    });
  }
  if (f) {
    let i = 0;
    fresh(st, f.balls, (b) => {
      if (i++ < 3) shot(st, { x: b.fromX, z: b.fromZ, y: 0.6 }, { wait: 0.09 * i, gain: 0.7 });
    });
    fresh(st, f.falls, (b) => fall(b));
  }
  if (m) {
    fresh(st, m.shells, (s) => {
      play(st, 'mortar', { x: s.fromX, z: s.fromZ, y: 0.8 });
      // Its shell comes down with a howl.
      play(st, 'ball-past', { x: s.x, z: s.z, y: 2 }, { wait: Math.max(0, s.lands - s.fired - 0.85), rate: 0.55, gain: 1.5 });
    });
    fresh(st, m.falls, (f) => {
      blast(st, { x: f.x, z: f.z, y: f.y ?? 0.3 }, f.y === undefined ? { rate: 0.85 } : {});
      if (f.y === undefined) play(st, 'splash-big', f, { rate: 0.6, gain: 1.5, wait: 0.05 });
    });
  }
  if (k) {
    fresh(st, k.told, (o) => {
      const s = TOLD[o.what];
      if (s) play(st, s[0], { x: o.x, z: o.z }, s[1]);
    });
    // It gathers for a blow: the warning, before the arm comes down.
    const n = k.now?.attacks ?? 0;
    if (k.now && n > st.attacks) play(st, 'kraken-warn', { x: k.now.head.x, z: k.now.head.z });
    st.attacks = n;
  }
  if (r)
    for (const s of r.strikes) {
      if (s.bolt === null || st.seen.has(s)) continue;
      st.seen.add(s);
      const d2 = st.desk ? Math.hypot(s.x - st.desk.ear.x, s.z - st.desk.ear.z) : 0;
      play(st, d2 > FAR_BOLT ? 'thunder-far' : 'thunder', { x: s.x, z: s.z, y: 3 }, { wait: Math.min(4, 0.12 + d2 / SOUND_PACE) });
    }
}

/** What is only now and then: her timbers, the gulls, the yard at work. */
function nowAndThen(st: State, dt: number, e: Empire, signals: Signals): void {
  const d = st.desk!;
  const f = st.now!;
  const v = seaOf(st.stage)?.voyage ?? null;
  const helm = f.scene.helm && v;
  if (helm !== null && helm !== false) {
    const here = { x: v.boat.x, z: v.boat.z, y: 0.6 };
    // The anchor comes up as she takes the helm.
    if (!st.helm) play(st, 'chain', here, { gain: 0.8 });
    st.helm = true;
    if (v.throttle > 0 && st.throttle <= 0) {
      play(st, 'rope', here);
      play(st, 'sail', here, { wait: 0.35 });
    } else if (v.throttle <= 0 && st.throttle > 0) play(st, 'rope', here);
    else if (v.steer !== 0 && st.steer === 0 && f.weather.speed > 0.4 && some(st) < 0.5) play(st, 'creak', here);
    st.throttle = v.throttle;
    st.steer = v.steer;
    st.creakIn -= dt * (0.5 + f.weather.speed + 1.5 * f.weather.rough);
    if (st.creakIn <= 0) {
      st.creakIn = between(st, 6, 15);
      play(st, some(st) < 0.75 ? 'creak' : 'rope', { x: here.x + between(st, -1.5, 1.5), z: here.z + between(st, -1.5, 1.5), y: 0.6 }, { gain: 0.8 + 0.5 * f.weather.rough });
    }
  } else {
    if (st.helm && v) for (const [id, wait] of [['chain', 0], ['rope', 0.5]] as const) play(st, id, { x: v.boat.x, z: v.boat.z }, { wait, gain: 0.9 });
    st.helm = false;
    st.throttle = st.steer = 0;
  }
  // Gulls by day: over the town, and at sea within sight of a pier.
  st.gullIn -= dt;
  if (st.gullIn <= 0) {
    st.gullIn = between(st, 14, 40);
    const pier = seaOf(st.stage)?.pier ?? null;
    const home = !helm || (pier !== null && Math.hypot(pier.x - d.ear.x, pier.z - d.ear.z) < 45);
    if (home && !signals.time.isNight && f.weather.rain < 0.3) play(st, 'gull', { x: d.ear.x + between(st, -12, 12), z: d.ear.z + between(st, -12, 12), y: 4 }, { gain: 0.8 });
  }
  // The wrights: a few strokes, a saw, while a ship is on the slip.
  st.workIn -= dt;
  if (st.workIn <= 0) {
    st.workIn = between(st, 2.4, 5.5);
    if (d.ear.far < 0.75 && !signals.time.isNight)
      for (const y of e.yards()) {
        if (y.building === null) continue;
        const at = cellAt(y.at);
        if (some(st) < 0.22) play(st, 'saw', at);
        else for (let i = 0, n = 2 + Math.floor(some(st) * 3); i < n; i++) play(st, 'hammer', at, { wait: i * 0.42 + 0.05 * some(st), gain: 0.75 + 0.25 * some(st) });
        break;
      }
  }
}

/** The sea, the wind, her bow wave, the rain, the harbour: how loud each is now. */
function bed(st: State): void {
  const d = st.desk!;
  const f = st.now!;
  const w = f.weather, helm = f.scene.helm;
  const pier = seaOf(st.stage)?.pier ?? null;
  const near = pier ? 1 / (1 + (Math.hypot(pier.x - d.ear.x, pier.z - d.ear.z) / 9) ** 2) : 0;
  const close = 1 - 0.55 * d.ear.far;
  d.loop('sea', (helm ? 0.62 : 0.3) * (1 - 0.6 * w.rough) * close);
  d.loop('rough', helm ? 0.85 * w.rough : 0.25 * w.rough * close, 2);
  // (The higher she looks from, the more of it there is.)
  const high = Math.max(d.ear.far, Math.min(1, d.ear.y / 14));
  d.loop('wind', helm ? (0.16 + 0.5 * w.wind + 0.25 * w.storm) * close : 0.05 + 0.2 * w.wind * w.wind + (0.12 + 0.25 * w.wind) * high * high, 1.6);
  d.loop('bow', helm ? 0.75 * Math.min(1, w.speed) ** 1.4 : 0, 0.8);
  // (Sea 41: the storm's comes and goes with its sheets.)
  d.loop('rain', w.patter > 0.03 ? 0.75 * w.patter * close : 0, 1.6);
  d.loop('harbour', near > 0.06 ? 0.55 * near * close : 0, 2);
}

/** The Empire's events: once each. */
function listen(st: State, e: Empire): void {
  const raid = (repelled: boolean): void => void (repelled && st.facts.won());
  st.relit = hearRelit(e, { notes: () => moment(st, 'light'), horn: (at, wait) => play(st, 'horn', at, { wait, gain: 0.8 }) });
  st.offEmpire = [
    st.relit.off,
    ...hearEvents(e, (id, at, o) => play(st, id, at, o), { pier: () => seaOf(st.stage)?.pier ?? null, want: (g) => st.desk?.want(g) }),
    e.on('beaten', () => moment(st, 'won')),
    e.on('joined', () => moment(st, 'won')),
    e.on('chapter', () => moment(st, 'won')),
    e.on('raidEnded', ({ repelled }) => raid(repelled)),
    e.on('traded', () => play(st, 'coin', null, { wait: 0.1 })),
  ];
}

/** Brought near (into the browser's own store), not yet taken up. */
const ahead = (file: string): void => void fetch(`${import.meta.env.BASE_URL}${file}`, { priority: 'low' } as RequestInit).then((q) => q.arrayBuffer()).catch(() => undefined);

function make(st: State): void {
  if (st.desk || !soundOn()) return;
  try {
    st.desk = createDesk();
    st.score = createScore(st.desk);
    st.song = createSong(st.desk);
  } catch {
    // No audio here: the Empire is silent, as Free is.
    st.desk = st.score = st.song = null;
    return;
  }
  quietBed(true);
  quietBlasts(true);
  quietRaid(true);
  st.score.hold(st.room);
  st.desk.want('piano');
  st.desk.want('town');
  st.desk.want('hand');
  st.off.push(hearHands((id, o) => void (empireOf(st.stage) && play(st, id, null, o))));
  st.desk.want('coins');
  // (For tests, pictures and the console, beside the shell's other handles.)
  const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
  if (lc) lc.sound = soundOf(st.stage);
  hearStage(st.stage, { sound: (id, at, o) => play(st, id, at, o), moment: (id) => moment(st, id), loop: (id, level, ease, how) => void (st.room || st.desk?.loop(id, level, ease, how)), soon: (g) => st.desk?.want(g) });
}

export default defineSystem<State>({
  id: 'lights.sound',
  order: 104,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, desk: null, score: null, song: null, facts: readFacts(ctx.stage), now: null, place: null, fight: keepFight(), off: [], empire: null, offEmpire: [],
      seen: new WeakSet(), readIn: 0, creakIn: 5, gullIn: 8, workIn: 3, n: 1 + (Math.abs(ctx.seed) % 99991), throttle: 0, steer: 0, loading: false, gold: null, setAt: -9,
      momentTill: 0, relit: null, small: false, blasts: [], raid: {}, attacks: 0, helmFor: 0, homeFor: 0, fetched: false, ready: false, told: false, hidden: false, room: false,
      late: [], around: createAround((id, at, o) => play(st, id, at, o), () => some(st)), helm: false, blocks: { n: 0, t: -9 }, planted: [],
    };
    states.set(ctx.stage, st);
    if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return st;
    const gesture = (): void => {
      if (!empireOf(st.stage)) return;
      make(st);
      if (st.desk?.ac.state === 'suspended' && !st.hidden) void st.desk.ac.resume().catch(() => undefined);
      if (!st.score) return;
      if (!st.place) {
        const v = seaOf(st.stage)?.voyage;
        earNow(st.desk!.ear);
        const at = v?.helm ? v.boat : st.desk!.ear;
        st.now = st.facts.read(0, ctx.signals, at.x, at.z);
        if (st.now) st.place = keepPlace(st.now.scene);
      }
      st.score.gesture(st.place?.place ?? 'home');
    };
    // Silent while the page is hidden: the whole context stops, and goes on from there.
    const visible = (): void => {
      st.hidden = document.hidden;
      st.score?.hide(st.hidden);
      if (!st.desk) return;
      if (st.hidden) void st.desk.ac.suspend().catch(() => undefined);
      else void st.desk.ac.resume().catch(() => undefined);
    };
    const switched = (ev: Event): void => {
      if ((ev as CustomEvent<boolean>).detail !== false) gesture();
    };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener(SOUND_EVENT, switched);
    st.off.push(
      onGesture(gesture),
      () => document.removeEventListener('visibilitychange', visible),
      () => window.removeEventListener(SOUND_EVENT, switched),
      ctx.signals.on('blockLanded', (c) => {
        st.setAt = ctx.signals.time.seconds;
        block(st, c, true);
      }),
      ctx.signals.on('blockRemoved', (c) => block(st, c, false)),
      mischiefOf(ctx.stage).on((ev) => void (ev.type === 'blast' && st.desk && empireOf(ctx.stage) && townBlast(st, ev))),
      raidsOf(ctx.stage).on((s) => void (st.desk && empireOf(ctx.stage) && raidSound(st, s))),
      onCannonSound(ctx.stage, (s) => {
        if (!st.desk || !empireOf(ctx.stage)) return;
        if (s.type === 'fire') shot(st, s, s.gun ? VOICE[s.gun] : {});
        // (Fighting 40: the biggest speak twice: the shot, and the low weight of it.)
        if (s.type === 'fire' && (s.gun === 'greatgun' || s.gun === 'mortar' || s.gun === 'greatmortar')) play(st, s.gun === 'greatgun' ? 'iron-gun' : 'mortar', s, { gain: s.gun === 'mortar' ? 0.7 : 0.9, rate: s.gun === 'mortar' ? 1 : 0.85 });
        else play(st, s.type === 'hit' ? 'hit-wood' : s.type === 'splash' ? 'splash-big' : 'hit-stone', s, s.type === 'thud' ? { gain: 0.5 } : {});
      }),
    );
    return st;
  },
  sync(st, next) {
    st.facts.land(next.shape.terrain);
    st.around.sync(next);
    if (next.dressing) settle(st, next.shape);
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage);
    if (e !== st.empire) {
      for (const off of st.offEmpire) off();
      st.offEmpire = [];
      st.empire = e;
      st.gold = null;
      if (e) listen(st, e as unknown as Empire);
    }
    const { desk, score } = st;
    if (!e || !desk || !score || st.hidden) return;
    const empire = e as unknown as Empire;
    if (st.room) {
      score.frame(dt, 'home', CALM_NOW, null);
      desk.frame();
      return;
    }
    earNow(desk.ear);
    aboard(st, desk.ear);
    fighting(st, empire);
    catchUp(st, desk);
    st.relit?.step(dt);
    // Bought: her gold went down, and no block was just set for it.
    const gold = empire.gold;
    if (st.gold !== null && gold < st.gold - 0.5 && signals.time.seconds - st.setAt > 0.4 && empire.raiding === null) play(st, 'buy', null);
    st.gold = gold;
    st.readIn -= dt;
    if (st.readIn <= 0) {
      const v = seaOf(st.stage)?.voyage;
      const at = v?.helm ? v.boat : desk.ear;
      st.now = st.facts.read(READ - st.readIn, signals, at.x, at.z);
      if (st.now) {
        st.place ??= keepPlace(st.now.scene);
        st.place.step(READ - st.readIn, st.now.scene);
        st.fight.step(READ - st.readIn, st.now.threat);
        bed(st);
        const her = v ? { x: v.boat.x, z: v.boat.z } : null;
        // (What was told before she could hear it is old news.)
        const news = st.told;
        st.told = true;
        toldNow(empire, her, (id, w, o) => void (news && play(st, id, w, o)), (list, fn) => fresh(st, list, fn), (w) => void (news && blast(st, w)));
        st.around.step(READ - st.readIn, desk, empire, st.now.weather, signals, { helm: st.now.scene.helm, calm: empire.raiding === null });
        // At a helm a while: the sounds of the sea and the first fight's files are brought near, before a foe is.
        st.helmFor = st.now.scene.helm ? st.helmFor + READ : 0;
        st.homeFor = st.now.scene.helm ? 0 : st.homeFor + READ;
        if (st.homeFor > 4 || st.now.weather.storm > 0) desk.want('sky'); // (gulls)
        if (st.homeFor > 3 && empire.raiding === null) for (const g of ['work', 'farm'] as const) desk.want(g);
        // (A raid's are fetched as it sets out, ./told.ts, long before its horn; while one is on, the guns' too.)
        if (empire.raiding !== null) for (const g of ['war', 'guns', 'hits'] as const) desk.want(g);
        if (st.now.scene.helm) {
          desk.want('ship');
          desk.want('guns');
          if (st.now.near !== null || st.now.threat.on) desk.want('hits');
          if (contentOf(empire, missile)?.state()?.aboard) for (const g of ['missile', 'blast'] as const) desk.want(g);
          if (st.now.near === 'boss' || st.helmFor > 5) desk.want('beasts');
          // (The great beasts' are only fetched, and taken up as one is called for: held all voyage they are half of all there is.)
          if (st.helmFor > 5 && !st.ready) {
            st.ready = true;
            for (const g of ['kraken', 'serpent', 'wreck'] as const) ahead(`sound/empire/${g}.mp3`);
          }
          if (st.now.hush) desk.want('dread');
          if (st.helmFor > 10 && !st.fetched) {
            st.fetched = true;
            for (const id of [st.fight.next, 'boss'] as const) for (const p of ['a', 'b'] as const) ahead(fightFile(id, p));
          }
        }
      }
      st.readIn = READ;
    }
    if (!st.now || !st.place) return;
    // (One fight's files at a time: the next one's are not fetched while this one plays.)
    const near = st.now.near === 'boss' ? 'boss' : st.now.near === 'fight' && st.fight.now.phase === 'calm' ? st.fight.next : null;
    score.frame(dt, st.place.place, st.fight.now, near, st.now.hush);
    st.song?.frame(songOf(st.stage));
    // (Told once.)
    st.fight.now.did = null;
    nowAndThen(st, dt, empire, signals);
    desk.frame();
  },
  dispose(st) {
    for (const off of [...st.off, ...st.offEmpire]) off();
    hearStage(st.stage, null);
    states.delete(st.stage);
    if (st.desk) {
      quietBed(false);
      quietBlasts(false);
      quietRaid(false);
    }
    st.song?.dispose();
    st.score?.dispose();
    st.desk?.dispose();
    st.desk = st.score = st.song = null;
  },
});
