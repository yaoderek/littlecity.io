// The races as they are seen (Sea 44), drawn from ./race.ts: the gates' buoys (the next one gilded), the captains' boats each under
// her own sails with her captain at the helm, the arches of rock over a course, the rocks that fall on it (dust and pebbles from the
// ledge, a shadow growing on the water, then the rock), the lee of a boat ahead, and paper over a winner. Drawn only while she (or the
// builder's eye) is near. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf, drawingOf, hullGap, hullOf, mastheadOf, type HullBox } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { shipWake, wakeRing } from '@/life/lights/sea/wake.show';
import { hitAt, joltShip, splashAt } from '@/life/lights/fighting/blast/hit';
import { lookingFrom } from '@/life/lights/fighting/sight';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { seaOf } from '@/life/lights/sea/show';
import { billowSails } from '@/life/lights/ships/billow';
import { soundAt } from '@/life/lights/sound/hooks';
import { rough } from '@/life/lights/view';
import { Walker } from '@/life/lights/walker';
import { empireOf } from '@/life/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { fly, mulInto, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { canvasOfDye } from '@/parts/actors/ships/empire/canvas';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { dustPuffMesh, powderSmokeMesh, swivelGunMesh } from '@/parts/lights/battle';
import { BOARD, wayAt, type Course } from './courses';
import { DOCK } from './dock';
import { raceOf, type Drawn, type RaceShown } from './race';
import { MawDrawn } from './maw.draw';
import { LongDrawn } from './long.show';
import { isLong, type LongTick } from './long.run';
import type { LongCourse } from './long.course';
import { waveSwellOf } from '@/life/lights/fighting/wonder-fights/swell';
import { archMesh, boulderMesh, buoyMesh, scrapMesh, shadowMesh, streakMesh, trophyMesh, wayMesh } from './race.meshes';
import rules from './race.rules';
import { RACE, type Rock, type Sailed } from './run';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const NEAR = 130;
/** Arrowheads on the water, at most. */
const WAY = 16;

interface Buoy {
  gate: number;
  x: number;
  z: number;
  /** Nudged off its place. */
  ox: number;
  oz: number;
  yaw: number;
  look: 'left' | 'right' | 'start';
  h: InstanceHandle;
  gilt: InstanceHandle | null;
}
interface Boat {
  d: Drawn;
  body: ShipBody;
  man: Walker;
  yaw: number;
  wake: number;
  swell: Swell;
  scale: number;
  /** An armed captain's gun, and the way it points. */
  gun: InstanceHandle | null;
  aim: number;
  gurgle: number;
}
interface Lump {
  rock: Rock;
  h: InstanceHandle;
  shade: InstanceHandle;
  dust: number;
  sank: boolean;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  course: Course | null;
  buoys: Buoy[];
  boats: Map<string, Boat>;
  arches: InstanceHandle[];
  lumps: Lump[];
  trophies: InstanceHandle[];
  /** Arrowheads on the water, to the next two gates. */
  way: InstanceHandle[];
  maw: MawDrawn | null;
  long: LongDrawn | null;
  streak: number;
  home: number;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
  /** Rivals whose sinking was shown. */
  lost: WeakSet<Sailed>;
}

function clearCourse(st: State): void {
  for (const b of st.buoys) {
    b.h.release();
    b.gilt?.release();
  }
  st.buoys.length = 0;
  for (const l of st.lumps) {
    l.h.release();
    l.shade.release();
  }
  st.lumps.length = 0;
  for (const h of st.way) h.release();
  st.way.length = 0;
  st.maw?.release();
  st.maw = null;
  st.long?.release();
  st.long = null;
  st.course = null;
}
function clearAll(st: State): void {
  clearCourse(st);
  for (const b of st.boats.values()) {
    b.body.release();
    b.man.release();
    b.gun?.release();
  }
  st.boats.clear();
  for (const a of st.arches) a.release();
  st.arches.length = 0;
}

/** A gate's two buoys, the red to the left of the way through. */
function layCourse(st: State, c: Course): void {
  st.course = c;
  c.gates.forEach((g, gate) => {
    let at = 0, near = Infinity;
    c.line.forEach((p, i) => {
      const d = Math.hypot(p.x - g.x, p.z - g.z);
      if (d < near - 0.4) [near, at] = [d, i];
    });
    const [ux, uz] = g.u ?? wayAt(c.line, gate === 0 ? Math.max(at, 1) : at);
    for (const s of [-1, 1] as const) {
      const look = gate === 0 ? 'start' : s < 0 ? 'left' : 'right';
      st.buoys.push({ gate, x: g.x - uz * g.half * s, z: g.z + ux * g.half * s, ox: 0, oz: 0, yaw: 0, look, h: st.stage.spawnMesh(buoyMesh(look), HIDDEN), gilt: null });
    }
  });
}

