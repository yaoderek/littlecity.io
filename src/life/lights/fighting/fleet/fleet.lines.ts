// The fleet's lines (Fighting, order 11): the one line said the first time her ships follow her (Sea 35: only unmoored ships near her join). In all nine
// languages. (The picked orders' words, 06b, went with the picking; the landing's, with the squads, Slice 03.)
import { defineLines } from '@/i18n/content';

export default defineLines('fleet', {
  en: { 'fleet.follow': 'Your unmoored ships join you and fire by themselves' },
  zh: { 'fleet.follow': '你未系泊的船会跟上你，自行开火' },
  es: { 'fleet.follow': 'Tus barcos sin amarrar se te unen y disparan solos' },
  fr: { 'fleet.follow': 'Tes navires non amarrés te rejoignent et tirent d’eux-mêmes' },
  pt: { 'fleet.follow': 'Seus navios desatracados se juntam a você e atiram sozinhos' },
  ja: { 'fleet.follow': '係留していない味方の船が加わり、自分で撃つ' },
  ko: { 'fleet.follow': '정박하지 않은 배들이 합류해 알아서 쏜다' },
  de: { 'fleet.follow': 'Deine unvertäuten Schiffe schließen sich an und feuern von selbst' },
  tr: { 'fleet.follow': 'Demirli olmayan gemilerin sana katılır, kendiliğinden ateş eder' },
});
