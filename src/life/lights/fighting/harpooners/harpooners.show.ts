// The Harpooners as they are seen (Fighting 27), drawn from their rules (./harpooners.rules.ts) and nothing else.
//
//   the ships      ./pirate.draw.ts: black, low, a skull with a lantern in its jaws at the stem, the great harpoon gun
//                  swinging on her, the winch turning as it hauls, its crew
//   the line       the lance's own line on the water while they lay it, filling as its time runs out (../wonder-fights/signs)
//   the harpoon    in the air, its rope running out behind; stuck where it bit, the rope from its winch to her side: slack
//                  it hangs in the sea, straining it is drawn thin and shivers
//   alongside      irons and short ropes over both rails, the gang at theirs, powder smoke as they fire into her
//   what they hold a ship of hers in tow, or lying at a lair with one of them by it, till she comes for it
//   a merchant     run down by them, sometimes
//   its bar        the one health bar (../bar): the ship's hull and, beside it, its winch; a pip a ship
//   the words      a few, each said once or when it matters (./harpooners.lines.ts); the Missions' row while they hunt, and
//                  one for a ship of hers they hold
//
// The rules are told which of them are on her screen (`seen`): none throws from off it. (`window.__lc.harpooners`.)

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, drawnHullOf, hullMiddleOf, SKIFF_SCALE } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import { swellAt, wakeRing, type Swell } from '@/life/boats/afloat';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { billowSails } from '@/life/lights/ships/billow';
import { fleetOf } from '@/life/lights/ships/fleet.system';
import { addTodos } from '@/life/lights/todo';
import { appView } from '@/life/lights/view';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { boardingIronMesh, harpoonMesh } from '@/parts/actors/ships/harpooner';
import type { ShipKind } from '@/parts/actors/ships/rig';
import { dustPuffMesh, powderSmokeMesh } from '@/parts/lights/battle';
import { bossAt, soundAt } from '../../sound/hooks';
import { addFoeBar } from '../bar/bar';
import { hitAt, splashAt, warmHits } from '../blast/hit';
import { Pool, Signs } from '../wonder-fights/signs';
import lines from './harpooners.lines';
import harpooners, { HOOK, LANCE, MERCHANT_KEY, type Harpooners, type HarpoonersTold, type Hunt, type Pirate } from './harpooners.rules';
import { HIDDEN, PirateDrawing, wrap, type PirateLook } from './pirate.draw';
import { Ropes, type Point } from './ropes.draw';

/** Columns from where she looks within which any of it is drawn. */
const NEAR = 150;
/** The harpoon's length as drawn (columns), and how high it strikes over the water. */
const SHAFT = 1.35;
const STRUCK_Y = SEA_Y + 0.42;
/** Seconds a said line stays. */
const SAY = 4;

interface Afloat {
  x: number;
  z: number;
  heading: number;
  long: number;
  beam: number;
}
/** Where a harpoon stuck in a ship's side: in that ship's own frame (along, across), and the way it points there. */
interface Stuck {
  on: string;
  along: number;
  across: number;
  yaw: number;
  t: number;
}
/** One of her ships as they hold it, or the merchant: a hull with its canvas. */
interface Other {
  body: ShipBody;
  m: Mat4;
  swell: Swell;
  yaw: number;
  wake: number;
  live: boolean;
}

interface State {
  stage: LifeStage;
  fx: Fx;
  signs: Signs;
  ropes: Ropes;
  pirates: Map<string, PirateDrawing>;
  others: Map<string, Other>;
  shafts: Pool;
  irons: Pool;
  stuck: Map<string, Stuck>;
  seenTold: WeakSet<HarpoonersTold>;
  /** Said in a moment: `top`, as the helm's own caption. */
  later: { in: number; text: string; ui: string; life: number; top?: boolean }[];
  creak: number;
  music: number;
  unbar: (() => void) | null;
  untodo: (() => void) | null;
  m: Mat4;
}

const yawOf = (heading: number): number => {
  const [fx, fz] = directionOf(heading);
  return Math.atan2(fx, fz);
};

