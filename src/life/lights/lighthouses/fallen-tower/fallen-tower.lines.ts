// The Fallen Tower's lines, in all nine languages: what holds it (it lies in pieces), and the act at the helm that
// puts it up again, with its price. Its name is the lights' (../chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('fallen-tower', {
  en: { 'fallen-tower.held': 'It lies in pieces: raise it', 'fallen-tower.raise': 'Raise it: {gold} gold' },
  zh: { 'fallen-tower.held': '它散落成了石块：把它重建起来', 'fallen-tower.raise': '重建它：{gold} 金币' },
  es: { 'fallen-tower.held': 'Está en pedazos: levántalo', 'fallen-tower.raise': 'Levantarlo: {gold} de oro' },
  fr: { 'fallen-tower.held': 'Elle est en morceaux : relevez-la', 'fallen-tower.raise': 'La relever : {gold} or' },
  pt: { 'fallen-tower.held': 'Está em pedaços: erga-a', 'fallen-tower.raise': 'Erguê-la: {gold} de ouro' },
  ja: { 'fallen-tower.held': '崩れている：積み直そう', 'fallen-tower.raise': '建て直す：{gold}ゴールド' },
  ko: { 'fallen-tower.held': '무너져 있어요: 다시 세우세요', 'fallen-tower.raise': '다시 세우기: 금화 {gold}' },
  de: { 'fallen-tower.held': 'Er liegt in Trümmern: richte ihn auf', 'fallen-tower.raise': 'Aufrichten: {gold} Gold' },
  tr: { 'fallen-tower.held': 'Parçalanmış: onu yeniden kur', 'fallen-tower.raise': 'Yeniden kur: {gold} altın' },
});
