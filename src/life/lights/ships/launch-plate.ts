// (Sea 22) A new ship's launch, as the shell shows it. Owner: Ships.
//
//   the plate   as she splashes in (./yard.system.ts `launchesOf`), her name on a cream plate over her: (Sea 34) the
//               name her card gives her, by her id (./names.ts; was four a kind, ./launch.lines.ts). It follows her down the ways and as she comes to
//               rest, PLATE.keep seconds, then fades
//   the bell    a short rising chime as she goes in (the game has no coin or cheer sound; the conquest's bell is
//               the model, src/life/lights/fighting/conquest/conquest.show.ts)
//   the line    one said-line at the bottom (the helm's keys line, `lc-card lc-job-hint`): "<name> · Take her
//               helm?", LINE.keep seconds. E or a click on it takes her helm (`Launches.helm`, ./start.ts); a job
//               on the view or the interface put away hides it
//
// The camera is never moved: she is seen where the player is looking, or not at all.

import { herName } from './names';
import { SEA_Y } from '@/core/grid';
import type { TownView } from '@/render/api';
import type { LifeStage } from '@/life/api';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import type { ShipKind } from '@/empire/lights-api';
import { fleetOf } from './fleet.system';
import lines from './launch.lines';
import { launchesOf } from './yard.system';
import './launch-plate.css';

/** Seconds the plate and the line stay; how high over the water the plate stands while she is down the ways. */
export const PLATE = { keep: 6, up: 3.6 } as const;
export const LINE = { keep: 14 } as const;
/** The chime: a rising third and fifth. */
const CHIME = { notes: [784, 988, 1175], apart: 0.11, gain: 0.07 } as const;

/**
 * Her name, by her id. (Sea 34) The name her card, her hover card and the Fleet tab give her (a sea bird's:
 * ./names.ts `herName`): the plate said "Little Tern" over a skiff her card called the Heron.
 */
export function nameOf(_kind: ShipKind, id: number): string {
  return herName(id);
}

let ac: AudioContext | null = null;
let out: GainNode | null = null;
function chime(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  if (!ac) {
    ac = holdAudio();
    out = ac.createGain();
    out.connect(ac.destination);
  }
  out!.gain.value = 0.6 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  if (ac.state === 'suspended') void ac.resume();
  const now = ac.currentTime;
  CHIME.notes.forEach((f, i) => strike(ac!, out!, f, 'bell', CHIME.gain - i * 0.01, now + i * CHIME.apart));
}

export interface LaunchHost {
  view: TownView;
  parent: HTMLElement;
  stage: LifeStage;
  kindOf(id: number): ShipKind | null;
  /** Takes her helm (false: not now). */
  helm(id: number): boolean;
  /** A job has the view, or the interface is put away. */
  busy(): boolean;
}

export interface Launches {
  frame(dt: number): void;
  dispose(): void;
}

export function startLaunches(host: LaunchHost): Launches {
  const seen = new Set<number>();
  // Launches already splashed when the shell starts (a scene opened mid-launch) still get their plate.
  const plates: { ship: number; el: HTMLElement; age: number }[] = [];
  let said: { ship: number; el: HTMLElement; age: number } | null = null;

  const drop = (): void => {
    said?.el.remove();
    said = null;
  };
  const take = (): void => {
    if (!said) return;
    const id = said.ship;
    if (host.helm(id)) drop();
  };
  const onKey = (e: KeyboardEvent): void => {
    if (!said || e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'e' && e.key !== 'E')) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (host.busy() || said.el.hidden) return;
    e.preventDefault();
    take();
  };
  window.addEventListener('keydown', onKey);

  const where = (ship: number): { x: number; y: number; z: number } | null => {
    const l = launchesOf(host.stage).find((x) => x.ship === ship);
    if (l) return { x: l.x, y: SEA_Y + PLATE.up, z: l.z };
    const s = fleetOf(host.stage).find((x) => x.id === ship);
    return s ? { x: s.top.x, y: s.top.y + 0.5, z: s.top.z } : null;
  };

  return {
    frame(dt) {
      for (const l of launchesOf(host.stage)) {
        if (!l.splashed || seen.has(l.ship)) continue;
        seen.add(l.ship);
        const kind = host.kindOf(l.ship);
        if (!kind) continue;
        const name = nameOf(kind, l.ship);
        chime();
        const el = document.createElement('div');
        el.className = 'lc-ship-plate';
        el.dataset.ui = 'ship-plate';
        el.textContent = name;
        host.parent.appendChild(el);
        plates.push({ ship: l.ship, el, age: 0 });
        drop();
        const line = document.createElement('button');
        line.type = 'button';
        line.className = 'lc-card lc-job-hint lc-ship-launch';
        line.dataset.ui = 'ship-launch';
        line.dataset.ship = String(l.ship);
        line.textContent = lines.line('launch.take', { name });
        line.addEventListener('click', take);
        host.parent.appendChild(line);
        said = { ship: l.ship, el: line, age: 0 };
      }
      const busy = host.busy();
      for (let i = plates.length - 1; i >= 0; i--) {
        const p = plates[i]!;
        p.age += dt;
        const at = p.age < PLATE.keep ? where(p.ship) : null;
        if (!at) {
          p.el.remove();
          plates.splice(i, 1);
          continue;
        }
        const [x, y] = host.view.worldToScreen([at.x, at.y, at.z]);
        p.el.hidden = busy;
        p.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        p.el.classList.toggle('lc-ship-plate-out', p.age > PLATE.keep - 0.8);
      }
      if (said) {
        said.age += dt;
        if (said.age > LINE.keep) drop();
        else said.el.hidden = busy;
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      for (const p of plates) p.el.remove();
      plates.length = 0;
      drop();
    },
  };
}
