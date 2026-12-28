// The Angler's turn, the first time (Fighting 50). Owner: Fighting. The light nobody had claimed is on a rod.
//
//   to 2.6 s      from high over her quarter, the way she looked at it: its lamp is out. Nothing is heard. The water goes dark, out from
//                 the rock and under all her ships; two eyes open in it, mild; they see her, and are not
//   2.6 to 5 s    from low beside her, looking up: the rock is lifted off the sea, leaning, the water falling from under it, and its
//                 landing breaks off
//   5 to 7.4 s    the same eye, drawing back over her deck: behind the lamp, what holds it
//
// Then her helm again, and the ring already closing round her: she has the bite's whole sign to be out of it in.
//
// The one shown is the film's own (../../fighting/angler/acting.ts), held as its rules hold theirs (`holdStep`); they are handed
// how it lay as the film was left.
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import type { PoseName } from '@/parts/people/pose';
import { anglerMade, stageAngler, type StagedAngler } from '../../fighting/angler/acting';
import { go, HOLD, holdStep, lying, type Hold } from '../../fighting/angler/angler.hold';
import lines from '../../fighting/angler/angler.lines';
import angler from '../../fighting/angler/angler.rules';
import { toldSounds } from '../../fighting/angler/angler.sounds';
import { defineFilm } from '../film';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Shot } from '../shots';

const CUT = { lift: 2.7, head: 5.1, end: HOLD.loom } as const;
/** Seen again, the rock lies so far before her. */
const OFF = 10;
const EASY: readonly PoseName[] = ['stand', 'look'];
const AWED: readonly PoseName[] = ['cover', 'look'];

export default defineFilm({
  id: 'angler',
  name: () => lines.line('angler.name'),
  seconds: CUT.end,
  named: 5.6,
  still: 6.6,
  way: { in: 0.9, out: 0.9 },
  due(k) {
    const now = contentOf(k.empire, angler)?.now;
    if (!now || now.phase !== 'loom' || now.pt > 0.5 || !k.voyage.helm || !anglerMade(k.stage)) return null;
    const b = k.voyage.boat;
    // (Told from her toward the rock, however she lies.)
    return { x: b.x, z: b.z, heading: headingOf(now.lure.x - b.x, now.lure.z - b.z) };
  },
  shots(k): readonly Shot[] {
    const her = herShape(k.stage, k.voyage), half = her.long / 2, up = her.rail(0);
    return [
      {
        till: CUT.lift,
        from: { eye: [-7, 15, -half - 13], at: [0, 0, 6], fov: 50 },
        to: { eye: [-6, 14, -half - 11], at: [0, 0, 8], fov: 50 },
      },
      {
        till: CUT.head,
        into: 1.2,
        from: { eye: [-5.5, up + 1.6, -half - 4], at: [0.5, 4.5, 11], fov: 54 },
        to: { eye: [-6, up + 1.4, -half - 5], at: [0.5, 8, 12], fov: 56 },
      },
      {
        till: CUT.end,
        into: 1.1,
        move: 'rest',
        from: { eye: [-7, up + 2.2, -half - 9], at: [0, 9.5, 14], fov: 58 },
        to: { eye: [-7.5, up + 2.6, -half - 12], at: [0, 9.5, 14], fov: 58 },
      },
    ];
  },
  open(k, f, again) {
    const rules = contentOf(k.empire, angler), now = again ? null : (rules?.now ?? null), crew = new Crew(k.stage, herShape(k.stage, k.voyage).crew);
    const p = pointOf(f, [0, 0, OFF]), h: Hold = now
      ? { phase: 'loom', pt: now.pt, t: now.t, x: now.x, z: now.z, yaw: now.yaw, up: now.up, pitch: now.pitch, jaw: now.jaw, lids: now.lids, angry: now.angry, lure: { ...now.lure }, signs: now.signs, late: false, sweep: null, dive: 0, gloom: now.gloom }
      : lying(p[0], p[2], Math.atan2(f.x - p[0], f.z - p[2]), HOLD.ahead);
    if (!now) {
      go(h, 'loom');
      h.lure.lit = 0;
      h.lure.yaw = h.yaw;
    }
    const st: StagedAngler = { k: h, shape: now?.shape ?? 'light', dt: 0 };
    stageAngler(k.stage, st);
    let groaned = false, left = false;
    const handBack = (): void => {
      if (left) return;
      left = true;
      if (now) rules?.turned(h);
    };
    return {
      ready: () => anglerMade(k.stage),
      step(t, dt) {
        st.dt = 0;
        if (t > 0 && h.pt < HOLD.loom) {
          st.dt = dt;
          holdStep(h, dt);
        }
        if (!groaned && again && t > 0) {
          groaned = true;
          toldSounds(k.stage, { what: 'loom', at: 0, x: h.x, z: h.z });
        }
        crew.step(herFrame(k.stage, k.voyage), t < HOLD.sees ? EASY : AWED, h.lure.x, h.lure.z, dt);
      },
      leave() {
        crew.leave();
        handBack();
        if (now) stageAngler(k.stage, null);
      },
      after: () => !crew.gone,
      close() {
        handBack();
        stageAngler(k.stage, null);
        crew.release();
      },
    };
  },
});
