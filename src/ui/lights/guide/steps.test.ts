// The guide's steps (./steps.ts): what is said follows what the player needs next, one thing at a time.

import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import kitLines from '@/life/lights/sea/kit.lines';
import firstRoof from './first-roof.lines';
import firstSale from './first-sale.lines';
import boatsteps from './boatsteps.lines';
import firstSteps from './first-steps.lines';
import promised from '@/life/lights/shore/promised.lines';
import { roofSpot } from './spot';
import { ACTED, advance, factsAt, firstThing, HOLD, keptOf, outOfSight, progressFrom, promisedSaid, READ, STEPS, taughtBefore, type Facts, type Progress, type Seen, dawnWaits } from './steps';

// (The mend's and the oil's lines are the sea's own file: added at the Empire's boot, and here.)
addLines(kitLines.byLang);
addLines(boatsteps.byLang);
addLines(firstRoof.byLang);
addLines(firstSale.byLang);
addLines(firstSteps.byLang);
addLines(promised.byLang);

const fresh = (): Progress => ({ taught: new Set(), showing: null, shownFor: 0 });
const seen = (...s: Seen[]): ReadonlySet<Seen> => new Set(s);
/** The step shown for these facts after `dt` seconds more. */
const show = (p: Progress, over: Partial<Facts>, dt = 0.2): string | null => advance(STEPS, factsAt({ taught: p.taught, ...over }), p, dt).step?.id ?? null;
const STALL = { price: 170, held: 0, built: 0, earning: 0 };

describe('the steps as data', () => {
  test('every step has its own id, and says its line in about fourteen words', () => {
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(STEPS.length);
    const f = factsAt({ stall: STALL, flag: { held: 1, raised: false } });
    for (const s of STEPS) {
      for (const hand of ['house', null, 'stall', 'flag']) {
        const words = s.text({ ...f, inHand: hand, gun: hand === null }).split(/\s+/).length;
        expect(words, s.id).toBeLessThanOrEqual(16);
      }
    }
  });

  test('a chapter is marked once at its beginning, for chapters 2 to 7', () => {
    for (let n = 2; n <= 7; n++) expect(STEPS.find((s) => s.id === `chapter-${n}`)?.text(factsAt())).toContain(`Chapter ${n}:`);
  });
});

describe('landfall', () => {
  test('a new empire: the roof, at the marked ground, the House already in hand', () => {
    const p = fresh();
    expect(show(p, {})).toBe('roof');
    const roof = STEPS.find((s) => s.id === 'roof')!;
    expect(roof.point?.(factsAt())).toEqual([{ world: 'spot' }]);
    // (Home 04) The note for it: to put up a roof by the fire, in at most eight words.
    expect(roof.text(factsAt({ inHand: 'house' }))).toBe('Put up a roof by the fire.');
    for (const hand of ['house', null]) expect(roof.text(factsAt({ inHand: hand })).split(/\s+/).length).toBeLessThanOrEqual(8);
    // The House put down: the note says to pick it up, and points at it on the tray.
    expect(roof.text(factsAt({ inHand: null }))).toContain('Pick up the House');
    expect(roof.point?.(factsAt({ inHand: null }))).toEqual([{ ui: '.lc-item[data-item="house"]' }]);
  });

  test('the roof up: the second Block is next, both squares marked; whatever it makes, the almanac is pointed at once', () => {
    const p = fresh();
    show(p, {});
    expect(show(p, { goalDone: 1, placed: 1, blocks: 5 })).toBe('second');
    expect(p.taught.has('roof')).toBe(true);
    const second = STEPS.find((s) => s.id === 'second')!;
    expect(second.kind).toBe('do');
    expect(second.point?.(factsAt())).toEqual([{ world: 'second' }]);
    expect(second.point?.(factsAt({ inHand: null }))).toEqual([{ ui: '.lc-item[data-item="house"]' }]);
    // The Block set beside or on top: the first Discovery. The almanac's button is pointed at, once.
    expect(show(p, { goalDone: 1, placed: 2, blocks: 7, shapes: 1, found: 1 })).toBe('almanac');
    expect(p.taught.has('second')).toBe(true);
    expect(STEPS.find((s) => s.id === 'almanac')!.point?.(factsAt())).toEqual([{ ui: '[data-ui="almanac-open"]' }]);
    expect(show(p, { goalDone: 1, placed: 2, blocks: 7, shapes: 1, found: 1, almanac: true })).toBeNull();
    expect(p.taught.has('almanac')).toBe(true);
    // (Home 05: the notes that were only read are gone.)
    for (const id of ['blocks', 'pencil', 'discovery', 'asks']) expect(STEPS.some((s) => s.id === id)).toBe(false);
  });

  test('night falls before the almanac was opened: the fire comes first, and the almanac waits for morning', () => {
    const p = fresh();
    p.taught = new Set(['roof', 'second']);
    const found = { goalDone: 1, placed: 2, shapes: 1, found: 1 };
    expect(show(p, { ...found, night: 0.1 })).toBe('night');
    expect(show(p, { ...found, night: 0.4, seen: seen('spar') })).toBe('night-low');
    p.taught.add('night-low');
    expect(show(p, { ...found, night: 0.6, seen: seen('spar') })).toBeNull();
    p.taught.add('chapter-2');
    expect(show(p, { ...found, chapter: 2, goalDone: 0, night: 1, seen: seen('spar') })).toBe('almanac');
  });

  test('night falls: the fire and its spars come before anything else, after a moment', () => {
    const p = fresh();
    show(p, { goalDone: 1, placed: 1 });
    // The note on screen holds a moment (nothing flickers), then the night's takes its place.
    expect(show(p, { goalDone: 1, placed: 1, night: 0.1 }, 0.5)).toBe('second');
    expect(show(p, { goalDone: 1, placed: 1, night: 0.1 }, HOLD)).toBe('night');
    // No hand offered (somebody is fetching one): the note has nothing to point at, so it is not said.
    const quiet = fresh();
    quiet.taught = new Set(['roof', 'second']);
    expect(show(quiet, { goalDone: 1, placed: 2, night: 0.1, sparHand: false })).toBeNull();
    // A spar tapped (by any route): that step is done; the next says nothing is lost.
    expect(show(p, { goalDone: 1, placed: 1, night: 0.2, seen: seen('spar') })).toBe('night-low');
    expect(p.taught.has('night')).toBe(true);
  });

  test('a step the player has already done is never shown', () => {
    const p = fresh();
    expect(show(p, { goalDone: 1, placed: 3, blocks: 3, shapes: 1, found: 1, almanac: true })).toBeNull();
    expect(p.taught.has('roof')).toBe(true);
    expect(p.taught.has('second')).toBe(true);
    expect(p.taught.has('almanac')).toBe(true);
  });
});

