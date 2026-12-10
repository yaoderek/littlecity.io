// What the Empire's interface says and how it writes numbers (design 7, 13). Pure: no DOM. Owner: Interface.

import { ENTRIES, EMPIRE_ENTRIES } from '@/guide/entries';
import { FIRST_SETTLERS } from '@/empire/lights/tuning';
import { locale, num, say, t } from '@/i18n';
import type { ItemId } from '../pieces';
import type { Deal, Empire, Good, Power, Producer, RaidLoss, SpecialPiece, Stance, Want } from './api';

// ── numbers ──────────────────────────────────────────────────────────────

const compacts = new Map<string, Intl.NumberFormat>();
/** "1,240", "12,480", "248K", "3.1M": grouped below 100,000, the language's own short form above. */
export function goldText(n: number, lang: string = locale()): string {
  const v = Math.floor(Math.max(0, n));
  if (v < 1000) return String(v);
  if (v < 100_000) return lang === locale() ? num(v) : v.toLocaleString(lang);
  let f = compacts.get(lang);
  if (!f) compacts.set(lang, (f = new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 })));
  return f.format(v);
}

/** The rate's number: "0.4", "3.2", "18", "1.2K". */
export function rateNumber(rate: number, lang: string = locale()): string {
  const r = Math.max(0, rate);
  if (r < 10) return (Math.round(r * 10) / 10).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return goldText(Math.round(r), lang);
}

/** "+3.2/s" in the player's language. */
export const rateText = (rate: number): string => t('+{rate}/s', { rate: rateNumber(rate) });

// ── the gold card ────────────────────────────────────────────────────────

export interface GoldRow {
  kind: string;
  /** How many of this kind earn (staffed). */
  n: number;
  rate: number;
  /** Of this kind, how many stand idle for want of a worker. */
  idle: number;
}

/** Where the rate comes from: one row a kind, biggest first; kinds with only idle ones last. */
export function goldRows(producers: readonly Producer[]): GoldRow[] {
  const rows = new Map<string, GoldRow>();
  for (const p of producers) {
    let r = rows.get(p.kind);
    if (!r) rows.set(p.kind, (r = { kind: p.kind, n: 0, rate: 0, idle: 0 }));
    if (p.staffed) {
      r.n++;
      r.rate += p.rate;
    } else r.idle++;
  }
  return [...rows.values()].sort((a, b) => b.rate - a.rate || b.n - a.n || a.kind.localeCompare(b.kind));
}

/** A producer's kind by name. Kinds the almanac knows take its name; the rest are named here. */
export function kindName(kind: string): string {
  const names: Record<string, string> = {
    stall: t('Market stall'),
    shop: t('Shop'),
    inn: t('Inn'),
    pier: t("Fisher's pier"),
    windmill: t('Windmill'),
    'wheat-field': t('Wheat field'),
    bakery: t('Bakery'),
    orchard: t('Orchard'),
    paddock: t('Paddock'),
    'herb-garden': t('Herb garden'),
    hives: t('Hives'),
    sawpit: t('Sawpit'),
    quarry: t('Quarry'),
    smithy: t('Smithy'),
    bandstand: t('Bandstand'),
    theatre: t('Theatre'),
    quay: t('Quay'),
    port: t('Container port'),
  };
  const named = names[kind];
  if (named) return named;
  const entry = [...ENTRIES, ...EMPIRE_ENTRIES].find((e) => e.id === kind);
  return entry ? t(entry.name) : kind;
}

// ── the goal line ────────────────────────────────────────────────────────

/** What the goal line is written from: the chapter, its goal, the people, the producers (and through the first night, the fire). */
export type GoalFacts = Pick<Empire, 'chapter' | 'goal' | 'people' | 'producers'> & Partial<Pick<Empire, 'night' | 'glow' | 'spars' | 'blocks'>>;

/** The first night's fire counts as burning low below this glow (the rules' first step down). */
const LOW = 0.9;

/**
 * The goal line, never stale (art-1 fix 10): the chapter's own goal until something of it is met, then what
 * is left. Chapter 1: the roof and the fire before dark, then (the house up, night falling) the night's own
 * line. Chapter 2: what is still to do of twelve people, a stall earning and the flag ("7 more people, and
 * raise the flag"). Later chapters: the goal as the rules say it.
 */
