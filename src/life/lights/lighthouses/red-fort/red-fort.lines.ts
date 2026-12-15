// The Red Fort's lines, in all nine languages: its tag while the fort stands (said over the beacon as she nears
// it, ./red-fort.show.ts: their longships afloat, 08b), and its gift named once when it is relit (said by
// ../price.show.ts). (The gate's men and the open harbour's call to land went with the squads, Slice 03.) Its name in the chain is the chain's own line (chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('red-fort', {
  en: {
    'red-fort.ships': { one: 'Sink their longship: {n} left', other: 'Sink their longships: {n} left' },
    'red-fort.gift': 'The Red Sails are beaten: their fort and harbour are yours, and no raid comes again',
  },
  zh: {
    'red-fort.ships': { other: '击沉他们的长船：还剩{n}艘' },
    'red-fort.gift': '红帆被击败了：他们的堡垒和港口归你了，再也不会有袭击',
  },
  es: {
    'red-fort.ships': { one: 'Hunde su drakar: queda {n}', other: 'Hunde sus drakares: quedan {n}' },
    'red-fort.gift': 'Las Velas Rojas han caído: su fuerte y su puerto son tuyos, y no volverán a atacar',
  },
  fr: {
    'red-fort.ships': { one: 'Coulez leur drakkar : il en reste {n}', other: 'Coulez leurs drakkars : il en reste {n}' },
    'red-fort.gift': 'Les Voiles Rouges sont vaincues : leur fort et leur port sont à vous, et plus aucun raid ne viendra',
  },
  pt: {
    'red-fort.ships': { one: 'Afunde o drakar deles: resta {n}', other: 'Afunde os drakares deles: restam {n}' },
    'red-fort.gift': 'As Velas Vermelhas foram derrotadas: o forte e o porto deles são seus, e nenhum ataque virá de novo',
  },
  ja: {
    'red-fort.ships': { other: 'ロングシップを沈めよ：残り{n}隻' },
    'red-fort.gift': '赤い帆を打ち負かした：砦と港はあなたのもの、もう襲撃は来ない',
  },
  ko: {
    'red-fort.ships': { other: '롱십을 침몰시켜라: {n}척 남음' },
    'red-fort.gift': '붉은 돛을 물리쳤다: 요새와 항구는 이제 당신의 것, 다시는 습격이 오지 않는다',
  },
  de: {
    'red-fort.ships': { one: 'Versenke ihr Langschiff: noch {n}', other: 'Versenke ihre Langschiffe: noch {n}' },
    'red-fort.gift': 'Die Roten Segel sind geschlagen: Ihr Fort und ihr Hafen gehören dir, und kein Überfall kommt mehr',
  },
  tr: {
    'red-fort.ships': { other: 'Uzun gemilerini batır: {n} kaldı' },
    'red-fort.gift': 'Kızıl Yelkenler yenildi: kaleleri ve limanları senin, bir daha baskın gelmeyecek',
  },
});
