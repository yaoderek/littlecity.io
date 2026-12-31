// How the Empire writes its numbers, in town and at the helm (Home 42: moved from src/ui/lights/words.ts, which gives them on).
// Pure: no DOM. Owner: Interface.

import { locale, num, t } from '@/i18n';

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
  // (Home 43: a House beside a shop brings a little always: "+0.03", never "+0".)
  if (r > 0 && r < 0.05) return Math.max(0.01, Math.round(r * 100) / 100).toLocaleString(lang, { maximumFractionDigits: 2 });
  if (r < 9.95) return (Math.round(r * 10) / 10).toLocaleString(lang, { maximumFractionDigits: 1 });
  return goldText(Math.round(r), lang);
}

/** "+336/min" in the player's language, of gold a second. */
export const rateText = (rate: number): string => t('+{n}/min', { n: rateNumber(rate) });
/** (Home 39) The same to a tenth, for the moment it counts up as a house is joined: "+25.4/min". */
export const rateFine = (rate: number): string => t('+{n}/min', { n: (Math.round(Math.max(0, rate) * 600) / 10).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });

/** (Home 47) The same to a hundredth: what one house adds at a works, "+0.05/min". */
export const blocksFine = (n: number): string => t('+{n}/min', { n: (Math.round(Math.max(0, n) * 100) / 100).toLocaleString(locale(), { maximumFractionDigits: 2 }) });
/** (Home 31) "+3/min": Blocks a minute, whole where they are whole. */
export const blocksRateText = (n: number): string => t('+{n}/min', { n: (Math.round(Math.max(0, n) * 10) / 10).toLocaleString(locale(), { maximumFractionDigits: 1 }) });
