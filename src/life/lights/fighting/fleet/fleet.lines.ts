// The fleet's lines (Fighting, order 11): the one line said the first time her ships follow her. In all nine
// languages. (The picked orders' words, 06b, went with the picking; the landing's, with the squads, Slice 03.)
import { defineLines } from '@/i18n/content';

export default defineLines('fleet', {
  en: { 'fleet.follow': 'Your ships follow you and fire on their own at any enemy in reach, first at the one you fire at' },
  zh: { 'fleet.follow': '你的船会跟着你，自行向射程内的任何敌人开火，先打你开火的那一个' },
  es: { 'fleet.follow': 'Tus barcos te siguen y disparan solos a cualquier enemigo a su alcance, primero al que tú disparas' },
  fr: { 'fleet.follow': 'Tes navires te suivent et tirent d\'eux-mêmes sur tout ennemi à portée, d\'abord sur celui que tu vises' },
  pt: { 'fleet.follow': 'Seus navios seguem você e atiram sozinhos em qualquer inimigo ao alcance, primeiro naquele em que você atira' },
  ja: { 'fleet.follow': '味方の船はあなたについて来て、射程内の敵を自分で撃つ。まずはあなたが撃った相手を' },
  ko: { 'fleet.follow': '당신의 배들이 따라오며 사거리 안의 적에게 알아서 쏜다. 먼저 당신이 쏜 적부터' },
  de: { 'fleet.follow': 'Deine Schiffe folgen dir und feuern von selbst auf jeden Feind in Reichweite, zuerst auf den, auf den du feuerst' },
  tr: { 'fleet.follow': 'Gemilerin seni izler ve menzildeki her düşmana kendiliğinden ateş eder, önce senin ateş ettiğine' },
});
