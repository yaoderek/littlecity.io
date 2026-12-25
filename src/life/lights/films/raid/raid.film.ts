// The first attack from the sea on her town (Slice 06, for Fighting 30). Owner: Slice. It plays as they are first seen, so it
// is her warning: they still lie off when she has her hands back, with every second of their coming left to her.
//
//   0 to 2.3 s    low on the water: a bank of mist, and out of it the first prow, and another either side of it
//   2.3 to 4.1 s  the shore of her town: its people turn, one after another, and look; the alarm bell is rung
//   4.1 to 5.9 s  over their heads and out: the water between, and what is coming over it
//
// Told from where the first of them will lie, ahead being the way they come from. The ships and the mist are the film's own
// (the attack's drawing), and the attack stands still meanwhile: nothing comes near her town while it plays.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { fly, place } from '@/life/motion/pose';
import { raidsOf } from '@/life/raid/raids';
import { cached } from '@/parts/lights/art';
import { bellShape } from '@/parts/monuments/openings';
import type { PoseName } from '@/parts/people/pose';
import { PALETTE } from '@/style/palette';
import { stageAttack } from '../../fighting/town-attack/acting';
import { FOG, LAMP, wash } from '../../fighting/town-attack/fogbank';
import { AttackShips } from '../../fighting/town-attack/ships.draw';
import rules, { SHIPS, type Attacker, type AttackerKind } from '../../fighting/town-attack/town-attack.rules';
import lines from '../../fighting/town-attack/town-attack.lines';
import { HOME } from '../../fighting/town-attack/town-attack.show';
import { lookingFrom } from '../../fighting/sight';
import { soundAt } from '../../sound/hooks';
import { appView, inJob, mapK } from '../../view';
import { Walker } from '../../walker';
import { defineFilm, type FilmKit, type Place } from '../film';
import { pointOf, type Frame, type Shot, type V3 } from '../shots';
import { quiet } from '../calm';
import { highest, shoreOf, type Shore } from './shore';

const CUT = { shore: 2.3, out: 4.1, end: 5.9 } as const;
/** It begins only with this many seconds of their coming left to her. */
const LEFT = 5;
/** How far off the first of them is as it begins, at the most and the least (columns), and its pace. */
const FAR = { most: 20, least: 13, pace: 1.7 } as const;
/** Where each comes, beside the first and behind it. */
const LINE = [[0, 0], [-5.4, 2.6], [5.6, 3.4], [-10.6, 6]] as const;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

const frameOf = (at: Place): Frame => ({ ...at, side: 1 });
const now = (k: FilmKit) => contentOf(k.empire, rules)?.now ?? null;

/** Open water from the first's station out along its way in (columns). */
function lane(k: FilmKit, at: Place): number {
  let far = 0;
  for (let h = 2; h <= FAR.most + 3; h++) {
    const [x, , z] = pointOf(frameOf(at), [0, 0, h]);
    if (k.voyage.solid(x, z)) break;
    far = h;
  }
  return Math.max(FAR.least, Math.min(FAR.most, far - 3));
}
/** A place in the world as the frame tells it. */
function told(at: Place, x: number, y: number, z: number): V3 {
  const [fx, fz] = directionOf(at.heading), dx = x - at.x, dz = z - at.z;
  return [dz * fx - dx * fz, y - SEA_Y, dx * fx + dz * fz];
}
const shoreFor = (stage: LifeStage, at: Place): Shore => {
  const [fx, fz] = directionOf(at.heading);
  return shoreOf(stage, at.x, at.z, [-fx, -fz]);
};