function drawBuoys(st: State, r: RaceShown, dt: number, t: number, signals: Signals): void {
  const run = r.run?.over ? null : r.run, next = run?.next?.gate ?? -1, then = run ? (run.marks[run.done + 1]?.gate ?? -1) : -1, box: HullBox = { x: 0, z: 0, heading: 0, long: 1.3, beam: 1.3 };
  const hulls: HullBox[] = r.boats.map((d) => ({ x: d.boat.x, z: d.boat.z, heading: d.boat.heading, long: hullOf(d.kind)[0], beam: hullOf(d.kind)[1] }));
  if (r.her) hulls.push(r.her);
  st.buoys.forEach((b, i) => {
    b.ox -= b.ox * Math.min(1, dt * 0.8);
    b.oz -= b.oz * Math.min(1, dt * 0.8);
    for (const h of hulls) {
      if (Math.abs(h.x - b.x) > 6 || Math.abs(h.z - b.z) > 6) continue;
      // (Pushed out to the side it lies on, till the hull has gone by.)
      const [fx, fz] = directionOf(h.heading);
      for (let k = 0; k < 6; k++) {
        box.x = b.x + b.ox;
        box.z = b.z + b.oz;
        if (hullGap(box, h) > 0.05) break;
        const side = (box.x - h.x) * -fz + (box.z - h.z) * fx < 0 ? -1 : 1;
        b.ox += -fz * side * 0.3;
        b.oz += fx * side * 0.3;
      }
    }
    const w = signals.wind(b.x, b.z), lean = Math.min(0.5, Math.hypot(b.ox, b.oz) * 0.25), gilt = b.gate === next && b.look !== 'start', big = b.gate === next ? 1.5 + Math.sin(t * 4) * 0.05 : b.gate === then ? 1.35 : 1.15;
    fly(b.x + b.ox, SEA_Y + Math.sin(t * 1.5 + i * 1.7) * 0.06, b.z + b.oz, Math.atan2(-w.dirZ, w.dirX) + Math.sin(t * 0.9 + i) * 0.12, Math.sin(t * 1.2 + i * 2) * 0.06, Math.sin(t * 1.05 + i) * 0.08 + lean, big, st.m);
    if (gilt) b.gilt ??= st.stage.spawnMesh(buoyMesh(b.look, true), HIDDEN);
    b.h.setMatrix(gilt ? HIDDEN : st.m);
    b.gilt?.setMatrix(gilt ? st.m : HIDDEN);
  });
}

