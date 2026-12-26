// An attack from the sea on her town as it is seen (Fighting 30), from its rules (./town-attack.rules.ts) and nothing else:
//
//   its ships      ./ships.draw.ts; the fog, the dark and the red lanterns that come with them: ./fogbank.ts
//   the balls      theirs, a Tower's, a castle's, a Cannon's: the one ball every gun of the Empire fires (a night
//                  raider's burns as it flies), and the one hit, splash and thud (../blast/hit.ts)
//   her Cannons    crewed and turned on them before they are in reach, and fired as the rules fire them (../../../cannon/guns.ts
//                  `laidOn`); one in her own hand fires for her
//   the robbers    their boat, her gold on the deck of the ship that runs with it: ./robbery.draw.ts
//   what breaks    ./harm.ts
//   what is heard  the bell as they are seen, their war drum beating nearer, the horn as they turn away; the calm music silent
//   her people     run in as it begins
//   the Missions   its row while it lasts, leading; the health bar at the helm (../bar)
//
// The word at the top of the screen, "See" and "Sail home" are the interface's (src/ui/lights/works/attack-alert.ts).

import { columnIndex, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { cannonBallMesh, muzzleFlashMesh } from '@/life/cannon/art';
import { laidOn, sound, type GunGuest, type GunGuests } from '@/life/cannon/guns';
import { empireOf } from '@/life/lights/empire';
import { filmHolds } from '@/life/lights/films/hold';
import { Fx, smoke } from '@/life/lights/sea/acts/gun.show';
import { seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { facingCamera } from '@/life/lights/view';
import { flameMesh } from '@/life/mischief/meshes';
import { place } from '@/life/motion/pose';
import { raidsOf } from '@/life/raid/raids';
import type { Board } from '@/life/town/board';
import { num } from '@/i18n';
import { hushAt, soonAt, soundAt } from '../../sound/hooks';
import { addFoeBar } from '../bar/bar';
import { arcAt } from '../blast/arc';
import { hitAt, splashAt, stoneAt, thudAt, warmHits } from '../blast/hit';
import { lookingFrom } from '../sight';
import { filmShown } from '@/life/lights/films/hold';
import { Coming, stagedAttack, tellLamps } from './acting';
import { Fogbank } from './fogbank';
import { Harm } from './harm';
import { RobberyDraw } from './robbery.draw';
import { AttackShips, AWAY, HIDDEN } from './ships.draw';
import lines from './town-attack.lines';
import rules, { SHIPS, type Attack, type Attacker, type AttackBall, type AttackFall, type TownAttack } from './town-attack.rules';

/** Columns from her town within which she sees the dark that comes with them; from a ship of theirs within which its hull is on her bar. */
const SEEN = 75, BAR = 60;
/** Columns from her town within which she is home. */
export const HOME = 45;
/** Seconds between the drum's beats: lying off, coming in, and as they fire. */
const DRUM = { waits: 3.4, comes: 2.2, fires: 1.5 } as const;
/** Her people within this many columns of a ship's aim run in; at most this many are asked at a time. */
const FLEE = { within: 26, every: 0.6, at: 6 } as const;
const BALL = 0.85;

interface Flying {
  h: InstanceHandle;
  flame: InstanceHandle | null;
  from: { x: number; y: number; z: number };
  live: boolean;
}
interface State {
  stage: LifeStage;
  api: TownAttack | null;
  ships: AttackShips;
  robbers: RobberyDraw;
  fog: Fogbank;
  coming: Coming;
  harm: Harm;
  fx: Fx;
  n: number;
  flying: Map<number, Flying>;
  idle: InstanceHandle[];
  idleFlames: InstanceHandle[];
  fell: number;
  id: number | null;
  drumIn: number;
  fleeIn: number;
  turned: boolean;
  /** Seconds since the last was over. */
  after: number;
  lantern: (s: Attacker) => number;
  guests: GunGuest[];
  gunners: GunGuests;
  /** Every ship drawn, a friendly town's too (the same list each frame). */
  all: Attacker[];
  un: (() => void)[];
  m: Mat4;
}

const NONE: Attack['ships'] = [];

function begins(st: State, a: Readonly<Attack>, town: { x: number; z: number }): void {
  st.id = a.id;
  st.turned = false;
  st.drumIn = 1.2;
  warmHits(st.fx);
  // (Their horn first, from out where they are; the bell answers it. A landing's own bell rang for it.)
  soonAt(st.stage, 'war');
  const first = a.ships[0];
  if (a.kind !== 'chase' && first) raidsOf(st.stage).emit({ type: 'horn', x: first.x, z: first.z, long: false });
  if (a.kind !== 'chase') raidsOf(st.stage).emit({ type: 'bell', x: town.x, z: town.z });
}

/** The drum, nearer and louder as they come; the horn as the last of them turns away. */
function hear(st: State, a: Readonly<Attack>, dt: number): void {
  const lead = a.ships.find((s) => s.mode === 'fires') ?? a.ships.find((s) => s.mode === 'comes') ?? a.ships.find((s) => s.mode === 'waits');
  hushAt(st.stage, 'town-attack', !!lead);
  if (!lead) {
    const off = a.ships.find((s) => s.mode === 'leaves');
    if (!st.turned && a.kind !== 'chase' && off && a.wave >= a.waves) {
      st.turned = true;
      raidsOf(st.stage).emit({ type: 'horn', x: off.x, z: off.z, long: true });
    }
    return;
  }
  st.drumIn -= dt;
  if (st.drumIn > 0) return;
  const gap = DRUM[lead.mode as keyof typeof DRUM] ?? 3, loud = a.kind === 'siege' ? 1.25 : 0.9;
  st.drumIn = gap;
  soundAt(st.stage, 'war-drum', { x: lead.x, z: lead.z }, { gain: loud });
  soundAt(st.stage, 'war-drum', { x: lead.x, z: lead.z }, { gain: loud * 0.55, wait: Math.min(0.34, gap * 0.3), rate: 1.08 });
}

/** Everybody in the streets near the harbour runs in; nobody at a gun or a fire does. */
function runIn(st: State, a: Readonly<Attack>, board: Board | null, dt: number): void {
  st.fleeIn -= dt;
  if (st.fleeIn > 0 || !board?.nav) return;
  st.fleeIn = FLEE.every;
  if (!a.ships.some((s) => s.mode === 'comes' || s.mode === 'fires')) return;
  const chain = board.chains.find((c) => c.id === 'raid') ?? board.chains[0];
  if (!chain) return;
  let n = 0;
  for (const p of board.crowd.people) {
    if (p.raider || !p.visible || (p.mode !== 'walk' && p.mode !== 'linger') || p.scuffle || p.leaving || p.shutIn) continue;
    if (p.mode === 'walk' && p.walk && p.walk[p.at]!.kind !== 'move') continue;
    const tag = p.goal?.errand?.tag ?? '';
    if (/^(fire|flee|chase|cannon|rebuild):/.test(tag) || board.plans.get(p)?.chain.id === 'cannon') continue;
    if (!a.ships.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < FLEE.within)) continue;
    const home = board.homeStep(p, { tag: 'flee:home', brisk: true });
    if (!home) continue;
    board.assign(p, { chain, at: 0, steps: [{ ...home, linger: 12 }] });
    if (++n >= FLEE.at) return;
  }
}

function fired(st: State, b: AttackBall, signals: Signals): Flying {
  const d = Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z) || 1, dx = (b.to.x - b.from.x) / d, dz = (b.to.z - b.from.z) / d;
  let from = b.from;
  const gun = b.by === 'cannon' && b.gun !== null ? laidOn(st.stage, st.gunners)?.fired(b.gun, b.to) : null;
  if (gun) from = { x: gun[0], y: gun[1], z: gun[2] };
  else {
    // From its broadside, or the tower's top: a flash, smoke, the bang.
    from = { x: b.from.x + dx * 0.7, y: b.from.y, z: b.from.z + dz * 0.7 };
    st.fx.play('attack-flash', muzzleFlashMesh, 0.13, (_t, m) => place(from.x, from.y, from.z, Math.atan2(dx, dz), 1.3, 1.3, 1.3, m));
    smoke(st, from, dx, dz, signals);
    sound(st.stage, { type: 'fire', x: from.x, y: from.y, z: from.z });
  }
  return {
    h: st.idle.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN),
    flame: b.fire ? (st.idleFlames.pop() ?? st.stage.spawnMesh(flameMesh(1), HIDDEN)) : null,
    from,
    live: true,
  };
}