/** A ship by its key as it lies now: hers at the helm, one of her fleet, the merchant. */
function shipBy(st: State, key: string | null, hunt: Readonly<Hunt> | null): Afloat | null {
  if (!key) return null;
  if (key === MERCHANT_KEY) {
    const m = hunt?.merchant;
    const [long, beam] = drawnHullOf('cog');
    return m ? { x: m.x, z: m.z, heading: m.heading, long, beam } : null;
  }
  const v = seaOf(st.stage)?.voyage;
  const craft = v?.craft as { kind: CraftKind; ship: number | null } | undefined;
  if (v && craft && key === (craft.kind === 'first' ? 'first' : `${craft.kind}-${craft.ship}`)) {
    const [long, beam] = drawnHullOf(craft.kind);
    return { x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long, beam };
  }
  const id = Number(key.slice(key.lastIndexOf('-') + 1));
  const s = fleetOf(st.stage).find((q) => q.id === id);
  if (!s) return null;
  const [long, beam] = drawnHullOf(s.kind as CraftKind);
  return { x: s.x, z: s.z, heading: (s.yaw * 180) / Math.PI - 180, long, beam };
}

/** The point of a ship's side where a line from (x, z) to its middle meets it, in its own frame. */
function sideOf(s: Afloat, x: number, z: number): { along: number; across: number } {
  const [fx, fz] = directionOf(s.heading), dx = x - s.x, dz = z - s.z;
  const a = dx * fx + dz * fz, c = dx * -fz + dz * fx;
  // (Its hull drawn in from the box at the ends: a harpoon stands in wood, never in the water off a fine bow.)
  const k = Math.min(1, (s.long * 0.34) / Math.max(1e-6, Math.abs(a)), (s.beam * 0.42) / Math.max(1e-6, Math.abs(c)));
  return { along: a * k, across: c * k };
}
const inShip = (s: Afloat, along: number, across: number): { x: number; z: number } => {
  const [fx, fz] = directionOf(s.heading);
  return { x: s.x + fx * along - fz * across, z: s.z + fz * along + fx * across };
};

function lookOf(p: Readonly<Pirate>, st: State, hunt: Readonly<Hunt>, far: number): PirateLook {
  const hooked = p.hook ? shipBy(st, p.hook.on, hunt) : null;
  return {
    id: p.id, i: p.i, kind: p.kind, size: p.size, x: p.x, z: p.z, heading: p.heading, way: p.way, sunk: p.phase === 'sunk', moored: p.phase === 'lair',
    winchBroken: p.winch.broken, winds: p.winds, far,
    hook: p.hook && hooked ? { x: hooked.x, z: hooked.z, gone: Math.min(1, p.pt / HOOK.board) } : null,
    guns: p.lances.map((l) => {
      let yaw: number | null = null;
      if (l.line && (l.phase === 'aim' || l.phase === 'fly')) yaw = Math.atan2(l.line.x1 - l.line.x0, l.line.z1 - l.line.z0);
      else if (l.phase === 'held') {
        const s = shipBy(st, l.on, hunt);
        if (s) yaw = Math.atan2(s.x - p.x, s.z - p.z);
      } else if (p.phase === 'chase' && p.after) {
        // (It follows whom it hunts all the while: the gun is the first thing seen to mean it.)
        const s = shipBy(st, p.after, hunt), d = s ? Math.hypot(s.x - p.x, s.z - p.z) : 99;
        if (s && d < LANCE.reach * 2.2) {
          const a = wrap(Math.atan2(s.x - p.x, s.z - p.z) - yawOf(p.heading));
          yaw = yawOf(p.heading) + Math.max(-1.4, Math.min(1.4, a));
        }
      }
      return { yaw, loaded: l.phase === 'ready' || l.phase === 'aim' };
    }),
  };
}
/** Its harpoon at `p`, pointing `yaw`, `pitch` up. */
function shaft(st: State, p: Point, yaw: number, pitch: number, roll = 0): void {
  // (The mesh stands from its butt: laid so its point is at `p`.)
  const c = Math.cos(pitch);
  st.shafts.next()?.setMatrix(fly(p.x - Math.sin(yaw) * c * SHAFT, p.y - Math.sin(pitch) * SHAFT, p.z - Math.cos(yaw) * c * SHAFT, yaw, pitch, roll, 1, st.m));
}
const butt = (p: Point, yaw: number, pitch: number): Point => ({ x: p.x - Math.sin(yaw) * Math.cos(pitch) * SHAFT, y: p.y - Math.sin(pitch) * SHAFT, z: p.z - Math.cos(yaw) * Math.cos(pitch) * SHAFT });