function drawBoats(st: State, r: RaceShown, dt: number, t: number, signals: Signals): void {
  for (const [who, b] of st.boats) if (!r.boats.some((d) => d.who === who && d.kind === b.d.kind)) {
    b.body.release();
    b.man.release();
    b.gun?.release();
    st.boats.delete(who);
  }
  r.boats.forEach((d, i) => {
    let b = st.boats.get(d.who);
    if (!b) {
      const g = drawingOf(d.kind as Parameters<typeof drawingOf>[0]), body = new ShipBody(st.stage, g.hull as ConstructorParameters<typeof ShipBody>[1], 0, HIDDEN, 1, { style: EMPIRE_STYLE.hers });
      body.recloth(canvasOfDye(d.dye));
      const [fx, fz] = directionOf(d.boat.heading);
      st.boats.set(d.who, (b = { d, body, man: new Walker(st.stage, 0x5ace + i * 41, i + 7), yaw: Math.atan2(fx, fz), wake: 0, swell: { heave: 0, roll: 0, pitch: 0 }, scale: g.scale, gun: null, aim: 0, gurgle: 0 }));
    }
    b.d = d;
    const s = r.run?.rivals.find((q) => q.boat === d.boat) ?? null, sunk = s && s.sunk !== null ? r.run!.t - s.sunk : -1;
    const { body } = b, boat = d.boat, [fx, fz] = directionOf(boat.heading), way = Math.min(1, Math.abs(boat.speed) / 3.5);
    // (Set down somewhere else at once, at a start: her head goes with her.)
    let turn = Math.atan2(fx, fz) - b.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    b.yaw += Math.abs(turn) > 0.6 ? turn : turn * Math.min(1, dt * 8);
    const w = signals.wind(boat.x, boat.z), sin = Math.sin(b.yaw), cos = Math.cos(b.yaw), lee = w.dirX * cos - w.dirZ * sin;
    body.setAll(r.run?.rivals.some((q) => q.boat === boat) || way > 0.05 ? 1 : 0.3);
    body.trim(dt, { lee, along: w.dirX * sin + w.dirZ * cos, strength: w.strength }, 0.8);
    swellAt(t, 0.61 + i * 0.27, 1.5, w.strength * (1 + way), b.swell);
    const mid = ((body.rig.bow + body.rig.stern) / 2) * b.scale, toss = waveSwellOf(st.stage, boat.x, boat.z, b.yaw);
    fly(boat.x - sin * mid, SEA_Y + b.swell.heave * 0.5 + toss.heave, boat.z - cos * mid, b.yaw, b.swell.pitch * 0.5 - way * 0.03 + toss.pitch, b.swell.roll * 0.5 + Math.sign(lee || 1) * way * 0.18 + toss.roll, b.scale, st.m);
    if (sunk >= 0) {
      // Beaten: she heels over, settles by the stern and is gone, her captain left waving in the water.
      const u = Math.min(1, sunk / RACE.sinks), e = u * u;
      fly(boat.x - sin * mid, SEA_Y + b.swell.heave * 0.5 - e * 5.2, boat.z - cos * mid, b.yaw, -0.75 * Math.min(1, u * 1.5), 0.55 * Math.min(1, u * 2), b.scale, st.m);
      if (u < 1 && (b.gurgle -= dt) <= 0) {
        b.gurgle = rough() ? 0.5 : 0.25;
        splashAt(st.fx, st.stage, boat.x + Math.sin(t * 7) * 1.2, boat.z + Math.cos(t * 5) * 1.2, 0.7);
        wakeRing(st.stage, boat.x, boat.z, 0.8, 3, 1.6);
      }
    }
    body.pose(st.m, Math.atan2(w.dirX, w.dirZ), 1);
    billowSails(body, st.m, b.scale, w.dirX * sin + w.dirZ * cos, w.strength, way, dt, t, 61 + i);
    // Her captain, aft at the tiller; home first, both arms up.
    const [cx, y, back] = [...body.rig.crew].sort((p, q) => p[2] - q[2])[0] ?? [0, 0.62, body.rig.stern + 0.75], m = st.m;
    if (r.run && s?.rival.gun) {
      // Her gun, on the bow, turned at whom she can see.
      const to = r.her && r.run.aims(s, r.her, () => false) ? Math.atan2(r.her.x - boat.x, r.her.z - boat.z) - b.yaw : 0, off = Math.atan2(Math.sin(to - b.aim), Math.cos(to - b.aim));
      b.aim += off * Math.min(1, dt * 3);
      b.gun ??= st.stage.spawnMesh(swivelGunMesh(), HIDDEN);
      b.gun.setMatrix(mulInto(st.m2, st.m, place(0, y, body.rig.bow - 1, b.aim, 1.15, 1.15, 1.15, st.m3)));
    } else b.gun?.setMatrix(HIDDEN);
    b.man.still = sunk >= 0 ? 'wave' : r.run?.over && r.run.rivals.some((q) => q.boat === boat && q.time !== null) ? 'cheer' : way > 0.1 ? 'ready' : i % 2 ? 'look' : 'wave';
    b.man.at({ x: m[0]! * cx + m[4]! * y + m[8]! * back + m[12]!, y: m[1]! * cx + m[5]! * y + m[9]! * back + m[13]!, z: m[2]! * cx + m[6]! * y + m[10]! * back + m[14]! }, b.yaw);
    if (sunk > 0.8) b.man.at({ x: boat.x - sin * 1.6, y: SEA_Y - 0.42 + Math.sin(t * 2.2 + i) * 0.07, z: boat.z - cos * 1.6 }, b.yaw + Math.sin(t * 0.7) * 0.4);
    b.man.update(dt);
    if ((b.wake -= dt) <= 0 && way > 0.12 && sunk < 0 && !isLong(r.run)) {
      b.wake = 0.32;
      shipWake(st.stage, boat.x, boat.z, Math.atan2(fx, fz), 4.2, way);
    }
  });
}
function puff(st: State, x: number, y: number, z: number, size: number, k: number, delay = 0): void {
  const a = k * 2.4;
  st.fx.play(k % 2 ? 'race-dust' : `race-smoke${k % 4}`, k % 2 ? dustPuffMesh : () => powderSmokeMesh(k % 4), 1.3, (t, m) => {
    const s = Math.max(0.01, size * (0.5 + t) * (1 - Math.max(0, t - 0.55) * 2.2));
    place(x + Math.cos(a) * t * 1.1, y - t * 1.6, z + Math.sin(a) * t * 1.1, a, s, s, s, m);
  }, delay);
}

