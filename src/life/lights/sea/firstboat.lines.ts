// (Sea 16) The first boat: the hammer's tag with its price, and how much gold is short; a mend clicked short of gold
// shakes, no line (the note says how much). Nine languages; the names are docs/empire/glossary.md's.
import { defineLines } from '@/i18n/content';

export default defineLines('firstboat', {
  en: {
    'firstboat.mend-tag': 'Mend {gold}',
    'firstboat.mend-short-tag': 'Mend {gold} · {short} short',
  },
  zh: {
    'firstboat.mend-tag': '修船 {gold}',
    'firstboat.mend-short-tag': '修船 {gold} · 还差 {short}',
  },
  es: {
    'firstboat.mend-tag': 'Reparar {gold}',
    'firstboat.mend-short-tag': 'Reparar {gold} · faltan {short}',
  },
  fr: {
    'firstboat.mend-tag': 'Réparer {gold}',
    'firstboat.mend-short-tag': 'Réparer {gold} · il manque {short}',
  },
  pt: {
    'firstboat.mend-tag': 'Consertar {gold}',
    'firstboat.mend-short-tag': 'Consertar {gold} · faltam {short}',
  },
  ja: {
    'firstboat.mend-tag': '修理 {gold}',
    'firstboat.mend-short-tag': '修理 {gold} · あと {short}',
  },
  ko: {
    'firstboat.mend-tag': '수리 {gold}',
    'firstboat.mend-short-tag': '수리 {gold} · {short} 부족',
  },
  de: {
    'firstboat.mend-tag': 'Flicken {gold}',
    'firstboat.mend-short-tag': 'Flicken {gold} · {short} fehlen',
  },
  tr: {
    'firstboat.mend-tag': 'Onar {gold}',
    'firstboat.mend-short-tag': 'Onar {gold} · {short} eksik',
  },
});
