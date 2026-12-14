// "While you were away" on its paper tag (Home 06c, ./cards.ts): the one word of its own, in all nine languages.
// The title, the tills' names and "{name} ×{n}" are the game's shared lines.
import { defineLines } from '@/i18n/content';

export default defineLines('away', {
  en: { 'away.rest': 'The rest' },
  zh: { 'away.rest': '其余' },
  es: { 'away.rest': 'El resto' },
  fr: { 'away.rest': 'Le reste' },
  pt: { 'away.rest': 'O resto' },
  ja: { 'away.rest': 'そのほか' },
  ko: { 'away.rest': '나머지' },
  de: { 'away.rest': 'Der Rest' },
  tr: { 'away.rest': 'Geri kalanı' },
});
