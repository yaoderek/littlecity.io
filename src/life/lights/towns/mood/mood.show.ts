// How a town takes it (Neighbours 10), as it is seen from the helm. Owner: Neighbours.
//
//   people       a few of them stand on the pier's end as she comes by (come and gone out of her sight, NEAR). Fired on, they
//                run up into the town while its bell rings, and stay in till it is calm; thanking her, or made up with, they wave.
//   its words    said by the town there and then, in its own voice (../voices): once each, never over and over.
//   its guns     on their stone batteries, looking out to sea; fired on, a bar over each and a red mark over the nearest, turned to her, kicking back at each shot (./mood.rules.ts; their
//                balls and their smoke are the duel's), and out to sea again after. Its ships are ./guards.show.ts's. All lost, the town is hers: "Haverstock conquered".
//   the mission  while it fights her: what of it is left, the row leading to the nearest.
//
// Its flag is ./../start.ts's, its name on the maps the map's (src/ui/lights/index.ts `mapTowns`).

import { translation } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import type { Deed, DeedWhat } from '@/empire/lights/neighbours/memory';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { voiceKey, type Moment } from '@/empire/lights/neighbours/voices';
import { contentOf } from '@/empire/lights/shared/content';
import { drawCannon } from '@/gen/cannon/draw';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { t } from '@/i18n';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import { addFoeBar, type BarFoe } from '@/life/lights/fighting/bar/bar';
import { say as sayWon } from '@/life/lights/fighting/conquest/conquest.show';
import conquestLines from '@/life/lights/fighting/conquest/conquest.lines';
import { hitAt } from '@/life/lights/fighting/blast/hit';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import type { WorldTown } from '@/world/big/towns';
import { townsAtSea, type Spot, type TownPier } from '../hail';
import voices from '../voices/voices.lines';
import { Walker, type Pt } from '../../walker';
import { GunMark } from './gun-mark';
import lines from './mood.lines';
import moodRules, { MOOD } from './mood.rules';

/** Columns from her within which a town's people are out, and past which they are gone; how many; seconds of calm before they come out again. */
const NEAR = [38, 46] as const;
const PEOPLE = 4;
const CALM = 25;
const RUN = 1.9;
/** Seconds a line is held; the bell's strokes; seconds before a town says the same thing again. */
const LIFE = 4.6;
const BELL = [0, 0.45, 0.9, 1.6, 2.05, 2.5] as const;
const SAME = 40;
/** The gun: its size, columns it kicks back, radians a second it turns. */
const GUN = { size: 1.75, kick: 0.22, slew: 1.4 } as const;

const WORDS: Readonly<Record<DeedWhat, Moment>> = { first: 'first', again: 'again', sorry: 'sorry', thanks: 'thanks', quits: 'quits', 'once-more': 'more' };
const BAD: ReadonlySet<DeedWhat> = new Set<DeedWhat>(['first', 'again']);

/** The battery: a round of pale stone, wider at its foot, a parapet round its top open to the gun, steps of darker courses. */
const batteryMesh = (): MeshData => cached('towns-battery', () => {
  const b = new MeshBuilder({ ink: 'towns-battery' });
  const h = MOOD.high, r = MOOD.wide;
  b.with({ color: PALETTE.stone, ink: 'wall' }, () => b.lathe([[r * 1.14, -0.4], [r * 1.12, 0], [r, h - 0.3]], { segments: 14 }));
  b.with({ color: PALETTE.rock, ink: 'foot' }, () => b.lathe([[r * 1.24, -0.4], [r * 1.22, 0.22], [r * 1.1, 0.26]], { segments: 14 }));
  b.with({ color: PALETTE.rock, ink: 'lip' }, () => b.lathe([[r, h - 0.3], [r * 1.12, h - 0.2], [r * 1.12, h], [0, h]], { segments: 14 }));
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    b.with({ color: PALETTE.stone, ink: `merlon${i}` }, () => b.at(translation(Math.cos(a) * r * 0.98, h, Math.sin(a) * r * 0.98), () => { b.rotateY(-a); b.box([-0.11, 0, -0.2], [0.11, 0.24, 0.2]); }));
  }
  return b.build();
});

