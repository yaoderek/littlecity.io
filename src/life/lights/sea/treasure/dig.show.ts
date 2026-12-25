// Hauling it up, as it is seen (Sea 45): ./haul.ts brings up the chest and what is in it; here are the eye and her crew.
//
//   at the X   she stops, and the view goes from the player's own to one with her and the chest in it, in one move
//              (../../films/flight.ts). Two or three of her crew heave on ropes that go down where the X was
//   the find   it is held up over its chest; its card is beside it (../../fighting/wonder-gifts/drop-card.ts), and one click or E
//              fits it to her
//   the whale  the last find is no chest: the same move, from further off, for the old whale coming up beside her
//   over       it goes aboard, the view flies back to the one she would have had, and the helm is hers as it lands
//
// Stepped before the other shows, as the films are: her helm has set its own eye by then. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { headingOf } from '@/empire/voyage/sailing';
import type { EyePose } from '@/render/api';
import { flight, flightSeconds, smooth } from '../../films/flight';
import { dropKey } from '../../fighting/wonder-gifts/drop-card';
import { Ropes, type Point } from '../../fighting/harpooners/ropes.draw';
import { drawnHull } from '../../ships/fleet.system';
import { appView } from '../../view';
import { Walker } from '../../walker';
import { hullOf } from '../boat.system';
import { RIG } from '../meshes';
import { seaOf, type SeaShow } from '../show';
import { HAUL } from './haul';
import { huntOf, type Hunt } from './hunt';

interface Hands {
  escapeFirst: (() => boolean) | null;
  keyFirst: ((e: KeyboardEvent) => boolean) | null;
  hand(who: string, on: boolean): void;
  readonly active: unknown;
}
const frameOf = (): Hands | null => (globalThis as { __lc?: { jobs?: { frame?: Hands } } }).__lc?.jobs?.frame ?? null;
interface EyeView {
  getEyeCamera?(): EyePose | null;
  setEyeCamera?(p: EyePose | null): void;
  canvas?: { clientWidth: number; clientHeight: number };
}
type Dig = NonNullable<Hunt['dig']>;
interface Going {
  at: Dig;
  k: number;
  secs: number;
  home: boolean;
  film: EyePose;
  free: () => void;
}
interface State {
  stage: LifeStage;
  going: Going | null;
  ropes: Ropes;
  men: Walker[] | null;
  t: number;
}

/** Nothing of her hands reaches the game under it but her sailing keys (held as the view lands, she sails) and the card's. */
function hands(): () => void {
  const frame = frameOf(), was = frame ? { esc: frame.escapeFirst, key: frame.keyFirst } : null;
  const swallow = (e: Event): void => {
    if (e.target instanceof Element && e.target.closest('.lc-drop')) return;
    e.stopImmediatePropagation();
    if (e.cancelable && e.type !== 'pointerdown') e.preventDefault();
  };
  const KINDS = ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'wheel', 'touchstart'] as const;
  for (const k of KINDS) window.addEventListener(k, swallow, { capture: true, passive: false });
  const key = (e: KeyboardEvent): boolean => !e.metaKey && !e.ctrlKey && (dropKey(e) || !/^(Key[WASD]|Arrow|Escape|Enter|Tab|Space)/.test(e.code)), esc = (): boolean => true;
  frame?.hand('dig', true);
  if (frame) [frame.escapeFirst, frame.keyFirst] = [esc, key];
  let done = false;
  return () => {
    if (done) return;
    done = true;
    setTimeout(() => {
      for (const k of KINDS) window.removeEventListener(k, swallow, true);
    }, 60);
    if (frame && was) {
      if (frame.escapeFirst === esc) frame.escapeFirst = was.esc;
      if (frame.keyFirst === key) frame.keyFirst = was.key;
      frame.hand('dig', false);
    }
  };
}

const world = (m: ArrayLike<number>, x: number, y: number, z: number): Point => ({ x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! });

/** Where so many of her crew stand to heave (on her deck, at the rail nearest the chest), and how long she is. */
function deck(stage: LifeStage, show: SeaShow, at: Dig): { feet: Point[]; long: number } | null {
  const c = show.voyage.craft;
  if (c.kind === 'first') {
    const h = hullOf(stage);
    return h && { feet: [world(h.m, 0, RIG.seat.y + 0.02, RIG.sits[1]!.z + 0.3), world(h.m, 0.05, RIG.seat.y + 0.02, RIG.sits[1]!.z - 0.25)], long: 3.4 };
  }
  const d = c.ship === null ? null : drawnHull(stage, c.ship);
  if (!d) return null;
  const { rig, m } = d, a = world(m, 1, 0, 0), b = world(m, -1, 0, 0);
  const side = Math.hypot(a.x - at.x, a.z - at.z) < Math.hypot(b.x - at.x, b.z - at.z) ? 1 : -1;
  return { feet: [0.4, 0.5, 0.6].map((t) => world(m, side * rig.halfBeam * 0.5, rig.hull.deck(t), rig.hull.z(t, rig.hull.deck(t)))), long: (rig.bow - rig.stern) * Math.hypot(m[8]!, m[10]!) };
}

