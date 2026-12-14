// (Sea 16) The first boat, step by step: what the wreck wears and says before she is mended (a pier first, then
// the hammer's tag with its price, how much gold is short), and a crate's word when gold is short. Nine
// languages; the names are docs/empire/glossary.md's (a Dock is the tray's piece).
import { defineLines } from '@/i18n/content';

export default defineLines('firstboat', {
  en: {
    'firstboat.pier-word': 'Needs a pier',
    'firstboat.pier-tell': 'She needs a pier first: three Docks in a row, out from the shore.',
    'firstboat.mend-tag': 'Mend {gold}',
    'firstboat.mend-short-tag': 'Mend {gold} · {short} short',
    'firstboat.mend-short': 'The mend costs {gold} gold. Earn {short} more.',
    'firstboat.kit-short': '{name}: earn {short} more gold.',
  },
  zh: {
    'firstboat.pier-word': '需要码头',
    'firstboat.pier-tell': '她得先有码头：从岸边向外连着放三块码头。',
    'firstboat.mend-tag': '修船 {gold}',
    'firstboat.mend-short-tag': '修船 {gold} · 还差 {short}',
    'firstboat.mend-short': '修船要 {gold} 金币，还差 {short}。',
    'firstboat.kit-short': '{name}：还差 {short} 金币。',
  },
  es: {
    'firstboat.pier-word': 'Necesita un muelle',
    'firstboat.pier-tell': 'Primero necesita un muelle: tres Muelles en fila, desde la orilla hacia el mar.',
    'firstboat.mend-tag': 'Reparar {gold}',
    'firstboat.mend-short-tag': 'Reparar {gold} · faltan {short}',
    'firstboat.mend-short': 'La reparación cuesta {gold} de oro. Gana {short} más.',
    'firstboat.kit-short': '{name}: gana {short} de oro más.',
  },
  fr: {
    'firstboat.pier-word': 'Il lui faut une jetée',
    'firstboat.pier-tell': 'Il lui faut d’abord une jetée : trois Pontons en ligne, depuis la rive vers le large.',
    'firstboat.mend-tag': 'Réparer {gold}',
    'firstboat.mend-short-tag': 'Réparer {gold} · il manque {short}',
    'firstboat.mend-short': 'La réparation coûte {gold} or. Gagnez-en encore {short}.',
    'firstboat.kit-short': '{name} : gagnez encore {short} or.',
  },
  pt: {
    'firstboat.pier-word': 'Precisa de um cais',
    'firstboat.pier-tell': 'Primeiro ele precisa de um cais: três Docas em fila, da margem para o mar.',
    'firstboat.mend-tag': 'Consertar {gold}',
    'firstboat.mend-short-tag': 'Consertar {gold} · faltam {short}',
    'firstboat.mend-short': 'O conserto custa {gold} de ouro. Ganhe mais {short}.',
    'firstboat.kit-short': '{name}: ganhe mais {short} de ouro.',
  },
  ja: {
    'firstboat.pier-word': '桟橋が必要',
    'firstboat.pier-tell': 'まず桟橋が必要です。岸から沖へ、桟橋を3つまっすぐ並べましょう。',
    'firstboat.mend-tag': '修理 {gold}',
    'firstboat.mend-short-tag': '修理 {gold} · あと {short}',
    'firstboat.mend-short': '修理には金 {gold} が必要です。あと {short} ためましょう。',
    'firstboat.kit-short': '{name}：金があと {short} 足りません。',
  },
  ko: {
    'firstboat.pier-word': '부두가 필요해요',
    'firstboat.pier-tell': '먼저 부두가 필요해요. 물가에서 바다 쪽으로 부두 세 칸을 한 줄로 놓으세요.',
    'firstboat.mend-tag': '수리 {gold}',
    'firstboat.mend-short-tag': '수리 {gold} · {short} 부족',
    'firstboat.mend-short': '수리에는 금 {gold}이 들어요. {short} 더 모으세요.',
    'firstboat.kit-short': '{name}: 금이 {short} 더 필요해요.',
  },
  de: {
    'firstboat.pier-word': 'Braucht einen Steg',
    'firstboat.pier-tell': 'Sie braucht zuerst einen Steg: drei Stege in einer Reihe, vom Ufer hinaus.',
    'firstboat.mend-tag': 'Flicken {gold}',
    'firstboat.mend-short-tag': 'Flicken {gold} · {short} fehlen',
    'firstboat.mend-short': 'Das Flicken kostet {gold} Gold. Verdiene noch {short}.',
    'firstboat.kit-short': '{name}: verdiene noch {short} Gold.',
  },
  tr: {
    'firstboat.pier-word': 'İskele gerek',
    'firstboat.pier-tell': 'Önce bir iskele gerek: kıyıdan denize doğru yan yana üç İskele.',
    'firstboat.mend-tag': 'Onar {gold}',
    'firstboat.mend-short-tag': 'Onar {gold} · {short} eksik',
    'firstboat.mend-short': 'Onarım {gold} altın tutar. {short} altın daha kazan.',
    'firstboat.kit-short': '{name}: {short} altın daha kazan.',
  },
});
