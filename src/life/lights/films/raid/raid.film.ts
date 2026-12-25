// The first attack from the sea on her town (Slice 06, 08; for Fighting 30). Owner: Slice. Derek, 2026-12-24: "I want it to be
// continuous." One unbroken move: from wherever her view is (the town, the map, a helm at the other end of the sea) the eye
// goes to them, low on the water before their bows, holds them as they come on, and goes back exactly to where it was. Five
// seconds in all. It is her warning: they still lie off when she has her hands back, every second of their coming left to her.
//
// What it shows is the attack itself, its own ships, fog and drum, sailing up to where they lie off
// (../../fighting/town-attack/acting.ts): nothing is added to the world for it and nothing taken away. Until the view can
// go there (their water built, where she is far off) they are kept back, so she sees them come.
//
// Told from one of them as it comes to lie, ahead being the way it comes from.

import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { Signals } from '@/life/api';
import { stageAttack, stagedAttack, toGo } from '../../fighting/town-attack/acting';
import lines from '../../fighting/town-attack/town-attack.lines';
import { AttackShips } from '../../fighting/town-attack/ships.draw';
import rules, { SHIPS, type Attack, type Attacker } from '../../fighting/town-attack/town-attack.rules';
import { appView, inJob, mapK } from '../../view';
import { quiet } from '../calm';
import { defineFilm, type FilmKit, type Place } from '../film';
import { pointOf, type Shot, type V3 } from '../shots';

/** It begins only with this many seconds of their coming left to her. */
const LEFT = 5;
/** Seconds it waits for their water to be built, at the most; and how far round them (columns). */
const WAITS = 6, ROUND = 40;
/** The view's way there, the hold, and its way back (seconds): five in all, at the most. */
const WAY = { in: 1.55, out: 1.35 } as const, HOLD = 2.05;

const now = (k: FilmKit): Readonly<Attack> | null => contentOf(k.empire, rules)?.now ?? null;

/** Where an eye may stand before one of them: degrees off its bow. The nearest to it first. */
const OFF_BOW = [22, -22, 34, -34, 48, -48, 10, -10] as const;
/** Columns from that eye to where the ship comes to lie. */
const BACK = 9.5;

interface Stand extends Place {
  /** Degrees off its bow the eye stands. */
  off: number;
}
/** How well one of them (or a place) is seen from there: land in the way or under the eye, ships of hers before it (0: none). */
function shut(k: FilmKit, at: Place, off: number): number {
  const rad = (off * Math.PI) / 180;
  let bad = 0;
  for (let i = 0; i <= 10; i++) {
    const d = (BACK + 1.5) * (1 - i / 10), wide = i < 4 ? 2.2 : 3;
    for (const w of [-wide, 0, wide]) {
      const [x, , z] = pointOf({ ...at, side: 1 }, [Math.sin(rad) * d + Math.cos(rad) * w, 0, -Math.cos(rad) * d + Math.sin(rad) * w]);
      if (k.voyage.solid(x, z)) bad += w === 0 ? 2 : 1;
      if (w === 0 && k.voyage.hulls().some((h) => Math.hypot(h.x - x, h.z - z) < h.long / 2 + 1.6)) bad += 2;
    }
  }
  return bad;
}
function standBy(k: FilmKit, at: Place): Stand & { bad: number } {
  let best: (Stand & { bad: number }) | null = null;
  for (const off of OFF_BOW) {
    const bad = shut(k, at, off);
    if (!best || bad < best.bad) best = { ...at, off, bad };
  }
  return best!;
}
/** The one of them the view goes to, as it comes to lie, looking out the way it comes from: the one best seen, with most of the others in the picture behind it. */
function lie(k: FilmKit, a: Readonly<Attack>): Place {
  let best: Place | null = null, least = Infinity;
  for (const s of a.ships) {
    const at = { x: s.x, z: s.z, heading: headingOf(s.at.from.x - s.at.x, s.at.from.z - s.at.z) }, [ux, uz] = directionOf(at.heading);
    const others = a.ships.filter((o) => {
      const deep = (o.x - s.x) * ux + (o.z - s.z) * uz, aside = Math.abs((o.z - s.z) * ux - (o.x - s.x) * uz);
      return o !== s && deep > -3 && deep < 40 && aside < 7 + deep * 0.5;
    }).length;
    const v = standBy(k, at).bad - Math.min(2, others) * 1.5;
    if (v < least) [best, least] = [at, v];
  }
  return best!;
}