describe('one thing at a time', () => {
  const morning = { chapter: 2, goalDone: 0, night: 1, placed: 2, people: 2, homes: 4, gold: 18, stall: STALL, flag: { held: 1, raised: false } };

  test('a note that is only read waits, and passes by itself only once another step waits', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2));
    expect(show(p, morning)).toBe('chapter-2');
    expect(show(p, morning, READ - 1)).toBe('chapter-2');
    expect(show(p, morning, 2)).toBe('stall-save');
    expect(p.taught.has('chapter-2')).toBe(true);
    // A tree's hand with Blocks to spare is not a step: it is offered, never taught.
    expect(show(p, { ...morning, hands: { tree: true } })).toBe('stall-save');
    // No gold for the stall: the first step toward it, which stays.
    const idle = { ...morning };
    expect(show(p, idle)).toBe('stall-save');
    expect(show(p, idle, READ * 4)).toBe('stall-save');
    // The town's ideas, at the goal.
    const save = STEPS.find((s) => s.id === 'stall-save')!;
    expect(save.text(factsAt(idle))).toContain('tap the goal for ideas');
    expect(save.look).toEqual({ ui: '[data-ui="goal-line"]' });
    expect(save.card?.(factsAt(idle))).toContain('build one of the ideas below');
    expect(STEPS.find((s) => s.id === 'stall-save')!.kind).toBe('standing');
  });

  test('out of Blocks with a tree offered: one step, at the tree\'s hand (the three hand jobs are gone)', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2', 'asks', 'almanac']));
    expect(show(p, { ...morning, blocks: 0, seen: seen('asks', 'almanac'), hands: { tree: true } })).toBe('tree');
    expect(STEPS.find((s) => s.id === 'tree')!.point?.(factsAt({}))).toEqual([{ over: '.lc-job-hand[data-job="felling"]' }]);
    expect(STEPS.some((s) => s.id === 'fish' || s.id === 'fell' || s.id === 'no-blocks')).toBe(false);
  });

  test('put away with the interface, nothing is read: the note keeps its time, and what was done is still marked', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2', 'asks', 'almanac']));
    const broke = { ...morning, blocks: 0 };
    expect(advance(STEPS, factsAt({ taught: p.taught, ...broke, hands: { tree: true } }), p, 30, { paused: true }).step).toBeNull();
    expect(advance(STEPS, factsAt({ taught: p.taught, ...broke, blocks: 2, seen: seen('felled') }), p, 30, { paused: true }).step).toBeNull();
    expect(p.taught.has('tree')).toBe(false);
  });

  test('with nothing else to say, a read note stays until "next"', () => {
    const p = fresh();
    p.taught = new Set(STEPS.map((s) => s.id).filter((id) => id !== 'chapter-6'));
    expect(show(p, { chapter: 6 })).toBe('chapter-6');
    expect(show(p, { chapter: 6 }, READ * 3)).toBe('chapter-6');
  });

  test('a step that stops being wanted after a while on screen counts as taught; a glimpse does not', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2', 'asks', 'almanac']));
    const facts = { ...morning, homes: 2 };
    expect(show(p, facts)).toBe('homes');
    expect(show(p, { ...facts, homes: 4 }, 0.5)).not.toBe('homes');
    expect(p.taught.has('homes')).toBe(false);
    expect(show(p, facts, HOLD + 1)).toBe('homes');
    show(p, { ...facts, homes: 4 }, ACTED);
    expect(p.taught.has('homes')).toBe(true);
  });

  test('the stall: bought when it can be afforded, set down, opened by a home, then the gold count looked at', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2', 'asks', 'almanac']));
    const at = { ...morning, gold: 200 };
    expect(show(p, at)).toBe('stall-buy');
    expect(STEPS.find((s) => s.id === 'stall-buy')!.text(factsAt(at))).toContain('170');
    expect(show(p, { ...at, gold: 30, stall: { ...STALL, held: 1 }, inHand: 'stall' })).toBe('stall-place');
    // (The Stall and the Flag are set down where the player chooses: no marked square.)
    // (Home 04) Nothing is asked for without a mark: the Stall and the Flag in hand have their square too.
    expect(STEPS.find((s) => s.id === 'stall-place')!.point?.(factsAt({ inHand: 'stall' }))).toEqual([{ world: 'beside' }]);
    expect(STEPS.find((s) => s.id === 'flag')!.point?.(factsAt({ inHand: 'flag' }))).toEqual([{ world: 'flagpole' }]);
    expect(STEPS.find((s) => s.id === 'homes')!.point?.(factsAt({ inHand: 'house' }))).toEqual([{ world: 'beside' }]);
    expect(show(p, { ...at, gold: 30, stall: { ...STALL, built: 1 }, shut: true })).toBe('shut');
    expect(show(p, { ...at, gold: 30, stall: { ...STALL, built: 1, earning: 1 }, rate: 0.4, goldShown: true }, ACTED)).toBe('stall-earns');
    // (Home 06a) The count is a number and nothing else: the note looks at the gold count, never at a rate.
    expect(STEPS.find((s) => s.id === 'stall-earns')!.look).toEqual({ ui: '[data-ui="gold-open"]' });
  });
});