const gunMesh = (): MeshData => cached('towns-pier-gun', () => {
  const b = new MeshBuilder({ ink: 'towns-pier-gun' });
  drawCannon(b, { seed: 3, color: 0, noBalls: true });
  return b.build();
});

/** What a town says, its name to it. */
export const says = (town: string, moment: Moment, vars: Record<string, string> = {}): string => voices.line('voices.says', { town, line: t(voiceKey(town, moment), vars) });

interface Folk {
  town: WorldTown;
  pier: TownPier;
  mode: 'out' | 'in' | 'comes';
  calm: number;
  waves: number;
}

interface Drawn {
  base: InstanceHandle;
  /** Null: blown to pieces. */
  gun: InstanceHandle | null;
  town: string;
  /** Which way is the sea, for a gun at peace. */
  out: number;
  yaw: number;
  shot: number;
  kick: number;
}

interface State {
  stage: LifeStage;
  seen: WeakSet<Deed>;
  said: Map<string, number>;
  walkers: Walker[];
  folk: Folk | null;
  guns: Map<string, Drawn>;
  t: number;
  /** Towns taken by force already told of. */
  told: number;
  unbar: () => void;
  untake: () => void;
  fx: Fx;
  mark: GunMark;
  m: number[];
}

const side = (i: number): number => (i % 2 ? 0.24 : -0.24);
/** The unit way down a pier toward its end. */
function way(p: TownPier): { x: number; z: number } {
  const a = p.up[0] ?? p.head, dx = p.head.x - a.x, dz = p.head.z - a.z, d = Math.hypot(dx, dz);
  return d > 1e-6 ? { x: dx / d, z: dz / d } : { x: 0, z: 1 };
}
const beside = (s: Spot, i: number, w: { x: number; z: number }): Pt => ({ x: s.x - w.z * side(i), y: s.y, z: s.z + w.x * side(i) });
/** Where each stands: two at the pier's end, two a step behind. */
const standOf = (p: TownPier, i: number): Pt => beside(i < 2 ? p.head : (p.up[0] ?? p.head), i, way(p));

function comeOut(st: State, f: Folk): void {
  const w = way(f.pier);
  f.mode = 'out';
  for (let i = 0; i < PEOPLE; i++) {
    const k = st.walkers[i]!;
    k.still = 'stand';
    k.pace = 0.8 + i * 0.04;
    const down = f.pier.up.slice(i < 2 ? 0 : 1).reverse().map((q) => beside(q, i, w));
    k.walk([...down, standOf(f.pier, i)]);
  }
}

/** The people of the town she is by. */
function people(st: State, her: { x: number; z: number } | null, e: Empire, dt: number): void {
  const at = townsAtSea()!, n = neighboursOf(e);
  let f = st.folk;
  const far = (tw: WorldTown): number => (her ? Math.hypot(tw.x - her.x, tw.z - her.z) : Infinity);
  if (f && far(f.town) > NEAR[1]) {
    for (const w of st.walkers) w.hide();
    f = st.folk = null;
  }
  if (!f && her) {
    const near = at.towns.filter((tw) => far(tw) < NEAR[0] && (at.piers.get(tw.id)?.up.length ?? 0) > 0 && n.joinWhy(tw.id) !== 'joined').sort((a, b) => far(a) - far(b))[0];
    if (near) {
      const pier = at.piers.get(near.id)!, w = way(pier);
      f = st.folk = { town: near, pier, mode: 'out', calm: 0, waves: 0 };
      for (let i = 0; i < PEOPLE; i++) {
        const k = (st.walkers[i] ??= new Walker(st.stage, 0x5a11, 40 + i));
        k.still = 'stand';
        k.at(standOf(pier, i), Math.atan2(w.x, w.z));
      }
      // (Cross with her, nobody stands about.)
      if (n.grudge(near.id) === 'hostile') hide(st, f, true);
    }
  }
  if (!f) return;
  f.waves = Math.max(0, f.waves - dt);
  if (f.mode === 'in') {
    f.calm -= dt;
    if (n.grudge(f.town.id) === 'hostile') f.calm = Math.max(f.calm, 1);
    if (f.calm <= 0) comeOut(st, f);
  }
  st.walkers.forEach((w, i) => {
    if (f.mode === 'in' && w.arrived) w.hide();
    if (f.mode === 'out' && w.arrived && her) {
      w.face(her.x, her.z);
      w.still = f.waves > 0 ? (i % 2 ? 'wave' : 'cheer') : 'stand';
    }
    if (w.shown) w.update(dt);
  });
}