/** The line its gun lays on the water: its edges, its wash filling from the gun out, chevrons running down it, a barbed head at its end. */
function drawLine(st: State, q: { x0: number; z0: number; x1: number; z1: number }, e: number, gone: number): void {
  const L = Math.hypot(q.x1 - q.x0, q.z1 - q.z0) || 1, ux = (q.x1 - q.x0) / L, uz = (q.z1 - q.z0) / L, yaw = Math.atan2(ux, uz);
  const at = (d: number, side: number): [number, number] => [q.x0 + ux * d - uz * side, q.z0 + uz * d + ux * side];
  const drawn = L * Math.min(1, e * 3.2), h = LANCE.half, from = 1.1;
  const n = Math.ceil((L - from) / 1.4), step = (L - from) / n;
  for (let i = 0; i < n; i++) {
    const a = from + i * step, b = a + step;
    if (a >= drawn || b < gone) continue;
    const u = a / L;
    const [wx0, wz0] = at(a, 0), [wx1, wz1] = at(Math.min(b, drawn), 0);
    st.signs.wash(wx0, wz0, wx1, wz1, h * 2, 0.42 * Math.min(1, e * 6) + 0.5 * Math.max(0, Math.min(1, (e - u) * 6 + 0.5)));
    for (const s of [-h, h]) {
      const [x0, z0] = at(a, s), [x1, z1] = at(a + step * 0.74, s);
      st.signs.stroke(x0, z0, x1, z1);
    }
  }
  if (drawn >= L * 0.98) {
    // The barbed head.
    const tip = at(L + 0.7, 0);
    for (const s of [-1, 1]) {
      const b = at(L - 0.35, s * h * 1.7), c = at(L - 0.1, s * h);
      st.signs.stroke(tip[0], tip[1], b[0], b[1]);
      st.signs.stroke(b[0], b[1], c[0], c[1]);
    }
  }
  for (let j = 0; j < 3; j++) {
    const d = from + ((e * 1.9 + j / 3) % 1) * (drawn - from);
    if (d < gone || drawn < 3) continue;
    const [x, z] = at(d, 0);
    st.signs.chevron(x, z, yaw, 0.62);
  }
}