function drawRocks(st: State, r: RaceShown, dt: number, t: number): void {
  const rocks = r.run?.rocks ?? [];
  for (const rock of rocks) if (!st.lumps.some((l) => l.rock === rock)) {
    const look = Math.round(rock.fall.x + rock.fall.z) % 3;
    st.lumps.push({ rock, h: st.stage.spawnMesh(boulderMesh(look), HIDDEN), shade: st.stage.spawnMesh(shadowMesh(), HIDDEN), dust: 0, sank: false });
  }
  for (let i = st.lumps.length - 1; i >= 0; i--) {
    const l = st.lumps[i]!, { fall: f } = l.rock, m = st.m;
    if (!rocks.includes(l.rock)) {
      l.h.release();
      l.shade.release();
      st.lumps.splice(i, 1);
      continue;
    }
    const [fx, fy, fz] = f.from, y0 = SEA_Y + fy, seat = SEA_Y + f.r * 0.32, spin = f.x + f.z;
    if (!l.rock.down) {
      const u = Math.max(0, (l.rock.t - RACE.told) / RACE.falls), told = Math.min(1, l.rock.t / RACE.told);
      // Told: it shudders on its ledge, dust and pebbles run from under it, and its shadow grows on the water.
      if ((l.dust -= dt) <= 0 && u === 0) {
        l.dust = rough() ? 0.3 : 0.14;
        const k = Math.floor(t * 9);
        puff(st, fx + (f.x - fx) * 0.12, y0 - 0.3, fz + (f.z - fz) * 0.12, 0.9 + told * 0.9, k);
        st.fx.play('race-pebble', () => boulderMesh(0), 0.95, (q, o) => {
          const s = 0.13 + (k % 3) * 0.05;
          place(fx + (f.x - fx) * (0.1 + q * 0.4) + Math.sin(k) * 0.6, Math.max(SEA_Y - 0.4, y0 + 0.4 * q - 8 * q * q), fz + (f.z - fz) * (0.1 + q * 0.4) + Math.cos(k * 2) * 0.6, k + q * 6, s, s, s, o);
        });
      }
      const shake = u === 0 ? Math.sin(t * 46) * 0.07 * told : 0, x = fx + (f.x - fx) * u + shake, z = fz + (f.z - fz) * u - shake;
      fly(x, y0 + 0.5 + 1.1 * u - (y0 + 1.6 - seat) * u * u, z, spin + u * 1.6, u * 2.6, u * 1.9, f.r, m);
      l.h.setMatrix(m);
      const s = f.r * (0.45 + 0.65 * told) * (1 + (u === 0 ? Math.sin(t * 9) * 0.04 : 0));
      place(f.x, SEA_Y + 0.07, f.z, 0, s, 1, s, m);
      l.shade.setMatrix(m);
    } else {
      const since = l.rock.t - RACE.told - RACE.falls, bob = Math.exp(-since * 2.2) * Math.cos(since * 9) * 0.35, sink = l.rock.gone > 0 ? (l.rock.gone / 3) ** 1.6 * (f.r * 1.6 + 0.4) : 0;
      if (l.rock.gone > 0 && !l.sank) {
        l.sank = true;
        soundAt(st.stage, 'sinking', { x: f.x, z: f.z }, { gain: 0.35, rate: 1.3 });
      }
      if (sink > 0 && (l.dust -= dt) <= 0) {
        l.dust = 0.35;
        wakeRing(st.stage, f.x, f.z, f.r * 0.8, 2.4, 1.3);
      }
      fly(f.x, seat - bob - sink, f.z, spin + 1.6, 2.6 + bob * 0.2, 1.9, f.r, m);
      l.h.setMatrix(m);
      l.shade.setMatrix(HIDDEN);
    }
  }
}

