// Driftwood's one line, on the sea's paper pill as the log is picked up: in all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('driftwood', {
  en: { 'driftwood.found': { one: 'Driftwood: {n} block', other: 'Driftwood: {n} blocks' } },
  zh: { 'driftwood.found': { other: '浮木：{n}个方块' } },
  es: { 'driftwood.found': { one: 'Madera a la deriva: {n} bloque', other: 'Madera a la deriva: {n} bloques' } },
  fr: { 'driftwood.found': { one: 'Bois flotté : {n} bloc', other: 'Bois flotté : {n} blocs' } },
  pt: { 'driftwood.found': { one: 'Madeira à deriva: {n} bloco', other: 'Madeira à deriva: {n} blocos' } },
  ja: { 'driftwood.found': { other: '流木：ブロック{n}個' } },
  ko: { 'driftwood.found': { other: '떠내려온 나무: 블록 {n}개' } },
  de: { 'driftwood.found': { one: 'Treibholz: {n} Block', other: 'Treibholz: {n} Blöcke' } },
  tr: { 'driftwood.found': { other: 'Sürüklenen odun: {n} blok' } },
});
