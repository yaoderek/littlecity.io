// The opening film's one world, drawn (Slice 09): the night, the storm and the wave are the same sea under the same sky, as ./way.ts
// says they stand at each moment. Nothing is cut: what changes, changes from what it was. Owner: Slice.

import { easeOut, type Eye, hash, hue, lerp, mix3, pose, smooth, unit, type M4, type V3 } from '../../films/ink/maths';
import { seaTold } from '../../films/ink/sea';
import { ball } from '../../films/ink/shapes';
import type { InkStage, Look, Many, Page, Thing } from '../../films/ink/stage';
import { Strokes } from '../../films/ink/strokes';
import { profile, wallAt, Water } from '../../films/ink/water';
import { Puffs } from './clouds';
import { boatM, drawBoat, lampOf, ofBoat, type BoatPose } from './crew';
import { BOLT, EMBER, LAMP, STORM } from './looks';
import { TOWER, type Tower } from './tower';
import { Way } from './eye';
import { DAWN, type Laid, type Moment, run as landing, type Shore } from './landing';
import { FILM } from './beats';
import type { Props } from './trailer';
import { AT, beast, boat, CLOSE, limbs, lived, seas, SLAPS, tide, track, wall } from './way';

/** Its lamp, over the sea. */
export const TOP: V3 = [-330 + 9, 679, -1500 + 3];
const TO_HER = Math.atan2(-TOP[0], -TOP[2]);
/** It has four beams, a quarter turn apart; one pass to the next is this long. Half a beam's angle. */
const APART = 1.1, HALF = 0.125;
const PALE = hue('#ffe9b0'), MIST = hue('#d6b3a4'), TARRED = hue('#7a4636');

