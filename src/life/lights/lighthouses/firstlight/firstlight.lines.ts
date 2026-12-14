// Firstlight's one line: its gift named once, as a one-time reward reads, in all nine languages; the stack of
// blocks beside the keeper's hut (firstlight.show.ts) is that gift, gone home when it is lit. Its name in the
// chain is the chain's own line (chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('firstlight', {
  en: { 'firstlight.gift': { one: "The keeper's store: {n} block", other: "The keeper's store: {n} blocks" } },
  zh: { 'firstlight.gift': { other: '守灯人的储藏：{n}个方块' } },
  es: { 'firstlight.gift': { one: 'La despensa del farero: {n} bloque', other: 'La despensa del farero: {n} bloques' } },
  fr: { 'firstlight.gift': { one: 'La réserve du gardien : {n} bloc', other: 'La réserve du gardien : {n} blocs' } },
  pt: { 'firstlight.gift': { one: 'O depósito do faroleiro: {n} bloco', other: 'O depósito do faroleiro: {n} blocos' } },
  ja: { 'firstlight.gift': { other: '灯台守の蓄え：ブロック{n}個' } },
  ko: { 'firstlight.gift': { other: '등대지기의 창고: 블록 {n}개' } },
  de: { 'firstlight.gift': { one: 'Der Vorrat des Wärters: {n} Block', other: 'Der Vorrat des Wärters: {n} Blöcke' } },
  tr: { 'firstlight.gift': { other: 'Bekçinin ambarı: {n} blok' } },
});
