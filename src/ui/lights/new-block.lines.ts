// (Slice 04c) A block kind comes to the bar (./new-block.ts): "New block: Stairs". Nine languages; the kinds by
// their bar names (the tray's own words).
import { defineLines } from '@/i18n/content';

export default defineLines('newblock', {
  en: { 'newblock.one': 'New block: {name}' },
  zh: { 'newblock.one': '新方块：{name}' },
  es: { 'newblock.one': 'Bloque nuevo: {name}' },
  fr: { 'newblock.one': 'Nouveau bloc : {name}' },
  pt: { 'newblock.one': 'Bloco novo: {name}' },
  ja: { 'newblock.one': '新しいブロック：{name}' },
  ko: { 'newblock.one': '새 블록: {name}' },
  de: { 'newblock.one': 'Neuer Block: {name}' },
  tr: { 'newblock.one': 'Yeni blok: {name}' },
});
