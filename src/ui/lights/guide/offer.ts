// (Home 06b) The Flag is offered when it can be planted, and not before. Owner: Guide. Pure.
//
// The rules hold one Flag from the morning chapter 2 opens, and the bar shows a held piece: "×1" sat on the
// bar from the first sale. The rules' own offer (src/empire/lights/home/offer.ts) is twelve people with three
// different goods reaching one home, but nothing of the Empire's API says whether a thing is offered or how
// many goods reach a home. Until it does, the interface reads it off what the API does say: the people, and
// the different goods the town's worked buildings make and carry. That counts a good made anywhere in town,
// so it can run a little ahead of the rules where a maker stands far from every home.
// Once offered it stays offered for the sitting; a town past chapter 2, or one that has planted a Flag, has it
// always (an old save loses nothing).

import type { Empire } from '../api';

/** The rules' FLAG_OFFER (src/empire/lights/home/tuning.ts). */
export const FLAG_PEOPLE = 12, FLAG_GOODS = 3;

/** What each worked building gives a home (the rules' MAKER, src/empire/lights/home/goods.ts). */
const MAKES: Readonly<Record<string, string>> = { orchard: 'apples', pier: 'fish', 'wheat-field': 'grain', windmill: 'flour', paddock: 'wool', 'herb-garden': 'herbs', hives: 'honey' };

/** The different goods the town makes now: one for each kind of worked maker, and loaves once flour is carried to a bakery. */
export function goodsMade(producers: readonly { kind: string; staffed: boolean }[], links: readonly { good: string; share: number }[]): number {
  const goods = new Set<string>();
  for (const p of producers) if (p.staffed && MAKES[p.kind]) goods.add(MAKES[p.kind]!);
  if (links.some((l) => l.good === 'loaves' && l.share > 0)) goods.add('loaves');
  return goods.size;
}

/** The pure question: is the Flag offered to a town like this? */
export function flagOfferedTo(f: { chapter: number; knowsFlag: boolean; people: number; goods: number }): boolean {
  return f.chapter > 2 || f.knowsFlag || (f.chapter === 2 && f.people >= FLAG_PEOPLE && f.goods >= FLAG_GOODS);
}

const OFFERED = new WeakSet<object>();

/** The Flag is on offer in this Empire (a fake without the rules' ideas: always). */
export function flagOffered(e: Empire): boolean {
  if (!(e as Partial<Empire>).knows || OFFERED.has(e)) return true;
  if (!flagOfferedTo({ chapter: e.chapter, knowsFlag: e.knows('flag'), people: e.people, goods: goodsMade(e.producers(), e.links()) })) return false;
  OFFERED.add(e);
  return true;
}
