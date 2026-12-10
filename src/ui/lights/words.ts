// What the Empire's interface says and how it writes numbers (design 7, 13). Pure: no DOM. Owner: Interface.

import { ENTRIES, EMPIRE_ENTRIES } from '@/guide/entries';
import { locale, num, t } from '@/i18n';
import type { ItemId } from '../pieces';
import type { Producer, SpecialPiece, Want } from './api';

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

/**
 * Whether a button is on Empire's tray: structural pieces, ground and greenery, the land tools and the
 * tools always; a special piece only once its chapter has put it there; never the Mischief drawer.
 */
export function onTray(id: ItemId, specials: readonly { piece: SpecialPiece }[]): boolean {
  if (SPECIAL.has(id)) return specials.some((s) => s.piece === id);
  return !['torch', 'bomb', 'nuke', 'raid', 'mallet', 'hand', 'ufo', 'mend'].includes(id);
}

/** Happiness as a face: 'glad' from 60, 'plain' from 40, 'sad' below. */
export const faceOf = (happiness: number): 'glad' | 'plain' | 'sad' => (happiness >= 60 ? 'glad' : happiness >= 40 ? 'plain' : 'sad');