function drawRopes(st: State, p: Readonly<Pirate>, d: PirateDrawing, hunt: Readonly<Hunt>, t: number): void {
  p.lances.forEach((l, i) => {
    const key = `${p.id}:${i}`, muzzle = d.muzzle(i);
    if (l.phase === 'aim' && l.line) drawLine(st, l.line, l.for > 0 ? l.pt / l.for : 1, 0);
    if (l.phase === 'fly' && l.line && l.bolt) {
      drawLine(st, l.line, 1, l.bolt.run);
      const yaw = Math.atan2(l.line.x1 - l.line.x0, l.line.z1 - l.line.z0), u = Math.min(1, l.bolt.run / LANCE.runs);
      const y = muzzle.y + (STRUCK_Y - muzzle.y) * u + Math.sin(u * Math.PI) * 0.35, pitch = Math.cos(u * Math.PI) * 0.07 - 0.03;
      const tip = { x: l.bolt.x + Math.sin(yaw) * 0.4, y, z: l.bolt.z + Math.cos(yaw) * 0.4 };
      shaft(st, tip, yaw, pitch, t * 9);
      st.ropes.lay(muzzle, butt(tip, yaw, pitch), 0.25 + 0.5 * u, { n: 14 });
      st.ropes.lay(d.drum(), d.lead(i), 0, { n: 1 });
    }
    if (l.phase === 'held' && l.rope) {
      const s = shipBy(st, l.on, hunt);
      if (!s) return;
      let k = st.stuck.get(key);
      if (!k || k.on !== l.on) {
        const side = sideOf(s, muzzle.x, muzzle.z);
        st.stuck.set(key, (k = { on: l.on!, ...side, yaw: 0, t }));
      }
      const at = inShip(s, k.along, k.across), yaw = Math.atan2(at.x - muzzle.x, at.z - muzzle.z);
      const tip = { x: at.x, y: STRUCK_Y, z: at.z }, pitch = -0.12;
      shaft(st, tip, yaw, pitch);
      const strain = l.rope.strain, D = Math.hypot(at.x - muzzle.x, at.z - muzzle.z);
      // Slack it hangs in the sea; straining it is all but straight, and shivers.
      const sag = (0.05 + 0.4 * (1 - strain) ** 2) * Math.min(1, D / 5);
      st.ropes.lay(muzzle, butt(tip, yaw, pitch), sag, { n: 16, hum: Math.max(0, strain * 1.4 - 0.4), t, wide: 1 + 0.4 * Math.max(0, 1 - (t - k.t) * 3) });
      st.ropes.lay(d.drum(), d.lead(i), 0, { n: 1 });
      return;
    }
    st.stuck.delete(key);
  });
  // Alongside: irons over her rail on short ropes, going over one after another.
  if (p.hook) {
    const s = shipBy(st, p.hook.on, hunt);
    if (!s) return;
    for (let i = 0; i < 4; i++) {
      const go = Math.max(0, Math.min(1, (p.pt - i * 0.14) / 0.35));
      if (go <= 0) continue;
      const a = d.rail(-0.85 + i * 0.56, s);
      const side = sideOf(s, a.x, a.z), to = inShip(s, side.along, side.across * 0.92);
      const c = { x: a.x + (to.x - a.x) * go, y: a.y + (SEA_Y + 0.72 - a.y) * go + Math.sin(go * Math.PI) * 0.7, z: a.z + (to.z - a.z) * go };
      st.ropes.lay(a, c, 0.1 * go, { n: 5, hum: go >= 1 ? 0.35 : 0, t: t + i, wide: 0.8 });
      st.irons.next()?.setMatrix(fly(c.x, c.y - 0.12, c.z, Math.atan2(to.x - a.x, to.z - a.z), 0, go < 1 ? t * 14 : 0.25, 1, st.m));
    }
  }
}

/** A hull that is none of their own: what they tow, what lies at a lair, a merchant running. */
function drawOther(st: State, key: string, kind: CraftKind, style: number, a: { x: number; z: number; heading: number }, way: number, sails: number, dt: number, signals: Signals, list = 0): void {
  let o = st.others.get(key);
  if (!o) {
    const hull = (kind === 'first' || kind === 'dinghy' || kind === 'skiff' ? 'cog' : kind) as ShipKind;
    o = { body: new ShipBody(st.stage, hull, hashOf(key), HIDDEN, sails, { style }), m: new Array<number>(16).fill(0), swell: { heave: 0, roll: 0, pitch: 0 }, yaw: yawOf(a.heading), wake: 0, live: true };
    st.others.set(key, o);
  }
  o.live = true;
  const t = signals.time.seconds, w = signals.wind(a.x, a.z), [long] = drawnHullOf(kind);
  o.yaw += wrap(yawOf(a.heading) - o.yaw) * Math.min(1, dt * 5);
  const sin = Math.sin(o.yaw), cos = Math.cos(o.yaw), along = w.dirX * sin + w.dirZ * cos;
  const scale = kind === 'skiff' ? SKIFF_SCALE : 1, mid = hullMiddleOf((kind === 'first' || kind === 'dinghy' ? 'cog' : kind) as Parameters<typeof hullMiddleOf>[0]);
  o.wake -= dt;
  if (way > 0.3 && o.wake <= 0) {
    wakeRing(st.stage, a.x - sin * long * 0.44, a.z - cos * long * 0.44, 0.35, 2.3, 1.4);
    o.wake = 0.5;
  }
  o.body.setAll(sails);
  o.body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along, strength: w.strength }, 1.2);
  swellAt(t, (a.x * 0.013 + 0.3) % 1, long * 0.35, w.strength * (1 + way * 0.4), o.swell);
  fly(a.x - sin * mid, SEA_Y + o.swell.heave * 0.5 - Math.abs(list) * 0.5, a.z - cos * mid, o.yaw, o.swell.pitch * 0.5, o.swell.roll * 0.5 + list, scale, o.m);
  o.body.pose(o.m, Math.atan2(w.dirX, w.dirZ), scale);
  billowSails(o.body, o.m, 1, along, w.strength, Math.min(1, way / 2), dt, t, hashOf(key));
}
const hashOf = (key: string): number => {
  let h = 7;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 997;
  return h;
};