/** The attack it is told of, if that is under way now (seen again, there is none, or it is another). */
function told(k: FilmKit, at: Place): Readonly<Attack> | null {
  const a = now(k);
  return a?.ships.some((s) => Math.hypot(s.x - at.x, s.z - at.z) < 0.5) ? a : null;
}
/** Seen again: three brigs, beside the place and behind it. */
const LINE = [[0, -1], [-7.5, 1], [7.5, 2]] as const;
const brig = (i: number, heading: number): Attacker => ({
  id: `film-raid-${i}`, kind: 'brig', wave: 0, x: 0, z: 0, heading, mode: 'comes', hits: SHIPS.brig.hits, taken: 0, shots: 0, load: 0, turned: 0, t: 0, way: SHIPS.brig.pace, held: 0, spared: 0, reach: 0, at: { x: 0, z: 0, from: { x: 0, z: 0 } },
});

/** Low on the water before its bows, to one side; back a little before it as it comes. */
function shots(k: FilmKit, at: Place): readonly Shot[] {
  const { off } = standBy(k, at), rad = (off * Math.PI) / 180;
  const eye = (d: number, up: number): V3 => [Math.sin(rad) * d, up, -Math.cos(rad) * d];
  return [{
    till: HOLD,
    from: { eye: eye(BACK, 1.5), at: [0, 1.6, toGo(0) * 0.8], fov: 44 },
    to: { eye: eye(BACK + 0.9, 1.25), at: [0, 1.7, toGo(WAY.in + HOLD) + 0.5], fov: 41 },
  }];
}

let since: { id: number; at: number } | null = null;

export default defineFilm({
  id: 'raid',
  name: () => lines.line('town-attack.seen-shelling'),
  titled: (k) => {
    const a = now(k);
    if (a?.by) return lines.line('town-attack.seen-revenge', { town: a.by.name });
    return a && a.kind !== 'chase' ? lines.line(`town-attack.seen-${a.kind}`) : null;
  },
  seconds: HOLD,
  way: WAY,
  named: 0.15,
  still: 1,
  sided: false,
  flows: true,
  due(k) {
    const a = now(k), view = appView() as { aheadAt?(x: number, z: number, reach?: number): void; aheadWhole?(): boolean } | undefined;
    const could = !!a && !a.fired && a.lead - a.t >= LEFT && a.ships.length > 0 && a.ships.every((q) => q.mode === 'waits' && q.taken === 0);
    // Her hands are free: in the town, on the map, or at a helm where nothing fires on her.
    const free = (mapK() === 0 || mapK() === 1) && (k.voyage.helm ? quiet(k) : !inJob());
    if (!a || !could || !free) {
      if (stagedAttack(k.stage) !== null) stageAttack(k.stage, null);
      return null;
    }
    const t = performance.now() / 1000;
    if (since?.id !== a.id) since = { id: a.id, at: t };
    const at = lie(k, a);
    // (Too long away from them with her hands full: they have come up without her.)
    if (stagedAttack(k.stage) === null && t - since.at > 0.5) return null;
    stageAttack(k.stage, 0);
    view?.aheadAt?.(at.x, at.z, ROUND);
    return view?.aheadWhole?.() === false && t - since.at < WAITS ? null : { x: at.x, z: at.z, heading: at.heading };
  },
  shots,
  open(k, f, again) {
    if (told(k, f) && !again)
      return {
        step: (t: number) => stageAttack(k.stage, Math.max(0, t + WAY.in)),
        close: () => stageAttack(k.stage, null),
      };
    const ships = new AttackShips(k.stage);
    // (Where an island is in one's way it is left out.)
    const cast = LINE.map((line, i) => ({ q: brig(i, f.heading + 180), line })).filter(({ line: [a, h] }) => [0, 4, 8, 12].every((m) => {
      const [x, , z] = pointOf(f, [a, 0, h + m]);
      return a === 0 || !k.voyage.solid(x, z);
    }));
    const all = cast.map((c) => c.q);
    return {
      step(t: number, dt: number, signals: Signals) {
        const left = toGo(Math.max(0, t + WAY.in));
        for (const { q, line } of cast) {
          const [x, , z] = pointOf(f, [line[0], 0, line[1] + left]);
          [q.x, q.z, q.way] = [x, z, SHIPS.brig.pace * Math.min(1, left / 1.4)];
        }
        ships.step(all, 0, dt, signals);
      },
      close: () => ships.release(),
    };
  },
});
