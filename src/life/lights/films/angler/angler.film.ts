// The Angler comes, the first time (Fighting 51). Owner: Fighting. The light nobody had claimed is on a rod.
//
// One take. From her helm the eye glides down and back to a low place behind her ship, her ship, the rock and the sky in one
// picture, and stays there. The lamp gutters and is out; a breath of nothing. The rock stirs, leans, is lifted off the sea, water
// falling from under it; and behind it what holds it comes up, on and on, the eye only drawing back and looking up to keep
// it in, till all of it stands over her masts. Its eyes open; it roars. Then the same eye glides back to her helm, and it is
// there, where it was, as it was.
//
// It watches the very one the fight has (`held`, ../../fighting/angler/angler.rules.ts) and moves it on by the fight's own
// steps while the world stands still: there is nothing to hand back, and nothing that could jump. Seen again it has one of its own.
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import type { PoseName } from '@/parts/people/pose';
import { anglerMade, stageAngler, type StagedAngler } from '../../fighting/angler/acting';
import { HOLD, holdStep, introStep, lying } from '../../fighting/angler/angler.hold';
import lines from '../../fighting/angler/angler.lines';
import angler from '../../fighting/angler/angler.rules';
import { defineFilm, type FilmKit } from '../film';
import { filmPace } from '../hold';
import { seaOf } from '../../sea/show';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Shot } from '../shots';

/** When its head begins to come; when it stands; when it has roared. */
const HEAD = HOLD.out + HOLD.head + 0.4, STANDS = HOLD.out + HOLD.loom, END = STANDS + HOLD.roar - 0.4;
/** Seen again, the rock lies so far before her. */
const OFF = 13;
const EASY: readonly PoseName[] = ['stand', 'look'];
const AWED: readonly PoseName[] = ['cover', 'look'];
const heldOf = (k: FilmKit) => contentOf(k.empire, angler)?.held ?? null;

export default defineFilm({
  id: 'angler',
  name: () => lines.line('angler.name'),
  seconds: END,
  named: STANDS + 0.6,
  still: STANDS + 1.4,
  way: { in: 2.3, out: 2 },
  firm: true,
  due(k) {
    const now = heldOf(k);
    if (!now || now.phase !== 'out' || now.pt > 0.4 || !k.voyage.helm || !anglerMade(k.stage)) return null;
    const b = k.voyage.boat;
    // (Told from her toward the rock, however she lies.)
    return { x: b.x, z: b.z, heading: headingOf(now.lure.x - b.x, now.lure.z - b.z) };
  },
  shots(k, at): readonly Shot[] {
    const half = herShape(k.stage, k.voyage).long / 2, now = heldOf(k), d = now ? Math.hypot(now.lure.x - at.x, now.lure.z - at.z) : OFF;
    return [
      {
        till: HEAD,
        from: { eye: [-6.5, 4.4, -half - 10], at: [0.6, 5.2, d], fov: 48 },
        to: { eye: [-6.7, 4.2, -half - 10.8], at: [0.6, 5.6, d], fov: 48 },
      },
      {
        till: END,
        into: STANDS - HEAD - 1,
        move: 'rest',
        from: { eye: [-9.4, 4.2, -half - 22], at: [0, 17.4, d + 4], fov: 56 },
        to: { eye: [-9.7, 4.2, -half - 23], at: [0, 17.6, d + 4], fov: 56 },
      },
    ];
  },
  open(k, f, again) {
    const now = again ? null : heldOf(k), crew = new Crew(k.stage, herShape(k.stage, k.voyage).crew), p = pointOf(f, [0, 0, OFF]);
    const h = now ?? lying(p[0], p[2], Math.atan2(f.x - p[0], f.z - p[2]), HOLD.ahead);
    if (!now) h.lure.yaw = h.yaw;
    const st: StagedAngler = { k: h, shape: contentOf(k.empire, angler)?.now?.shape ?? 'light', dt: 0 };
    stageAngler(k.stage, st);
    return {
      ready: () => anglerMade(k.stage),
      step(t, dt) {
        st.dt = t > 0 ? dt : 0;
        if (t > 0) {
          // (As the world gathers way again its rules take their share of the time, and this the rest.)
          holdStep(h, dt * (now ? 1 - filmPace() : 1));
          introStep(h);
        }
        crew.step(herFrame(k.stage, k.voyage), t < HEAD ? EASY : AWED, h.lure.x, h.lure.z, dt);
      },
      leave() {
        crew.leave();
        // (Her own view, as the eye comes home to it, is turned up to what stands before her.)
        if (now) seaOf(k.stage)?.lookUp?.(34);
      },
      after() {
        // (She plays: it is its rules' alone.)
        if (now) stageAngler(k.stage, null);
        return !crew.gone;
      },
      close() {
        stageAngler(k.stage, null);
        crew.release();
      },
    };
  },
});
