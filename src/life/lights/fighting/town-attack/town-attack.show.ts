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

import type { Empire } from '@/empire/lights-api';
import { columnIndex, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { isGun } from '@/core/guns';
import { FORT } from './town';
import { aimRingMesh, cannonBallMesh, muzzleFlashMesh } from '@/life/cannon/art';
import { laidOn, sound, type GunGuest, type GunGuests } from '@/life/cannon/guns';
import { empireOf } from '@/life/lights/empire';
import { filmHolds } from '@/life/lights/films/hold';
import { Fx, smoke } from '@/life/lights/sea/acts/gun.show';
import { seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { facingCamera } from '@/life/lights/view';
import { readySmall } from '@/life/lights/fighting/blast/small/small.show';
import { smallNuke } from '@/life/lights/sea/mortar/mortar.show';
import { flameMesh, smokeMesh } from '@/life/mischief/meshes';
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
/** (Fighting 40) A Mortar's shell, against the same ball. */
const SHELL = 2.6;

interface Flying {
  h: InstanceHandle;
  flame: InstanceHandle | null;
  /** (Fighting 40) A shell's ring on the water, and when its last puff was. */
  ring?: InstanceHandle;
  puff?: number;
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
  idleRings: InstanceHandle[];
  fell: number;
  id: number | null;
  drumIn: number;
  fleeIn: number;
  turned: boolean;
  /** Seconds since the last was over. */
  after: number;
  /** The last seen under way. */
  was: Readonly<Attack> | null;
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
  const gun = b.by !== 'them' && isGun(b.by) && b.gun !== null ? laidOn(st.stage, st.gunners)?.fired(b.gun, b.to) : null;
  if (gun) from = { x: gun[0], y: gun[1], z: gun[2] };
  else {
    // From its broadside, or the tower's top: a flash, smoke, the bang.
    const out = b.by === 'seafort' ? FORT.out : 0.7;
    from = { x: b.from.x + dx * out, y: b.from.y, z: b.from.z + dz * out };
    st.fx.play('attack-flash', muzzleFlashMesh, 0.13, (_t, m) => place(from.x, from.y, from.z, Math.atan2(dx, dz), 1.3, 1.3, 1.3, m));
    smoke(st, from, dx, dz, signals);
    sound(st.stage, { type: 'fire', x: from.x, y: from.y, z: from.z });
  }
  // (Fighting 40) A shell's whistle, falling with it.
  if (b.radius !== undefined) soundAt(st.stage, 'ball-past', { x: b.to.x, z: b.to.z }, { gain: 1.2, rate: 0.62, wait: Math.max(0, b.flight - 1) });
  return {
    h: st.idle.pop() ?? st.stage.spawnMesh(cannonBallMesh(), HIDDEN),
    flame: b.fire ? (st.idleFlames.pop() ?? st.stage.spawnMesh(flameMesh(1), HIDDEN)) : null,
    from,
    live: true,
  };
}

/**
 * (Fighting 40) A Mortar's shell: high up and over, smoke behind it, and where it will come down a white ring on the water
 * closing on the spot as it falls. (White: red on the water is theirs, coming down on her.)
 */
function shell(st: State, f: Flying, b: AttackBall, u: number): void {
  readySmall(st.stage);
  const d = Math.hypot(b.to.x - f.from.x, b.to.z - f.from.z), high = 3 + d * 0.34;
  const at = (k: number): [number, number, number] => [f.from.x + (b.to.x - f.from.x) * k, f.from.y + (b.to.y - f.from.y) * k + 4 * k * (1 - k) * high, f.from.z + (b.to.z - f.from.z) * k];
  const [x, y, z] = at(u);
  f.h.setMatrix(place(x, y, z, u * 6, SHELL, SHELL, SHELL, st.m));
  if (b.age - (f.puff ?? -1) > 0.08) {
    f.puff = b.age;
    st.fx.play('town-shell-trail', () => smokeMesh(false, 1, 2), 0.8, (t, m) => {
      const s = 0.2 * (1 + t) * (1 - t);
      place(x, y + t * 0.2, z, 0, s, s, s, m);
    });
  }
  f.ring ??= st.idleRings.pop() ?? st.stage.spawnMesh(aimRingMesh(), HIDDEN);
  // (The ring's own is 1.5 across.)
  const r = (b.radius! / 0.75) * (0.35 + 0.65 * (1 - u) ** 0.7) * Math.min(1, b.age * 5);
  f.ring.setMatrix(place(b.to.x, SEA_Y + 0.07, b.to.z, 0, r, 1, r, st.m));
}

function balls(st: State, api: TownAttack, signals: Signals): void {
  for (const f of st.flying.values()) f.live = false;
  for (const b of api.balls) {
    if (b.age < 0) continue;
    let f = st.flying.get(b.id);
    if (!f) st.flying.set(b.id, (f = fired(st, b, signals)));
    f.live = true;
    const u = Math.min(1, b.age / b.flight);
    if (b.radius !== undefined) {
      shell(st, f, b, u);
      continue;
    }
    const p = arcAt({ from: f.from, to: b.to }, u), size = BALL * (b.by === 'greatgun' ? 1.6 : b.by === 'longgun' ? 1.2 : 1);
    f.h.setMatrix(place(p.x, p.y, p.z, 0, size, size, size, st.m));
    if (f.flame) f.flame.setMatrix(facingCamera(p.x, p.y - 0.12, p.z, 0.6 + 0.12 * Math.sin(b.age * 40), st.m));
  }
  for (const [id, f] of st.flying) {
    if (f.live) continue;
    f.h.setMatrix(HIDDEN);
    st.idle.push(f.h);
    if (f.ring) {
      f.ring.setMatrix(HIDDEN);
      st.idleRings.push(f.ring);
    }
    if (f.flame) {
      f.flame.setMatrix(HIDDEN);
      st.idleFlames.push(f.flame);
    }
    st.flying.delete(id);
  }
}

function comeDown(st: State, f: AttackFall, a: Readonly<Attack> | null): void {
  const say = (type: 'hit' | 'splash' | 'thud'): void => sound(st.stage, { type, x: f.x, y: f.y, z: f.z });
  if (f.radius !== undefined) {
    const e = empireOf(st.stage);
    soundAt(st.stage, 'blast', { x: f.x, z: f.z }, { gain: 0.9, rate: 0.9 });
    if (e) smallNuke(st, { x: f.x, z: f.z, foes: f.foes ?? [], radius: f.radius }, e as Partial<Pick<Empire, 'foes'>>);
    return say('splash');
  }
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
      flying: new Map(), idle: [], idleFlames: [], idleRings: [], fell: 0, id: null, drumIn: 0, fleeIn: 0, turned: false, after: Infinity, was: null, lantern: (s) => st.ships.lantern(s), guests: [],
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
    if (a) st.was = a;
    const filmed = stagedAttack(st.stage) !== null, seen = st.coming.step(a, st.stage, dt, seaOf(st.stage)?.voyage?.solid ?? null);
    tellLamps(st.stage, withAlly(st, seen));
    // (Fighting 47) Only that of the last seen under way, and of it only what goes down: nothing is left lying there that its
    // rules know no more. (Fighting 48) Those that sail off do so in the rules (`offs`), till she sees them no more.
    const off = !a && (st.after < AWAY || api.offs.length > 0) && st.was !== null && api.last === st.was ? st.was : null;
    st.ships.step(seen ? (api.offs.length ? [...withAlly(st, seen), ...api.offs] : withAlly(st, seen)) : [...withAlly(st, off).filter((s) => s.mode === 'sunk' && !api.offs.includes(s)), ...api.offs], dt, signals);
    st.robbers.frame(filmed ? null : a ?? off, api.offs.some((s) => s.id === off?.loot?.ship) ? 0 : st.after, dt, signals);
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
      f.ring?.release();
    }
    for (const h of [...st.idle, ...st.idleFlames, ...st.idleRings]) h.release();
    for (const u of st.un) u();
  },
});