export function goalWords(e: GoalFacts): string {
  const g = e.goal;
  if (e.chapter <= 1) {
    // The first evening and night as the sky brings them (it runs by itself): a roof before dark; the fire
    // kept in through the night; the morning. Never a line that asks for nothing.
    const roof = g.done >= 1;
    const n = e.night ?? 0;
    if (n <= 0) return roof ? t('The roof is up. Night is coming: see it through by the fire') : say(g.line);
    if (n >= 1) return roof ? t('Keep the fire in till morning') : t('Morning: get a roof up');
    const low = (e.glow ?? 1) < LOW;
    if (low && (e.spars ?? 0) > 0) return t('The fire is burning low: tap a spar on the sand');
    if (low && (e.blocks ?? 0) >= 1) return t('The fire is burning low: tap it to throw a block on');
    if (!roof) return t('Get a roof up by the fire before morning');
    if ((e.spars ?? 0) > 0) return t('Keep the fire in: tap a spar on the sand to throw it on');
    return t('Keep the fire in till morning');
  }
  if (e.chapter === 4) return g.done >= 1 ? t('See off a raid, or mend after it') : say(g.line);
  if (e.chapter !== 2) return say(g.line);
  const n = Math.max(0, FIRST_SETTLERS - e.people);
  const stall = e.producers().some((p) => p.kind === 'stall' && p.staffed && p.rate > 0);
  // The flag is what is left of the count once the people and the stall are taken off it.
  const flag = g.done - (n === 0 ? 1 : 0) - (stall ? 1 : 0) > 0;
  const key = `${n > 0 ? 'p' : ''}${stall ? '' : 's'}${flag ? '' : 'f'}`;
  switch (key) {
    case 'psf':
      return t({ one: '{n} more person, get a stall earning and raise the flag', other: '{n} more people, get a stall earning and raise the flag' }, { n });
    case 'ps':
      return t({ one: '{n} more person, and get a stall earning', other: '{n} more people, and get a stall earning' }, { n });
    case 'pf':
      return t({ one: '{n} more person, and raise the flag', other: '{n} more people, and raise the flag' }, { n });
    case 'p':
      return t({ one: '{n} more person to settle', other: '{n} more people to settle' }, { n });
    case 'sf':
      return t('Get a stall earning and raise the flag');
    case 's':
      return t('Get a stall earning');
    case 'f':
      return t('Raise the flag');
    default:
      return say(g.line);
  }
}

// ── The town asks ────────────────────────────────────────────────────────

/** The lowest want in words, with what would raise it (design 7.4). */
export function wantLine(want: Want): string {
  switch (want) {
    case 'food':
      return t('Your people want more to eat: fish or bread brought to a stall');
    case 'green':
      return t('Your people want green: gardens and trees near the homes');
    case 'fun':
      return t('Your people want somewhere to play: a playing field near the homes');
    case 'pride':
      return t('Your people want something to be proud of: a chapel, a clock tower or the flag');
    case 'safety':
      return t('Your people want to feel safe: walls, a cannon, no ruins left standing');
  }
}

/** An almanac entry's name, how-to line and picture id, or null if the almanac has no such entry. */
export function entryOf(id: string): { id: string; name: string; how: string } | null {
  const e = [...ENTRIES, ...EMPIRE_ENTRIES].find((x) => x.id === id);
  return e ? { id: e.id, name: t(e.name), how: t(e.how) } : null;
}

// ── the tray ─────────────────────────────────────────────────────────────

