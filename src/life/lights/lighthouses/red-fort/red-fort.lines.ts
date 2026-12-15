// The Red Fort's lines, in all nine languages: its tag while the fort stands (said over the beacon as she nears
// it, ./red-fort.show.ts: what is left, their longships afloat and then the gate's men standing, 08b; `guarded`
// before), the open harbour said once when their five longships are down, and its gift named once when it is
// relit (said by ../price.show.ts). Its name in the chain is the chain's own line (chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('red-fort', {
  en: {
    'red-fort.ships': { one: 'Sink their longship: {n} left', other: 'Sink their longships: {n} left' },
    'red-fort.gate': { one: 'Storm the gate: {n} man', other: 'Storm the gate: {n} men' },
    'red-fort.guarded': 'The Red Sails hold it: sink their longships, then storm the gate',
    'red-fort.open': 'Their harbour is open: land your squads',
    'red-fort.gift': 'The Red Sails are beaten: their fort and harbour are yours, and no raid comes again',
  },
  zh: {
    'red-fort.ships': { other: '击沉他们的长船：还剩{n}艘' },
    'red-fort.gate': { other: '攻破城门：守军{n}人' },
    'red-fort.guarded': '红帆占据着这里：击沉他们的长船，再攻破城门',
    'red-fort.open': '他们的港口敞开了：让你的小队登陆',
    'red-fort.gift': '红帆被击败了：他们的堡垒和港口归你了，再也不会有袭击',
  },
  es: {
    'red-fort.ships': { one: 'Hunde su drakar: queda {n}', other: 'Hunde sus drakares: quedan {n}' },
    'red-fort.gate': { one: 'Asalta la puerta: {n} hombre', other: 'Asalta la puerta: {n} hombres' },
    'red-fort.guarded': 'Las Velas Rojas lo dominan: hunde sus drakares y luego asalta la puerta',
    'red-fort.open': 'Su puerto está abierto: desembarca tus escuadras',
    'red-fort.gift': 'Las Velas Rojas han caído: su fuerte y su puerto son tuyos, y no volverán a atacar',
  },
  fr: {
    'red-fort.ships': { one: 'Coulez leur drakkar : il en reste {n}', other: 'Coulez leurs drakkars : il en reste {n}' },
    'red-fort.gate': { one: 'Prenez la porte d’assaut : {n} homme', other: 'Prenez la porte d’assaut : {n} hommes' },
    'red-fort.guarded': 'Les Voiles Rouges le tiennent : coulez leurs drakkars, puis prenez la porte d’assaut',
    'red-fort.open': 'Leur port est ouvert : débarquez vos escouades',
    'red-fort.gift': 'Les Voiles Rouges sont vaincues : leur fort et leur port sont à vous, et plus aucun raid ne viendra',
  },
  pt: {
    'red-fort.ships': { one: 'Afunde o drakar deles: resta {n}', other: 'Afunde os drakares deles: restam {n}' },
    'red-fort.gate': { one: 'Invada o portão: {n} homem', other: 'Invada o portão: {n} homens' },
    'red-fort.guarded': 'As Velas Vermelhas o dominam: afunde os drakares deles e depois invada o portão',
    'red-fort.open': 'O porto deles está aberto: desembarque seus esquadrões',
    'red-fort.gift': 'As Velas Vermelhas foram derrotadas: o forte e o porto deles são seus, e nenhum ataque virá de novo',
  },
  ja: {
    'red-fort.ships': { other: 'ロングシップを沈めよ：残り{n}隻' },
    'red-fort.gate': { other: '門を攻め落とせ：守備兵{n}人' },
    'red-fort.guarded': '赤い帆が守っている：ロングシップを沈め、門を攻め落とせ',
    'red-fort.open': '彼らの港が開いた：部隊を上陸させよう',
    'red-fort.gift': '赤い帆を打ち負かした：砦と港はあなたのもの、もう襲撃は来ない',
  },
  ko: {
    'red-fort.ships': { other: '롱십을 침몰시켜라: {n}척 남음' },
    'red-fort.gate': { other: '성문을 돌파하라: 수비병 {n}명' },
    'red-fort.guarded': '붉은 돛이 지키고 있다: 롱십을 침몰시키고 성문을 돌파하라',
    'red-fort.open': '그들의 항구가 열렸다: 분대를 상륙시켜라',
    'red-fort.gift': '붉은 돛을 물리쳤다: 요새와 항구는 이제 당신의 것, 다시는 습격이 오지 않는다',
  },
  de: {
    'red-fort.ships': { one: 'Versenke ihr Langschiff: noch {n}', other: 'Versenke ihre Langschiffe: noch {n}' },
    'red-fort.gate': { other: 'Stürme das Tor: {n} Mann' },
    'red-fort.guarded': 'Die Roten Segel halten es: Versenke ihre Langschiffe, dann stürme das Tor',
    'red-fort.open': 'Ihr Hafen ist offen: Lande deine Trupps an',
    'red-fort.gift': 'Die Roten Segel sind geschlagen: Ihr Fort und ihr Hafen gehören dir, und kein Überfall kommt mehr',
  },
  tr: {
    'red-fort.ships': { other: 'Uzun gemilerini batır: {n} kaldı' },
    'red-fort.gate': { other: 'Kapıya saldır: {n} asker' },
    'red-fort.guarded': 'Kızıl Yelkenler burayı tutuyor: uzun gemilerini batır, sonra kapıya saldır',
    'red-fort.open': 'Limanları açık: birliklerini karaya çıkar',
    'red-fort.gift': 'Kızıl Yelkenler yenildi: kaleleri ve limanları senin, bir daha baskın gelmeyecek',
  },
});