describe('remembered and replayable', () => {
  test('an empire saved before the guide counts every earlier chapter as taught, and this chapter as still to say', () => {
    const taught = taughtBefore(STEPS, 3);
    expect(taught).toContain('roof');
    expect(taught).toContain('stall-buy');
    expect(taught).not.toContain('chapter-3');
    expect(taught).not.toContain('boat-mend');
    expect(taughtBefore(STEPS, 1)).toEqual([]);
  });

  test('chapter 3 from an old save: the chapter, then the boat, the helm, then the beacon once she is left', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 3));
    const at = { chapter: 3, night: 1, placed: 9, blocks: 30, gold: 2000 };
    expect(show(p, at)).toBe('chapter-3');
    expect(show(p, at, READ)).toBe('boat-mend');
    expect(show(p, { ...at, boat: { repaired: true, cost: 20 } })).toBe('boat-cast-off');
    expect(advance(STEPS, factsAt({ taught: p.taught, ...at, boat: { repaired: true, cost: 20 }, atHelm: true, seen: seen('helm') }), p, 1, { paused: true }).step).toBeNull();
    expect(show(p, { ...at, boat: { repaired: true, cost: 20 }, seen: seen('helm') })).toBe('beacon');
  });
});

describe('The town asks always answers "what now?"', () => {
  const first = (over: Partial<Facts>): string | null => firstThing(STEPS, factsAt(over));

  test('chapter 1: the roof, then the fire', () => {
    expect(first({})).toContain('roof');
    expect(first({ goalDone: 1, night: 0.3 })).toMatch(/night/i);
  });

  test('chapter 2: whatever is first of homes, the stall, its worker, the flag', () => {
    const at = { chapter: 2, night: 1, people: 2, homes: 2, gold: 18, stall: STALL, flag: { held: 1, raised: false } };
    expect(first(at)).toContain('No empty homes');
    expect(first({ ...at, homes: 6 })).toContain('A Stall costs 170 gold. Discoveries pay: build one of the ideas below');
    expect(first({ ...at, homes: 6, gold: 170 })).toContain('Buy it from the tray');
    expect(first({ ...at, homes: 6, stall: { ...STALL, built: 1 }, shut: true })).toContain('shut');
    // (Home 06a2: the Flag's turn comes after her first Block is bought, not in the seconds before the first sale.)
    expect(first({ ...at, homes: 6, stall: { ...STALL, built: 1, earning: 1 }, inHand: null, knows: { people: true, orchard: true, gold: true, buying: true } })).toContain('Flag');
    expect(first({ ...at, homes: 6, stall: { ...STALL, built: 1, earning: 1 }, flag: { held: 0, raised: true } })).toContain('Boats bring people');
  });

  test('chapters 3 to 5: the boat, the beacon, the trader, the cannon, the shipyard', () => {
    // (The mend is paid in gold, not Blocks; a fresh mend has no lamp oil, and the wheel waits for it.)
    expect(first({ chapter: 3, blocks: 30, gold: 4 })).toContain('20 gold');
    expect(first({ chapter: 3, blocks: 4, gold: 30 })).toContain('Tap the hammer');
    expect(first({ chapter: 3, blocks: 4, gold: 30, boat: { repaired: false, cost: 20, pier: false } })).toContain('three Docks in a row');
    expect(first({ chapter: 3, boat: { repaired: true, cost: 20, oil: false } })).toContain('lamp oil');
    expect(first({ chapter: 3, boat: { repaired: true, cost: 20, oil: true } })).toContain('wheel');
    expect(first({ chapter: 3, boat: { repaired: true, cost: 20 } })).toContain('wheel');
    expect(first({ chapter: 3, boat: { repaired: true, cost: 20 }, seen: seen('helm') })).toContain('dead beacon');
    expect(first({ chapter: 4 })).toContain('A trader will come');
    expect(first({ chapter: 4, trader: true })).toContain('Tap her bubble');
    expect(first({ chapter: 4, goalDone: 1 })).toContain('Cannon');
    expect(first({ chapter: 5, people: 30 })).toContain('shipyard');
    expect(first({ chapter: 5, people: 30, yards: 1 })).toContain('lay down a ship');
    expect(first({ chapter: 5, people: 30, yards: 1, ships: 1 })).toContain('50 more people');
  });
});

describe('the marked ground for the first roof', () => {
  const flat = (x: number, z: number): number => (x >= 0 && z >= 0 && x < 20 && z < 20 ? 2 : 0);

  test('two or three columns from the fire, away from the wreck, on flat free land', () => {
    const at = roofSpot({ fire: { x: 10, z: 10 }, wreck: { x: 14, z: 10 }, level: flat, free: () => true })!;
    const d = Math.hypot(at.x - 10, at.z - 10);
    expect(d).toBeGreaterThanOrEqual(1.9);
    expect(d).toBeLessThanOrEqual(3.2);
    expect(at.x).toBeLessThan(10);
  });

  test('never on a taken square, a bank or the water; none if there is nowhere', () => {
    const taken = new Set(['7,10', '8,10', '8,9', '8,11']);
    const at = roofSpot({ fire: { x: 10, z: 10 }, wreck: { x: 14, z: 10 }, level: flat, free: (x, z) => !taken.has(`${x},${z}`) })!;
    expect(taken.has(`${at.x},${at.z}`)).toBe(false);
    // A strip of land two wide: every square has a bank beside it.
    expect(roofSpot({ fire: { x: 10, z: 10 }, wreck: null, level: (x, z) => (z === 10 || z === 11 ? 2 : 0), free: () => true })).toBeNull();
    expect(roofSpot({ fire: { x: 10, z: 10 }, wreck: null, level: () => 0, free: () => true })).toBeNull();
  });
});

