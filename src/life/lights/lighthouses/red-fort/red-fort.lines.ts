// The Red Fort's lines, in all nine languages: its tag while the fort stands (said over the beacon as she nears
// it, ./red-fort.show.ts: their longships afloat, 08b). Its name is the lights' (../chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('red-fort', {
  en: {
    'red-fort.ships': { one: 'Sink their longship: {n} left', other: 'Sink their longships: {n} left' },
  },
  zh: {
    'red-fort.ships': { other: '击沉他们的长船：还剩{n}艘' },
  },
  es: {
    'red-fort.ships': { one: 'Hunde su drakar: queda {n}', other: 'Hunde sus drakares: quedan {n}' },
  },
  fr: {
    'red-fort.ships': { one: 'Coulez leur drakkar : il en reste {n}', other: 'Coulez leurs drakkars : il en reste {n}' },
  },
  pt: {
    'red-fort.ships': { one: 'Afunde o drakar deles: resta {n}', other: 'Afunde os drakares deles: restam {n}' },
  },
  ja: {
    'red-fort.ships': { other: 'ロングシップを沈めよ：残り{n}隻' },
  },
  ko: {
    'red-fort.ships': { other: '롱십을 침몰시켜라: {n}척 남음' },
  },
  de: {
    'red-fort.ships': { one: 'Versenke ihr Langschiff: noch {n}', other: 'Versenke ihre Langschiffe: noch {n}' },
  },
  tr: {
    'red-fort.ships': { other: 'Uzun gemilerini batır: {n} kaldı' },
  },
});
