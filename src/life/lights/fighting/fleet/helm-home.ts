// "Send home" at the helm (Sea 48). Owner: Sea.
//
//   a ship pointed at   any ship of hers, near or far, with her fleet or not: a tag over her, "Send home" with its H, beside
//                       what E does with her ("Join fleet"); on her way "Stop here"
//   her own             H (nothing pointed at), or on a phone the button by the ship's (a mouse is held at the helm): she sails home by herself, the eye staying aboard:
//                       the same way as any other's (./homeward.rules.ts `way`), and into a berth as E moors her. Any
//                       steering key takes her back at once; H again stops her. Her helm left on the way, she sails on.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { hullOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import { actTag, setHow, tagWords } from '@/life/lights/tag/tag';
import { sizeOf } from '@/life/lights/boxes';
import { hullBar, wholeOf } from '../mends/hull-bar';
import lines from './homeward.lines';
import type { FleetShip, FleetShipView } from './fleet.rules';
import { homeAct, homeState, homeWord } from './home-acts';
import homewardRules, { HOMEWARD } from './homeward.rules';

const COURSE = 'home';
/** Seconds she tries for a berth by the pier before she only lies off it. */
const BERTHING = 25;
/** Milliseconds a frame spent on working out her way. */
const LAYING = 5;

export interface HelmHome {
  /** H: the ship pointed at, else her own. False: not now. */
  press(): boolean;
  own(): boolean;
  /** Her own ship's: for the button. */
  state(): 'may' | 'going' | null;
  /** Each frame. `pointed`: the ship of hers under the aim; `at`: where its tag stands (CSS pixels); `beside`: the word that stands there already, moved over to make room. */
  step(dt: number, pointed: FleetShipView | null, at: readonly [number, number] | null, beside: HTMLElement | null): void;
  dispose(): void;
}