describe("nothing over the sea but the sea (Platform 07): the chapter's card waits until she is left", () => {
  /** The guide's frame looks every 0.2 s. */
  const TURN = 0.2;
  /** Chapter 3 at the dead beacon, the boat mended and the helm known: everything before chapter 4 taught. */
  const sea = { night: 1, placed: 9, blocks: 12, gold: 1200, boat: { repaired: true, cost: 20 }, seen: seen('helm') };
  const past = (n: number): Progress => ({ taught: new Set(taughtBefore(STEPS, n)), showing: null, shownFor: 0 });
  /** `seconds` of the guide's turns, at a helm or not (a fight or a film: the interface put away): the steps said, one per turn. */
  const play = (p: Progress, over: Partial<Facts>, seconds: number, o: { helm?: boolean; hud?: boolean } = {}): (string | null)[] => {
    const said: (string | null)[] = [];
    const helm = o.helm ?? false;
    for (let t = 0; t < seconds - 1e-9; t += TURN) {
      const paused = outOfSight({ map: false, hud: helm || (o.hud ?? false), helm });
      said.push(advance(STEPS, factsAt({ ...sea, taught: p.taught, ...over, atHelm: helm }), p, TURN, { paused }).step?.id ?? null);
    }
    return said;
  };

  test('nothing is said at a helm, in a fight or while a film plays; the map too', () => {
    expect(outOfSight({ map: false, hud: false, helm: true })).toBe(true);
    expect(outOfSight({ map: false, hud: true, helm: false })).toBe(true);
    expect(outOfSight({ map: true, hud: false, helm: false })).toBe(true);
    expect(outOfSight({ map: false, hud: false, helm: false })).toBe(false);
  });

  test('a chapter turned at the helm is owed, said within a second of her being left, and only once', () => {
    const p = past(4);
    p.taught.delete('chapter-4');
    expect(play(p, { chapter: 3 }, 5, { helm: true }).every((x) => x === null)).toBe(true);
    // The beacon relit: chapter 4 turns while she is still at the helm.
    expect(play(p, { chapter: 4, seen: seen('helm', 'relit') }, 30, { helm: true }).every((x) => x === null)).toBe(true);
    expect(p.taught.has('chapter-4')).toBe(false);
    // Left: on the guide's first turn (it shows after its swap, 0.38 s: well within a second).
    const ashore = play(p, { chapter: 4, seen: seen('helm', 'relit') }, READ + 1);
    expect(ashore[0]).toBe('chapter-4');
    // Read while the trader's wait stands behind it, it passes and is taught.
    expect(ashore.at(-1)).toBe('trader-wait');
    expect(p.taught.has('chapter-4')).toBe(true);
    // To the helm and back again: never a second time.
    play(p, { chapter: 4 }, 10, { helm: true });
    expect(play(p, { chapter: 4 }, 5)).not.toContain('chapter-4');
  });

  test('two chapters turned while she was away: only the latest is said', () => {
    const p = past(4);
    p.taught.delete('chapter-4');
    play(p, { chapter: 4 }, 10, { helm: true });
    play(p, { chapter: 5, people: 30 }, 10, { helm: true });
    // (The passed chapter's card is done by that route, unseen.)
    expect(p.taught.has('chapter-4')).toBe(true);
    const ashore = play(p, { chapter: 5, people: 30 }, 2);
    expect(ashore[0]).toBe('chapter-5');
    expect(ashore).not.toContain('chapter-4');
  });

  test('a card already up when she takes a helm is put away, keeps its time, and comes back the same way', () => {
    const p = past(4);
    p.taught.delete('chapter-4');
    expect(play(p, { chapter: 4 }, 3).every((x) => x === 'chapter-4')).toBe(true);
    const time = p.shownFor;
    expect(play(p, { chapter: 4 }, 60, { helm: true }).every((x) => x === null)).toBe(true);
    expect(p.showing).toBe('chapter-4');
    expect(p.shownFor).toBe(time);
    expect(p.taught.has('chapter-4')).toBe(false);
    expect(play(p, { chapter: 4 }, TURN)).toEqual(['chapter-4']);
    expect(p.shownFor).toBeCloseTo(time + TURN, 5);
  });

  test('in a fight or a film the card waits just the same', () => {
    const p = past(4);
    p.taught.delete('chapter-4');
    expect(play(p, { chapter: 4 }, 20, { hud: true }).every((x) => x === null)).toBe(true);
    expect(play(p, { chapter: 4 }, TURN)).toEqual(['chapter-4']);
  });

  test("the card is said before an older note still waiting (never held back), and that note comes after", () => {
    const p = past(4);
    p.taught.delete('chapter-4');
    p.taught.delete('almanac');
    // (An almanac never opened: chapter 1's note is still wanted in chapter 3.)
    expect(play(p, { chapter: 3, found: 1 }, 1)).toEqual(Array(5).fill('almanac'));
    play(p, { chapter: 4, found: 1 }, 5, { helm: true });
    expect(play(p, { chapter: 4, found: 1 }, TURN)).toEqual(['chapter-4']);
    expect(play(p, { chapter: 4, found: 1 }, READ + 1).at(-1)).toBe('almanac');
  });

  test('saved and loaded at the helm with the card owed: it shows once on landing, and not after the next load', () => {
    const p = past(4);
    p.taught.delete('chapter-4');
    play(p, { chapter: 4 }, 10, { helm: true });
    // (Through JSON, as a save is read.)
    const kept = JSON.parse(JSON.stringify(keptOf(p, false)));
    const loaded = progressFrom(kept, false, 4);
    expect(loaded.had).toBe(true);
    expect(loaded.off).toBe(false);
    expect(play(loaded.progress, { chapter: 4 }, 120, { helm: true }).every((x) => x === null)).toBe(true);
    expect(play(loaded.progress, { chapter: 4 }, TURN)).toEqual(['chapter-4']);
    // Read ("next").
    loaded.progress.taught.add('chapter-4');
    const again = progressFrom(JSON.parse(JSON.stringify(keptOf(loaded.progress, false))), false, 4);
    expect(play(again.progress, { chapter: 4 }, 5)).not.toContain('chapter-4');
  });

  test("at a helm the guide's step is unchanged over 120 s: nothing advances, times out or counts as seen; left, it is where it was", () => {
    const p = past(3);
    p.taught.add('chapter-3');
    // A read note on screen (a sail in sight) with another waiting behind it (the beacon): it would pass after READ.
    const at = { chapter: 3, seen: seen('helm', 'sail') };
    p.taught.delete('sail');
    expect(play(p, at, 2)).toEqual(Array(10).fill('sail'));
    const before = { showing: p.showing, shownFor: p.shownFor, taught: [...p.taught] };
    expect(play(p, at, 120, { helm: true }).every((x) => x === null)).toBe(true);
    expect({ showing: p.showing, shownFor: p.shownFor, taught: [...p.taught] }).toEqual(before);
    // Left: the same note, its time running on from where it stopped, and only then it passes.
    expect(play(p, at, TURN)).toEqual(['sail']);
    const rest = play(p, at, READ);
    const left = Math.floor((READ - before.shownFor) / TURN) - 2;
    expect(rest.slice(0, left).every((x) => x === 'sail')).toBe(true);
    expect(rest.at(-1)).toBe('beacon');
  });

  test("the helm's own lesson is cut: nothing is said for being at a helm, and no step is said there", () => {
    expect(STEPS.some((s) => s.id === 'reach')).toBe(false);
    expect(STEPS.some((s) => s.text(factsAt({ atHelm: true })).includes('Things in reach'))).toBe(false);
    expect(STEPS.some((s) => 'aboard' in s)).toBe(false);
    // The wheel ashore and the beacon's goal are kept.
    expect(STEPS.some((s) => s.id === 'boat-cast-off')).toBe(true);
    expect(STEPS.some((s) => s.id === 'beacon')).toBe(true);
  });

  test('a broken or missing save never throws: a new empire from nothing, an old one with earlier chapters taught', () => {
    expect([...progressFrom(undefined, true, 1).progress.taught]).toEqual([]);
    expect(progressFrom('x', false, 3).progress.taught.has('roof')).toBe(true);
    expect(progressFrom({ taught: [1, 'roof'], off: true }, false, 3)).toMatchObject({ had: true, off: true });
    expect([...progressFrom({ taught: [1, 'roof'] }, false, 3).progress.taught]).toEqual(['roof']);
  });
});

