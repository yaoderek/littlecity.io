// (Fighting 19) What is said when her guns strike a ship that is no enemy: a town's (its name is `{town}`), or her own.
import { defineLines } from '@/i18n/content';

export default defineLines('town-ships', {
  en: {
    'town-ships.wary': '{town} turns wary of you: you fired on its ship',
    'town-ships.hit': 'You fired on {town}’s ship again',
    'town-ships.sunk': 'You sank {town}’s ship. Its trader will not call for a long while',
    'town-ships.own': 'You hit your own ship!',
  },
  zh: {
    'town-ships.wary': '{town}对你起了戒心：你向它的船开了火',
    'town-ships.hit': '你又向{town}的船开了火',
    'town-ships.sunk': '你击沉了{town}的船。它的商船很久都不会再来',
    'town-ships.own': '你打中了自己的船！',
  },
  es: {
    'town-ships.wary': '{town} desconfía de ti: disparaste contra su barco',
    'town-ships.hit': 'Has vuelto a disparar contra el barco de {town}',
    'town-ships.sunk': 'Hundiste el barco de {town}. Su mercader tardará mucho en volver',
    'town-ships.own': '¡Le diste a tu propio barco!',
  },
  fr: {
    'town-ships.wary': '{town} se méfie de vous : vous avez tiré sur son navire',
    'town-ships.hit': 'Vous avez encore tiré sur le navire de {town}',
    'town-ships.sunk': 'Vous avez coulé le navire de {town}. Son marchand ne reviendra pas de sitôt',
    'town-ships.own': 'Vous avez touché votre propre navire !',
  },
  pt: {
    'town-ships.wary': '{town} desconfia de você: você atirou no navio dela',
    'town-ships.hit': 'Você atirou de novo no navio de {town}',
    'town-ships.sunk': 'Você afundou o navio de {town}. O mercador dela vai demorar muito para voltar',
    'town-ships.own': 'Você acertou o seu próprio navio!',
  },
  ja: {
    'town-ships.wary': '{town}があなたを警戒しています：その船を撃ったからです',
    'town-ships.hit': 'また{town}の船を撃ちました',
    'town-ships.sunk': '{town}の船を沈めました。その商船はしばらく来ません',
    'town-ships.own': '自分の船に当たった！',
  },
  ko: {
    'town-ships.wary': '{town}이(가) 당신을 경계합니다: 그 배에 포를 쐈습니다',
    'town-ships.hit': '또 {town}의 배에 포를 쐈습니다',
    'town-ships.sunk': '{town}의 배를 침몰시켰습니다. 그 상선은 한동안 오지 않습니다',
    'town-ships.own': '내 배를 맞혔습니다!',
  },
  de: {
    'town-ships.wary': '{town} traut dir nicht mehr: Du hast auf sein Schiff geschossen',
    'town-ships.hit': 'Du hast wieder auf das Schiff von {town} geschossen',
    'town-ships.sunk': 'Du hast das Schiff von {town} versenkt. Sein Händler kommt lange nicht mehr',
    'town-ships.own': 'Du hast dein eigenes Schiff getroffen!',
  },
  tr: {
    'town-ships.wary': '{town} sana karşı temkinli: gemisine ateş ettin',
    'town-ships.hit': '{town} gemisine yine ateş ettin',
    'town-ships.sunk': '{town} gemisini batırdın. Tüccarı uzun süre gelmeyecek',
    'town-ships.own': 'Kendi gemini vurdun!',
  },
});
