// What the Empire's interface says and how it writes numbers (design 7, 13). Pure: no DOM. Owner: Interface.

import realmLines from './works/realm.lines';
import { ENTRIES, EMPIRE_ENTRIES } from '@/guide/entries';
import { FIRST_SETTLERS } from '@/empire/lights/tuning';
import { locale, num, say, t } from '@/i18n';
import type { ItemId } from '../pieces';
import type { Deal, Empire, Good, Power, Producer, RaidLoss, SpecialPiece, Stance } from './api';
import { halfGoal } from './guide/half-hour';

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

/**
 * (Home 39, Derek 2026-12-25: "show all the values in like gold per minute instead of gold per second") The rules count gold a
 * second; she reads it a minute, everywhere, and only through here: "0.6", "4.2", "14", "336", "1,240". Whole from ten up.
 */
export function rateNumber(rate: number, lang: string = locale()): string {
  const r = Math.max(0, rate) * 60;
  if (r < 9.95) return (Math.round(r * 10) / 10).toLocaleString(lang, { maximumFractionDigits: 1 });
  return goldText(Math.round(r), lang);
}

/** "+336/min" in the player's language, of gold a second. */
export const rateText = (rate: number): string => t('+{n}/min', { n: rateNumber(rate) });
/** (Home 39) The same to a tenth, for the moment it counts up as a house is joined: "+25.4/min". */
export const rateFine = (rate: number): string => t('+{n}/min', { n: (Math.round(Math.max(0, rate) * 600) / 10).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });

/** (Home 31) "+3/min": Blocks a minute, whole where they are whole. */
export const blocksRateText = (n: number): string => t('+{n}/min', { n: (Math.round(Math.max(0, n) * 10) / 10).toLocaleString(locale(), { maximumFractionDigits: 1 }) });

// ── the gold card ────────────────────────────────────────────────────────

export interface GoldRow {
  kind: string;
  /** How many of this kind earn. */
  n: number;
  rate: number;
}

/** Where the rate comes from: one row a kind, biggest first; not what makes Blocks (Home 39). (Home 12b: every place works, so no row says otherwise.) */
export function goldRows(producers: readonly Producer[]): GoldRow[] {
  const rows = new Map<string, GoldRow>();
  for (const p of producers) {
    if (!p.staffed || p.work) continue;
    let r = rows.get(p.kind);
    if (!r) rows.set(p.kind, (r = { kind: p.kind, n: 0, rate: 0 }));
    r.n++;
    r.rate += p.rate;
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
    route: realmLines.line('realm.route'),
    fishmarket: t('Fish market'),
    countinghouse: t('Counting house'),
    glassworks: t('Glassworks'),
    exchange: t('Great exchange'),
    mint: t('Mint'),
    runway: t('Runway'),
    cannon: t('Cannon'),
    longgun: t('Long gun'),
    greatgun: t('Great gun'),
    mortar: t('Mortar'),
    greatmortar: t('Great mortar'),
  };
  const named = names[kind];
  if (named) return named;
  const entry = [...ENTRIES, ...EMPIRE_ENTRIES].find((e) => e.id === kind);
  return entry ? t(entry.empireName ?? entry.name) : kind;
}

// ── the goal line ────────────────────────────────────────────────────────

/** What the goal line is written from: the chapter, its goal, the people, the producers (and the first night). */
export type GoalFacts = Pick<Empire, 'chapter' | 'goal' | 'people' | 'producers'> & Partial<Pick<Empire, 'night'>>;

/**
 * The goal line, never stale (art-1 fix 10): the chapter's own goal until something of it is met, then what
 * is left. Chapter 1: the roof before dark, then (night falling) a roof before morning. Chapter 2: what is still
 * to do of twelve people and a stall earning ("7 more people, and get a stall earning"). Later chapters: the goal
 * as the rules say it. (Platform 29: the first night asks nothing of the fire.)
 */
export function goalWords(e: GoalFacts): string {
  const g = e.goal;
  // (Slice 04) Chapters 1 to 3 are the first half hour: a roof, a stall selling, the boat mended and a ship launched.
  if (e.chapter <= 3 && (e.chapter > 1 || (e.night ?? 0) <= 0)) return halfGoal(e.chapter);
  if (e.chapter <= 1) {
    // The first evening and night as the sky brings them (it runs by itself): a roof before dark, then the morning.
    const roof = g.done >= 1;
    const n = e.night ?? 0;
    if (n <= 0) return roof ? t('The roof is up. Night is coming: see it through by the fire') : say(g.line);
    if (n >= 1) return roof ? t('Keep the fire in till morning') : t('Morning: get a roof up');
    return roof ? t('Keep the fire in till morning') : t('Get a roof up by the fire before morning');
  }
  if (e.chapter === 4) return g.done >= 1 ? t('See off a raid, or mend after it') : say(g.line);
  if (e.chapter !== 2) return say(g.line);
  const n = Math.max(0, FIRST_SETTLERS - e.people);
  const stall = e.producers().some((p) => p.kind === 'stall' && p.staffed && p.rate > 0);
  const key = `${n > 0 ? 'p' : ''}${stall ? '' : 's'}`;
  switch (key) {
    case 'ps':
      return t({ one: '{n} more person, and get a stall earning', other: '{n} more people, and get a stall earning' }, { n });
    case 'p':
      return t({ one: '{n} more person to settle', other: '{n} more people to settle' }, { n });
    case 's':
      return t('Get a stall earning');
    default:
      return say(g.line);
  }
}

/** An almanac entry's name, how-to line and picture id, or null if the almanac has no such entry. */
export function entryOf(id: string): { id: string; name: string; how: string } | null {
  const e = [...ENTRIES, ...EMPIRE_ENTRIES].find((x) => x.id === id);
  return e ? { id: e.id, name: t(e.empireName ?? e.name), how: t(e.empireHow ?? e.how) } : null;
}

// ── the tray ─────────────────────────────────────────────────────────────

/** The pieces that cost Blocks (design 7.1): the Build drawer's, and Fence and Wall at one per three squares. */
export const STRUCTURAL: ReadonlySet<string> = new Set(['auto', 'house', 'tower', 'arch', 'dock', 'stairs', 'marble', 'pillar', 'fence', 'wall']);
/** The pieces bought with gold one at a time (design 7.1). */
export const SPECIAL: ReadonlySet<string> = new Set<SpecialPiece>(['runway', 'stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'monument', 'brickworks', 'factory', 'sawpit', 'quarry', 'marketpost', 'greatmarket', 'drydock', 'seafort', 'boatyard', 'fishmarket', 'countinghouse', 'glassworks', 'exchange', 'mint', 'longgun', 'greatgun', 'mortar', 'greatmortar']);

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

/**
 * Mend 13: a chapter's goal is shown only once that chapter can be played in this build. Chapters 1 and 2
 * always; chapter 3 once its finds are given (the boat, the beacon); later ones when the shell says so.
 */
export function chapterPlayable(n: number, o: { finds: boolean; ready?: number }): boolean {
  if (n <= 2) return true;
  if (n === 3) return o.finds || (o.ready ?? 2) >= 3;
  return (o.ready ?? 2) >= n;
}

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
  if (here) return t('Their trader is at your shore now');
  if (due === null) return null;
  if (due < 60) return t('Their trader is nearly here');
  const n = Math.ceil(due / 60);
  return t({ one: 'Their trader comes in about {n} minute', other: 'Their trader comes in about {n} minutes' }, { n });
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
