// Rough water and storms as they are seen (Sea 30), on ./rough-sea.rules.ts.
//
// The water is the sea's own (src/render/shaders/surface.ts `seaWild`, told through ../wild.ts): within a rough patch it
// darkens and heaves in long swells, whitecaps along their crests. Her ships ride them (./swell.ts, added in the ships'
// drawings), spray thrown over her bow as it comes down into one. The sky is the game's own weather, told what the sea
// is where she is (the season's weather, src/life/season.ts, leaned on, never replaced): in rough water the cloud closes
// in to its warm rain colours and a little rain falls; in a storm it broods (the cloud's storm look) and the rain comes
// down in sheets (Sea 41: ./sheets.ts), and each bolt flashes the whole picture through the game's own lightning (Home 13's flicker and thunder).
//
// A strike: its tell first, a pale glow gathering at the struck ship's masthead with a crackle of small sparks round
// it; then a forked bolt out of the sky, past the picture's top, down onto her masthead (./bolt.ts), the hit's burst and splinters on her
// (../../../fighting/blast/hit.ts), and the flash.
//
// Said: rough water met (once a while), the storm coming, a strike, the storm passed; the Missions at the helm while she
// is in a storm: "Get out of the storm", and which way from her bow clear water lies.

import { SEA_Y } from '@/core/grid';
import { directionOf, headingOf, mastheadOf, hullOf, turnFrom } from '@/empire/voyage/sailing';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { airborne } from '@/gen/airborne';
import { smoothBall } from '@/gen/soft';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { hitAt, warmHits } from '@/life/lights/fighting/blast/hit';
import { boltLight, FLASH_AMOUNT, THUNDER } from '@/life/lights/opening/beats';
import { boltMesh } from '@/life/lights/opening/sea-art';
import { splash } from '@/life/lights/sea/life/splash';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { soundAt } from '@/life/lights/sound/hooks';
import { contentOf } from '@/empire/lights/shared/content';
import { empireOf } from '@/life/lights/empire';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { addTodos } from '@/life/lights/todo';
import { appView } from '@/life/lights/view';
import { fly, place } from '@/life/motion/pose';
import type { WeatherSignal } from '@/life/season';
import { cached } from '@/parts/lights/art';
import { setGloom } from '@/render/gloom';
import { tellWild } from '../wild';
import { CloudBank } from './bank';
import { GREAT, roughSeaOf, stagedStorm, type SeaSeen } from './acting';
import { BOLT, boltHaloMesh, boltPose, skyBoltMesh } from './bolt';
import lines from './rough-sea.lines';
import { clearSheets, noSheets, stepSheets, type Sheets } from './sheets';
import roughRules, { STORM, takes, type Strike } from './rough-sea.rules';
import { GreatSeaDrawn } from './great-sea';

/** The weather leaned on: at the heart of rough water, and in a storm (cloud, rain, wind); seconds to ease. */
export const SKY = { rough: { cloud: 0.75, rain: 0, gust: 0.55 }, storm: { cloud: 1, rain: 1, gust: 1 }, ease: 2.5 } as const;
/** Rough water said again only after this many seconds; spray over her bow at least this rough. */
export const SAID = { rough: 90, spray: 0.3, life: 4.5 } as const;

/**
 * (Slice 08) The light under a storm: how far it goes down with the sky in sight, and from high over her; seconds it takes to
 * come and to lift; how much of it lightning gives back. Lightning out over the sea, that strikes nothing: seconds between, columns off.
 */
export const DARK = { sky: 0.92, high: 0.5, comes: 1.6, lifts: 3, flash: 0.72 } as const;
export const FAR = { every: 9, spread: 7, off: 34 } as const;