/** Up the pier and in among the houses, at a run. */
function hide(st: State, f: Folk, gone = false): void {
  f.calm = CALM;
  f.waves = 0;
  if (f.mode === 'in') return;
  f.mode = 'in';
  const w = way(f.pier);
  for (let i = 0; i < PEOPLE; i++) {
    const k = st.walkers[i]!;
    if (gone) {
      k.hide();
      continue;
    }
    k.still = 'stand';
    k.pace = RUN + (i % 3) * 0.15;
    k.walk(f.pier.up.slice(i < 2 ? 0 : 1).map((q) => beside(q, i, w)));
  }
}

function hears(st: State, d: Deed): void {
  const at = townsAtSea()!, tw = at.towns.find((q) => q.id === d.town);
  if (!tw) return;
  const p = at.piers.get(tw.id)?.head ?? { x: tw.x, y: 1, z: tw.z };
  const f = st.folk?.town.id === d.town ? st.folk : null;
  if (BAD.has(d.what)) {
    if (f) hide(st, f);
    for (const wait of BELL) soundAt(st.stage, 'bell', { x: tw.x, z: tw.z }, { wait, rate: 1.25, gain: 1.1 });
  } else if (f && (d.what === 'thanks' || d.what === 'sorry')) {
    if (f.mode === 'in') comeOut(st, f);
    f.waves = 14;
  }
  const word = `${d.town}:${d.what}`;
  if (st.t - (st.said.get(word) ?? -Infinity) < SAME) return;
  st.said.set(word, st.t);
  sayAtSea({ ui: 'town-says', text: says(tw.name, WORDS[d.what]), x: p.x, y: p.y + 1.5, z: p.z, life: LIFE }, st.stage);
}

function gunsNow(st: State, e: Empire, her: { x: number; z: number } | null, dt: number): void {
  const api = contentOf(e, moodRules), at = townsAtSea()!;
  for (const g of api?.guns() ?? []) {
    let d = st.guns.get(g.id);
    if (!d) {
      const berth = at.towns.find((q) => q.id === g.town)?.berth, out = berth ? Math.atan2(berth.x + 0.5 - g.x, berth.z + 0.5 - g.z) : 0;
      d = { base: st.stage.spawnMesh(batteryMesh(), place(g.x, g.y, g.z, out, 1, 1, 1, st.m)), gun: st.stage.spawnMesh(gunMesh(), place(g.x, -60, g.z, 0, 1, 1, 1, st.m)), town: g.town, out, yaw: out, shot: -1, kick: 0 };
      st.guns.set(g.id, d);
    }
    d.gun ??= st.stage.spawnMesh(gunMesh(), place(g.x, -60, g.z, 0, 1, 1, 1, st.m));
    const ball = g.since === null ? undefined : contentOf(e, duel)?.balls.find((b) => b.foe === g.id);
    if (ball && ball.fired !== d.shot) [d.shot, d.kick] = [ball.fired, 1];
    d.kick = Math.max(0, d.kick - dt * 1.6);
    const want = her && g.since !== null ? Math.atan2(her.x - g.x, her.z - g.z) : d.out, off = Math.atan2(Math.sin(want - d.yaw), Math.cos(want - d.yaw));
    d.yaw += Math.sign(off) * Math.min(Math.abs(off), GUN.slew * dt);
    const back = GUN.kick * d.kick * d.kick;
    d.gun.setMatrix(place(g.x - Math.sin(d.yaw) * back, g.y + MOOD.high, g.z - Math.cos(d.yaw) * back, d.yaw, GUN.size, GUN.size, GUN.size, st.m));
  }
  // The mark over the nearest of all that fires at her.
  let near: { x: number; y: number; z: number } | null = null, least = Infinity;
  for (const g of [...(api?.guns() ?? []), ...(api?.ships() ?? [])]) {
    const off = her && g.since !== null && !('sunk' in g && g.sunk) ? Math.hypot(g.x - her.x, g.z - her.z) : Infinity;
    if (off < least) [near, least] = [{ x: g.x, y: 'y' in g ? g.y + MOOD.high + 0.9 : g.kind === 'cog' ? 4 : 5.6, z: g.z }, off];
  }
  st.mark.show(near ? [near.x, near.y, near.z] : null);
  // Beaten: blown to pieces on its battery, which stands on bare. (Made good, it is there again: ./mood.rules.ts, with her away.)
  for (const g of api?.downs() ?? []) {
    const d = st.guns.get(g.id);
    if (d && !d.gun) continue;
    if (d) for (const [dx, dy] of [[0, 0.3], [0.5, 0.9], [-0.4, 0.6]] as const) hitAt(st.fx, st.stage, g.x + dx, g.y + MOOD.high + dy, g.z, { ship: false });
    d?.gun?.release();
    if (d) d.gun = null;
    else st.guns.set(g.id, { base: st.stage.spawnMesh(batteryMesh(), place(g.x, g.y, g.z, 0, 1, 1, 1, st.m)), gun: null, town: g.town, out: 0, yaw: 0, shot: -1, kick: 0 });
  }
}