function balls(st: State, api: TownAttack, signals: Signals): void {
  for (const f of st.flying.values()) f.live = false;
  for (const b of api.balls) {
    let f = st.flying.get(b.id);
    if (!f) st.flying.set(b.id, (f = fired(st, b, signals)));
    f.live = true;
    const p = arcAt({ from: f.from, to: b.to }, Math.min(1, b.age / b.flight));
    f.h.setMatrix(place(p.x, p.y, p.z, 0, BALL, BALL, BALL, st.m));
    if (f.flame) f.flame.setMatrix(facingCamera(p.x, p.y - 0.12, p.z, 0.6 + 0.12 * Math.sin(b.age * 40), st.m));
  }
  for (const [id, f] of st.flying) {
    if (f.live) continue;
    f.h.setMatrix(HIDDEN);
    st.idle.push(f.h);
    if (f.flame) {
      f.flame.setMatrix(HIDDEN);
      st.idleFlames.push(f.flame);
    }
    st.flying.delete(id);
  }
}

function comeDown(st: State, f: AttackFall, a: Readonly<Attack> | null): void {
  const say = (type: 'hit' | 'splash' | 'thud'): void => sound(st.stage, { type, x: f.x, y: f.y, z: f.z });
  if (f.on === 'ship') {
    const kill = a?.ships.some((s) => s.mode === 'sunk' && s.t < 0.3 && Math.hypot(s.x - f.x, s.z - f.z) < 1) ?? false;
    hitAt(st.fx, st.stage, f.x, SEA_Y + 0.6, f.z, { kill });
    return say('hit');
  }
  if (f.stone) {
    stoneAt(st.fx, f.x, f.y, f.z, f.stone);
    return say('thud');
  }
  if (f.on === 'miss') {
    const shape = raidsOf(st.stage).shape;
    const wet = !shape || !(shape.terrain.height[columnIndex(Math.floor(f.x), Math.floor(f.z))]! > 0);
    if (wet) splashAt(st.fx, st.stage, f.x, f.z);
    else thudAt(st.fx, f.x, f.y, f.z);
    return say(wet ? 'splash' : 'thud');
  }
  // On stone or timber: a burst with splinters and dust, and what it breaks comes down.
  hitAt(st.fx, st.stage, f.x, f.y, f.z, { ship: false, kill: false });
  if (f.breaks) thudAt(st.fx, f.x, f.y, f.z);
  say(f.breaks ? 'hit' : 'thud');
  if (!f.breaks || f.cell === null) return;
  if (f.on === 'wall') st.harm.wall(f.cell);
  else st.harm.building(f.cell, f.fire);
}