function shots(k: FilmKit, at: Place): readonly Shot[] {
  const s = lane(k, at), end = s - FAR.pace * CUT.shore, { bell: b, out: [ux, uz] } = shoreFor(k.stage, at);
  // (To the side where no hull of hers lies.)
  const free = (a: number): boolean => {
    const [x, , z] = pointOf(frameOf(at), [a, 0, s - 12]);
    return !k.voyage.solid(x, z) && k.voyage.hulls().every((h) => Math.hypot(h.x - x, h.z - z) > h.long / 2 + 1.4);
  };
  const a = free(2.4) ? 2.4 : -2.4;
  /** By the bell: `out` to sea of it, `side` along the shore, `up` over its ground. */
  const by = (out: number, side: number, up: number): V3 => told(at, b.x + ux * out - uz * side, b.y + up, b.z + uz * out + ux * side);
  const back = 3.1, over = Math.max(b.y + 1.5, highest(k.stage, b.x - ux * (back + 1), b.z - uz * (back + 1), b.x, b.z) + 0.9) - b.y;
  return [
    {
      till: CUT.shore,
      from: { eye: [a, 0.75, s - 12.5], at: [0, 1.5, s], fov: 40 },
      to: { eye: [a * 0.85, 0.65, s - 12.9], at: [0, 1.45, end], fov: 38 },
    },
    {
      till: CUT.out,
      from: { eye: by(2.05, 0.75, 0.6), at: by(0, 0, 0.44), fov: 46 },
      to: { eye: by(1.75, 0.55, 0.54), at: by(0, 0, 0.46), fov: 46 },
    },
    {
      till: CUT.end,
      move: 'rest',
      from: { eye: by(-back, -0.7, over), at: [0, 0.6, s - FAR.pace * CUT.out - 6], fov: 38 },
      to: { eye: by(-back + 0.7, -0.8, over + 0.2), at: [0, 0.7, s - FAR.pace * CUT.end], fov: 33 },
    },
  ];
}

/** The posts the alarm bell hangs between, their feet at the origin; the bell's pivot. */
const PIVOT = 0.7;
const frameMesh = (): MeshData =>
  cached('film-alarm-frame', () => {
    const b = new MeshBuilder({ ink: 'film-alarm' });
    b.setColor(PALETTE.wood).setInk('post');
    for (const s of [-1, 1]) b.box([s * 0.24 - 0.03, 0, -0.03], [s * 0.24 + 0.03, 0.78, 0.03]);
    b.setInk('beam').box([-0.33, PIVOT + 0.02, -0.035], [0.33, PIVOT + 0.09, 0.035]);
    return b.build();
  });
const bellMesh = (): MeshData =>
  cached('film-alarm-bell', () => {
    const b = new MeshBuilder({ ink: 'film-alarm-bell' });
    b.setColor(PALETTE.yellow).setInk('bell');
    bellShape(b);
    return b.build();
  });

/** The bank they come out of: it lies where it is, and turns over slowly. */
class Bank {
  private readonly balls: { h: InstanceHandle; x: number; z: number; y: number; size: number; thick: number }[] = [];
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  constructor(stage: LifeStage, f: Frame, s: number, night: boolean, dry: (x: number, z: number) => boolean) {
    const hues = night ? ['#8f8fb4', '#a9a3c2'] : ['#f6eeea', '#e9e2ea'];
    for (let row = 0; row < 4; row++) for (const way of [1, -1]) for (let i = way > 0 ? 6 : 5; i >= 0 && i < 13; i += way) {
      const j = row * 13 + i, r = (n: number): number => ((Math.sin(j * 12.99 + n * 78.2) * 43758.5) % 1 + 1) % 1;
      const [x, , z] = pointOf(f, [(i - 6) * 2.7 + (r(1) - 0.5) * 1.6, 0, s - 2.4 + row * 2 + r(2) * 1.2]);
      // (From the middle out, to the first land: against a cliff each ball would show its edge.)
      if ([[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, c]) => dry(x + a!, z + c!))) break;
      const size = 1.9 + r(3) * 1.1 + row * 0.35;
      this.balls.push({ h: stage.spawnMesh(wash(hues[j % 2]!), HIDDEN), x, z, y: SEA_Y + size * (0.28 + r(4) * 0.3), size, thick: 0.34 + 0.1 * row });
    }
  }
  step(t: number): void {
    this.balls.forEach((b, i) => {
      const s = b.size * (1 + 0.05 * Math.sin(t * 0.6 + i));
      b.h.setMatrix(place(b.x + 0.4 * Math.sin(t * 0.35 + i * 1.7), b.y, b.z, 0, s * 1.7, s * 0.62, s * 1.4, this.m));
      b.h.setParams(b.thick, i * 0.17, FOG, 0);
    });
  }
  release(): void {
    for (const b of this.balls) b.h.release();
  }
}

