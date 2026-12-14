// The Fallen Tower's lines, in all nine languages: its gift named once, as a one-time reward reads (the gift's
// pill, ../price.show.ts), and what has been carried up to it said over the tower each time a boatload goes up
// (fallen-tower.show.ts): "30 of 40 blocks carried up", said and not counted. Its name in the chain is the
// chain's own line (chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('fallen-tower', {
  en: { 'fallen-tower.gift': 'Under the fallen stones: a Flag', 'fallen-tower.carried': '{n} of {of} blocks carried up' },
  zh: { 'fallen-tower.gift': '倒塌的石块下：一面旗帜', 'fallen-tower.carried': '已搬上去{n}/{of}个方块' },
  es: { 'fallen-tower.gift': 'Bajo las piedras caídas: una Bandera', 'fallen-tower.carried': '{n} de {of} bloques subidos' },
  fr: { 'fallen-tower.gift': 'Sous les pierres tombées : un Drapeau', 'fallen-tower.carried': '{n} blocs montés sur {of}' },
  pt: { 'fallen-tower.gift': 'Sob as pedras caídas: uma Bandeira', 'fallen-tower.carried': '{n} de {of} blocos levados para cima' },
  ja: { 'fallen-tower.gift': '崩れた石の下から：旗が一本', 'fallen-tower.carried': 'ブロック{of}個のうち{n}個を運び上げた' },
  ko: { 'fallen-tower.gift': '무너진 돌 아래에서: 깃발 하나', 'fallen-tower.carried': '블록 {of}개 중 {n}개 올려 나름' },
  de: { 'fallen-tower.gift': 'Unter den gefallenen Steinen: eine Flagge', 'fallen-tower.carried': '{n} von {of} Blöcken hinaufgetragen' },
  tr: { 'fallen-tower.gift': 'Yıkılmış taşların altından: bir Bayrak', 'fallen-tower.carried': '{of} bloğun {n} tanesi yukarı taşındı' },
});