/** What fights her of the towns, for the small bar over each. */
function guardBars(): BarFoe | null {
  const at = townsAtSea(), api = at && contentOf(at.empire, moodRules);
  const ships = api ? [...api.guns(), ...api.ships()].filter((g) => g.since !== null).map((g) => ({ id: g.id, name: '', x: g.x, z: g.z, left: g.hits - g.taken, of: g.hits, sunk: 'sunk' in g && g.sunk })) : [];
  return ships.length ? { id: 'town-guns', ships } : null;
}

/** The mission while a town fights her: what of it is left, and the nearest of that. */
function toTake(stage: LifeStage): TodoLine[] {
  const at = townsAtSea(), api = at && contentOf(at.empire, moodRules), her = seaOf(stage)?.voyage?.boat;
  if (!at || !api || !her) return [];
  return at.towns.flatMap((tw): TodoLine[] => {
    const left = api.left(tw.id);
    if (!left) return [];
    const off = (g: { x: number; z: number }): number => Math.hypot(g.x - her.x, g.z - her.z), near = [...left.guns, ...left.ships].reduce((a, b) => (off(b) < off(a) ? b : a));
    return [{ id: `take-${tw.id}`, text: lines.line('mood.take', { town: tw.name, guns: left.guns.length, ships: left.ships.length }), picture: 'compass', at: { x: near.x, z: near.z }, lead: true, now: true, ends: () => (api.fell().includes(tw.id) ? conquestLines.line('conquest.title', { name: tw.name }) : null) }];
  });
}

export default defineSystem<State>({
  id: 'lights.towns.mood',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, seen: new WeakSet(), said: new Map(), walkers: [], folk: null, guns: new Map(), t: 0, told: 0, fx: new Fx(ctx.stage), mark: new GunMark(), unbar: addFoeBar(ctx.stage, guardBars), untake: addTodos(ctx.stage, () => toTake(ctx.stage)), m: new Array<number>(16).fill(0) }),
  update(st, dt) {
    const at = townsAtSea();
    if (!at) return;
    st.t += dt;
    st.fx.step(dt);
    const v = seaOf(st.stage)?.voyage, her = v?.helm ? v.boat : null;
    people(st, her, at.empire, dt);
    for (const d of neighboursOf(at.empire).deeds()) {
      if (st.seen.has(d)) continue;
      st.seen.add(d);
      hears(st, d);
    }
    gunsNow(st, at.empire, her, dt);
    const fell = contentOf(at.empire, moodRules)?.fell() ?? [];
    for (; st.told < fell.length; st.told++) {
      const tw = at.towns.find((q) => q.id === fell[st.told]);
      if (!tw) continue;
      sayWon(st.stage, conquestLines.line('conquest.title', { name: tw.name }));
      momentOf(st.stage, 'won');
    }
  },
  dispose(st) {
    st.unbar();
    st.untake();
    st.fx.release();
    st.mark.release();
    for (const w of st.walkers) w.release();
    for (const g of st.guns.values()) {
      g.base.release();
      g.gun?.release();
    }
    st.guns.clear();
  },
});