/** Lights in the dark: each a small bright one and a wide one round it, that flicker. */
class Lights {
  private readonly all: InstanceHandle[] = [];
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  constructor(stage: LifeStage, private readonly n: number, near: string, wide: string) {
    for (let i = 0; i < n * 2; i++) this.all.push(stage.spawnMesh(wash(i % 2 ? wide : near), HIDDEN));
  }
  put(i: number, x: number, y: number, z: number, size: number, k: number, t: number): void {
    if (i >= this.n) return;
    for (const wide of [0, 1]) {
      const r = size * (wide ? 5 : 1) * (1 + 0.07 * Math.sin(t * 9.1 + i * 2 + wide) + 0.05 * Math.sin(t * 15.7 + i)), h = this.all[i * 2 + wide]!;
      h.setMatrix(k > 0.01 ? place(x, y, z, 0, r, r, r, this.m) : HIDDEN);
      h.setParams((wide ? 0.35 : 0.95) * k, 0, LAMP, 0);
    }
  }
  release(): void {
    for (const h of this.all) h.release();
  }
}

/** One of theirs, as the attack's drawing takes it. */
const actor = (kind: AttackerKind, i: number, heading: number): Attacker => ({
  id: `film-raid-${i}`, kind, wave: 0, x: 0, z: 0, heading, mode: 'comes', hits: SHIPS[kind].hits, taken: 0, shots: 0, load: 0, turned: 0, t: 0, way: SHIPS[kind].pace, held: 0, spared: 0, reach: 0, at: { x: 0, z: 0, from: { x: 0, z: 0 } },
});

