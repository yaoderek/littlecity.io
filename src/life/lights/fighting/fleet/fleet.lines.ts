// The fleet's lines (Fighting, order 11): the one line said the first time her ships follow her, and the helm's
// word for setting the squads down (../../sea/acts/land.act.ts), and (Lighthouses 08c) the passing line as each squad
// is set down, how many are ashore. In all nine languages. (The picked orders' words,
// 06b, went with the picking.)
import { defineLines } from '@/i18n/content';

export default defineLines('fleet', {
  en: { 'fleet.follow': 'Your ships follow you and fire on their own at any enemy in reach, first at the one you fire at', 'fleet.landE': 'Land the squads', 'fleet.ashore': { one: '{n} squad ashore', other: '{n} squads ashore' } },
  zh: { 'fleet.follow': '你的船会跟着你，自行向射程内的任何敌人开火，先打你开火的那一个', 'fleet.landE': '让小队登陆', 'fleet.ashore': { other: '{n}支小队已登陆' } },
  es: { 'fleet.follow': 'Tus barcos te siguen y disparan solos a cualquier enemigo a su alcance, primero al que tú disparas', 'fleet.landE': 'Desembarcar las tropas', 'fleet.ashore': { one: '{n} tropa en tierra', other: '{n} tropas en tierra' } },
  fr: { 'fleet.follow': 'Tes navires te suivent et tirent d\'eux-mêmes sur tout ennemi à portée, d\'abord sur celui que tu vises', 'fleet.landE': 'Débarquer les troupes', 'fleet.ashore': { one: '{n} troupe à terre', other: '{n} troupes à terre' } },
  pt: { 'fleet.follow': 'Seus navios seguem você e atiram sozinhos em qualquer inimigo ao alcance, primeiro naquele em que você atira', 'fleet.landE': 'Desembarcar as tropas', 'fleet.ashore': { one: '{n} tropa em terra', other: '{n} tropas em terra' } },
  ja: { 'fleet.follow': '味方の船はあなたについて来て、射程内の敵を自分で撃つ。まずはあなたが撃った相手を', 'fleet.landE': '部隊を上陸させる', 'fleet.ashore': { other: '{n}部隊が上陸' } },
  ko: { 'fleet.follow': '당신의 배들이 따라오며 사거리 안의 적에게 알아서 쏜다. 먼저 당신이 쏜 적부터', 'fleet.landE': '부대 상륙', 'fleet.ashore': { other: '부대 {n}개 상륙' } },
  de: { 'fleet.follow': 'Deine Schiffe folgen dir und feuern von selbst auf jeden Feind in Reichweite, zuerst auf den, auf den du feuerst', 'fleet.landE': 'Die Trupps an Land setzen', 'fleet.ashore': { one: '{n} Trupp an Land', other: '{n} Trupps an Land' } },
  tr: { 'fleet.follow': 'Gemilerin seni izler ve menzildeki her düşmana kendiliğinden ateş eder, önce senin ateş ettiğine', 'fleet.landE': 'Birlikleri karaya çıkar', 'fleet.ashore': { other: '{n} birlik karada' } },
});
