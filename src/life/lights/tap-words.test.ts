// (Look 04) On a phone no line says a key, a click or a mouse, and what stands for one keeps its details. Owner: Look.
import { expect, test } from 'vitest';
import { collectLines, tapped } from '@/i18n/content';
import { LANGS, type Entry } from '@/i18n';
import tap from './tap-words.lines';

const found = collectLines(import.meta.glob('/src/**/*.lines.ts', { eager: true }));
const all = Object.fromEntries(LANGS.map((l) => [l, Object.assign({}, ...found.map((c) => c.byLang[l]))])) as Record<string, Record<string, Entry>>;
const said = (e: Entry | undefined): string => (typeof e === 'string' ? e : Object.values(e ?? {}).join(' '));
const details = (e: Entry | undefined): string => [...new Set([...said(e).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join();

/** Never drawn on a coarse pointer: the helm's line of keys (../../ui/lights/phone, sea/touch) and the hover card; the sound room is a workbench page (Look 05). */
const MOUSE_ONLY = new Set(['gun.keys', 'gun.keys-unarmed', 'target.keys', 'next.keys', 'mortar.keys', 'missile.helm-keys', 'firecracker.helm-keys', 'dock.hover']);

/** A key, a click or a mouse, in each language. */
const KEY: Record<string, RegExp> = {
  en: /\b(press|click|right-click|hover|mouse|cursor|Esc)\b|\([A-Z]\)|\bof W\b/i,
  zh: /[按开] ?[A-Z]\b|右键|鼠标|指针|点击/,
  es: /\b(clic|ratón|puntero|pulsa [A-Z])\b|\([A-Z]\)/i,
  fr: /\b(clic|clique[rz]?|souris|appuie sur [A-Z])\b|\([A-Z]\)/i,
  pt: /\b(clique|mouse|ponteiro|prima [A-Z]|aperte [A-Z])\b|\([A-Z]\)/i,
  ja: /クリック|カーソル|マウス|[A-Z] ?(を押|で)/,
  ko: /클릭|마우스|포인터|(^|[^A-Z])[A-Z](를|로|에서) /,
  de: /\b(klick\w*|rechtsklick|maus|zeiger|drück [A-Z])\b|\([A-Z]\)/i,
  tr: /(^|[^\p{L}])tıkla|fare|imleç|imleci|(^| )[A-Z]’[a-z]+ bas|\([A-Z]\)/iu,
};

const finger = tapped(tap);

test('each line said for a finger stands for a line there is, with its details', () => {
  for (const l of LANGS) for (const [k, v] of Object.entries(finger[l])) {
    expect(all[l]![k], k).toBeDefined();
    // (A few leave a detail out; none asks for one its line is not given.)
    const given = details(all[l]![k]).split(',');
    for (const d of details(v).split(',').filter(Boolean)) expect(given, `${k} [${l}]`).toContain(d);
  }
});

test.each(LANGS)('no line said on a phone names a key, a click or a mouse (%s)', (l) => {
  const left = Object.keys(all[l]!)
    .filter((k) => !MOUSE_ONLY.has(k) && !k.startsWith('tap.') && !k.startsWith('sound-room.'))
    .filter((k) => KEY[l]!.test(said(finger[l][k] ?? all[l]![k])))
    .map((k) => `${k}: ${said(finger[l][k] ?? all[l]![k])}`);
  expect(left).toEqual([]);
});
