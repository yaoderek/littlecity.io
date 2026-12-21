// The fleet's lines (Fighting, order 11): the one line said the first time her ships follow her (Sea 35: only unmoored ships near her join). In all nine
// languages. (The picked orders' words, 06b, went with the picking; the landing's, with the squads, Slice 03.)
import { defineLines } from '@/i18n/content';

export default defineLines('fleet', {
  en: { 'fleet.follow': 'Unmoored ships near you join you and fire on their own at any enemy in reach, first at the one you fire at' },
  zh: { 'fleet.follow': '你附近未系泊的船会加入你，自行向射程内的任何敌人开火，先打你开火的那一个' },
  es: { 'fleet.follow': 'Los barcos sin amarrar cerca de ti se te unen y disparan solos a cualquier enemigo a su alcance, primero al que tú disparas' },
  fr: { 'fleet.follow': 'Les navires non amarrés près de toi te rejoignent et tirent d\'eux-mêmes sur tout ennemi à portée, d\'abord sur celui que tu vises' },
  pt: { 'fleet.follow': 'Navios desatracados perto de você se juntam a você e atiram sozinhos em qualquer inimigo ao alcance, primeiro naquele em que você atira' },
  ja: { 'fleet.follow': '近くの係留していない味方の船はあなたに加わり、射程内の敵を自分で撃つ。まずはあなたが撃った相手を' },
  ko: { 'fleet.follow': '근처의 정박하지 않은 배들이 합류하며 사거리 안의 적에게 알아서 쏜다. 먼저 당신이 쏜 적부터' },
  de: { 'fleet.follow': 'Nicht vertäute Schiffe in deiner Nähe schließen sich dir an und feuern von selbst auf jeden Feind in Reichweite, zuerst auf den, auf den du feuerst' },
  tr: { 'fleet.follow': 'Yakınındaki demirli olmayan gemiler sana katılır ve menzildeki her düşmana kendiliğinden ateş eder, önce senin ateş ettiğine' },
});