/** Powder smoke out of its side toward (x, z), as its broadside goes. */
function broadside(st: State, d: PirateDrawing, to: { x: number; z: number }): void {
  for (let i = 0; i < 4; i++) {
    const a = d.rail(-0.75 + i * 0.5, to), dx = to.x - a.x, dz = to.z - a.z, D = Math.hypot(dx, dz) || 1, look = i % 4;
    st.fx.play(`smoke${look}`, () => powderSmokeMesh(look), 1.5, (u, m) => {
      const s = Math.max(0.01, (0.35 + u * 0.9) * (1 - Math.max(0, u - 0.6) * 2.4));
      fly(a.x + (dx / D) * (0.3 + u * 0.7), a.y - 0.2 + u * 0.8, a.z + (dz / D) * (0.3 + u * 0.7), i * 1.7, 0, 0, s, m);
    }, i * 0.09);
    if (i % 2 === 0) hitAt(st.fx, st.stage, a.x + (dx / D) * Math.min(D * 0.5, 1), SEA_Y + 0.55, a.z + (dz / D) * Math.min(D * 0.5, 1), { ship: i === 0 });
    soundAt(st.stage, 'cannon', { x: a.x, z: a.z }, { gain: 0.8, wait: i * 0.09, rate: 1.05 - i * 0.03 });
  }
}

/** The helm's caption (the top line), else the sea's said line. */
function caption(st: State, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(st.stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'harpooners', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);
}
const aside = (st: State, text: string): void => void sayAtSea({ ui: 'harpooners', text, x: 0, y: 0, z: 0, life: SAY }, st.stage);