/** The way to the next two gates: arrowheads of gold on the water along the line, running on, paler past the first of them. */
function drawWay(st: State, r: RaceShown, t: number): void {
  const run = r.run, a = run && !run.over ? run.next : null, last = run?.marks[run.done + 1] ?? a, line = run?.course.line;
  let n = 0;
  const lay = (line: readonly { x: number; z: number }[], at: number, end: number, first: number, most: number): void => {
    const from = Math.max(at + 1.4, 0), to = Math.min(end, from + most);
    for (let s = Math.ceil(from) + ((t * 1.6) % 1) - 1; s < to && n < WAY * 2; s += 1) {
      if (s < from) continue;
      const i = Math.min(line.length - 2, Math.floor(s)), u = s - i, p = line[i]!, q = line[i + 1]!;
      // (Grown in before her and gone at the far gate; none under a buoy's line.)
      const k = Math.min(1, (s - from) / 1.2, (to - s) / 1.2) * (s > first ? 0.62 : 1);
      const h = (st.way[n++] ??= st.stage.spawnMesh(wayMesh(), HIDDEN));
      h.setMatrix(place(p.x + (q.x - p.x) * u, SEA_Y + 0.1, p.z + (q.z - p.z) * u, Math.atan2(q.x - p.x, q.z - p.z), Math.max(0.01, k), 1, Math.max(0.01, k), st.m));
    }
  };
  if (isLong(run) && !run.over) {
    // (Where the way parts both are marked, till she has taken one.)
    const c = run.course.short, w = run.path();
    lay(w.line, w.i, w.line.length - 1, w.i + 9, WAY);
    if (run.short === null && run.at > c.from - 12 && run.at < c.from + 6) lay(c.line, Math.max(-1.4, run.at - c.from - 1.4), c.line.length - 1, 99, Math.max(4, run.at + WAY - c.from));
  } else if (run && a && last && line) lay(line, run.at, last.at, a.at, WAY);
  for (; n < st.way.length; n++) st.way[n]!.setMatrix(HIDDEN);
}

/** Someone's boat beaten: heard, and its wreck's splash. */
function drawSunk(st: State, r: RaceShown): void {
  for (const s of r.run?.rivals ?? []) if (s.sunk !== null && !st.lost.has(s)) {
    st.lost.add(s);
    soundAt(st.stage, 'sinking', { x: s.boat.x, z: s.boat.z }, { gain: 0.9 });
    hitAt(st.fx, st.stage, s.boat.x, SEA_Y + 0.8, s.boat.z);
    splashAt(st.fx, st.stage, s.boat.x, s.boat.z, 1.6);
  }
}

/** What came of the race's last ticks: a rock breaking off, one down, someone struck. */
function drawTicks(st: State, r: RaceShown): void {
  for (const k of r.ticks) {
    if (isLong(r.run) && st.long) st.long.tick(r.run, k as LongTick);
    for (const q of k.told) soundAt(st.stage, 'hit-stone', { x: q.fall.from[0], z: q.fall.from[2], y: q.fall.from[1] }, { gain: 0.9, rate: 0.8 });
    for (const q of k.down) {
      const f = q.fall;
      splashAt(st.fx, st.stage, f.x, f.z, 1.7);
      for (let i = 0; i < (rough() ? 2 : 5); i++) splashAt(st.fx, st.stage, f.x + Math.cos(i * 1.26) * f.r * 1.3, f.z + Math.sin(i * 1.26) * f.r * 1.3, 0.6);
      wakeRing(st.stage, f.x, f.z, f.r, 5, 2.2);
      soundAt(st.stage, 'splash-big', { x: f.x, z: f.z }, { gain: 1.1 });
      soundAt(st.stage, 'crumble', { x: f.x, z: f.z }, { gain: 0.6 });
      joltShip(st.stage, f.x, f.z, 1.4);
    }
    for (const s of k.struck) {
      const b = s === 'her' ? r.her : s.boat;
      if (b) hitAt(st.fx, st.stage, b.x, SEA_Y + 0.8, b.z);
    }
  }
  r.ticks.length = 0;
}

/** The lee of a boat ahead: white streaks running back along her sides. */
function drawLee(st: State, r: RaceShown, dt: number): void {
  const lee = r.run?.lee ?? 0, h = r.her;
  if (!h || lee < 0.25 || (r.run?.t ?? 0) < 0 || (st.streak -= dt) > 0) return;
  st.streak = 0.07;
  const k = Math.floor((r.run!.t * 14.3) % 97), side = k % 2 ? 1 : -1, [fx, fz] = directionOf(h.heading), yaw = Math.atan2(fx, fz), out = h.beam / 2 + 0.3 + (k % 5) * 0.16, y = SEA_Y + 0.25 + (k % 4) * 0.32;
  st.fx.play('race-streak', streakMesh, 0.42, (t, m) => {
    const a = 3.4 - t * 6.2, s = Math.sin(t * Math.PI);
    place(h.x + fx * a - fz * side * out, y, h.z + fz * a + fx * side * out, yaw, 0.6 + s, 1, 0.5 + s * 0.9, m);
  });
}