/** The film's eye: her and the chest in one picture, the chest near its middle and she to the left, the card's side left free. */
function eyeOf(show: SeaShow, at: Dig, long: number, wide: number): EyePose {
  const b = show.voyage.boat, v = show.voyage, dx = at.x - b.x, dz = at.z - b.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  const far = at.whale ? (wide < 1 ? 30 : 22) : (wide < 1 ? 11.5 : 8.6) + long * 0.42 + Math.max(0, l - 4) * 0.9, high = at.whale ? 6 : 3.1 + long * 0.12;
  const back = at.whale ? l * 0.2 : Math.max(Math.min(1.4, l * 0.3), (l - 4) * 0.6), look = { x: at.x - ux * back, z: at.z - uz * back };
  let best: { x: number; z: number; bad: number } | null = null;
  // (She to the chest's left is one side of the line between them; a little round either way to keep out of land.)
  for (const turn of [0, 0.35, -0.35, 0.7, -0.7, Math.PI, Math.PI - 0.5, Math.PI + 0.5]) {
    const c = Math.cos(turn), s = Math.sin(turn), nx = -uz * c - ux * s * 1, nz = ux * c - uz * s;
    let bad = turn > 1 ? 1.5 : Math.abs(turn);
    for (let r = 2.5; r <= far + 1; r++) if (v.solid(look.x + nx * r, look.z + nz * r)) bad += r > far - 2 ? 2 : 1;
    if (!best || bad < best.bad) best = { x: nx, z: nz, bad };
  }
  // (All of it a little to the left: the card stands at the right.)
  const off = wide < 1 || at.whale ? 0 : far * 0.17, rx = best!.z * off, rz = -best!.x * off;
  look.x += rx;
  look.z += rz;
  const eye: [number, number, number] = [look.x + best!.x * far, Math.max(SEA_Y, at.y) + high, look.z + best!.z * far];
  const ex = look.x - eye[0], ey = at.y + 2.5 - eye[1], ez = look.z - eye[2];
  return { eye, yaw: headingOf(ex, ez), pitch: (Math.atan2(ey, Math.hypot(ex, ez)) * 180) / Math.PI, fov: wide < 1 ? 62 : 46 };
}

function crew(st: State, show: SeaShow, at: Dig, dt: number): void {
  const d = deck(st.stage, show, at), heaving = at.t < HAUL.open;
  st.ropes.begin();
  if (d && !at.whale) {
    const men = (st.men ??= [new Walker(st.stage, 0x90b1, 11), new Walker(st.stage, 0x90b2, 12), new Walker(st.stage, 0x90b4, 3)]);
    men.forEach((w, i) => {
      const f = d.feet[i];
      if (!f) return w.hide();
      const l = Math.hypot(at.x - f.x, at.z - f.z) || 1, pull = heaving ? 0.09 * Math.max(0, Math.sin(at.t * 6 + i * 0.4)) : 0;
      w.still = heaving ? 'tend' : at.t > HAUL.open + 0.4 && at.t < HAUL.down ? 'cheer' : 'look';
      w.at({ x: f.x - ((at.x - f.x) / l) * pull, y: f.y, z: f.z - ((at.z - f.z) / l) * pull }, Math.atan2(at.x - f.x, at.z - f.z));
      w.update(dt);
      // The rope: taut while they heave, slack once it is up.
      if (at.t < HAUL.down) st.ropes.lay({ x: w.x + ((at.x - f.x) / l) * 0.16, y: f.y + 0.42, z: w.z + ((at.z - f.z) / l) * 0.16 }, { x: at.x, y: at.y + (at.t > HAUL.up ? 0.5 : -0.3), z: at.z }, heaving ? 0.05 : 0.5, { n: 8, hum: heaving ? 0.7 : 0, t: st.t });
    });
  }
  st.ropes.end();
}

export default defineSystem<State>({
  id: 'lights.sea.treasure-dig',
  order: -49,
  create: (ctx) => ({ stage: ctx.stage, going: null, ropes: new Ropes(ctx.stage, 30), men: null, t: 0 }),
  update(st, raw) {
    const show = seaOf(st.stage), hunt = huntOf(st.stage);
    if (!show || typeof document === 'undefined' || (!hunt.dig && !st.going)) return;
    const dt = Math.min(0.05, raw), view = appView() as EyeView | undefined, play = view?.getEyeCamera?.() ?? null, v = show.voyage;
    st.t += dt;
    if (!st.going) {
      if (!v.helm || !play) return;
      const wide = view?.canvas ? view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight) : 1.6;
      const film = eyeOf(show, hunt.dig!, deck(st.stage, show, hunt.dig!)?.long ?? 3.4, wide);
      st.going = { at: hunt.dig!, k: 0, secs: flightSeconds(play, film), home: false, film, free: hands() };
      document.documentElement.classList.add('lc-filming');
    }
    const g = st.going;
    if (!v.helm || frameOf()?.active !== 'helm') return stop(st);
    if (!hunt.dig && !g.home) {
      g.home = true;
      g.free();
      if (play) g.secs = flightSeconds(play, g.film);
    }
    // She lies still till it is over.
    if (!g.home) (v.boat as { speed: number }).speed = 0;
    g.k = Math.max(0, Math.min(1, g.k + ((g.home ? -1 : 1) * dt) / g.secs));
    if (g.home && g.k < 0.35) document.documentElement.classList.remove('lc-filming');
    if (g.home && g.k <= 0) return stop(st);
    crew(st, show, g.at, dt);
    if (play) view!.setEyeCamera!(flight(play, g.film, smooth(g.k), g.at));
  },
  dispose(st) {
    stop(st);
    st.men?.forEach((w) => w.release());
  },
});

function stop(st: State): void {
  const g = st.going;
  st.going = null;
  st.men?.forEach((w) => w.hide());
  st.ropes.begin();
  st.ropes.end();
  if (!g) return;
  g.free();
  document.documentElement.classList.remove('lc-filming');
}
