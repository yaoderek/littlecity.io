// The acts' own words (Sea, order 04), written above the ringed thing at the helm: in all nine languages.
// (Salvage, Mend, Pick it up and "Relight · {gold} gold" are the shared files' lines already.)
import { defineLines } from '@/i18n/content';

export default defineLines('acts', {
  en: { 'acts.no-road': 'No clear water to row', 'acts.no-grapnel': 'Needs a grapnel', 'acts.no-light': 'Needs a light near', 'acts.net': 'Cast the net', 'acts.net-done': 'Fished out for today' },
  zh: { 'acts.no-road': '没有可划过去的水路', 'acts.no-grapnel': '需要抓钩', 'acts.no-light': '需要附近有灯火', 'acts.net': '撒网', 'acts.net-done': '今天已捕完' },
  es: { 'acts.no-road': 'No hay agua libre para remar', 'acts.no-grapnel': 'Hace falta un garfio', 'acts.no-light': 'Hace falta una luz cerca', 'acts.net': 'Echar la red', 'acts.net-done': 'Sin pesca por hoy' },
  fr: { 'acts.no-road': 'Pas d’eau libre pour ramer', 'acts.no-grapnel': 'Il faut un grappin', 'acts.no-light': 'Il faut une lumière près d’ici', 'acts.net': 'Jeter le filet', 'acts.net-done': 'Plus de poisson aujourd’hui' },
  pt: { 'acts.no-road': 'Sem água livre para remar', 'acts.no-grapnel': 'Precisa de um arpéu', 'acts.no-light': 'Precisa de uma luz por perto', 'acts.net': 'Lançar a rede', 'acts.net-done': 'Sem peixe por hoje' },
  ja: { 'acts.no-road': '漕いで行ける水路がない', 'acts.no-grapnel': 'かぎ縄が必要', 'acts.no-light': '近くに灯りが必要', 'acts.net': '網を打つ', 'acts.net-done': '今日はもう獲れない' },
  ko: { 'acts.no-road': '노 저어 갈 물길이 없어요', 'acts.no-grapnel': '갈고리가 필요해요', 'acts.no-light': '가까이에 불빛이 필요해요', 'acts.net': '그물 던지기', 'acts.net-done': '오늘은 다 잡았어요' },
  de: { 'acts.no-road': 'Kein freies Wasser zum Rudern', 'acts.no-grapnel': 'Braucht einen Wurfanker', 'acts.no-light': 'Braucht ein Licht in der Nähe', 'acts.net': 'Netz auswerfen', 'acts.net-done': 'Für heute leergefischt' },
  tr: { 'acts.no-road': 'Kürek çekecek açık su yok', 'acts.no-grapnel': 'Kanca gerekli', 'acts.no-light': 'Yakında bir ışık gerekli', 'acts.net': 'Ağı at', 'acts.net-done': 'Bugünlük balık kalmadı' },
});
