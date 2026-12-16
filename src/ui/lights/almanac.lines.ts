// The Empire's almanac (Home 05; back on the right, Slice 04b), its few words, in all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('almanac', {
  en: {
    'almanac.open': 'Almanac',
    'almanac.try': 'To try next',
    'almanac.found': 'Found',
    'almanac.pay': { one: '+{n} Block', other: '+{n} Blocks' },
  },
  zh: {
    'almanac.open': '图鉴',
    'almanac.try': '接下来试试',
    'almanac.found': '已发现',
    'almanac.pay': { other: '+{n} 方块' },
  },
  es: {
    'almanac.open': 'Almanaque',
    'almanac.try': 'Para probar',
    'almanac.found': 'Encontrado',
    'almanac.pay': { one: '+{n} Bloque', other: '+{n} Bloques' },
  },
  fr: {
    'almanac.open': 'Almanach',
    'almanac.try': 'À essayer',
    'almanac.found': 'Trouvé',
    'almanac.pay': { one: '+{n} Bloc', other: '+{n} Blocs' },
  },
  pt: {
    'almanac.open': 'Almanaque',
    'almanac.try': 'Para experimentar',
    'almanac.found': 'Encontrado',
    'almanac.pay': { one: '+{n} Bloco', other: '+{n} Blocos' },
  },
  ja: {
    'almanac.open': '図鑑',
    'almanac.try': 'つぎに試そう',
    'almanac.found': '見つけたもの',
    'almanac.pay': { other: '+{n} ブロック' },
  },
  ko: {
    'almanac.open': '도감',
    'almanac.try': '다음에 해 볼 것',
    'almanac.found': '찾은 것',
    'almanac.pay': { other: '+{n} 블록' },
  },
  de: {
    'almanac.open': 'Almanach',
    'almanac.try': 'Als Nächstes',
    'almanac.found': 'Gefunden',
    'almanac.pay': { one: '+{n} Block', other: '+{n} Blöcke' },
  },
  tr: {
    'almanac.open': 'Almanak',
    'almanac.try': 'Sırada denenecekler',
    'almanac.found': 'Bulunanlar',
    'almanac.pay': { other: '+{n} Blok' },
  },
});