const KEPT = { dirX: 1, dirZ: 0 };
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** The tell's glow at a masthead: a soft pale ball, self-lit, its rim warm. */
function glowMesh(): MeshData {
  return cached('storm-tell-glow-1', () => {
    const b = new MeshBuilder({ ink: 'storm-tell' });
    b.setPattern(airborne(PATTERN.glow)).setInk('glow').setColor('#f4f1ff');
    smoothBall(b, 0, 0, 0, 0.32, 0.32, 0.32, 10, 7);
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  fx: Fx | null;
  glow: InstanceHandle | null;
  sparks: InstanceHandle[];
  bolts: { core: InstanceHandle; glow: InstanceHandle }[];
  m: number[];
  t: number;
  /** The storm's rain (Sea 41). */
  sheets: Sheets;
  /** The weather leaned on now (eased): cloud, rain, wind. */
  sky: { cloud: number; rain: number; gust: number };
  heard: WeakSet<Strike>;
  /** How dark it is now; how much of the sky is in sight; its bank of cloud; the last bolt far off, and when the next falls. */
  dark: number;
  seen: number;
  bank: CloudBank;
  far: Strike | null;
  farIn: number;
  struck: WeakSet<Strike>;
  stormSaid: number;
  /** (Sea 51) The great wave as drawn; the last one told, and the last one said to have struck her. */
  great: GreatSeaDrawn | null;
  seaSaid: number;
  seaMet: number;
  inStorm: boolean;
  roughSaidAt: number;
  wasRough: boolean;
  sprayIn: number;
  untodo: (() => void) | null;
  outFor: number;
  /** The Missions row's hint now (null: no row). */
  out: string | null;
}

/** Where a ship of hers is drawn now (her own at the helm from the voyage, a ship of her fleet from the rules). */
function shipNow(st: State, r: SeaSeen, k: Strike): { x: number; z: number } | null {
  const v = seaOf(st.stage)?.voyage;
  if (k.helm && v?.helm) return { x: v.boat.x, z: v.boat.z };
  return r.shipAt(k.key);
}

const mastOf = (kind: string): number => mastheadOf(kind as CraftKind) ?? 1.7;

/** The view's facing for a thing at (x, z): toward the eye at a helm, else the orbit's yaw. */
function faceOf(x: number, z: number): number {
  const view = appView();
  const eye = view?.getEyeCamera?.() as { eye?: readonly number[] } | null | undefined;
  if (eye?.eye) return Math.atan2(eye.eye[0]! - x, eye.eye[2]! - z);
  return ((view?.getCamera?.().yaw ?? 0) * Math.PI) / 180;
}

/** Seconds the storm's Missions line keeps its words. */
const OUT_EVERY = 8;

/** Which way clear water lies from her bow, as a line. */
function outWord(heading: number, from: { x: number; z: number }, storm: { x: number; z: number }, wind: { x: number; z: number }): string {
  // (Sea 51: down the wind is the quicker way.)
  const l = Math.hypot(from.x - storm.x, from.z - storm.z) || 1, rel = turnFrom(heading, headingOf((from.x - storm.x) / l + wind.x * 0.5, (from.z - storm.z) / l + wind.z * 0.5));
  const a = Math.abs(rel);
  const way = a <= 50 ? 'ahead' : a >= 130 ? 'astern' : rel > 0 ? 'port' : 'starboard';
  return lines.line(`rough-sea.out.${way}`);
}

export default defineSystem<State>({
  id: 'lights.sea.rough-sea',
  order: 46,
  create: (ctx) => ({
    stage: ctx.stage,
    fx: null,
    glow: null,
    sparks: [],
    bolts: [],
    m: new Array<number>(16).fill(0),
    t: 0,
    sheets: noSheets(),
    sky: { cloud: 0, rain: 0, gust: 0 },
    heard: new WeakSet(),
    dark: 0,
    seen: 0,
    bank: new CloudBank(),
    far: null,
    farIn: 5,
    struck: new WeakSet(),
    stormSaid: 0,
    great: null,
    seaSaid: 0,
    seaMet: 0,
    inStorm: false,
    roughSaidAt: -Infinity,
    wasRough: false,
    sprayIn: 0,
    untodo: null,
    outFor: Infinity,
    out: null,
  }),
  update(st, dt, signals: Signals) {
    // (Slice 06) A film's storm, while one plays: nothing is said of it, and its bolts fall into the sea.
    const film = stagedStorm(st.stage), r = roughSeaOf(st.stage);
    if (!r) return;
    if (film) dt = film.dt;
    st.t += dt;
    st.fx ??= new Fx(st.stage);
    st.fx.step(dt);
    if (!st.glow) {
      st.glow = st.stage.spawnMesh(glowMesh(), HIDDEN);
      for (let i = 0; i < 3; i++) st.sparks.push(st.stage.spawnMesh(boltMesh(i, false), HIDDEN));
      for (let i = 0; i < 3; i++) st.bolts.push({ core: st.stage.spawnMesh(skyBoltMesh(i), HIDDEN), glow: st.stage.spawnMesh(boltHaloMesh(i), HIDDEN) });
      warmHits(st.fx);
    }
    // ── the water: the patches and the storm told to the sea's shader ──
    const storm = r.storm;
    const rough = r.patches().filter((p) => p.k > 0.01).map((p) => ({ x: p.x, z: p.z, r: p.r, k: p.k }));
    if (storm && storm.k > 0.01) rough.unshift({ x: storm.x, z: storm.z, r: storm.r + 6, k: storm.k });
    const f = lifeFocus();
    if (f) rough.sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - a.r - (Math.hypot(b.x - f.x, b.z - f.z) - b.r));
    tellWild('rough', rough.slice(0, 4));

    // ── where she is: her ship at the helm, else the view's middle ──
    const v = seaOf(st.stage)?.voyage ?? null;
    const helm = !!v?.helm;
    const at = helm ? v!.boat : f;
    const roughHere = at ? r.roughAt(at.x, at.z) : 0;
    const stormHere = at ? r.stormAt(at.x, at.z) : 0;

    // ── the sky: the season's weather leaned on ──
    const want = {
      cloud: Math.max(SKY.rough.cloud * roughHere, SKY.storm.cloud * stormHere),
      rain: Math.max(SKY.rough.rain * roughHere, SKY.storm.rain * stormHere),
      gust: Math.max(SKY.rough.gust * roughHere, SKY.storm.gust * stormHere),
    };
    const ease = Math.min(1, dt / SKY.ease);
    st.sky.cloud += (want.cloud - st.sky.cloud) * ease;
    st.sky.rain += (want.rain - st.sky.rain) * ease;
    st.sky.gust += (want.gust - st.sky.gust) * ease;
    // (Far bolts keep a storm a storm between its strikes; a film has its own.)
    if (film || !storm || storm.phase !== 'raging' || !at) st.far = null;
    else if ((st.farIn -= dt) <= 0) {
      st.farIn = FAR.every + FAR.spread * ((storm.t * 0.618) % 1);
      const a = storm.t * 2.4, z = at.z + Math.cos(a) * FAR.off, x = at.x + Math.sin(a) * FAR.off;
      st.far = { n: Math.floor(storm.t), key: '', kind: 'dinghy', helm: false, x, z, at: r.played, bolt: r.played };
      soundAt(st.stage, 'thunder-far', { x, z }, { wait: 0.8, gain: 0.7 });
    }
    const strikes = st.far ? [...r.strikes, st.far] : r.strikes;
    let flash = (film?.light ?? 0) * FLASH_AMOUNT, lit = film?.light ?? 0;
    for (const k of strikes) {
      if (k.bolt === null) continue;
      const u = r.played - k.bolt, weak = k === st.far ? 0.45 : 1;
      lit = Math.max(lit, boltLight(u) * weak * 0.7);
      flash = Math.max(flash, boltLight(u) * weak * FLASH_AMOUNT * (0.4 + 0.6 * stormHere), u > THUNDER.after && u < THUNDER.after + THUNDER.long ? THUNDER.amount * stormHere : 0);
    }
    // ── (Slice 08) the light, and the cloud over her ──
    const eyeNow = appView()?.getEyeCamera?.() as { pitch?: number } | null | undefined;
    st.seen = eyeNow ? Math.min(1, Math.max(0, ((eyeNow.pitch ?? -90) + 34) / 20)) : 0;
    const sky = st.seen * st.seen * (3 - 2 * st.seen), wantDark = storm ? stormHere * (DARK.high + (DARK.sky - DARK.high) * sky) : 0;
    st.dark += (wantDark - st.dark) * Math.min(1, dt / (wantDark > st.dark ? DARK.comes : DARK.lifts) * 2);
    if (st.dark < 0.004) st.dark = 0;
    setGloom(st.dark * (1 - DARK.flash * lit), 'storm', true, st.dark * 2);
    const blows = st.sheets.told;
    if (at) st.bank.step(st.stage, at.x, at.z, st.dark > 0 && storm ? stormHere : st.dark, sky, blows.dirX, blows.dirZ, st.t);
    const w = (signals as { weather?: WeatherSignal }).weather;
    // (Sea 41) The storm's rain falls in sheets, wherever the view is; the season's own gives way to it inside.
    // (The wind is asked once, as a storm begins: it is kept.)
    if (at) stepSheets(st.sheets, storm, at, storm && storm.n !== st.sheets.n ? (film?.wind ?? signals.wind(at.x, at.z)) : KEPT, (w?.rain ?? 0) * (1 - stormHere), flash, st.t, dt);
    if (w && !Object.isFrozen(w)) {
      w.cloud = Math.max(w.cloud, st.sky.cloud);
      w.rain = Math.max(w.rain, st.sky.rain);
      w.gust = Math.max(w.gust, st.sky.gust);
      w.flash = Math.max(w.flash, flash);
    }

    // ── (Sea 51) a great wave: it runs down the wind as the wind is drawn; told as it stands up ──
    const e = empireOf(st.stage), rules = e ? contentOf(e, roughRules) : null, sea = film ? null : (rules?.sea ?? null);
    if (rules && at && !film) {
      const wind = storm ? st.sheets.told : signals.wind(at.x, at.z);
      rules.blows(wind.dirX, wind.dirZ);
    }
    st.great ??= new GreatSeaDrawn(st.stage);
    st.great.step(sea, dt);
    if (sea && helm && v && sea.n !== st.seaSaid) {
      st.seaSaid = sea.n;
      const side = turnFrom(v.boat.heading, headingOf(-sea.dirX, -sea.dirZ));
      sayAtSea({ ui: 'rough-sea-wave', text: lines.line(takes(v.boat.heading, sea.dirX, sea.dirZ) < 0.1 ? 'rough-sea.wave.hold' : side > 0 ? 'rough-sea.wave.port' : 'rough-sea.wave.starboard'), x: 0, y: 0, z: 0, life: 4.5 }, st.stage);
      soundAt(st.stage, 'thunder-far', null, { gain: 0.5, rate: 0.7 });
    }
    if (sea && helm && v && sea.met !== null && sea.n !== st.seaMet) {
      st.seaMet = sea.n;
      const b = v.boat, half = hullOf(v.craft.kind)[0] / 2, [dx, dz] = directionOf(b.heading);
      soundAt(st.stage, 'splash-big', { x: b.x, z: b.z }, { gain: 0.6 + 0.6 * sea.met });
      for (const k of sea.met > 0.5 ? [-0.8, -0.3, 0.3, 0.8] : [1]) splash(st.fx, st.stage, b.x + dx * half * k, b.z + dz * half * k, 1.1 + sea.met * 0.5);
      if (sea.met > 0.5) sayAtSea({ ui: 'rough-sea-thrown', text: lines.line('rough-sea.wave.side'), x: 0, y: 0, z: 0, life: 3.5 }, st.stage);
    }

    // ── spray over her bow in rough water (her first boat throws her own: ../../boat.system.ts) ──
    if (helm && v && v.craft.kind !== 'first' && roughHere > SAID.spray) {
      st.sprayIn -= dt;
      if (st.sprayIn <= 0) {
        st.sprayIn = 1.4 + 1.2 * ((st.t * 0.37) % 1);
        const [dx, dz] = directionOf(v.boat.heading);
        const half = hullOf(v.craft.kind)[0] / 2;
        const bx = v.boat.x + dx * half, bz = v.boat.z + dz * half, yaw = Math.atan2(dx, dz);
        // (Look 03: white water thrown up either side of her stem as she drives into a sea: the sea life's own splash.)
        for (const side of [-1, 1]) splash(st.fx, st.stage, bx - dz * side * 0.45, bz + dx * side * 0.45, 0.7 + roughHere * 0.5, side > 0 ? 0.08 : 0, yaw);
      }
    }

    // ── strikes: the tell, then the bolt ──
    const face = (x: number, z: number): number => faceOf(x, z);
    let tell: { x: number; z: number; y: number; k: number } | null = null;
    st.bolts.forEach((b) => {
      b.core.setMatrix(HIDDEN);
      b.glow.setMatrix(HIDDEN);
    });
    for (const k of strikes) {
      const here = k.bolt === null ? shipNow(st, r, k) : { x: k.x, z: k.z };
      if (!here) continue;
      const top = SEA_Y + mastOf(k.kind);
      if (k.bolt === null) {
        tell = { x: here.x, z: here.z, y: top, k: Math.min(1, (r.played - k.at) / STORM.tell) };
        if (k.helm && !film && !st.heard.has(k)) {
          st.heard.add(k);
          sayAtSea({ ui: 'rough-sea-tell', text: lines.line('rough-sea.tell'), x: here.x, y: top, z: here.z, life: STORM.tell }, st.stage);
        }
        continue;
      }
      const u = r.played - k.bolt;
      if (!st.struck.has(k) && !film && k !== st.far) {
        st.struck.add(k);
        hitAt(st.fx, st.stage, here.x, SEA_Y + 0.7, here.z, { ship: true });
        sayAtSea({ ui: 'rough-sea-struck', text: lines.line(k.helm ? 'rough-sea.struck' : 'rough-sea.struck-fleet'), x: here.x, y: top, z: here.z, life: 3 }, st.stage);
      }
      // (A film's great one stands as long as its light does.)
      const on = film && k.key === GREAT ? Math.max(boltLight(u), film.light > 0.3 ? film.light : 0) : boltLight(u);
      if (on > 0) {
        const b = st.bolts[k.n % st.bolts.length]!;
        const seen = boltPose(appView(), here.x, top, here.z, st.m);
        b.core.setMatrix(seen && on > 0.2 ? st.m : HIDDEN);
        // (The whole sky is a great one's light.)
        b.glow.setMatrix(seen && k.key !== GREAT ? st.m : HIDDEN);
        b.glow.setParams(BOLT.light * on, 0, 0, 0);
      }
    }
    if (tell) {
      // The air crackles: a glow gathers at her masthead, small sparks playing round it.
      const g = 0.5 + 0.9 * tell.k + 0.12 * Math.sin(st.t * 23);
      st.glow!.setMatrix(place(tell.x, tell.y + 0.1, tell.z, 0, g, g, g, st.m));
      const yaw = face(tell.x, tell.z);
      st.sparks.forEach((h, i) => {
        // (Each spark shows a moment at a time, round the masthead, as a crackle does.)
        const on = Math.sin(st.t * (17 + i * 5) + i * 2.1) > 0.35;
        const a = st.t * 3 + i * 2.1;
        h.setMatrix(on ? fly(tell!.x + Math.cos(a) * 0.35, tell!.y - 0.2, tell!.z + Math.sin(a) * 0.35, yaw, 0, i * 1.3 + st.t * 4, 0.06 + 0.03 * tell!.k, st.m) : HIDDEN);
      });
    } else {
      st.glow!.setMatrix(HIDDEN);
      for (const h of st.sparks) h.setMatrix(HIDDEN);
    }

    // ── said ──
    if (film) {
      // (It was her warning of this storm: she is not told again that it is coming.)
      st.stormSaid = storm?.n ?? 0;
      st.out = null;
      return;
    }
    // (Not in its first moment: the first storm's film begins then, and is the warning itself.)
    if (storm && storm.phase === 'gathering' && storm.n !== st.stormSaid && helm && storm.k > 0.05) {
      st.stormSaid = storm.n;
      sayAtSea({ ui: 'rough-sea-coming', text: lines.line('rough-sea.coming'), x: storm.x, y: SEA_Y + 3, z: storm.z, life: SAID.life + 1 }, st.stage);
    }
    const inStorm = helm && stormHere > 0.3;
    if (st.inStorm && !inStorm && helm && (!storm || r.stormAt(v!.boat.x, v!.boat.z) < 0.05)) sayAtSea({ ui: 'rough-sea-passed', text: lines.line('rough-sea.passed'), x: 0, y: 0, z: 0, life: SAID.life }, st.stage);
    st.inStorm = inStorm;
    const isRough = helm && roughHere > 0.45 && !storm;
    if (isRough && !st.wasRough && r.played - st.roughSaidAt > SAID.rough) {
      st.roughSaidAt = r.played;
      sayAtSea({ ui: 'rough-sea-rough', text: lines.line('rough-sea.rough'), x: 0, y: 0, z: 0, life: SAID.life }, st.stage);
    }
    st.wasRough = isRough;
    // (Fighting 46) Asked anew every OUT_EVERY seconds only: it changed its words with every turn of her helm.
    st.outFor += dt;
    if (!inStorm || !storm || !v) [st.out, st.outFor] = [null, Infinity];
    else if (st.outFor >= OUT_EVERY) [st.out, st.outFor] = [outWord(v.boat.heading, v.boat, storm, { x: st.sheets.told.dirX, z: st.sheets.told.dirZ }), 0];
    st.untodo ??= addTodos(st.stage, () => {
      const s = r.storm;
      return st.out && s ? [{ id: 'storm', text: lines.line('rough-sea.mission'), picture: 'weather-storm', at: { x: s.x, z: s.z }, hint: st.out, lead: true }] : [];
    });
  },
  dispose(st) {
    st.glow?.release();
    for (const h of st.sparks) h.release();
    for (const b of st.bolts) {
      b.core.release();
      b.glow.release();
    }
    st.fx?.release();
    st.untodo?.();
    setGloom(0, 'storm');
    st.bank.release();
    st.great?.release();
    tellWild('rough', []);
    clearSheets(st.sheets);
  },
});