function drawWin(st: State, r: RaceShown): void {
  if (st.home === r.home.n) return;
  st.home = r.home.n;
  const h = r.her;
  if (!h || r.home.place > 3) return;
  for (let i = 0; i < (rough() ? 16 : 44); i++) {
    const a = i * 2.399, o = 0.6 + (i % 9) * 0.38, up = 4.4 + (i % 7) * 0.5;
    st.fx.play(`race-scrap${i % 5}`, () => scrapMesh(i), 3 + (i % 5) * 0.25, (t, m) => {
      const rise = 1 - (1 - Math.min(1, t * 3.4)) ** 3;
      fly(h.x + Math.cos(a) * o * (0.4 + rise + t * 0.7), SEA_Y + 0.8 + up * rise - Math.max(0, t - 0.2) * (up + 1), h.z + Math.sin(a) * o * (0.4 + rise + t * 0.7), a + t * 9, t * 11 + i, t * 7, t > 0.9 ? Math.max(0.01, (1 - t) * 13) : 1.3, m as Mat4);
    }, (i % 6) * 0.05);
  }
}

/** A gold medal's pennant each at her masthead, wherever she sails. */
function drawTrophies(st: State, t: number, signals: Signals): void {
  const v = seaOf(st.stage)?.voyage, e = empireOf(st.stage), golds = e && v?.helm ? (contentOf(e, rules)?.golds ?? 0) : 0, head = v ? (mastheadOf(v.craft.kind) ?? 3) : 0;
  while (st.trophies.length > golds) st.trophies.pop()!.release();
  while (st.trophies.length < golds) st.trophies.push(st.stage.spawnMesh(trophyMesh(), HIDDEN));
  if (!v || !golds) return;
  const w = signals.wind(v.boat.x, v.boat.z);
  st.trophies.forEach((h, i) => {
    fly(v.boat.x, SEA_Y + head - 0.35 - i * 0.42, v.boat.z, Math.atan2(-w.dirZ, w.dirX) + Math.sin(t * 2.3 + i) * 0.16, 0, Math.sin(t * 3.1 + i) * 0.08, 1, st.m);
    h.setMatrix(st.m);
  });
}

export default defineSystem<State>({
  id: 'lights.sea.race',
  order: 49,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), course: null, buoys: [], boats: new Map(), arches: [], lumps: [], trophies: [], way: [], maw: null, long: null, streak: 0, home: 0, m: [...HIDDEN], m2: [...HIDDEN], m3: [...HIDDEN], lost: new WeakSet() }),
  update(st, dt, signals) {
    const r = raceOf(st.stage), from = lookingFrom(st.stage), t = signals.time.seconds;
    drawTrophies(st, t, signals);
    st.fx.step(dt);
    if (!r || !from || (!r.run && Math.hypot(DOCK.x - from.x, DOCK.z - from.z) > NEAR)) {
      if (st.boats.size || st.course) clearAll(st);
      return;
    }
    if (!st.arches.length) for (const c of BOARD) c.arches.forEach((a, i) => {
      const dx = a.b.x - a.a.x, dz = a.b.z - a.a.z;
      st.arches.push(st.stage.spawnMesh(archMesh(Math.hypot(dx, dz), a.high, a.thick, i + 1), fly((a.a.x + a.b.x) / 2, SEA_Y, (a.a.z + a.b.z) / 2, Math.atan2(-dz, dx))));
    });
    if (st.course !== r.course) {
      clearCourse(st);
      if (r.course) layCourse(st, r.course);
    }
    if (st.course) drawBuoys(st, r, dt, t, signals);
    drawBoats(st, r, dt, t, signals);
    drawRocks(st, r, dt, t);
    if (isLong(r.run)) (st.long ??= new LongDrawn(st.stage, r.course as LongCourse)).draw(r.run, t, dt);
    drawWay(st, r, t);
    if (r.run?.maw || st.maw) (st.maw ??= new MawDrawn(st.stage, st.fx)).draw(r.run?.maw ?? null, r.her ?? from, t, dt);
    drawSunk(st, r);
    drawTicks(st, r);
    drawLee(st, r, dt);
    drawWin(st, r);
  },
  dispose(st) {
    clearAll(st);
    for (const h of st.trophies) h.release();
    st.fx.release();
  },
});
