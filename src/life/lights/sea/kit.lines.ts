// The mend and the kit's words (Sea, order 04): the beached boat's bubble, the oil crate's tag, what a click
// on her says while she has no oil, and the guide's two lines for the mend and the oil. Nine languages; the
// names are docs/empire/glossary.md's.
import { defineLines } from '@/i18n/content';

export default defineLines('kit', {
  en: {
    'kit.mend': 'Mend her · {gold} gold',
    'kit.oil': 'Lamp oil',
    'kit.tag': '{name} · {gold} gold',
    'kit.no-oil': 'No lamp oil aboard: she cannot sail in the mist without it',
    'kit.guide-save': 'The boat needs {gold} gold to mend. Gold comes in as the town works.',
    'kit.guide-oil': 'Tap the lamp oil on the pier. She cannot sail without it.',
  },
  zh: {
    'kit.mend': '修好她 · {gold} 金币',
    'kit.oil': '灯油',
    'kit.tag': '{name} · {gold} 金币',
    'kit.no-oil': '船上没有灯油：没有它，她无法驶入迷雾',
    'kit.guide-save': '修船需要 {gold} 金币。小镇运转，金币就会进账。',
    'kit.guide-oil': '点一下码头上的灯油。没有它，她无法出航。',
  },
  es: {
    'kit.mend': 'Repararla · {gold} de oro',
    'kit.oil': 'Aceite de lámpara',
    'kit.tag': '{name} · {gold} de oro',
    'kit.no-oil': 'No hay aceite de lámpara a bordo: sin él no puede navegar en la niebla',
    'kit.guide-save': 'El barco necesita {gold} de oro para repararse. El oro llega con el trabajo del pueblo.',
    'kit.guide-oil': 'Toca el aceite de lámpara en el muelle. Sin él no puede zarpar.',
  },
  fr: {
    'kit.mend': 'La réparer · {gold} or',
    'kit.oil': 'Huile de lampe',
    'kit.tag': '{name} · {gold} or',
    'kit.no-oil': 'Pas d’huile de lampe à bord : sans elle, elle ne peut pas naviguer dans la brume',
    'kit.guide-save': 'Il faut {gold} or pour réparer le bateau. L’or rentre quand la ville travaille.',
    'kit.guide-oil': 'Touchez l’huile de lampe sur la jetée. Sans elle, elle ne peut pas partir.',
  },
  pt: {
    'kit.mend': 'Consertá-lo · {gold} de ouro',
    'kit.oil': 'Óleo de lamparina',
    'kit.tag': '{name} · {gold} de ouro',
    'kit.no-oil': 'Sem óleo de lamparina a bordo: sem ele o barco não navega na névoa',
    'kit.guide-save': 'O barco precisa de {gold} de ouro para o conserto. O ouro entra com o trabalho da vila.',
    'kit.guide-oil': 'Toque no óleo de lamparina no cais. Sem ele o barco não parte.',
  },
  ja: {
    'kit.mend': '船を直す · 金 {gold}',
    'kit.oil': 'ランプ油',
    'kit.tag': '{name} · 金 {gold}',
    'kit.no-oil': 'ランプ油が積まれていません。これがないと霧の中へ出られません',
    'kit.guide-save': '船の修理には金 {gold} が必要です。町が働けば金が入ります。',
    'kit.guide-oil': '桟橋のランプ油をタップ。これがないと出航できません。',
  },
  ko: {
    'kit.mend': '배 고치기 · 금 {gold}',
    'kit.oil': '램프 기름',
    'kit.tag': '{name} · 금 {gold}',
    'kit.no-oil': '배에 램프 기름이 없어요. 기름 없이는 안개 속으로 나갈 수 없어요',
    'kit.guide-save': '배를 고치려면 금 {gold}이 필요해요. 마을이 일하면 금이 들어와요.',
    'kit.guide-oil': '부두의 램프 기름을 누르세요. 기름 없이는 떠날 수 없어요.',
  },
  de: {
    'kit.mend': 'Sie flicken · {gold} Gold',
    'kit.oil': 'Lampenöl',
    'kit.tag': '{name} · {gold} Gold',
    'kit.no-oil': 'Kein Lampenöl an Bord: ohne es kann sie nicht in den Nebel fahren',
    'kit.guide-save': 'Das Boot braucht {gold} Gold für die Reparatur. Gold kommt herein, wenn die Stadt arbeitet.',
    'kit.guide-oil': 'Tippe auf das Lampenöl am Steg. Ohne es kann sie nicht ablegen.',
  },
  tr: {
    'kit.mend': 'Onu onar · {gold} altın',
    'kit.oil': 'Lamba yağı',
    'kit.tag': '{name} · {gold} altın',
    'kit.no-oil': 'Teknede lamba yağı yok: onsuz siste yol alamaz',
    'kit.guide-save': 'Teknenin onarımı için {gold} altın gerek. Kasaba çalıştıkça altın gelir.',
    'kit.guide-oil': 'İskeledeki lamba yağına dokun. Onsuz yola çıkamaz.',
  },
});