/** The ships her guns are laid on, in the same objects while the same ones are afloat. */
function guestsOf(st: State): readonly GunGuest[] {
  const a = st.api?.now;
  let n = 0;
  for (const s of a?.ships ?? NONE) {
    if (s.mode === 'sunk' || s.mode === 'leaves') continue;
    const spec = SHIPS[s.kind];
    const g = (st.guests[n] ??= { id: '', x: 0, z: 0, yaw: 0, hull: { bow: 0, stern: 0, halfBeam: 0 } });
    const [fx, fz] = directionOf(s.heading);
    g.id = s.id;
    g.x = s.x;
    g.z = s.z;
    g.yaw = Math.atan2(fx, fz);
    g.hull.bow = spec.long / 2;
    g.hull.stern = -spec.long / 2;
    g.hull.halfBeam = spec.beam / 2;
    n++;
  }
  st.guests.length = n;
  return st.guests;
}

function open(st: State): void {
  st.un.push(
    addTodos(st.stage, () => {
      const a = st.api?.now, at = st.api?.town;
      const l = a?.loot;
      if (l && at) return l.end ? [] : [{ id: 'town-attack', text: lines.line('town-attack.do-loot', { gold: num(l.gold) }), picture: 'cannon', at: Number.isFinite(l.x) ? { x: l.x, z: l.z } : at, hint: lines.line('town-attack.hint-loot'), lead: true }];
      if (!a || !at || a.kind === 'chase' || !a.ships.some((s) => s.mode !== 'sunk' && s.mode !== 'leaves')) return [];
      if (a.by) return [{ id: 'town-attack', text: lines.line('town-attack.do-revenge', { town: a.by.name }), picture: 'cannon', at, hint: lines.line('town-attack.hint-revenge'), lead: true }];
      return [{ id: 'town-attack', text: lines.line(`town-attack.do-${a.kind}`), picture: 'cannon', at, hint: lines.line(`town-attack.hint-${a.kind}`), lead: true }];
    }),
    addFoeBar(st.stage, () => {
      const a = st.api?.now, her = seaOf(st.stage)?.voyage?.boat;
      const town = st.api?.town;
      // (Far off, the line at the top tells of them: ../../../../ui/lights/works/attack-alert.ts.)
      if (!a || !her || !town || (Math.hypot(town.x - her.x, town.z - her.z) > HOME && !(a.loot && Math.hypot(a.loot.x - her.x, a.loot.z - her.z) < BAR))) return null;
      const up = a.ships.filter((s) => s.mode !== 'leaves' && Math.hypot(s.x - her.x, s.z - her.z) < BAR);
      return up.some((s) => s.mode !== 'sunk')
        ? { id: 'town-attack', ships: up.map((s) => ({ id: s.id, name: a.by ? lines.line('town-attack.by-ship', { town: a.by.name }) : lines.line(`town-attack.${s.kind}`), x: s.x, z: s.z, left: Math.max(0, s.hits - s.taken), of: s.hits, sunk: s.mode === 'sunk' })) }
        : null;
    }),
  );
}

