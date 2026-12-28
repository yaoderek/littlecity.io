// What the treasures do, one plain line each, in all nine languages (Sea 45); their names are the maps' own (./treasure.lines.ts). And
// an item's name and line, whoever gave it, for the cards. Owner: Sea.
import { TREASURE_ITEMS } from '@/empire/lights/sea/items/treasures';
import type { ItemId } from '@/empire/lights/sea/items';
import { defineLines } from '@/i18n/content';
import giftLines from '@/life/lights/fighting/wonder-gifts/gifts.lines';
import treasureLines from './treasure.lines';

const lines = defineLines('titem', {
  en: {
    'titem.slot': 'Special item · one a ship',
    'titem.colours': 'Wins over one town she sails up to, then rests 20 minutes',
    'titem.fireflies': 'You see much further at night',
    'titem.stripes': 'She sails faster',
    'titem.parrot': 'It robs every ship you hit and brings you the gold',
    'titem.goldgun': 'Every tenth shot hits three times as hard',
    'titem.ghost': 'Enemies don’t see her until she’s close',
    'titem.goldhead': 'Gold and Blocks in the water swim to her',
    'titem.fishbowl': 'Shots that just miss her fly back at them',
    'titem.kite': 'Storms and whirlpools can’t hold her',
  },
  zh: {
    'titem.slot': '特别宝物 · 每船一件',
    'titem.colours': '让她驶近的一座城镇成为朋友，然后歇 20 分钟',
    'titem.fireflies': '夜里能看得远得多',
    'titem.stripes': '她跑得更快',
    'titem.parrot': '你打中哪艘船，它就去偷来金币',
    'titem.goldgun': '每第十炮威力是三倍',
    'titem.ghost': '靠近之前，敌人看不见她',
    'titem.goldhead': '水里的金币和方块会自己游过来',
    'titem.fishbowl': '擦身而过的炮弹会飞回去打他们',
    'titem.kite': '风暴和漩涡都困不住她',
  },
  es: {
    'titem.slot': 'Objeto especial · uno por barco',
    'titem.colours': 'Se gana a un pueblo al que se acerca y descansa 20 minutos',
    'titem.fireflies': 'De noche ves mucho más lejos',
    'titem.stripes': 'Navega más rápido',
    'titem.parrot': 'Roba a cada barco que alcanzas y te trae el oro',
    'titem.goldgun': 'Uno de cada diez disparos pega el triple',
    'titem.ghost': 'Los enemigos no lo ven hasta que está cerca',
    'titem.goldhead': 'El oro y los Bloques del agua nadan hasta él',
    'titem.fishbowl': 'Los disparos que fallan por poco vuelven contra ellos',
    'titem.kite': 'Ni tormentas ni remolinos lo retienen',
  },
  fr: {
    'titem.slot': 'Objet spécial · un par navire',
    'titem.colours': 'Gagne l’amitié d’une ville qu’il approche, puis se repose 20 minutes',
    'titem.fireflies': 'Tu vois bien plus loin la nuit',
    'titem.stripes': 'Il va plus vite',
    'titem.parrot': 'Il vole chaque navire que tu touches et te rapporte l’or',
    'titem.goldgun': 'Un tir sur dix frappe trois fois plus fort',
    'titem.ghost': 'Les ennemis ne le voient que de près',
    'titem.goldhead': 'L’or et les Blocs à l’eau nagent jusqu’à lui',
    'titem.fishbowl': 'Les tirs qui le frôlent repartent vers eux',
    'titem.kite': 'Ni tempête ni tourbillon ne le retient',
  },
  pt: {
    'titem.slot': 'Item especial · um por navio',
    'titem.colours': 'Conquista a amizade de uma cidade de que ele se aproxima e descansa 20 minutos',
    'titem.fireflies': 'À noite você enxerga muito mais longe',
    'titem.stripes': 'Ele navega mais rápido',
    'titem.parrot': 'Rouba cada navio que você acerta e traz o ouro',
    'titem.goldgun': 'Um em cada dez tiros acerta três vezes mais forte',
    'titem.ghost': 'Os inimigos só o veem de perto',
    'titem.goldhead': 'Ouro e Blocos na água nadam até ele',
    'titem.fishbowl': 'Tiros que passam raspando voltam para eles',
    'titem.kite': 'Tempestades e redemoinhos não o seguram',
  },
  ja: {
    'titem.slot': '特別な品 · 1隻に1つ',
    'titem.colours': '近づいた町ひとつと友だちになり、そのあと20分休む',
    'titem.fireflies': '夜でもずっと遠くまで見える',
    'titem.stripes': '船が速くなる',
    'titem.parrot': '弾を当てた船から金貨を盗んできてくれる',
    'titem.goldgun': '10発に1発、威力が3倍',
    'titem.ghost': '近づくまで敵に見つからない',
    'titem.goldhead': '水に浮く金貨とブロックが泳いでくる',
    'titem.fishbowl': 'すれすれで外れた弾が敵に飛んで返る',
    'titem.kite': '嵐にも渦にもつかまらない',
  },
  ko: {
    'titem.slot': '특별한 물건 · 배마다 하나',
    'titem.colours': '다가간 마을 하나와 친구가 되고, 20분 동안 쉬어요',
    'titem.fireflies': '밤에 훨씬 멀리 보여요',
    'titem.stripes': '배가 더 빨라져요',
    'titem.parrot': '맞힌 배마다 금화를 훔쳐다 줘요',
    'titem.goldgun': '열 발에 한 발은 세 배로 세요',
    'titem.ghost': '가까이 갈 때까지 적이 못 봐요',
    'titem.goldhead': '물에 뜬 금화와 블록이 헤엄쳐 와요',
    'titem.fishbowl': '살짝 빗나간 포탄이 적에게 되돌아가요',
    'titem.kite': '폭풍도 소용돌이도 배를 못 붙잡아요',
  },
  de: {
    'titem.slot': 'Besonderes Stück · eins je Schiff',
    'titem.colours': 'Gewinnt eine Stadt, die es ansteuert, zum Freund und ruht dann 20 Minuten',
    'titem.fireflies': 'Nachts siehst du viel weiter',
    'titem.stripes': 'Es segelt schneller',
    'titem.parrot': 'Er beklaut jedes Schiff, das du triffst, und bringt dir das Gold',
    'titem.goldgun': 'Jeder zehnte Schuss trifft dreimal so hart',
    'titem.ghost': 'Feinde sehen es erst aus der Nähe',
    'titem.goldhead': 'Gold und Blöcke im Wasser schwimmen herbei',
    'titem.fishbowl': 'Schüsse, die knapp danebengehen, fliegen zurück',
    'titem.kite': 'Kein Sturm und kein Strudel hält es fest',
  },
  tr: {
    'titem.slot': 'Özel eşya · gemi başına bir',
    'titem.colours': 'Yanaştığı bir kasabayı dost eder, sonra 20 dakika dinlenir',
    'titem.fireflies': 'Geceleri çok daha uzağı görürsün',
    'titem.stripes': 'Daha hızlı gider',
    'titem.parrot': 'Vurduğun her gemiyi soyar, altını sana getirir',
    'titem.goldgun': 'Her onuncu atış üç kat sert vurur',
    'titem.ghost': 'Yaklaşana kadar düşmanlar onu görmez',
    'titem.goldhead': 'Sudaki altın ve Bloklar ona doğru yüzer',
    'titem.fishbowl': 'Kıl payı ıskalayan atışlar onlara geri döner',
    'titem.kite': 'Fırtına da girdap da onu tutamaz',
  },
});
export default lines;

const mapped = (id: string): boolean => Object.hasOwn(TREASURE_ITEMS, id);
export const itemName = (id: ItemId): string => (mapped(id) ? treasureLines.line(`treasure.${id}` as 'treasure.kite') : giftLines.line(`gift.${id}` as 'gift.living-heart'));
export const itemWhat = (id: ItemId): string => (mapped(id) ? lines.line(`titem.${id}` as 'titem.kite') : giftLines.line(`gift.${id}-what` as 'gift.living-heart-what'));