function sayTold(st: State, h: Harpooners, t: number): void {
  const hunt = h.hunt;
  for (const tl of h.told) {
    if (st.seenTold.has(tl)) continue;
    st.seenTold.add(tl);
    const at = { x: tl.x, z: tl.z };
    const d = tl.id ? st.pirates.get(tl.id) : undefined;
    switch (tl.what) {
      case 'sail':
        // One low horn, far off, and a black sail.
        soundAt(st.stage, 'horn', at, { gain: 1.2, rate: 0.52 });
        caption(st, lines.line(hunt?.merchant ? 'harpooners.merchant' : 'harpooners.sail'));
        break;
      case 'horn':
        soundAt(st.stage, 'horn', at, { gain: 1.5, rate: 0.62 });
        caption(st, lines.line('harpooners.horn'));
        break;
      case 'aim':
        soundAt(st.stage, 'creak', at, { gain: 1.1, rate: 1.35 });
        if (tl.her && h.once('aim')) caption(st, lines.line('harpooners.aim'));
        break;
      case 'throw': {
        soundAt(st.stage, 'cannon', at, { gain: 0.8, rate: 1.45 });
        soundAt(st.stage, 'rope', at, { gain: 1.2, rate: 1.2 });
        const p = hunt?.pirates.find((q) => q.id === tl.id);
        p?.lances.forEach((l, i) => {
          if (l.phase === 'fly' && l.pt < 0.2) d?.kicked(i);
        });
        if (d) {
          const m = d.muzzle(0);
          st.fx.play('smoke1', () => powderSmokeMesh(1), 1.1, (u, mm) => void fly(m.x, m.y + u * 0.6, m.z, 1, 0, 0, Math.max(0.01, (0.25 + u * 0.55) * (1 - u * u)), mm));
        }
        break;
      }
      case 'bite':
        soundAt(st.stage, 'hit-wood', at, { gain: 1.3, rate: 0.8 });
        soundAt(st.stage, 'rope', at, { gain: 1.4, rate: 0.8, wait: 0.12 });
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.55, at.z);
        if (tl.her && (tl.first || t - lastBite > 40)) caption(st, lines.line('harpooners.bite'));
        if (tl.her) lastBite = t;
        break;
      case 'miss':
        splashAt(st.fx, st.stage, at.x, at.z, 0.7);
        soundAt(st.stage, 'splash', at);
        break;
      case 'stuck':
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.3, at.z, { ship: false });
        soundAt(st.stage, 'hit-wood', at);
        break;
      case 'rope':
      case 'parted':
        soundAt(st.stage, 'rope', at, { gain: 1.4, rate: 1.6 });
        soundAt(st.stage, 'splash', at, { gain: 0.6, wait: 0.2 });
        whip(st, at);
        if (tl.her) caption(st, lines.line(`harpooners.${tl.what}`));
        break;
      case 'winch':
        soundAt(st.stage, 'crumble', at, { gain: 0.6, rate: 1.5 });
        soundAt(st.stage, 'hit-wood', at, { rate: 0.7 });
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.9, at.z, { kill: true, ship: true });
        caption(st, lines.line('harpooners.winch'));
        break;
      case 'hook':
        soundAt(st.stage, 'rope', at, { gain: 1.3 });
        soundAt(st.stage, 'hit-wood', at, { gain: 0.8, wait: 0.3 });
        if (tl.her) caption(st, lines.line('harpooners.hook'));
        break;
      case 'broadside': {
        const p = hunt?.pirates.find((q) => q.id === tl.id), s = p?.hook ? shipBy(st, p.hook.on, hunt!) : null;
        if (d) broadside(st, d, s ?? at);
        break;
      }
      case 'cut':
        soundAt(st.stage, 'rope', at, { gain: 1.3, rate: 1.5 });
        whip(st, at);
        if (tl.her) caption(st, lines.line('harpooners.cut'));
        break;
      case 'boarded':
        soundAt(st.stage, 'coin', null, { gain: 1, rate: 0.7 });
        soundAt(st.stage, 'hit-wood', at, { rate: 0.7 });
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.7, at.z);
        caption(st, lines.line('harpooners.boarded', { n: tl.n ?? 0 }));
        break;
      case 'towed':
        soundAt(st.stage, 'horn', at, { gain: 1, rate: 0.7 });
        caption(st, lines.line('harpooners.towed'));
        break;
      case 'freed':
        st.later.push({ in: 1.4, text: lines.line('harpooners.freed'), ui: 'harpooners-freed', life: 6 });
        break;
      case 'back':
        soundAt(st.stage, 'bell', at);
        caption(st, lines.line('harpooners.back'));
        break;
      case 'robbed':
        aside(st, lines.line('harpooners.robbed'));
        break;
      case 'saved':
        soundAt(st.stage, 'coin', null);
        st.later.push({ in: 1.2, text: lines.line('harpooners.saved', { n: tl.n ?? 0 }), ui: 'harpooners-saved', life: 5 });
        break;
      case 'sunk':
        soundAt(st.stage, 'sinking', at, { gain: 1.1 });
        hitAt(st.fx, st.stage, at.x, SEA_Y + 0.7, at.z, { kill: true });
        break;
      case 'won':
        caption(st, lines.line('harpooners.won'));
        break;
      case 'harpoon':
        st.later.push({ in: 4.2, text: lines.line('harpooners.gift'), ui: 'harpooners-gift', life: 9, top: true });
        break;
      case 'fled':
        if (!hunt?.pirates.some((p) => p.loot > 0)) aside(st, lines.line('harpooners.lost'));
        break;
      default:
        break;
    }
  }
}
let lastBite = -99;

