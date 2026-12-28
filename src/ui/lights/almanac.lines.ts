// The Empire's almanac (Home 05; back on the right, Slice 04b), its few words, in all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('almanac', {
  en: {
    'almanac.open': 'Almanac',
    'almanac.try': 'Helps most now',
    'almanac.bigger': 'The bigger it is, the more it gives',
    'almanac.found': 'Found',
    'almanac.pay': { one: '+{n} Block', other: '+{n} Blocks' },
  },
  zh: {
    'almanac.open': '图鉴',
    'almanac.try': '现在最有用',
    'almanac.bigger': '越大，收益越多',
    'almanac.found': '已发现',
    'almanac.pay': { other: '+{n} 方块' },
  },
  es: {
    'almanac.open': 'Almanaque',
    'almanac.try': 'Lo que más ayuda ahora',
    'almanac.bigger': 'Cuanto más grande, más da',
    'almanac.found': 'Encontrado',
    'almanac.pay': { one: '+{n} Bloque', other: '+{n} Bloques' },
  },
  fr: {
    'almanac.open': 'Almanach',
    'almanac.try': 'Le plus utile maintenant',
    'almanac.bigger': 'Plus c’est grand, plus ça rapporte',
    'almanac.found': 'Trouvé',
    'almanac.pay': { one: '+{n} Bloc', other: '+{n} Blocs' },
  },
  pt: {
    'almanac.open': 'Almanaque',
    'almanac.try': 'O que mais ajuda agora',
    'almanac.bigger': 'Quanto maior, mais rende',
    'almanac.found': 'Encontrado',
    'almanac.pay': { one: '+{n} Bloco', other: '+{n} Blocos' },
  },
  ja: {
    'almanac.open': '図鑑',
    'almanac.try': 'いま一番役立つもの',
    'almanac.bigger': '大きいほど多く生みだす',
    'almanac.found': '見つけたもの',
    'almanac.pay': { other: '+{n} ブロック' },
  },
  ko: {
    'almanac.open': '도감',
    'almanac.try': '지금 가장 도움 되는 것',
    'almanac.bigger': '클수록 더 많이 줘요',
    'almanac.found': '찾은 것',
    'almanac.pay': { other: '+{n} 블록' },
  },
  de: {
    'almanac.open': 'Almanach',
    'almanac.try': 'Hilft jetzt am meisten',
    'almanac.bigger': 'Je größer, desto mehr bringt es',
    'almanac.found': 'Gefunden',
    'almanac.pay': { one: '+{n} Block', other: '+{n} Blöcke' },
  },
  tr: {
    'almanac.open': 'Almanak',
    'almanac.try': 'Şimdi en çok işe yarayan',
    'almanac.bigger': 'Ne kadar büyükse o kadar çok kazandırır',
    'almanac.found': 'Bulunanlar',
    'almanac.pay': { other: '+{n} Blok' },
  },
});
