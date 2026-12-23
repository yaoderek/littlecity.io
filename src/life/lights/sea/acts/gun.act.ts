// The ship's gun (Fighting, order 02a): at the helm a foe afloat in reach wears the ring, its size the gun's ring
// now (wide as her side first faces it, tight once the crew has laid the gun: ./gun.rules.ts), and the word
// "Fire"; a click, E or Enter sends the balls of the side facing it. Else the word says what is lacking:
// "Loading" while the crew reloads, "No gun" with none aboard, "Turn her side" with the foe off her bow or stern.
// The act names no weapon (order 08a): the rules fire the one that bears (`aimed`), and "Fire" is that weapon's
// own word, from its folder's lines (the long gun's is `gun.fire`) (`src/life/lights/fighting/guns/<name>/<name>.lines.ts`, `<name>.fire`).

import { isContentLines, type ContentLines } from '@/i18n/content';
import { contentOf } from '@/empire/lights/shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { defineAct, type ActWorld } from './act';
import lines from './gun.lines';
import gun, { type GunHer } from './gun.rules';

/** Each weapon's lines, by its name (found by file name). */
const gunLines = new Map<string, ContentLines>();
for (const m of Object.values(import.meta.glob('/src/life/lights/fighting/guns/*/*.lines.ts', { eager: true })))
  for (const v of Object.values(m as Record<string, unknown>)) if (isContentLines(v)) gunLines.set(v.name, v);

/** "Fire", in the words of the weapon that fires (the long gun's is the gun's own "Fire"). */
const fireWord = (name: string | null | undefined): string => {
  const l = name && name !== 'long-gun' ? gunLines.get(name) : undefined;
  return l ? l.line(`${name}.fire`) : lines.line('gun.fire');
};

/** What is at the helm (a test's world may leave it out: the first boat). */
const craftOf = (w: ActWorld): GunHer['craft'] => (w.voyage.craft as GunHer['craft'] | undefined) ?? { kind: 'first', ship: null };

/**
 * A foe's length on the water (columns). No foe says one yet (order 10's ask of Fighting): one that does (`long`)
 * is believed; else it is taken from its hull's radius, as the hulk is drawn (a longship at 0.72: 3.9 columns
 * round a hull of 0.9).
 */
export const FOE_LONG = 4.3;
const longOf = (f: { r: number }): number => {
  const said = (f as { long?: unknown }).long;
  return typeof said === 'number' && said > 0 ? said : f.r * FOE_LONG;
};

export default defineAct({
  name: 'gun',
  targets(w) {
    const g = contentOf(w.empire, gun);
    // (Sea 37) Nobody at the helm (the view gliding back up from it): she is told no more, so her fleet has her at once.
    if (!g || w.voyage.helm === false) return [];
    const b = w.voyage.boat;
    g.her({ x: b.x, z: b.z, heading: b.heading, craft: craftOf(w) });
    const reach = g.reach(craftOf(w));
    // (A foe whose own ring lies round her, by the duel's rules, is firing at her: the helm's view keeps it in sight.)
    const d = contentOf(w.empire, duel);
    // (Fighting 19) A town's ship wears no ring and no "Fire": her hand's reticle may still be laid on it.
    return g.foes().filter((f) => f.town === undefined).map((f) => ({ id: f.id, x: f.x, z: f.z, reach, r: g.ring(f.id), foe: true, long: longOf(f), heading: f.heading, firing: !!d && d.ring(f.id) !== null }));
  },
  word(w, target) {
    const g = contentOf(w.empire, gun);
    switch (g?.state(target.id)) {
      case 'fire':
        return fireWord(g?.aimed(target.id));
      case 'loading':
        return lines.line('gun.loading');
      case 'none':
        return lines.line('gun.none');
      default:
        return lines.line('gun.side');
    }
  },
  can: (w, target) => contentOf(w.empire, gun)?.state(target.id) === 'fire',
  do: (w, target) => contentOf(w.empire, gun)?.fire(target.id) ?? false,
});