/** The pieces that cost Blocks (design 7.1): the Build drawer's, and Fence and Wall at one per three squares. */
export const STRUCTURAL: ReadonlySet<string> = new Set(['auto', 'house', 'tower', 'arch', 'dock', 'stairs', 'marble', 'pillar', 'fence', 'wall']);
/** The pieces bought with gold one at a time (design 7.1). */
export const SPECIAL: ReadonlySet<string> = new Set<SpecialPiece>(['stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'flag', 'monument']);

/** Stage 3: the chapter from which the Tools drawer holds the Hand, the Mallet, Mend and the powers. */
export const TOOLS_FROM = 4;
/** Stage 3: the tray's tools that spend a power (the Lightning tool's id is still `torch`). */
export const POWER_OF_TOOL: Readonly<Partial<Record<ItemId, Power>>> = { torch: 'lightning', bomb: 'bomb', nuke: 'big-one' };

/**
 * Whether a button is on Empire's tray: structural pieces, ground and greenery, the land tools and the
 * tools always; a special piece only once its chapter has put it there; from chapter 4 the Hand, the
 * Mallet, Mend and the powers in Tools; never the Raid or the UFO.
 */
export function onTray(id: ItemId, specials: readonly { piece: SpecialPiece }[], chapter = 0): boolean {
  if (SPECIAL.has(id)) return specials.some((s) => s.piece === id);
  if (['torch', 'bomb', 'nuke', 'mallet', 'hand', 'mend'].includes(id)) return chapter >= TOOLS_FROM;
  return !['raid', 'ufo'].includes(id);
}

/** Mend 6: below this many people the happiness is only its face (the number means little in a small town). */
export const HAPPY_NUMBER_FROM = 20;

/**
 * Mend 13: a chapter's goal is shown only once that chapter can be played in this build. Chapters 1 and 2
 * always; chapter 3 once its finds are given (the boat, the beacon); later ones when the shell says so.
 */
export function chapterPlayable(n: number, o: { finds: boolean; ready?: number }): boolean {
  if (n <= 2) return true;
  if (n === 3) return o.finds || (o.ready ?? 2) >= 3;
  return (o.ready ?? 2) >= n;
}

/** Happiness as a face: 'glad' from 60, 'plain' from 40, 'sad' below. */
export const faceOf = (happiness: number): 'glad' | 'plain' | 'sad' => (happiness >= 60 ? 'glad' : happiness >= 40 ? 'plain' : 'sad');

// ── Stage 3: towns, the trader, raids ────────────────────────────────────

/** Chapter 4's goal in its two parts, as The town asks ticks them: a trade, then a raid seen off or mended after. */
export function chapterFourParts(done: number): { line: string; done: boolean }[] {
  // (The first raid comes only after the first deal, so the first part met is always the trade.)
  return [
    { line: t('Trade with a survivor town'), done: done >= 1 },
    { line: t('See off a raid, or mend after it'), done: done >= 2 },
  ];
}

/** Where the player stands with a town, in a word. */
export function stanceWord(s: Stance): string {
  return s === 'friendly' ? t('friendly') : s === 'neutral' ? t('neutral') : t('wary');
}

/** Standing (0–100) as five pips: how many are filled. */
export const pipsOf = (standing: number): number => Math.max(0, Math.min(5, Math.round(standing / 20)));

/** A good by name (lower case: it sits inside a line). */
export function goodName(g: Good): string {
  switch (g) {
    case 'grain':
      return t('grain');
    case 'flour':
      return t('flour');
    case 'loaves':
      return t('bread');
    case 'fish':
      return t('fish');
    case 'apples':
      return t('apples');
    case 'wool':
      return t('wool');
    case 'herbs':
      return t('herbs');
    case 'honey':
      return t('honey');
  }
}

/** A deal's button: "Buy 15 blocks: 400 gold", "Sell a load of fish: 120 gold". */
export function dealButton(d: Deal): string {
  return d.kind === 'sell-blocks'
    ? t('Buy {n} blocks: {gold} gold', { n: d.blocks, gold: goldText(d.price) })
    : t('Sell a load of {good}: {gold} gold', { good: goodName(d.good), gold: goldText(d.gold) });
}

/** A deal's line: what a block costs from her, or where a load comes from ("Catch it yourself" for a hand-caught load). */
export function dealLine(d: Deal): string {
  if (d.kind === 'sell-blocks') return t('{gold} gold a block', { gold: goldText(d.price / Math.max(1, d.blocks)) });
  if (d.producer === null) return t('Catch it yourself');
  return t('From your {place}', { place: kindName(d.producer.split('@')[0] ?? '') });
}

/** When a town's trader next comes, in plain words (never a ticking number), or null when none is coming. */
export function traderWhen(due: number | null, here: boolean): string | null {
  if (here) return t('Her trader is at your shore now');
  if (due === null) return null;
  if (due < 60) return t('Her trader is nearly here');
  const n = Math.ceil(due / 60);
  return t({ one: 'Her trader comes in about {n} minute', other: 'Her trader comes in about {n} minutes' }, { n });
}

/** The line at the top when sails leave the mist: who warned, if anyone. */
export function raidLine(warnedBy: string | null): string {
  return warnedBy ? t('{town} warns: raiders are coming.', { town: warnedBy }) : t('Sails in the mist! Raiders are coming.');
}

/** The line when a raid is over: seen off, or what it burnt and took. */
export function raidEndLine(loss: RaidLoss): string {
  const gold = goldText(loss.stolen);
  if (loss.seenOff) return loss.stolen > 0 ? t('Seen off, but they took {gold} gold.', { gold }) : t('Seen off.');
  const n = loss.burnt;
  return loss.stolen > 0
    ? t({ one: 'They burnt {n} building and took {gold} gold. Mend it: Tools, Mend.', other: 'They burnt {n} buildings and took {gold} gold. Mend them: Tools, Mend.' }, { n, gold })
    : t({ one: 'They burnt {n} building. Mend it: Tools, Mend.', other: 'They burnt {n} buildings. Mend them: Tools, Mend.' }, { n });
}