export function mountHelmHome(layer: HTMLElement, o: { empire: Empire; voyage: Voyage; say(text: string): void; free(): boolean }): HelmHome {
  const { voyage } = o;
  let who: FleetShip | null = null;
  const tag = actTag({ ui: 'sea-send-home', how: 'h', act: () => void press() });
  tag.classList.add('lc-sea-word');
  const bar = hullBar();
  layer.appendChild(tag);
  /** Her own way: being laid, sailed, or coming in to a berth; the ship that sails it. */
  let laying: ReturnType<NonNullable<ReturnType<typeof rules>>['way']> | null = null;
  /** Lying still till a patrol has passed: seconds of it, and whether that was enough. Then the way she sails now, and seconds since it was laid. */
  let waits: { t: number; bold: boolean } | null = null;
  let on: { legs: readonly { x: number; z: number }[]; t: number } | null = null;
  let sails: FleetShip | null = null, berthing = 0, left: { ship: FleetShip; t: number } | null = null;
  const rules = () => contentOf(o.empire, homewardRules);
  const mine = (): FleetShip | null => (voyage.craft.kind === 'dinghy' ? null : voyage.craft.ship ?? 'first');
  const stop = (): void => {
    laying = sails = on = waits = null;
    berthing = 0;
    if (voyage.course?.id === COURSE) voyage.setCourse(null);
  };
  const off = [
    voyage.on('arrived', (a) => {
      if (a.id === COURSE && sails !== null) berthing = BERTHING;
    }),
    voyage.on('moored', stop),
  ];
  const own = (): boolean => {
    if (sails !== null) {
      stop();
      return true;
    }
    const ship = mine(), h = rules(), b = ship === null ? null : h?.berth('first');
    if (!voyage.helm || ship === null || !b || !o.free()) return false;
    laying = h!.way(voyage.boat, b, hullOf(voyage.craft.kind)[1]);
    sails = ship;
    o.say(lines.line('homeward.yours'));
    return true;
  };
  /** Her way laid anew from where she is. */
  const again = (): void => {
    const h = rules(), b = h?.berth('first');
    if (h && b) laying = h.way(voyage.boat, b, hullOf(voyage.craft.kind)[1]);
  };
  const press = (): boolean => {
    if (who === null) return own();
    const no = homeAct(o.empire, who);
    if (no) o.say(no);
    return true;
  };
  return {
    press,
    own,
    state: () => (!voyage.helm || mine() === null ? null : sails !== null ? 'going' : o.free() ? 'may' : null),
    step(dt, pointed, at, beside) {
      // ── her own ──
      if (sails !== null && (!voyage.helm || mine() !== sails)) {
        // (Her helm left, or another's taken: she sails on, as one sent.)
        left = { ship: sails, t: 3 };
        stop();
      }
      if (left) {
        const h = rules();
        if (h?.may(left.ship)) {
          h.send(left.ship);
          left = null;
        } else if ((left.t -= dt) <= 0) left = null;
      }
      if (laying) {
        // (A few milliseconds of it a frame: she is off within the second on a slow computer too.)
        const till = performance.now() + LAYING;
        let legs = laying();
        while (legs === undefined && performance.now() < till) legs = laying();
        const b = rules()?.berth('first');
        if (legs === null || (legs && !b)) {
          stop();
          o.say(lines.line('homeward.none'));
        } else if (legs && b) {
          laying = null;
          on = { legs, t: 0 };
          // (A patrol about to cross before her: she lies still, and looks again.)
          if (!waits?.bold && rules()!.wary(voyage.boat, legs)) {
            if (!waits) o.say(lines.line('homeward.wait'));
            waits ??= { t: 0, bold: false };
            if (voyage.course?.id === COURSE) voyage.setCourse(null);
          } else {
            if (!waits?.bold) waits = null;
            voyage.setCourse({ id: COURSE, x: b.x - 0.5, z: b.z - 0.5, legs });
          }
        }
      } else if (sails !== null && berthing > 0) {
        berthing -= dt;
        // (By the pier: into the nearest berth free, as E "Moor" does. A key pressed takes her back.)
        if (voyage.sailingIn) berthing = BERTHING;
        else if (Math.abs(voyage.steer) > 0.3 || Math.abs(voyage.throttle) > 0.3 || berthing <= 0) stop();
        else if (Math.floor(berthing * 2) !== Math.floor((berthing + dt) * 2)) voyage.moor();
      } else if (sails !== null && voyage.course?.id !== COURSE) {
        if (!waits || Math.abs(voyage.steer) > 0.3 || Math.abs(voyage.throttle) > 0.3) stop();
        else {
          const t = waits.t;
          if ((waits.t += dt) > HOMEWARD.wait) waits.bold = true;
          if (waits.bold || Math.floor(t / HOMEWARD.wary) !== Math.floor(waits.t / HOMEWARD.wary)) again();
        }
      } else if (waits?.bold) {
        if ((waits.t += dt) > HOMEWARD.wait + HOMEWARD.bold) waits = null;
      } else if (on && (on.t += dt) > HOMEWARD.wary) {
        // (A patrol has come across her way: laid again round it.)
        on.t = 0;
        const at = voyage.boat, near = on.legs.map((l) => Math.hypot(l.x - at.x, l.z - at.z));
        if (rules()?.wary(at, on.legs.slice(near.indexOf(Math.min(...near))))) again();
      }
      // ── the ship pointed at ──
      const s = pointed ? homeState(o.empire, pointed.ship) : null;
      who = s && at ? pointed!.ship : null;
      if (tag.hidden !== (who === null)) tag.hidden = who === null;
      if (who === null || !at) return;
      const w = homeWord(s);
      if (tag.dataset.k !== w) {
        tag.dataset.k = w;
        tagWords(tag, '', w);
        setHow(tag, 'h');
        tag.prepend(bar.el);
      }
      bar.set(wholeOf(o.empire, who, pointed!.kind));
      const shown = beside && !beside.hidden ? beside : null, a = shown ? sizeOf(shown).w : 0, b = sizeOf(tag).w, gap = shown ? 6 : 0;
      if (shown) shown.style.transform = `translate(${Math.round(at[0] - (b + gap) / 2)}px, ${Math.round(at[1])}px)`;
      tag.style.transform = `translate(${Math.round(at[0] + (a + gap) / 2)}px, ${Math.round(at[1])}px)`;
    },
    dispose() {
      for (const f of off) f();
      tag.remove();
    },
  };
}