describe('the morning to the first sale (Home 06a)', () => {
  // A morning of chapter 2 with nothing promised: three homes, their people, Blocks in the count, the first Stall priced in Blocks.
  const town = { chapter: 2, goalDone: 0, night: 1, placed: 3, people: 3, homes: 3, blocks: 9, shapes: 1, found: 1, almanac: true, inHand: null, stall: null };
  // (The rules list the Stall once apples have reached a home: until then the guide has no Stall to speak of.)
  const FIRST_STALL = { price: 170, blocks: 4, held: 0, built: 0, earning: 0 };
  const KNOWS = { people: false, orchard: false, gold: false, buying: false };
  const past = (...more: string[]): Progress => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2', 'asks', 'almanac', 'sail', 'homes', ...more]));
    return p;
  };
  const said = (p: Progress, over: Partial<Facts>, dt = 0.2): string | null => {
    const f = factsAt({ taught: p.taught, ...over });
    return advance(STEPS, f, p, dt).step?.text(f) ?? null;
  };
  const step = (id: string) => STEPS.find((s) => s.id === id)!;

  test('the promised boat is landing only while she comes in or her people step off; after that her note can be said', () => {
    expect(promisedSaid('waits', null, false)).toBe('coming');
    expect(promisedSaid('waits', 'anchor', false)).toBe('waits');
    expect(promisedSaid('waits', 'landing', false)).toBe('landing');
    expect(promisedSaid('kept', 'landing', true)).toBe('landing');
    // Her people are off and walking to their doors, the skiff is rowing out: the lamp is still drawn as handed over.
    expect(promisedSaid('kept', 'landing', false)).toBe('kept');
    expect(promisedSaid('kept', null, false)).toBe('kept');
    const p = past();
    p.taught.delete('homes');
    expect(said(p, { ...town, people: 3, homes: 3, promised: promisedSaid('kept', 'landing', false) })).toBe('They have a roof now. More House blocks bring more boats.');
  });

  test('step 1, people: said while a boat\'s people stand on the sand, the arrow over them; passed when they have gone up to their doors', () => {
    const p = past();
    // (Home 06a2) Only when it is true: people on the sand and fewer homes than people.
    expect(said(p, { ...town, homes: 5, people: 5, sand: 2 })).not.toBe('They need a roof each.');
    expect(said(p, { ...town, homes: 4, people: 5, sand: 2 })).toBe('They need a roof each.');
    expect(step('people').point?.(factsAt({ ...town, sand: 2 }))).toEqual([{ world: 'sand' }]);
    // (Read, with "Next": nothing on the sand is to be tapped.)
    expect(step('people').kind).toBe('read');
    // Never of the promised boat while she lands (05d: nothing is said then).
    expect(show(past(), { ...town, sand: 1, promised: 'landing' })).toBeNull();
    // The town passes it: they have left the sand.
    show(p, { ...town, homes: 5, people: 5, sand: 0, knows: { ...KNOWS, people: true } }, ACTED);
    expect(p.taught.has('people')).toBe(true);
  });

  test('step 2, the Orchard: through the almanac\'s drawing, then the Tree in Nature, then the plot\'s squares; passed when an orchard stands', () => {
    const p = past('people');
    const f = { ...town, homes: 5, people: 5, knows: { ...KNOWS, people: true } };
    expect(show(p, f)).toBe('orchard');
    expect(said(p, f)).toBe('People must eat. The almanac has an Orchard.');
    expect(step('orchard').point?.(factsAt(f))).toEqual([{ ui: '.lc-almanac-try[data-entry="orchard"]' }, { ui: '[data-ui="almanac-open"]' }]);
    expect(said(p, { ...f, plot: 'orchard' })).toBe('Trees are in Nature. Pick the Tree.');
    expect(step('orchard').point?.(factsAt({ ...f, plot: 'orchard' }))?.[0]).toEqual({ ui: '.lc-item[data-item="tree"]' });
    expect(said(p, { ...f, plot: 'orchard', inHand: 'tree' })).toBe('Plant a tree on each marked square.');
    expect(step('orchard').point?.(factsAt({ ...f, plot: 'orchard', inHand: 'tree' }))).toEqual([{ world: 'plot' }]);
    // Not before the idea of people, and not before step 1 was passed (unless the town is already five strong).
    expect(show(past('people'), { ...f, knows: KNOWS })).not.toBe('orchard');
    // (Home 06a2: or the boats' own note, `homes`, was passed: step 1 is said only of the truly roofless.)
    const early = past();
    early.taught.delete('homes');
    expect(show(early, { ...f, people: 4 })).not.toBe('orchard');
    expect(show(past(), { ...f, people: 4, sand: 2 })).not.toBe('orchard');
    expect(show(past(), { ...f, people: 5 })).toBe('orchard');
    show(p, { ...f, orchards: 1 }, ACTED);
    expect(p.taught.has('orchard')).toBe(true);
  });

  test('the first apples eaten: one note, then step 3, the Stall for Blocks, picked from the bar and set down', () => {
    const p = past('people', 'orchard');
    const f = { ...town, homes: 5, people: 5, orchards: 1, knows: { ...KNOWS, people: true, orchard: true }, stall: FIRST_STALL };
    expect(said(p, f)).toBe('Apples for the town. A Stall sells the rest.');
    expect(step('apples').kind).toBe('read');
    expect(said(p, f, READ + 0.1)).toBe('A Stall sells what the town grows: 4 Blocks.');
    expect(step('stall-buy').point?.(factsAt(f))).toEqual([{ ui: '.lc-item[data-item="stall"]' }, { ui: '.lc-drawer-tab[data-drawer="build"], [role="tab"][data-drawer="build"]' }]);
    expect(said(p, { ...f, inHand: 'stall' })).toBe('Now tap the ground near your homes to set the Stall down.');
    expect(step('stall-buy').point?.(factsAt({ ...f, inHand: 'stall' }))).toEqual([{ world: 'beside' }]);
    // Too few Blocks: the Stall is not asked for, and no gold is spoken of (the town has none).
    const poor = past('people', 'orchard', 'apples');
    expect(show(poor, { ...f, blocks: 3 })).not.toBe('stall-buy');
    expect(said(poor, { ...f, blocks: 3 }) ?? '').not.toMatch(/gold/i);
  });

  test('step 3, the first sale: said once the count has come; step 4: buy one Block, when one can be bought, until she has', () => {
    const p = past('people', 'orchard', 'apples', 'stall-buy');
    const up = { ...town, homes: 5, people: 5, orchards: 1, knows: { ...KNOWS, people: true, orchard: true, gold: true }, stall: { ...FIRST_STALL, blocks: null, built: 1, earning: 1 } };
    // The Stall stands and is worked, but nothing is sold yet: nothing is said of gold.
    expect(said(p, { ...up, gold: 0, goldShown: false }) ?? '').not.toMatch(/gold|sale/i);
    expect(said(p, { ...up, gold: 1, goldShown: true })).toBe('The first sale. Your gold is counted here.');
    expect(step('stall-earns').look).toEqual({ ui: '[data-ui="gold-open"]' });
    expect(said(p, { ...up, gold: 12, goldShown: true, blockPrice: 10 }, READ + 0.1)).toBe('Gold buys Blocks. Buy one.');
    // (Home 06a2) A moment, like the sale: said before the morning's standing notes (a shut building, something ripe, no empty homes).
    const busy = past('people', 'orchard', 'apples', 'stall-buy', 'stall-earns');
    busy.taught.delete('homes');
    expect(show(busy, { ...up, gold: 12, goldShown: true, blockPrice: 10, shut: true, ripe: true })).toBe('buy-block');
    expect(step('buy-block').point?.(factsAt(up))).toEqual([{ ui: '[data-ui="buy-blocks-1"]' }, { ui: '[data-ui="blocks-open"]' }]);
    expect(show(p, { ...up, gold: 2, goldShown: true, knows: { ...up.knows, buying: true } }, 0.2)).not.toBe('buy-block');
    expect(p.taught.has('buy-block')).toBe(true);
  });

  test('every new line is in all nine languages', () => {
    const langs = Object.keys(firstSale.byLang);
    expect(langs.sort()).toEqual(['de', 'en', 'es', 'fr', 'ja', 'ko', 'pt', 'tr', 'zh']);
    const keys = Object.keys(firstSale.byLang.en!);
    for (const l of langs) expect(Object.keys(firstSale.byLang[l as 'en']!).sort(), l).toEqual([...keys].sort());
  });
});