/** Theirs, and the ship a town sent to help her. */
function withAlly(st: State, a: Readonly<Attack> | null): readonly Attacker[] {
  if (!a) return NONE;
  if (!a.ally) return a.ships;
  st.all.length = 0;
  st.all.push(...a.ships, a.ally.ship);
  return st.all;
}

export default defineSystem<State>({
  id: 'lights.fighting.town-attack',
  order: 26.5,
  create: (ctx) => {
    const ships = new AttackShips(ctx.stage);
    const st: State = {
      stage: ctx.stage, api: null, ships, robbers: new RobberyDraw(ctx.stage, ships), fog: new Fogbank(ctx.stage), coming: new Coming(), harm: new Harm(ctx.stage), fx: new Fx(ctx.stage), n: 0,
      flying: new Map(), idle: [], idleFlames: [], fell: 0, id: null, drumIn: 0, fleeIn: 0, turned: false, after: Infinity, lantern: (s) => st.ships.lantern(s), guests: [],
      gunners: { ships: () => guestsOf(st), struck: (id) => st.api?.struck(id), hand: (cell) => st.api?.hand(cell) },
      all: [], un: [], m: new Array<number>(16).fill(0),
    };
    return st;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage), api = e ? contentOf(e, rules) : null;
    if (!api) return;
    if (st.api !== api) {
      st.api = api;
      if (st.un.length === 0) open(st);
      const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
      if (lc) lc.townAttack = api;
    }
    const a = api.now;
    laidOn(st.stage, a ? st.gunners : null);
    if (a && api.town && st.id !== a.id) begins(st, a, api.town);
    else if (!a && st.id !== null) {
      st.id = null;
      hushAt(st.stage, 'town-attack', false);
    }
    // (After it is over the last go down in sight, and the rest sail off into the haze.)
    st.after = a ? 0 : st.after + dt;
    const filmed = stagedAttack(st.stage) !== null, seen = st.coming.step(a, st.stage, dt, seaOf(st.stage)?.voyage?.solid ?? null);
    tellLamps(st.stage, withAlly(st, seen));
    st.ships.step(withAlly(st, seen ?? (st.after < AWAY ? api.last : null)), st.after, dt, signals);
    st.robbers.frame(filmed ? null : a ?? (st.after < AWAY ? api.last : null), st.after, dt, signals);
    const from = a || st.fog.up ? lookingFrom(st.stage) : null, at = api.town;
    // (A film that shows them to her far off brings the view to their dark, and away from it.)
    const near = !!from && (!at || Math.hypot(from.x - at.x, from.z - at.z) < SEEN);
    st.fog.step(seen, near ? 1 : filmed ? filmShown() : 0, st.lantern, dt, signals, filmed ? filmShown() : 0);
    balls(st, api, signals);
    for (const f of api.falls) {
      if (f.n <= st.fell) continue;
      st.fell = f.n;
      comeDown(st, f, a ?? api.last);
    }
    if (a) hear(st, a, dt);
    if (a && !filmHolds()) {
      runIn(st, a, raidsOf(st.stage).board, dt);
    }
    st.harm.frame(dt);
    st.fx.step(dt);
  },
  dispose(st) {
    laidOn(st.stage, null);
    hushAt(st.stage, 'town-attack', false);
    st.robbers.release();
    st.ships.release();
    st.fog.release();
    st.fx.release();
    for (const f of st.flying.values()) {
      f.h.release();
      f.flame?.release();
    }
    for (const h of [...st.idle, ...st.idleFlames]) h.release();
    for (const u of st.un) u();
  },
});
