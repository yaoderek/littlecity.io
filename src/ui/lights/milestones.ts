// The big firsts of an empire, told to analytics (src/app/analytics.ts has the list), and how far she has come, on each of its
// playtime events. Looked at with the open card, a few times a second; sent only as one happens, never what a save came with.
// Owner: Interface.

import { empireStands, track } from '@/app/analytics';
import { contentOf } from '@/empire/lights/shared/content';
import angler from '@/life/lights/fighting/angler/angler.rules';
import conquest from '@/life/lights/fighting/conquest/conquest.rules';
import duel from '@/life/lights/fighting/duel/duel.rules';
import harpooners from '@/life/lights/fighting/harpooners/harpooners.rules';
import kraken from '@/life/lights/fighting/kraken/kraken.rules';
import serpent from '@/life/lights/fighting/serpent/serpent.rules';
import sirens from '@/life/lights/sea/sirens/sirens.rules';
import type { Empire } from './api';

/** Her ships' kinds, the least first (the light boats are told apart by name only). */
const LADDER = ['skiff', 'cog', 'frigate', 'galleon', 'ironclad'];

/** What she has done, each by its name, once. Pure. */
export function doneIn(e: Empire): string[] {
  const out = e.lighthouses().filter((l) => l.state === 'lit').map((l) => `lit:${l.id}`);
  for (const id of contentOf(e, conquest)?.won() ?? []) out.push(`won:${id}`);
  for (const s of e.ships()) if (s.state !== 'building') out.push(`ship:${s.kind}`);
  const bosses = { kraken: contentOf(e, kraken)?.won, serpent: contentOf(e, serpent)?.won, angler: contentOf(e, angler)?.won, sirens: contentOf(e, sirens)?.won, harpooners: contentOf(e, harpooners)?.won };
  for (const [name, won] of Object.entries(bosses)) if (won) out.push(`boss:${name}`);
  return [...new Set(out)];
}

export function createMilestones(empire: () => Empire): { look(): void } {
  let of: Empire | null = null, known = new Set<string>();
  const sunk = new Set<string>();
  const minutes = (e: Empire): number => Math.round((e.played ?? 0) / 60);
  empireStands(() => {
    const e = empire(), ships = e.ships().filter((s) => s.state !== 'building');
    return {
      minutes: minutes(e),
      gold: Math.floor(e.gold),
      blocks: e.blocks,
      lights: e.lighthouses().filter((l) => l.state === 'lit').length,
      won: contentOf(e, conquest)?.won().length ?? 0,
      ships: ships.length,
      best: LADDER.filter((k) => ships.some((s) => s.kind === k)).pop() ?? 'none',
      sunk: sunk.size,
    };
  });
  return {
    look() {
      const e = empire(), done = doneIn(e);
      for (const s of contentOf(e, duel)?.sinkings ?? []) sunk.add(`${s.key}@${Math.round(s.at)}`);
      if (e !== of) {
        of = e;
        known = new Set(done);
        return;
      }
      for (const what of done) if (!known.has(what)) {
        known.add(what);
        track('empire_milestone', { what, minutes: minutes(e), count: known.size });
      }
    },
  };
}