describe('the first morning told (Home 05d)', () => {
  const NO_BOAT = 'No empty homes, so no boat comes. Add House blocks.';
  // The morning after the first night: one roof, its one person, Blocks in the count, the first shape found.
  const morning = { chapter: 2, goalDone: 0, night: 1, placed: 1, people: 1, homes: 1, blocks: 7, shapes: 1, found: 1, almanac: true, inHand: null };
  const said = (p: Progress, over: Partial<Facts>, dt = 0.2): string | null => {
    const f = factsAt({ taught: p.taught, ...over });
    return advance(STEPS, f, p, dt).step?.text(f) ?? null;
  };
  const past = (): Progress => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2']));
    return p;
  };

  test('while the promised boat lies at anchor the guide says she is here and waits for a roof, and the goal says so too', () => {
    const p = past();
    expect(show(p, { ...morning, promised: 'waits' })).toBe('promised');
    expect(said(p, { ...morning, promised: 'waits' })).toBe('The boat is here. They will come ashore when there is a roof for them.');
    // It stays, however long she looks at her.
    expect(show(p, { ...morning, promised: 'waits' }, READ * 6)).toBe('promised');
    // The House's button, and in hand a marked square beside the houses.
    const step = STEPS.find((s) => s.id === 'promised')!;
    expect(step.point?.(factsAt({ ...morning, promised: 'waits' }))).toEqual([{ ui: '.lc-item[data-item="house"]' }, { ui: '.lc-drawer-tab[data-drawer="build"], [role="tab"][data-drawer="build"]' }]);
    expect(step.point?.(factsAt({ ...morning, promised: 'waits', inHand: 'house' }))).toEqual([{ world: 'beside' }]);
    expect(firstThing(STEPS, factsAt({ ...morning, promised: 'waits' }))).toBe('The boat is here. They will come ashore when there is a roof for them.');
    // Before the second Block's note too: a House set down is both.
    expect(show(past(), { ...morning, shapes: 0, found: 0, almanac: false, promised: 'waits' })).toBe('promised');
  });

  test('"no boat comes" is never said on a morning a boat was promised: coming in at dawn, at anchor, landing, or her people ashore', () => {
    for (const phase of ['coming', 'waits', 'landing', 'kept'] as const)
      for (const homes of [1, 2])
        for (const inHand of [null, 'house'])
          for (const sail of [false, true]) {
            const p = past();
            const f = { ...morning, homes, inHand, promised: phase, seen: seen(...(sail ? (['sail'] as const) : [])) };
            for (let i = 0; i < 40; i++) expect(said(p, f, 1), `${phase} ${homes} ${inHand} ${sail}`).not.toBe(NO_BOAT);
          }
  });

  test('while she comes in to land nothing is said of boats', () => {
    for (const phase of ['coming', 'landing'] as const) {
      const p = past();
      // (The roof is up, a home stands empty, her sail is the rules' "boat".)
      const f = { ...morning, homes: 2, promised: phase, seen: seen('sail') };
      for (let i = 0; i < 30; i++) expect(said(p, f, 1) ?? '', phase).not.toMatch(/boat/i);
    }
  });

  test('her people ashore: what another roof brings, for the rest of that morning; then the guide is as it was', () => {
    const p = past();
    expect(show(p, { ...morning, promised: 'landing', homes: 2 })).toBeNull();
    expect(p.taught.has('promised')).toBe(true);
    expect(show(p, { ...morning, promised: 'kept', people: 2, homes: 2 })).toBe('homes');
    expect(said(p, { ...morning, promised: 'kept', people: 2, homes: 2 })).toBe('They have a roof now. More House blocks bring more boats.');
    expect(said(p, { ...morning, promised: null, people: 2, homes: 2 })).toBe(NO_BOAT);
  });

  test('with no promise the guide is as it was', () => {
    const p = past();
    expect(show(p, morning)).toBe('homes');
    expect(said(p, morning)).toBe(NO_BOAT);
    const q = past();
    expect(show(q, { ...morning, homes: 2, seen: seen('sail') })).toBe('sail');
    expect(show(past(), { ...morning, homes: 2 })).toBe('people-wait');
    // A promise in the first night changes nothing of the night's notes.
    const n = fresh();
    n.taught.add('roof');
    expect(show(n, { goalDone: 1, night: 0.3, spars: 2, promised: 'coming', inHand: null, seen: seen('spar') })).toBe('lantern');
  });
});

