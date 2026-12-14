// (Sea 16) The first boat, step by step: what the wreck wears and says before she is mended (a pier first, then
// the hammer's tag with its price, how much gold is short), and a crate's word when gold is short. (Sea 16b) A
// click on her pier bubble says where to lay it (the guide's note says what it is); a mend clicked short of gold
// shakes, no line (the note says how much). Nine languages; the names are docs/empire/glossary.md's (a Dock is
// the tray's piece).
import { defineLines } from '@/i18n/content';

export default defineLines('firstboat', {
  en: {
    'firstboat.pier-word': 'Needs a pier',
    'firstboat.pier-where': 'Lay a Dock on each of the marked squares.',
    'firstboat.mend-tag': 'Mend {gold}',
    'firstboat.mend-short-tag': 'Mend {gold} · {short} short',
    'firstboat.kit-short': '{name}: earn {short} more gold.',
  },
  zh: {
    'firstboat.pier-word': '需要码头',
    'firstboat.pier-where': '在每个标出的方格上放一块码头。',
    'firstboat.mend-tag': '修船 {gold}',
    'firstboat.mend-short-tag': '修船 {gold} · 还差 {short}',
    'firstboat.kit-short': '{name}：还差 {short} 金币。',
  },
  es: {
    'firstboat.pier-word': 'Necesita un muelle',
    'firstboat.pier-where': 'Pon un Muelle en cada casilla marcada.',
    'firstboat.mend-tag': 'Reparar {gold}',
    'firstboat.mend-short-tag': 'Reparar {gold} · faltan {short}',
    'firstboat.kit-short': '{name}: gana {short} de oro más.',
  },
  fr: {
    'firstboat.pier-word': 'Il lui faut une jetée',
    'firstboat.pier-where': 'Posez un Ponton sur chaque case marquée.',
    'firstboat.mend-tag': 'Réparer {gold}',
    'firstboat.mend-short-tag': 'Réparer {gold} · il manque {short}',
    'firstboat.kit-short': '{name} : gagnez encore {short} or.',
  },
  pt: {
    'firstboat.pier-word': 'Precisa de um cais',
    'firstboat.pier-where': 'Coloque uma Doca em cada quadrado marcado.',
    'firstboat.mend-tag': 'Consertar {gold}',
    'firstboat.mend-short-tag': 'Consertar {gold} · faltam {short}',
    'firstboat.kit-short': '{name}: ganhe mais {short} de ouro.',
  },
  ja: {
    'firstboat.pier-word': '桟橋が必要',
    'firstboat.pier-where': '印のついたマスに、桟橋をひとつずつ置きましょう。',
    'firstboat.mend-tag': '修理 {gold}',
    'firstboat.mend-short-tag': '修理 {gold} · あと {short}',
    'firstboat.kit-short': '{name}：金があと {short} 足りません。',
  },
  ko: {
    'firstboat.pier-word': '부두가 필요해요',
    'firstboat.pier-where': '표시된 칸마다 부두를 하나씩 놓으세요.',
    'firstboat.mend-tag': '수리 {gold}',
    'firstboat.mend-short-tag': '수리 {gold} · {short} 부족',
    'firstboat.kit-short': '{name}: 금이 {short} 더 필요해요.',
  },
  de: {
    'firstboat.pier-word': 'Braucht einen Steg',
    'firstboat.pier-where': 'Setze einen Steg auf jedes markierte Feld.',
    'firstboat.mend-tag': 'Flicken {gold}',
    'firstboat.mend-short-tag': 'Flicken {gold} · {short} fehlen',
    'firstboat.kit-short': '{name}: verdiene noch {short} Gold.',
  },
  tr: {
    'firstboat.pier-word': 'İskele gerek',
    'firstboat.pier-where': 'İşaretli her kareye bir İskele koy.',
    'firstboat.mend-tag': 'Onar {gold}',
    'firstboat.mend-short-tag': 'Onar {gold} · {short} eksik',
    'firstboat.kit-short': '{name}: {short} altın daha kazan.',
  },
});
