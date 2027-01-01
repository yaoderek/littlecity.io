// (Sea 16) The first boat: the hammer's tag with its price, and how much gold is short; a mend clicked short of gold
// shakes, no line (the note says how much). (Sea 46) `sail`: the one line of her first helm, gone as she first sails. Nine languages; the names are docs/empire/glossary.md's.
import { defineLines } from '@/i18n/content';

export default defineLines('firstboat', {
  en: {
    'firstboat.mend-tag': 'Mend {gold}',
    'firstboat.mend-short-tag': 'Mend {gold} · {short} more gold',
    'firstboat.sail': 'W to sail',
    'firstboat.go': 'Sail',
  },
  zh: {
    'firstboat.mend-tag': '修船 {gold}',
    'firstboat.mend-short-tag': '修船 {gold} · 还差 {short} 金币',
    'firstboat.sail': '按 W 航行',
    'firstboat.go': '启航',
  },
  es: {
    'firstboat.mend-tag': 'Reparar {gold}',
    'firstboat.mend-short-tag': 'Reparar {gold} · faltan {short} de oro',
    'firstboat.sail': 'W para navegar',
    'firstboat.go': 'Zarpar',
  },
  fr: {
    'firstboat.mend-tag': 'Réparer {gold}',
    'firstboat.mend-short-tag': 'Réparer {gold} · il manque {short} d’or',
    'firstboat.sail': 'W pour naviguer',
    'firstboat.go': 'En mer',
  },
  pt: {
    'firstboat.mend-tag': 'Consertar {gold}',
    'firstboat.mend-short-tag': 'Consertar {gold} · faltam {short} de ouro',
    'firstboat.sail': 'W para navegar',
    'firstboat.go': 'Navegar',
  },
  ja: {
    'firstboat.mend-tag': '修理 {gold}',
    'firstboat.mend-short-tag': '修理 {gold} · あと金{short}',
    'firstboat.sail': 'W で進む',
    'firstboat.go': '出航',
  },
  ko: {
    'firstboat.mend-tag': '수리 {gold}',
    'firstboat.mend-short-tag': '수리 {gold} · 금 {short} 부족',
    'firstboat.sail': 'W 키로 항해',
    'firstboat.go': '출항',
  },
  de: {
    'firstboat.mend-tag': 'Flicken {gold}',
    'firstboat.mend-short-tag': 'Flicken {gold} · noch {short} Gold',
    'firstboat.sail': 'W zum Segeln',
    'firstboat.go': 'Segeln',
  },
  tr: {
    'firstboat.mend-tag': 'Onar {gold}',
    'firstboat.mend-short-tag': 'Onar {gold} · {short} altın eksik',
    'firstboat.sail': 'Yelken için W',
    'firstboat.go': 'Yelken aç',
  },
});