describe('the first evening (Home 05d)', () => {
  const PICK = 'Pick up the House again.';
  // One roof up, five Blocks, no shape yet, the House not in hand: `ready=dusk`.
  const evening = { goalDone: 1, blocks: 5, placed: 1, homes: 1, inHand: null, shapes: 0, found: 0, night: 0 };
  const roofed = (): Progress => {
    const p = fresh();
    p.taught.add('roof');
    return p;
  };
  const text = (p: Progress, over: Partial<Facts>, dt = 1): string | null => {
    const f = factsAt({ taught: p.taught, ...over });
    return advance(STEPS, f, p, dt).step?.text(f) ?? null;
  };

  test('at dusk with one roof up and the House not in hand: what the evening wants of her', () => {
    const p = roofed();
    expect(show(p, { ...evening, dusk: true })).toBe('dusk');
    expect(text(p, { ...evening, dusk: true })).toBe('Dusk. Once it is dark, the fire will want feeding.');
    // All evening: nothing else waits, so it stays.
    expect(show(p, { ...evening, dusk: true }, 55)).toBe('dusk');
  });

  test('"Pick up the House again." is never said from the first dusk to the dawn', () => {
    const p = roofed();
    for (let i = 0; i < 60; i++) expect(text(p, { ...evening, dusk: true })).not.toBe(PICK);
    // Night falls: the spar; then, a spar tapped, the night's own notes and nothing after them.
    expect(show(p, { ...evening, night: 0.05, sparHand: true })).toBe('night');
    for (let i = 0; i < 105; i++) {
      const spars = i < 20 ? 4 : i < 40 ? 3 : 2;
      expect(text(p, { ...evening, night: 0.06 + i / 120, spars, sparHand: i % 9 < 5, seen: seen('spar') })).not.toBe(PICK);
    }
    // (The night's read notes stay until something else waits; nothing does.)
    expect(['lantern', 'night-low', null]).toContain(show(p, { ...evening, night: 0.99, spars: 2, sparHand: false, seen: seen('spar') }, READ));
  });

  test('with the House in hand its squares are marked at any hour; by day, not in hand, picking it up is the next thing', () => {
    expect(show(roofed(), { ...evening, dusk: true, inHand: 'house' })).toBe('second');
    expect(text(roofed(), { ...evening, dusk: true, inHand: 'house' })).toBe('Try a Block beside the house, or on top.');
    expect(text(roofed(), evening)).toBe(PICK);
    // The morning after, no boat promised: the second Block is still the next thing.
    const p = roofed();
    p.taught = new Set([...p.taught, 'chapter-2', 'night', 'dusk']);
    expect(text(p, { ...evening, chapter: 2, night: 1, people: 2, homes: 2 })).toBe(PICK);
  });

  test('a later dusk says nothing of the first', () => {
    const p = fresh();
    p.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2']));
    expect(show(p, { chapter: 2, night: 1, goalDone: 0, dusk: true, people: 2, homes: 3, blocks: 0, shapes: 1, found: 1, almanac: true })).not.toBe('dusk');
  });
});

