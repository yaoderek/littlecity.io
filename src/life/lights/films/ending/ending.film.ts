// The light is back (Look 12): the end of the game, as its beginning was. Owner: Look.
//
// She presses E at the tower's foot and nothing is said. The day goes down, the guns are silent and every window goes dark; the
// lamp takes; one ring of light goes out over the water round it, over the whole chart, and each town and
// lighthouse of hers lights as it passes; and the view comes down with it to the beach the game began on, in the morning,
// the light on the horizon. There play goes on: she is home, her ships at her pier (`lands`).
//
// It is one line of one camera (./path.ts) told by one clock (./beats.ts). The ring is the picture's own (src/render/light-ring.ts),
// and the mist rolls back with it.

import { GREAT } from '@/empire/lights/lighthouses/tuning';
import type { Empire } from '@/empire/lights-api';
import { lampClock } from '@/life/lights/lighthouses/towers.show';
import powerLines from '@/life/lights/lighthouses/powers.lines';
import { seaOf } from '@/life/lights/sea/show';
import { MID, spotOf, TOWER } from '@/life/lights/wonders/great-lighthouse.plan';
import { appView } from '@/life/lights/view';
import { setLightRing } from '@/render/light-ring';
import { soundRoom } from '@/life/lights/sound/sound.show';
import { defineFilm, type FilmKit } from '../film';
import { setFilmSees } from '../hold';
import { FilmSound, type FilmScore } from '../sound';
import { END, glowAt, heldAt, hourAt, MORNING, ringAt, smooth } from './beats';
import { townLights } from './lights';
import { eyePath, type Ground } from './path';

/** Its music, made to its own clock (tools/music/ending.py: a film timed anew needs it made again), and the water under it. */
export const SCORE: FilmScore = {
  tracks: [{ file: 'music/empire/ending.mp3', under: 'music', rate: 32000, gain: 1.6 }],
  beds: { sea: [[0, 0.35], [END.spark, 0.12], [END.ring, 0.3], [END.home, 0.2], [END.dawn[0] + 4, 0.55], [END.length, 0.5]] },
  ring: 4,
};
/** Seconds of quiet after it before the town's own music comes. */
const QUIET = 7;

const lit = new WeakMap<Empire, { now: boolean }>();
/** The Great Lighthouse was lit a moment ago. */
function justLit(e: Empire): boolean {
  let q = lit.get(e);
  if (!q) {
    const now = { now: false };
    lit.set(e, (q = now));
    e.on('relit', ({ id }) => void (now.now ||= id === GREAT.id));
  }
  return q.now;
}
const beachOf = (k: FilmKit): Ground => seaOf(k.stage)?.wreck ?? k.voyage.berth;

export default defineFilm({
  id: 'ending',
  name: () => powerLines.line('power.dawn'),
  seconds: END.length,
  long: true,
  named: Infinity,
  still: 17,
  sided: false,
  owed: true,
  due: (k) => (justLit(k.empire) ? { x: MID.x, z: MID.z, heading: k.voyage.boat.heading } : null),
  shots: () => [],
  path: (k, _at, again) => {
    const b = k.voyage.boat, near = !again && spotOf(b.x, b.z).r < 70, home = beachOf(k), h = spotOf(home.x, home.z).bearing;
    const eye = near ? (appView()?.getEyeCamera?.() as { eye: readonly number[] } | null | undefined)?.eye : null;
    if (eye && spotOf(eye[0]!, eye[2]!).r < 90) return eyePath({ x: eye[0]!, y: eye[1]!, z: eye[2]! }, { x: home.x, z: home.z });
    const from = near ? b : { x: MID.x + Math.cos((h * Math.PI) / 180) * 34, z: MID.z + Math.sin((h * Math.PI) / 180) * 34 };
    return eyePath({ x: from.x, z: from.z }, { x: home.x, z: home.z });
  },
  open(k, _at, again) {
    const q = lit.get(k.empire), home = beachOf(k), far = spotOf(home.x, home.z).r;
    if (q) q.now = false;
    let from: number | null = null, landed = false;
    const view = appView();
    const lights = townLights(k.stage, k.empire, home);
    let sound: FilmSound | null = null;
    if (!k.still) {
      soundRoom(k.stage, true);
      sound = new FilmSound(SCORE);
    }
    return {
      step(t, _dt, signals) {
        from ??= signals.time.phase;
        lampClock(GREAT.id, Math.max(0, t - END.spark));
        setLightRing({ x: MID.x, z: MID.z, radius: ringAt(t, far), glow: glowAt(t), held: heldAt(t) });
        lights.step(smooth(END.held[0], END.held[1], t) * (1 - smooth(END.dawn[0] + 2, END.dawn[0] + 8, t)));
        // (While it climbs the tower and till the ring is out, no cloud lies before it.)
        setFilmSees(t < END.ring + 1 ? { x: MID.x, y: TOWER.lamp * 0.75, z: MID.z } : null);
        if (t >= 0) sound?.at(t);
        // (Her beach is built while the view is still over the sea.)
        if (t > 16) (view as { aheadAt?(x: number, z: number): void } | undefined)?.aheadAt?.(home.x, home.z);
      },
      hour: (t) => (from === null ? null : hourAt(t, from)),
      lands: again
        ? undefined
        : (signals) => {
            if (landed) return;
            landed = true;
            seaOf(k.stage)?.homecoming?.();
            (signals as { setPhase?(p: number): void }).setPhase?.(MORNING());
          },
      landsAt: END.lands,
      leave(skipped) {
        if (!skipped) return;
        sound?.release(true);
        sound = null;
      },
      close() {
        sound?.release();
        if (!k.still) soundRoom(k.stage, false, QUIET);
        setFilmSees(null);
        lampClock(GREAT.id, null);
        setLightRing(null);
        lights.close();
      },
    };
  },
});
