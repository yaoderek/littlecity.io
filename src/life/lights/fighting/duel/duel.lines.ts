// The duel's lines (Fighting, order 05a): the helm's word on a prize, and what the duel says as it goes (drawn by
// 05b from the duel's `told`: grapnels, crippled, boarded, strikes; the mend pill's price). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('duel', {
  en: {
    'duel.take': 'Take her',
    'duel.grapnels': 'Grapnels! Turn away.',
    'duel.strikes': 'She strikes her flag.',
    'duel.crippled': 'No sail, no gun: home to be mended.',
    'duel.mend': { one: 'Mend her · {n} block', other: 'Mend her · {n} blocks' },
    'duel.boarded': 'They are aboard: {n} gold gone.',
  },
  zh: {
    'duel.take': '俘获她',
    'duel.grapnels': '抓钩！快转向。',
    'duel.strikes': '她降下了旗帜。',
    'duel.crippled': '没有帆，没有炮：回家修理。',
    'duel.mend': { other: '修好她 · {n}个方块' },
    'duel.boarded': '他们登船了：失去{n}金币。',
  },
  es: {
    'duel.take': 'Tomarla',
    'duel.grapnels': '¡Garfios! Vira.',
    'duel.strikes': 'Arría su bandera.',
    'duel.crippled': 'Sin vela ni cañón: a casa a repararla.',
    'duel.mend': { one: 'Repararla · {n} bloque', other: 'Repararla · {n} bloques' },
    'duel.boarded': 'Están a bordo: {n} de oro perdido.',
  },
  fr: {
    'duel.take': 'La prendre',
    'duel.grapnels': 'Grappins ! Virez.',
    'duel.strikes': 'Elle amène son pavillon.',
    'duel.crippled': 'Ni voile ni canon : au port pour être réparée.',
    'duel.mend': { one: 'La réparer · {n} bloc', other: 'La réparer · {n} blocs' },
    'duel.boarded': "Ils sont à bord : {n} pièces d'or perdues.",
  },
  pt: {
    'duel.take': 'Tomá-la',
    'duel.grapnels': 'Arpéus! Vire.',
    'duel.strikes': 'Ela arria a bandeira.',
    'duel.crippled': 'Sem vela, sem canhão: para casa ser reparada.',
    'duel.mend': { one: 'Repará-la · {n} bloco', other: 'Repará-la · {n} blocos' },
    'duel.boarded': 'Estão a bordo: {n} de ouro perdido.',
  },
  ja: {
    'duel.take': '拿捕する',
    'duel.grapnels': '鉤縄だ！離れろ。',
    'duel.strikes': '敵が旗を降ろした。',
    'duel.crippled': '帆も大砲もない：港で修理を。',
    'duel.mend': { other: '修理する · ブロック{n}個' },
    'duel.boarded': '乗り込まれた：ゴールド{n}を失った。',
  },
  ko: {
    'duel.take': '나포하기',
    'duel.grapnels': '갈고리다! 방향을 틀어.',
    'duel.strikes': '적이 깃발을 내렸다.',
    'duel.crippled': '돛도 대포도 없다: 집으로 가서 수리하자.',
    'duel.mend': { other: '수리하기 · 블록 {n}개' },
    'duel.boarded': '적이 올라탔다: 골드 {n} 잃음.',
  },
  de: {
    'duel.take': 'Entern',
    'duel.grapnels': 'Enterhaken! Abdrehen.',
    'duel.strikes': 'Sie streicht die Flagge.',
    'duel.crippled': 'Kein Segel, keine Kanone: heim zur Reparatur.',
    'duel.mend': { one: 'Reparieren · {n} Block', other: 'Reparieren · {n} Blöcke' },
    'duel.boarded': 'Sie sind an Bord: {n} Gold verloren.',
  },
  tr: {
    'duel.take': 'Ele geçir',
    'duel.grapnels': 'Kancalar! Uzaklaş.',
    'duel.strikes': 'Bayrağını indiriyor.',
    'duel.crippled': 'Yelken yok, top yok: onarım için eve.',
    'duel.mend': { other: 'Onar · {n} blok' },
    'duel.boarded': 'Gemiye çıktılar: {n} altın gitti.',
  },
});