describe('the first afternoon and the first night have no dead minutes (Home 06a4)', () => {
  // Her roof up, the second Block set, the first Discovery found and the almanac opened: fifteen seconds in.
  const afternoon = { goalDone: 1, blocks: 7, placed: 2, homes: 2, people: 1, inHand: 'house', shapes: 1, found: 1, almanac: true, night: 0 };
  const started = (): Progress => {
    const p = fresh();
    p.taught = new Set(['roof', 'second', 'almanac']);
    return p;
  };
  const step = STEPS.find((s) => s.id === 'afternoon')!;

  test('the one invitation: the pencilled plot is pointed out once, its picture ringed, in nine languages\' one line', () => {
    const p = started();
    // The Discovery's own line and name have the ground first: no pencil yet, nothing said.
    expect(show(p, afternoon)).toBeNull();
    expect(show(p, { ...afternoon, pencil: true })).toBe('afternoon');
    expect(step.kind).toBe('do');
    expect(step.text(factsAt())).toBe('The pencil shows something this ground could be.');
    expect(step.look).toEqual({ ui: '[data-ui="pencil"]' });
    expect(step.point).toBeUndefined();
    // It stays, ringed, while she looks.
    expect(show(p, { ...afternoon, pencil: true }, 20)).toBe('afternoon');
    // Her own tap on it, or a Block built: passed, and nothing else is said in the first day.
    expect(show(p, { ...afternoon, pencil: true, seen: seen('plot') })).toBeNull();
    expect(p.taught.has('afternoon')).toBe(true);
    for (let i = 0; i < 40; i++) expect(show(p, { ...afternoon, pencil: true, placed: 3, blocks: 6, seen: seen('plot', 'sail') }, 1)).toBeNull();
  });

  test('the almanac\'s note comes first; the dusk takes the invitation\'s place, and it is not said again', () => {
    const p = started();
    p.taught.delete('almanac');
    expect(show(p, { ...afternoon, almanac: false, pencil: true })).toBe('almanac');
    expect(show(p, { ...afternoon, pencil: true }, HOLD + 0.1)).toBe('afternoon');
    // She only looks: the dusk comes and its note is the next thing; the invitation, shown long enough, is done with.
    expect(show(p, { ...afternoon, pencil: true }, 30)).toBe('afternoon');
    expect(show(p, { ...afternoon, pencil: true, dusk: true })).toBe('dusk');
    expect(p.taught.has('afternoon')).toBe(true);
    // The night, the morning, a later day with a plot pencilled: never again.
    expect(show(p, { ...afternoon, pencil: true, night: 0.5, spars: 5 })).not.toBe('afternoon');
    const later = started();
    later.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2']));
    for (let i = 0; i < 20; i++) expect(show(later, { ...afternoon, chapter: 2, night: 1, pencil: true, people: 2 }, 1)).not.toBe('afternoon');
    expect(later.taught.has('afternoon')).toBe(true);
  });

  test('an older save is never shown it: past the first night it is taught unseen; a note called `pencil` of Home 04 is another thing', () => {
    const old = fresh();
    old.taught = new Set(['roof', 'pencil', 'night']);
    expect(show(old, { ...afternoon, chapter: 3, night: 1, pencil: true })).not.toBe('afternoon');
    expect(old.taught.has('afternoon')).toBe(true);
    expect(STEPS.some((s) => s.id === 'pencil')).toBe(false);
  });

  test('"A boat!" is not said on the first day or the first night, however many boats the rules send', () => {
    const p = started();
    p.taught.add('afternoon');
    const sail = { ...afternoon, seen: seen('sail') };
    for (let i = 0; i < 60; i++) expect(show(p, sail, 1)).toBeNull();
    expect(show(p, { ...sail, dusk: true })).toBe('dusk');
    for (let i = 0; i < 30; i++) expect(show(p, { ...sail, night: 0.1 + i / 40, spars: 0, seen: seen('sail', 'spar') }, 1)).not.toBe('sail');
    // A later boat, in the morning, with nothing promised: it is said then, pointing at her.
    const q = fresh();
    q.taught = new Set(taughtBefore(STEPS, 2).concat(['chapter-2', 'almanac', 'second', 'afternoon']));
    expect(show(q, { ...afternoon, chapter: 2, night: 1, homes: 3, people: 2, seen: seen('sail') })).toBe('sail');
  });

  test('the dawn waits for the lantern\'s note to be read, and never for a note left standing', () => {
    const night = { chapter: 1, night: 0.3 };
    const p = fresh();
    // Not said yet, or just up: the dawn waits.
    expect(dawnWaits(night, p)).toBe(true);
    p.showing = 'lantern';
    p.shownFor = 2;
    expect(dawnWaits(night, p)).toBe(true);
    // Up long enough to have been read, nobody tapping it on: the dawn is free.
    p.shownFor = READ;
    expect(dawnWaits(night, p)).toBe(false);
    // Read and passed.
    p.shownFor = 1;
    p.taught.add('lantern');
    expect(dawnWaits(night, p)).toBe(false);
    // By day, after the first night, in a later chapter: nothing waits on it.
    const q = fresh();
    for (const f of [{ chapter: 1, night: 0 }, { chapter: 1, night: 1 }, { chapter: 2, night: 0.5 }]) expect(dawnWaits(f, q)).toBe(false);
  });
});