export default defineFilm({
  id: 'raid',
  name: () => lines.line('town-attack.seen-shelling'),
  titled: (k) => {
    const a = now(k);
    return a && a.kind !== 'chase' ? lines.line(`town-attack.seen-${a.kind}`) : null;
  },
  seconds: CUT.end,
  named: 4.3,
  still: 5.2,
  sided: false,
  due(k) {
    const api = contentOf(k.empire, rules), a = api?.now, town = api?.town, s = a?.ships[0], from = lookingFrom(k.stage);
    if (!a || !town || !s || !from || a.fired || a.lead - a.t < LEFT || a.ships.some((q) => q.mode !== 'waits' || q.taken > 0)) return null;
    // She is home, in the town or at the helm off it, and nothing else has her hands.
    if (Math.hypot(from.x - town.x, from.z - town.z) > HOME || mapK() > 0.5 || (k.voyage.helm ? !quiet(k) : inJob())) return null;
    const at = { x: s.at.x, z: s.at.z, heading: headingOf(s.at.from.x - s.at.x, s.at.from.z - s.at.z) };
    return shoreFor(k.stage, at).bare ? null : at;
  },
  // (Seen again: her ship lies to one side, clear of their way.)
  her(at, k) {
    for (const p of [[9, 0, 1], [-9, 0, 1], [7, 0, -3], [-7, 0, -3]] as const) {
      const [x, , z] = pointOf(frameOf(at), p);
      if (!k.voyage.solid(x, z) && !k.voyage.solid(x + 2, z) && !k.voyage.solid(x - 2, z) && !k.voyage.solid(x, z + 2) && !k.voyage.solid(x, z - 2)) return { x, z, heading: at.heading + 60 };
    }
    return at;
  },
  shots,
  open(k, f) {
    const { stage, voyage } = k, s = lane(k, f), shore = shoreFor(stage, f), a = now(k), boat = voyage.boat as { speed: number }, speed = boat.speed;
    boat.speed = 0;
    stageAttack(stage, true);
    const kinds = a ? a.ships.slice(0, LINE.length).map((q) => q.kind) : (['brig', 'brig', 'brig'] as AttackerKind[]);
    // (Where an island is in one's way it is left out.)
    const cast = kinds.flatMap((kind, i) => {
      for (let h = s + LINE[i]![1] + 2; h > s - FAR.pace * CUT.end; h -= 2) {
        const [x, , z] = pointOf(f, [LINE[i]![0], 0, h]);
        if (i > 0 && voyage.solid(x, z)) return [];
      }
      return [{ q: actor(kind, i, f.heading + 180), line: LINE[i]! }];
    });
    const theirs = cast.map((c) => c.q), ships = new AttackShips(stage), red = new Lights(stage, a?.kind === 'night' ? theirs.length : 0, '#ffb27a', '#ff5a2a'), lamp = new Lights(stage, shore.bare ? 0 : 1, '#ffe2a0', '#ffb45a'), bank = new Bank(stage, f, s, a?.kind === 'night', (x, z) => voyage.solid(x, z));
    const { bell: b, out: [ux, uz] } = shore, m: Mat4 = new Array<number>(16).fill(0), yaw = Math.atan2(ux, uz);
    const posts = shore.bare ? null : stage.spawnMesh(frameMesh(), place(b.x, b.y, b.z, yaw, 1, 1, 1, m));
    const bell = shore.bare ? null : stage.spawnMesh(bellMesh(), HIDDEN);
    /** The ringer by the bell, the rest about it: they stand to the town and turn as the bell is heard. */
    const people = shore.bare ? [] : [{ x: b.x + uz * 0.42 - ux * 0.05, y: b.y, z: b.z - ux * 0.42 - uz * 0.05 }, ...shore.people].map((p, i) => ({ p, w: new Walker(stage, 0x4a1d + i * 71, i + 3, i === 3), when: CUT.shore + 0.15 + i * 0.16, turn: i % 2 ? 2.3 : -2.0 }));
    let drum = 0.25, rung = false;
    return {
      ready() {
        const view = appView() as { aheadAt?(x: number, z: number, reach?: number): void; aheadWhole?(): boolean } | undefined;
        view?.aheadAt?.(f.x, f.z, 36);
        return view?.aheadWhole?.() ?? true;
      },
      step(t: number, dt: number, signals: Signals) {
        for (const { q, line } of cast) {
          const [x, , z] = pointOf(f, [line[0], 0, s + line[1] - FAR.pace * t]);
          q.x = x;
          q.z = z;
        }
        theirs.forEach((q, i) => red.put(i, q.x, Math.max(ships.lantern(q), SEA_Y + 0.4), q.z, 0.3, 1, t));
        // (A lantern on the bell's post, after dark.)
        lamp.put(0, b.x + uz * 0.33 + ux * 0.06, b.y + PIVOT - 0.14, b.z - ux * 0.33 + uz * 0.06, 0.045, signals.time.isNight ? 1 : signals.time.isDusk ? 0.6 : 0, t);
        ships.step(theirs, 0, dt, signals);
        bank.step(t);
        if (t > drum) {
          drum += 1.5;
          const at = { x: theirs[0]!.x, z: theirs[0]!.z };
          soundAt(stage, 'drum', at, { gain: 1 });
          soundAt(stage, 'drum', at, { gain: 0.55, wait: 0.34, rate: 1.08 });
        }
        if (!rung && t >= CUT.shore - 0.15) {
          rung = true;
          raidsOf(stage).emit({ type: 'bell', x: b.x, z: b.z });
        }
        const ringing = t > CUT.shore - 0.15 ? Math.sin((t - CUT.shore) * 10.5) : 0;
        bell?.setMatrix(fly(b.x, b.y + PIVOT, b.z, yaw + Math.PI / 2, 0.75 * ringing, 0, 1.25, m));
        people.forEach(({ p, w, when, turn }, i) => {
          const u = Math.max(0, Math.min(1, (t - when) / 0.28)), face = yaw + turn * (1 - u * u * (3 - 2 * u));
          w.still = i === 0 ? RINGS : u < 1 ? 'stand' : LOOKS[i % LOOKS.length]!;
          w.at(p, i === 0 ? Math.atan2(b.x - p.x, b.z - p.z) : face);
          w.update(dt);
        });
      },
      evening: () => 0,
      close() {
        ships.release();
        bank.release();
        red.release();
        lamp.release();
        posts?.release();
        bell?.release();
        for (const { w } of people) w.release();
        stageAttack(stage, false);
        boat.speed = speed;
      },
    };
  },
});

const RINGS: PoseName = 'hammer';
const LOOKS: readonly PoseName[] = ['look', 'hat', 'look', 'cover'];
