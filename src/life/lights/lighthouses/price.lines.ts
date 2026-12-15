// The plain gift of a lighthouse with no gift line of its own ("From its store: 12 blocks"), in all nine
// languages. A lighthouse's own gift line is its own file's (`<name>.gift`). (Slice 01: the pier's casks and blocks
// and "Carry up" are gone.)
import { defineLines } from '@/i18n/content';

export default defineLines('price', {
  en: {
    'price.gift': { one: 'From its store: {n} block', other: 'From its store: {n} blocks' },
  },
  zh: {
    'price.gift': { other: '灯塔的储藏：{n}个方块' },
  },
  es: {
    'price.gift': { one: 'De su despensa: {n} bloque', other: 'De su despensa: {n} bloques' },
  },
  fr: {
    'price.gift': { one: 'De sa réserve : {n} bloc', other: 'De sa réserve : {n} blocs' },
  },
  pt: {
    'price.gift': { one: 'Do seu depósito: {n} bloco', other: 'Do seu depósito: {n} blocos' },
  },
  ja: {
    'price.gift': { other: '灯台の蓄え：ブロック{n}個' },
  },
  ko: {
    'price.gift': { other: '등대 창고에서: 블록 {n}개' },
  },
  de: {
    'price.gift': { one: 'Aus seinem Vorrat: {n} Block', other: 'Aus seinem Vorrat: {n} Blöcke' },
  },
  tr: {
    'price.gift': { other: 'Ambarından: {n} blok' },
  },
});