/** A rope let go: its ends whip up and fall in the sea. */
function whip(st: State, at: { x: number; z: number }): void {
  for (let i = 0; i < 3; i++) splashAt(st.fx, st.stage, at.x + Math.sin(i * 2.1) * (0.5 + i * 0.4), at.z + Math.cos(i * 2.1) * (0.5 + i * 0.4), 0.35);
  st.fx.play('dust', dustPuffMesh, 0.7, (u, m) => void fly(at.x, SEA_Y + 0.6 + u * 0.5, at.z, 0.4, 0, 0, Math.max(0.01, 0.4 * (1 - u)), m));
}

/** Which of them are on her screen now. */
function tellSeen(st: State, h: Harpooners): void {
  const view = appView() as (Parameters<typeof seenOnScreen>[0] & { getEyeCamera?(): unknown }) | undefined, c = view?.canvas;
  if (!h.hunt || !view || !c) return;
  for (const p of h.hunt.pirates) {
    const [x, y] = seenOnScreen(view, [p.x, SEA_Y + 0.8, p.z]);
    h.seen(p.id, !view.getEyeCamera?.() || (x > -20 && y > -40 && x < c.clientWidth + 20 && y < c.clientHeight + 20));
  }
}

export default defineSystem<State>({
  id: 'lights.fighting.harpooners',
  order: 45,
  create: (ctx) => ({
    stage: ctx.stage, fx: new Fx(ctx.stage), signs: new Signs(ctx.stage), ropes: new Ropes(ctx.stage, 170), pirates: new Map(), others: new Map(),
    shafts: new Pool(ctx.stage, () => harpoonMesh(SHAFT), 6), irons: new Pool(ctx.stage, boardingIronMesh, 12),
    stuck: new Map(), seenTold: new WeakSet(), later: [], creak: 0, music: -1, unbar: null, untodo: null, m: new Array<number>(16).fill(0),
  }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const h = empire ? contentOf(empire, harpooners) : null;
    if (!h) return;
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.harpooners !== h) {
      lc.harpooners = h;
      warmHits(st.fx);
    }
    for (const l of st.later) l.in -= dt;
    for (const l of st.later.filter((x) => x.in <= 0)) if (l.top) caption(st, l.text);
    else sayAtSea({ ui: l.ui, text: l.text, x: 0, y: 0, z: 0, life: l.life }, st.stage);
    if (st.later.length) st.later = st.later.filter((x) => x.in > 0);
    const t = signals.time.seconds, hunt = h.hunt, v = seaOf(st.stage)?.voyage, her = v ? v.boat : null;
    const far = (x: number, z: number): number => (her ? Math.hypot(x - her.x, z - her.z) : Infinity);

    tellSeen(st, h);
    st.signs.begin();
    st.ropes.begin();
    st.shafts.begin();
    st.irons.begin();
    for (const o of st.others.values()) o.live = false;
    const live = new Set<string>();
    const pirate = (look: PirateLook): PirateDrawing | null => {
      let d = st.pirates.get(look.id);
      if (look.sunk && (!d || d.sink >= 1)) return null;
      if (!d) st.pirates.set(look.id, (d = new PirateDrawing(st.stage, look)));
      live.add(look.id);
      d.draw(look, dt, signals);
      return d;
    };
    let winds = 0, hauled: { x: number; z: number } | null = null;
    if (hunt) {
      for (const p of hunt.pirates) {
        if (far(p.x, p.z) > NEAR) continue;
        const d = pirate(lookOf(p, st, hunt, far(p.x, p.z)));
        if (d && p.phase !== 'sunk') drawRopes(st, p, d, hunt, t);
        if (p.winds > winds) [winds, hauled] = [p.winds, p];
        if (p.tow) {
          drawOther(st, `ship-${p.tow.ship}`, p.tow.kind, EMPIRE_STYLE.hers, p.tow, p.phase === 'lair' ? 0 : p.way, 0, dt, signals, 0.09);
          if (d && p.phase !== 'lair') {
            const [fx, fz] = directionOf(p.tow.heading), [long] = drawnHullOf(p.tow.kind);
            const a = d.at(0, 0.8, d.dims.mid - d.dims.long * 0.46);
            st.ropes.lay(a, { x: p.tow.x + fx * long * 0.42, y: SEA_Y + 0.6, z: p.tow.z + fz * long * 0.42 }, 0.35, { n: 8 });
          }
        }
      }
      const m = hunt.merchant;
      if (m && m.state !== 'gone' && far(m.x, m.z) < NEAR) drawOther(st, 'merchant', 'cog', EMPIRE_STYLE.merchant, m, m.way, 1, dt, signals);
    }
    // At their lairs: her ships, stripped of their canvas, and whoever lies by them.
    for (const c of h.captives) {
      if (hunt?.pirates.some((p) => p.tow?.ship === c.ship) || far(c.x, c.z) > NEAR) continue;
      drawOther(st, `ship-${c.ship}`, c.kind, EMPIRE_STYLE.hers, c, 0, 0, dt, signals, c.free ? 0 : 0.09);
    }
    for (const g of h.guards()) {
      if (far(g.x, g.z) > NEAR) continue;
      pirate({ id: `guard-${g.ship}`, i: g.ship % 3, kind: g.kind, size: g.size, x: g.x, z: g.z, heading: g.heading, way: 0, sunk: false, moored: true, winchBroken: false, winds: 0, guns: [], hook: null, far: far(g.x, g.z) });
    }
    for (const [id, d] of st.pirates) {
      if (live.has(id)) continue;
      d.release();
      st.pirates.delete(id);
    }
    for (const [id, o] of st.others) {
      if (o.live) continue;
      o.body.release();
      st.others.delete(id);
    }
    st.signs.end();
    st.ropes.end();
    st.shafts.end();
    st.irons.end();
    sayTold(st, h, t);
    st.fx.step(dt);

    // The winch heard as it hauls: the faster, the oftener.
    st.creak -= dt * (0.5 + winds);
    if (hauled && winds > 0.05 && st.creak <= 0) {
      soundAt(st.stage, 'creak', hauled, { gain: 1.1, rate: 0.85 + winds * 0.2 });
      st.creak = 1.7;
    }
    const bar = h.bar, up = hunt && bar && !hunt.ending ? bar.taken : -1;
    if (up !== st.music) {
      if (up >= 0) bossAt(st.stage, 'harpooners', { nearly: bar!.taken / Math.max(1, bar!.of) });
      else bossAt(st.stage, 'harpooners', null, hunt?.ending === 'won');
      st.music = up;
    }

    st.untodo ??= addTodos(st.stage, () => {
      const out: ReturnType<Parameters<typeof addTodos>[1]>[number][] = [], now = h.hunt;
      if (now && h.bar && !now.ending) {
        const p = now.pirates.find((q) => q.phase !== 'sunk');
        if (p) out.push({ id: 'harpooners', text: lines.line('harpooners.mission'), picture: 'cannon', at: { x: p.x, z: p.z }, hint: lines.line('harpooners.hint'), lead: true });
      }
      const c = h.captives[0];
      if (c && !now?.pirates.some((p) => p.tow?.ship === c.ship)) out.push({ id: 'harpooners-captive', text: lines.line(c.free ? 'harpooners.freed' : 'harpooners.captive'), picture: 'cannon', at: { x: c.x, z: c.z }, ...(c.free ? {} : { hint: lines.line('harpooners.captive-hint') }) });
      return out;
    });
    st.unbar ??= addFoeBar(st.stage, () => {
      const now = h.hunt;
      if (!now || !h.bar || now.ending === 'fled') return null;
      return {
        id: 'harpooners',
        ships: now.pirates.map((p) => ({
          id: p.id, name: lines.line('harpooners.name'), x: p.x, z: p.z, left: p.of - p.taken, of: p.of, sunk: p.phase === 'sunk', away: p.phase === 'run',
          part: { id: 'winch', left: Math.max(0, p.winch.of - p.winch.taken), of: p.winch.of, gone: p.winch.broken },
        })),
      };
    });
  },
  dispose(st) {
    for (const d of st.pirates.values()) d.release();
    for (const o of st.others.values()) o.body.release();
    st.pirates.clear();
    st.others.clear();
    st.signs.release();
    st.ropes.release();
    st.shafts.release();
    st.irons.release();
    st.fx.release();
    bossAt(st.stage, 'harpooners', null);
    st.unbar?.();
    st.untodo?.();
  },
});