/** Where the nearest beam points, off her (radians), at `t`; it slows and stops on what it finds. */
export function beamOff(t: number): number {
  const last = AT.pass[2], w = Math.PI / 2 / APART;
  let a = (t - AT.pass[0]) * w;
  if (t > last - 0.35) a = (last - 0.35 - AT.pass[0]) * w + 0.35 * w * easeOut((t - last + 0.35) / 0.65, 2);
  a = ((((a + Math.PI / 4) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) - Math.PI / 4;
  return a;
}
/** How strong the great lamp burns. */
export function burns(t: number): number {
  // (Twice it sinks and catches; the third time it does not. Never more than three changes of light in a second.)
  const say: readonly (readonly [number, number])[] = [[AT.falter, 1], [AT.falter + 0.11, 0.3], [AT.falter + 0.25, 0.92], [AT.falter + 0.4, 0.18], [AT.falter + 0.51, 0.5], [AT.out, 0]];
  if (t <= AT.falter) return smooth(AT.lit[0], AT.lit[1], t);
  for (let i = 1; i < say.length; i++) if (t < say[i]![0]) return lerp(say[i - 1]![1], say[i]![1], (t - say[i - 1]![0]) / (say[i]![0] - say[i - 1]![0]));
  return 0;
}
/** The lightning: 1 as it strikes to 0. */
const struck = (t: number): number => (t < AT.bolt || t > AT.bolt + 0.75 ? 0 : 1 - 0.75 * smooth(AT.bolt + 0.15, AT.bolt + 0.75, t));

/** The two blows, each its own few drawings (a twenty-fourth of a second each): dark and light alone, and what struck. Dark is always the most of it. */
const BLOWS = [
  { at: AT.blow, kind: 1, turn: -0.62, size: 0.8, x: 0, y: 0 },
  { at: AT.lands, kind: 3, turn: -0.25, size: 0.95, x: 0, y: -0.1 },
] as const;
const INKED = hue('#04060f'), PAPER = hue('#f4f7ff'), HOT = hue('#ff6a1f'), COLD = hue('#2f5c9c');
function blown(t: number, x: number, y: number, aspect: number): Page['impact'] {
  for (const b of BLOWS) {
    const n = Math.floor((t - b.at) * 24 + 1e-4);
    if (n < 0 || n > 1) continue;
    const at = { x: x + b.x, y: y + b.y }, seed = b.kind * 11, size = b.size * Math.min(1, 0.3 + 0.45 * aspect);
    if (n < 1) return { ...at, cut: 0.34, a: INKED, b: PAPER, c: PAPER, blow: [b.kind, b.turn, size * 0.8, seed] };
    if (n < 3) return { ...at, cut: 0.42, a: INKED, b: HOT, c: PAPER, blow: [b.kind, b.turn, size * 1.12, seed + 4] };
    return { ...at, cut: 0.3, a: hue('#070d22'), b: COLD, c: hue('#a9cdf5'), blow: [b.kind, b.turn, size * 1.3, seed + 7] };
  }
  return null;
}

/** Sheets of water before the eye, each thrown by what leads out of one thing and into the next: the bow's; the eye going down to the water; behind the arm that crosses as she is drawn back; the lip's own as they go through it. When, how long either side, the way it goes, how near, how much of it. */
const SHEETS: readonly (readonly [number, number, number, number, number, number])[] = [];
/** Where the sea boils about its arms (from her). */
const BOILS: readonly (readonly [number, number])[] = [[13, -6], [-9, -10], [24, -9], [-17, -8], [4, -4]];
const SUN = unit(TOP), BEHIND = unit([-0.25, 0.62, -0.74]), BEFORE = unit([-0.42, 0.6, 0.68]);
const mixAll = (a: readonly V3[], b: readonly V3[], k: number): V3[] => a.map((x, i) => mix3(x, b[i]!, k));

export class World {
  /** Seconds the sea has rocked her while the film's clock waited: the water never stops. */
  rock = 0;
  private tower: [Thing, M4][] = [];
  /** Its outline, for the morning (./morning.ts). */
  outline: Tower['outline'] | null = null;
  private readonly mist: Many;
  private readonly strokes = new Strokes();
  private readonly water: Water;

  constructor(private readonly ink: InkStage, private readonly props: Props) {
    this.water = new Water(ink);
    const b = ball(2), p = new Puffs();
    // Mist in long banks at the tower's foot and about its shoulders; its head stands clear of them.
    for (let i = 0; i < 150; i++) {
      const band = i % 3, a = hash(i, 1) * 2 - 1, y = [0, 150, 300][band]! + 26 * hash(i, 2), wide = [900, 420, 260][band]!;
      p.add(TOP[0] + a * wide, y, TOP[2] + 150 + 240 * hash(i, 3), [80, 52, 34][band]! * (0.6 + 0.8 * hash(i, 4)), 0.34, i);
    }
    this.mist = ink.many(b.position, null, 8);
    ink.place(this.mist, new Float32Array(p.out), p.count);
  }
  take(o: Tower): void {
    this.outline = o.outline;
    const m = pose(...TOWER.at, TOWER.turn, 0, 0, TOWER.size), q = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) q[c * 4 + r] = m[r]! * o.at[c * 4]! + m[4 + r]! * o.at[c * 4 + 1]! + m[8 + r]! * o.at[c * 4 + 2]! + m[12 + r]! * o.at[c * 4 + 3]!;
    this.tower = [[this.ink.thing(o.packed), q]];
  }
  get has(): boolean {
    return this.outline !== null;
  }
  /** The night is over for good: its tower, and the shadows the great lamp cast, are let go before the beach comes. */
  spent(): void {
    if (!this.tower.length) return;
    for (const [t] of this.tower) this.ink.drop(t);
    this.tower = [];
    this.ink.noShadows();
  }

  /** Where her light stands on the picture just drawn (-1 to 1 each way), and how far off. */
  light: { x: number; y: number; far: number } = { x: 0, y: 0, far: 10 };

  private going: Way | null = null;
  /** The one way of the eye and of her (told again when the beach is found, or the sea has rocked longer). */
  way(shore: Shore | null = this.going?.shore ?? null, laid: Laid | null = this.going?.laid ?? null): Way {
    const g = this.going;
    return g && g.rock === this.rock && g.shore === shore && g.laid === laid ? g : (this.going = new Way(this.rock, shore, laid));
  }
  /** The landing as it stands at `t` (null: she is not on the wave yet). */
  landing(t: number, shore: Shore | null, laid: Laid | null): Moment | null {
    const w = this.way(shore, laid);
    return t < AT.falls ? null : { ...landing(t, shore, laid, this.rock), her: w.her(t), eye: w.eye(t, this.ink.aspect) };
  }
  eye(t: number): Eye {
    return this.way().eye(t, this.ink.aspect);
  }

  /** `run`: the landing (she, the eye and the white water are its). `mirror`: she is drawn the other way round, once her own splash hides that she turns. */
  draw(t: number, run: Moment | null = null, mirror = false, land: Moment['clear'] | null = null): Page {
    const ink = this.ink, props = this.props, rock = this.rock, T = lived(t) + rock, sea = seas(t, rock), w = wall(t), g = tide(t), b: BoatPose = { ...(run?.her ?? this.way().her(t)), mirror: mirror && t >= AT.lands }, lamp = lampOf(b, props), day = run?.day ?? DAWN * smooth(AT.top - 0.3, AT.falls, t), handed = smooth(FILM.touch - 0.3, FILM.hers, t);
    const eye = run?.eye ?? this.eye(t), far = Math.hypot(lamp[0] - eye.eye[0], lamp[1] - eye.eye[1], lamp[2] - eye.eye[2]);
    // The great lamp; and how far the night has gone over to the storm.
    const struckNow = t >= AT.blow && t < AT.lands + 0.21 ? blown(t, 0, 0, ink.aspect) : null, off = beamOff(t), on = burns(t), face = Math.exp(-((off / (HALF * 1.25)) ** 2)) * on, near = Math.exp(-((off / (HALF * 3)) ** 2)) * on;
    const m = smooth(AT.out - 0.25, AT.sail - 0.2, t), fl = struck(t), front = smooth(AT.eye - 0.9, AT.eye + 0.1, t);
    const caught = smooth(AT.lantern, AT.lantern + 0.5, t) * (t < AT.lantern + 0.25 && hash(Math.floor(t * 12), 9) > 0.6 ? 0.4 : 1);
    const dark = hue('#0a1626'), lit = hue('#2c6f78'), S = STORM.look, tint = 0.3;
    const haze = smooth(AT.top - 0.55, AT.top + 0.05, t), reach = lerp(3.8, 7.5, smooth(4, 12, far)) + 8 * smooth(40, 85, far) - 0.6 * smooth(AT.lands, AT.lands + 0.3, t) * smooth(AT.broke + 0.4, AT.falls, t);
    const look: Look = {
      sun: unit(mix3(mix3(SUN, BEHIND, m), BEFORE, front)), lit: mix3(mix3(mix3([0.2, 0.26, 0.4], S.lit, m), [1.5, 1.5, 1.7], fl), [1.04, 1.02, 0.97], day), shade: mix3(mix3(mix3([0.09, 0.12, 0.21], [0.1, 0.1, 0.17], face), S.shade, m), [0.5, 0.63, 0.86], day), deep: mix3([0.03, 0.04, 0.09], S.deep, m), rim: mix3(hue('#22304a'), S.rim, m), rimK: [lerp(0.5, 0.9, m), lerp(0.74, 0.7, m), 0],
      // (From the wave's top the storm's sea goes down behind her into the morning's own mist.)
      airA: mix3(mix3(mix3(dark, mix3(lit, PALE, 0.22), face), hue('#141d38'), m), MIST, haze), airB: mix3(mix3(mix3(hue('#0b1a2c'), hue('#123a4c'), face), hue('#0a1122'), m), MIST, haze), airC: mix3(mix3(mix3(dark, hue('#3b7f84'), face), hue('#141e3a'), m), MIST, haze),
      airFrom: lerp(lerp(lerp(46, 60, m), 190, front), 34, haze), airOver: lerp(lerp(lerp(300, 190, face), 420, m), 95, haze), airLow: lerp(0.55, 0.3, m),
      ember: { at: lamp, reach: reach * caught * (1 - 0.45 * day) * (1 - 0.7 * handed) + 0.01, colour: [1.3, 0.77, 0.36] },
      beam: on > 0 ? { at: TOP, yaw: TO_HER + off, half: HALF, colour: [1.35, 1.2, 0.86], k: on } : null,
    };
    // (An impact frame has no half light.)
    if (struckNow) [look.lit, look.shade, look.deep, look.rimK] = [[2.4, 2.4, 2.4], [0.12, 0.12, 0.12], [0, 0, 0], [1.4, 0.55, 0]];
    const lens = ink.begin(eye, look, T), arms = limbs(t, b);
    const draw = (): void => ink.bent(props.arm, arms, { flesh: m * (1 + smooth(AT.eye, AT.arm - 0.5, t)), tint: STORM.ink, tintK: tint * m + 0.35 * fl });
    if (on > 0 && near > 0.02) ink.shadows([0, 30, -45], 150, () => (draw(), drawBoat(ink, props, b, T)));
    // (Behind the wave, and from right overhead, the tower is not seen.)
    if ((!w || w.tall < 30) && t < AT.arm) ink.things(this.tower, { glow: PALE, glowK: 0.9 * on, ink: 0 });
    draw();
    // (Once she is the game's own hull she is still drawn, and not shown: what is drawn behind her stays behind her.)
    // (By then she has the morning's own colours: what is under the one is what was in the other.)
    drawBoat(ink, props, b, T, handed > 0 ? { glowK: caught, tint: TARRED, tintK: 0.6 * handed } : { glowK: caught });
    if (w) this.water.wall(w, T, smooth(AT.eye - 0.4, AT.eye + 0.2, t));
    if (g) this.water.wall(g, T, 1, false, true);
    if (run?.surge) {
      const s = run.surge, u = t - AT.falls;
      ink.surge({ uSurge: [s.x, s.front, s.high, s.rise], uSurgeK: [s.wide, s.thin, s.edge, s.strand], uSurgeM: [s.front * 0.5 - 8 * smooth(FILM.touch + 0.5, FILM.sand, t), day, 0, 0] });
      // White water off her bow, to both sides, all the way in; and thrown up low about her as she strikes.
      const bow = boatM(b);
      for (let i = 0; i < 3; i++) {
        const k = u / 0.42 + i / 3, n = Math.floor(k), f = k - n, on = smooth(0.6, 1, u) * smooth(FILM.touch - AT.falls + 0.15, FILM.touch - AT.falls - 0.2, u);
        if (on > 0) for (const side of [-1, 1]) this.water.spray(ofBoat(bow, [0.5 * side, 0.1, 1.2]), [0.55 * side, 0.1, -0.25], f * 0.42, 20, 0.12 * on * (1 - f * 0.6), 60 + (n % 7) * 5 + i + side, mix3(hue('#9fb4dc'), hue('#c4dbf5'), day), 0);
      }
      const hit = t - FILM.touch + 0.1;
      const slap = t - FILM.hers + 0.3;
      if (slap > 0 && slap < 0.7) for (let i = 0; i < 4; i++) this.water.spray(ofBoat(bow, [(i % 2 ? 0.7 : -0.7), 0.1, -1.3 + 0.85 * i]), [i % 2 ? 0.25 : -0.25, -0.05, 0.1], slap * 0.62, 40, 0.13 * (1 - smooth(0.34, 0.7, slap)), 120 + i, hue('#c4dbf5'), 0.6);
      // (She comes down off the falling lip into what it has become.)
      const down = u - 0.55;
      if (down > 0 && down < 0.8) for (const side of [-1, 1]) this.water.spray(ofBoat(bow, [0.6 * side, -0.1, 0.4]), [0.7 * side, 0.15, 0.1], down * 0.6, 40, 0.15 * (1 - smooth(0.4, 0.8, down)), 104 + side, mix3(hue('#9fb4dc'), hue('#c4dbf5'), day), 0.5);
      if (hit > 0 && hit < 1.1) for (const side of [-1, 1]) this.water.spray(ofBoat(bow, [0.6 * side, 0, 0.5]), [0.8 * side, 0.05, 0.2], hit * 0.62, 44, 0.1, 90 + side, hue('#c4dbf5'), 0);
    }
    const under = beast(t), wet = smooth(AT.sail - 0.4, AT.sail + 0.6, t) * smooth(8, 16, far) * (1 - smooth(AT.grip + 0.1, AT.grip + 0.6, t)) * 0.8;
    const N = [hue('#050c1a'), hue('#0b1b31'), mix3(hue('#1f3f5c'), hue('#34777c'), near), hue('#cfe0e0')];
    ink.sea({ uSeaC: mixAll(N, STORM.sea.uSeaC, m), uSeaK: [on, lerp(0, track([[AT.speck, 1], [AT.under, 0.55], [AT.lands, 0.55], [AT.top, 1]], t), m) * smooth(AT.wind + 0.4, AT.wind + 0.9, t), lerp(0.5, 0.85, m), lerp(0.2, 0.5, m)], uGlint: PALE, ...seaTold(sea), uHull: [b.at[0], b.at[2], b.yaw, wet], uBeast: under, uBeastC: hue('#02040c') });
    if ((!w || w.tall < 30) && t < AT.arm) ink.puffs(this.mist, { uCloudLit: mix3(mix3(hue('#0b1322'), hue('#b9c3a8'), near), hue('#22305a'), m), uCloudMid: mix3(mix3(hue('#080e1b'), hue('#6f8a8a'), near), hue('#17213f'), m), uCloudShade: mix3(mix3(hue('#060a14'), hue('#36505c'), near), hue('#0e152b'), m), uCloudDeep: hue('#04070f'), uCloudK: [60, 200, 1, 0], uDrift: [t * 2, 0, 0] });
    this.sprays(t, b, day);
    // One sky: the storm's cloud opens at the dead lamp, and turns about it to the end.
    const d: V3 = [TOP[0] - eye.eye[0], TOP[1] - eye.eye[1], TOP[2] - eye.eye[2]], az = Math.atan2(d[0], -d[2]), rise = d[1] / Math.hypot(...d);
    const flash = Math.max(fl * 0.6, track([[AT.wind, 0], [AT.sail, 0.35], [AT.bolt, 0.3], [AT.speck, 0.1], [AT.under, 0.1], [AT.eye, 0.5], [AT.arm, 0.75], [AT.blow, 0.6], [AT.hang, 0.4], [AT.thrown, 0.7], [AT.lands + 1, 0.4], [AT.top, 0.6], [AT.broke, 0.4]], t));
    const night = [mix3(hue('#1a3550'), hue('#4c9090'), face), mix3(hue('#10243c'), hue('#256873'), face), mix3(hue('#091528'), hue('#123f52'), face), mix3(hue('#04070f'), hue('#0a2236'), face), hue('#03050b')];
    // (Not once all of the storm's has opened: nothing of it is seen.)
    if (!run || run.clear.sky < 1 || run.clear.far < 5000) ink.sky({
      ...STORM.sky, uSky: mixAll(night, STORM.sky.uSky, m), uSkyAt: [0.07, 0.22, 0.5, 1], uStars: [...mix3(hue('#8fa3b8'), hue('#3f8088'), face), 0.16], uStorm: [smooth(AT.out - 0.15, AT.sail + 0.4, t), az, rise, flash], uFarSea: mix3(hue('#060b16'), STORM.sky.uFarSea, m),
      uGlow: [az, rise, lerp(0.26, 0.8, face), (0.22 + 0.5 * face) * on], uGlowC: mix3(hue('#5b8f8a'), hue('#ffd67a'), 0.2 + 0.8 * face), uGlowO: mix3(hue('#1b4a58'), hue('#2f8088'), face),
    });
    // The beams, over it all; the lightning; the great lamp, and hers.
    const s = this.strokes.clear();
    if (on > 0) for (let i = 0; i < 4; i++) {
      const a = TO_HER + off + (i * Math.PI) / 2, len = 2600, end: V3 = [TOP[0] + Math.sin(a) * len, TOP[1] - 0.17 * len, TOP[2] + Math.cos(a) * len], k = Math.exp(-(((i === 0 ? off : 1) / 0.2) ** 2));
      s.line(TOP, end, 7, 300, PALE, 0.42 * on * (1 - 0.75 * k), 0.02, 1);
    }
    ink.light(s.data, s.corners, { kind: 1 });
    if (fl > 0) this.bolt([b.at[0] + 50, 470, -300], [b.at[0] - 46, 4, -240], 15, 4 + Math.floor((t - AT.bolt) * 5), smooth(0.35, 0.75, t - AT.bolt));
    this.pours(t, b);
    this.flung(t);
    s.clear();
    if (on > 0) s.halo(TOP, lerp(46, 190, face) * (0.97 + 0.03 * Math.sin(t * 9)), PALE, on, 60);
    const held = caught * (1 - smooth(FILM.hers, FILM.hers + 0.3, t));
    ink.light(s.data, s.corners, { halo: true });
    s.clear();
    if (held > 0) s.halo(lamp, 1.5 * Math.max(0.62, far * 0.04) * (0.94 + 0.06 * Math.sin(T * 17 + t * 6)), mix3(EMBER, LAMP, 0.35), 0.95 * held * (1 - 0.35 * day), 0.2);
    ink.light(s.data, s.corners, { halo: true, kind: 1 });
    const wetted = track([[AT.lands + 0.15, 0], [AT.lands + 0.3, 0.9], [AT.top - 0.4, 0.45], [AT.over, 0], [AT.over + 0.4, 0.5], [AT.falls + 0.5, 0.6], [AT.falls + 1.2, 0]], t);
    for (const [at, half, x, y, near, full] of SHEETS) this.water.sheet(eye, (t - at) / half, [x, y], ink.aspect, at * 10, near, full);
    if (wetted > 0) this.water.lens(eye, t, wetted);
    this.seen(lens.vp, lamp, far);
    return {
      ink: mix3(hue('#010208'), STORM.ink, m), pen: lerp(lerp(1.8, lerp(2.6, 2.1, smooth(4, 14, far)), m), 1.2, handed), inner: lerp(140, 120, m), outer: lerp(2200, 900, m), paper: lerp(lerp(0.06, 0.09, m), 0.012, day), inkDark: 0.96,
      rain: { k: track([[AT.wind, 0], [AT.sail, 0.8], [AT.bow, 0.8], [AT.bolt, 0.7], [AT.speck, 0.5], [AT.under, 0.3], [AT.eye, 0.5], [AT.blow, 0.8], [AT.hang, 0.45], [AT.lands, 0.7], [AT.top, 0.5], [AT.falls + 0.6, 0.35], [AT.falls + 1.3, 0]], t), slant: 0.42, size: 0.95 },
      speed: { k: Math.max(0, track([[AT.sail - 0.05, 0], [AT.sail + 0.1, 0.5], [AT.sail + 0.8, 0], [AT.bow - 0.2, 0], [AT.bow, 0.45], [AT.bow + 0.7, 0], [AT.blow - 0.2, 0], [AT.blow, 0.9], [AT.blow + 0.45, 0], [AT.thrown - 0.15, 0], [AT.thrown + 0.05, 0.8], [AT.lands, 0.5], [AT.lands + 0.7, 0.25], [AT.top - 0.4, 0.1], [AT.over, 0], [AT.over + 0.5, 0.35], [AT.falls + 0.4, 0]], t)), x: 0, y: 0.1, near: 0.85 },
      impact: struckNow ? blown(t, this.light.x, this.light.y, ink.aspect) : null,
      fade: { k: 1 - smooth(0, 0.5, t), colour: hue('#010208') },
      open: run && t >= FILM.under ? { ...run.clear, her: 1 - smooth(FILM.hers, FILM.hers + 0.08, t) } : land ? { ...land, her: 1 } : null,
    };
  }

  private seen(vp: M4, p: V3, far: number): void {
    const q = vp[3]! * p[0] + vp[7]! * p[1] + vp[11]! * p[2] + vp[15]!;
    this.light = { x: (vp[0]! * p[0] + vp[4]! * p[1] + vp[8]! * p[2] + vp[12]!) / q, y: (vp[1]! * p[0] + vp[5]! * p[1] + vp[9]! * p[2] + vp[13]!) / q, far };
  }
  /** Water she throws and sheds: off her bow as it leaves the sea; torn up with her as she is taken; along her side as the wave carries her. What the blow breaks off her is flung with it. */
  private sprays(t: number, b: BoatPose, day: number): void {
    const at = (from: number, long: number, p: () => V3, way: V3, n: number, size: number, seed: number): void => {
      if (t > from && t < from + long) this.water.spray(p(), way, (t - from) * 0.8, n, size, seed);
    };
    const m = boatM(b), two = t;
    at(AT.bow - 0.3, 1.1, () => ofBoat(m, [0, -1.2, -1.4]), [-0.3, 0.5, 0.3], 160, 0.12, 3);
    const z = boat(AT.lands);
    at(AT.lands + 0.12, 0.9, () => [z.at[0] + 1, z.at[1] - 0.6, z.at[2] + 0.4], [0.9, 0.7, 0.5], 170, 0.2, 47);
    if (t > AT.lands + 0.2 && t < AT.falls + 0.2) for (let i = 0; i < 3; i++) {
      const k = (t - AT.lands) / 0.36 + i / 3, n = Math.floor(k), f = k - n;
      this.water.spray(ofBoat(m, [0.35, -0.1, 1.5]), [-0.5, 0.25, 0.75], f * 0.4, 18, 0.1 * (1 - f * 0.6), 60 + (n % 7) * 5 + i);
    }
    // White water torn off the lip as she comes to it, by the wind that is behind her: it leaves the wave where it is thinnest, and is gone over the land.
    if (t > AT.top - 0.9 && t < AT.falls - 0.1) {
      const g = tide(t)!, p = profile(g.curl);
      for (let i = 0; i < 9; i++) {
        const k = (t - AT.top + 0.9) / 0.62 + i * 0.383, n = Math.floor(k), off = 5 + 26 * hash(i, n + 3), at0 = wallAt(g, p, (b.at[0] - g.at[0] + (hash(i, n) > 0.5 ? off : -off)) / g.long, 1), on = smooth(AT.top - 0.9, AT.top - 0.4, t) * smooth(AT.falls - 0.1, AT.falls - 0.6, t);
        this.water.spray([at0[0], at0[1] + 0.4, at0[2]], [0.25, 0.35, 1.5], (k - n) * 0.62, 22, 0.24 * on * Math.sin(Math.PI * (k - n)) ** 0.5, 210 + i + (n % 5) * 11, mix3(hue('#6f8fc4'), hue('#c4dbf5'), day));
      }
    }
    // The sea boils where its arms stand in it; and leaps where one strikes it.
    if (t > AT.coil && t < AT.lands) {
      const [cx, , cz] = boat(AT.grip - 0.13).at;
      for (const [i, [x, z]] of BOILS.entries()) {
        const k = (t - AT.coil) / 0.8 + i * 0.37, n = Math.floor(k);
        if (n > 0) this.water.spray([cx + x, 0.4, cz + z], [0, 0.55, 0.15], (k - n) * 0.75, 46, 0.42, 130 + (n % 5) * 9 + i, hue('#6f8fc4'), 1);
      }
      for (const [x, z, h, , , at0] of CLOSE) at(at0 - 0.02, 0.7, () => [cx + x, b.at[1] + 0.1, cz + z], [0.1, 1, 0.1], 40, 0.02 * h, 170 + h);
      for (const [at0, x, z] of SLAPS) if (t > at0 && t < at0 + 1.1) for (const s of [-1, 1]) this.water.spray([cx + x + s, 0.5, cz + z], [0.5 * s, 1.25, 0.35], (t - at0) * 0.8, 110, 0.55, 150 + s, hue('#6f8fc4'), 1);
    }
    // Planks off her side and the rope of her rig, turning as they fly.
    const u = two - AT.blow + 1 / 12;
    if (u > 0 && u < 1.7) {
      const o = boat(AT.blow).at, list: [Thing, M4][] = [];
      for (let i = 0; i < 13; i++) {
        const v: V3 = [(hash(i, 1) - 0.55) * 9, 3.5 + 6.5 * hash(i, 2), 1.5 + 6 * hash(i, 3) * (i % 4 ? 1 : -0.6)], s = 0.35 + 0.75 * hash(i, 4) ** 2;
        list.push([this.props.plank, pose(o[0] + 0.4 + v[0] * u, o[1] + 1 + v[1] * u - 8 * u * u, o[2] + v[2] * u, i * 2 + u * 5 * (hash(i, 5) - 0.5), i + u * 9 * (hash(i, 6) - 0.3), u * 7 * hash(i, 7), s)]);
      }
      this.ink.things(list, { tint: STORM.ink, tintK: 0.12 });
    }
  }
  /** The way she was thrown, drawn after her: long strokes, and the water she tears along; and the rope of her rig, flung by the blow. */
  private flung(t: number): void {
    const s = this.strokes.clear(), two = Math.floor(t * 24), pale = hue('#eaf2ff'), blue = hue('#6d9ad0'), tan = hue('#c79a5c');
    if (t > AT.thrown - 0.12 && t < AT.lands) for (let i = 0; i < 30; i++) {
      const a = hash(i, 1) * 6.283, r = 0.25 + 1.5 * hash(i, 2), w = 0.03 + 0.06 * hash(i, two), long = 0.04 + 0.08 * hash(i, two + 3), off: V3 = [Math.cos(a) * r, Math.sin(a) * r, 0], p = [w, w + long * 0.5, w + long].map((k) => boat(Math.max(AT.thrown - 0.24, t - k)).at).map((q): V3 => [q[0] + off[0], q[1] + off[1], q[2]]);
      const wide = 0.012 + 0.045 * hash(i, 5) ** 3, c = i % 3 ? pale : blue;
      s.line(p[0]!, p[1]!, wide * 0.7, wide, c, 0.95);
      s.line(p[1]!, p[2]!, wide, 0.004, c, 0.95);
    }
    const u = Math.floor((t - AT.blow) * 12) / 12 + 1 / 12;
    if (t > AT.blow + 0.17 && u < 1.5) {
      const o = boat(AT.blow).at;
      for (let k = 0; k < 2; k++) {
        const at = (i: number): V3 => { const f = i / 12, v = 5 + 3 * f; return [o[0] + (k ? 3.5 : -3) * u + (k ? 1 : -1) * 2.4 * f * Math.min(1, u * 3) + 0.4 * Math.sin(f * 9 + u * 8), o[1] + 1.4 + v * u - 8 * u * u + 0.55 * Math.sin(f * 7 - u * 9 + k), o[2] + 2.5 * u + 0.5 * Math.cos(f * 8 + u * 5)]; };
        for (let i = 0; i < 12; i++) s.line(at(i), at(i + 1), 0.022, 0.022, tan, 1);
      }
    }
    if (s.corners) this.ink.light(s.data, s.corners);
  }
  /** Water running off her as she is lifted: strokes of it, new ones each drawing, broken further down. */
  private pours(t: number, b: BoatPose): void {
    const on = smooth(AT.grip + 0.2, AT.grip + 0.45, t) * (1 - smooth(AT.hang, AT.draw + 0.2, t) * 0.85) * (t < AT.thrown ? 1 : 0);
    if (on <= 0) return;
    const m = boatM(b), s = this.strokes.clear(), two = Math.floor(t * 12), pale = hue('#cfe2fb'), blue = hue('#5d8cc4');
    for (let i = 0; i < 46; i++) {
      if (hash(i, 3) > on) continue;
      const side = i % 2 ? 1 : -1, z = -1.45 + 2.9 * hash(i, 1), p = ofBoat(m, i % 5 ? [side * 0.55 * (1 - 0.3 * Math.abs(z)), 0.05, z] : [0, -0.28, z]), k = (t * (0.9 + 0.7 * hash(i, 5)) + hash(i, 2)) % 1, wide = (0.025 + 0.06 * hash(i, 4) ** 2) * (0.6 + 0.4 * on), top = 7 * k * k, len = 0.5 + 3.4 * k * (0.4 + hash(i, 6));
      const x = p[0] + (hash(two, i) - 0.5) * 0.08, c = i % 3 ? pale : blue;
      s.line([x, p[1] - top, p[2]], [x + 0.05, p[1] - top - len, p[2]], wide, 0.006, c, 0.95);
      if (k < 0.35) s.line([p[0], p[1], p[2]], [x, p[1] - 1.1 - 1.8 * hash(i, 8), p[2]], wide * 1.25, 0.01, c, 0.95);
    }
    this.ink.light(s.data, s.corners);
  }
  private bolt(a: V3, b: V3, wide: number, seed: number, age: number): void {
    const s = this.strokes.clear();
    s.bolt(a, b, wide, BOLT.edge, seed, age, 2, wide * 0.3);
    s.bolt(a, b, wide, BOLT.core, seed, age, 2);
    this.ink.light(s.data, s.corners);
  }
}
