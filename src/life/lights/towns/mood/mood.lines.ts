// A town cross with her (Neighbours 10): its name on the maps, saying sorry at its pier, and what of it is left as it fights her. (What it says itself: ../voices.)
import { defineLines } from '@/i18n/content';

export default defineLines('mood', {
  en: { 'mood.take': 'Take {town}: cannons left {guns}, ships left {ships}', 'mood.sore': '{town} (upset)', 'mood.hostile': '{town} (angry)', 'mood.sorry': 'Say sorry: {gold} gold', 'mood.todo': 'Say sorry to {town}: {gold} gold', 'mood.short': 'Saying sorry costs {gold} gold. You have {have}' },
  zh: { 'mood.take': '攻下{town}：还剩大炮 {guns}，船 {ships}', 'mood.sore': '{town}（不高兴）', 'mood.hostile': '{town}（愤怒）', 'mood.sorry': '道歉：{gold} 金币', 'mood.todo': '向{town}道歉：{gold} 金币', 'mood.short': '道歉要 {gold} 金币，你有 {have}' },
  es: { 'mood.take': 'Toma {town}: cañones {guns}, barcos {ships}', 'mood.sore': '{town} (molesto)', 'mood.hostile': '{town} (furioso)', 'mood.sorry': 'Pedir perdón: {gold} de oro', 'mood.todo': 'Pedir perdón a {town}: {gold} de oro', 'mood.short': 'Pedir perdón cuesta {gold} de oro. Tienes {have}' },
  fr: { 'mood.take': 'Prends {town} : canons {guns}, navires {ships}', 'mood.sore': '{town} (vexé)', 'mood.hostile': '{town} (furieux)', 'mood.sorry': 'S’excuser : {gold} or', 'mood.todo': 'S’excuser auprès de {town} : {gold} or', 'mood.short': 'S’excuser coûte {gold} or. Tu en as {have}' },
  pt: { 'mood.take': 'Tome {town}: canhões {guns}, navios {ships}', 'mood.sore': '{town} (magoada)', 'mood.hostile': '{town} (furiosa)', 'mood.sorry': 'Pedir desculpa: {gold} de ouro', 'mood.todo': 'Pedir desculpa a {town}: {gold} de ouro', 'mood.short': 'Pedir desculpa custa {gold} de ouro. Você tem {have}' },
  ja: { 'mood.take': '{town}を落とす：残りの大砲{guns}、船{ships}', 'mood.sore': '{town}（ご機嫌ななめ）', 'mood.hostile': '{town}（怒っている）', 'mood.sorry': '謝る：{gold}ゴールド', 'mood.todo': '{town}に謝る：{gold}ゴールド', 'mood.short': '謝るには{gold}ゴールド必要。手持ちは{have}' },
  ko: { 'mood.take': '{town} 점령하기: 남은 대포 {guns}, 배 {ships}', 'mood.sore': '{town} (서운함)', 'mood.hostile': '{town} (화남)', 'mood.sorry': '사과하기: {gold} 골드', 'mood.todo': '{town}에 사과하기: {gold} 골드', 'mood.short': '사과하려면 {gold} 골드가 필요해요. 지금 {have} 골드 있어요' },
  de: { 'mood.take': 'Nimm {town} ein: Kanonen {guns}, Schiffe {ships}', 'mood.sore': '{town} (gekränkt)', 'mood.hostile': '{town} (wütend)', 'mood.sorry': 'Entschuldigen: {gold} Gold', 'mood.todo': 'Bei {town} entschuldigen: {gold} Gold', 'mood.short': 'Entschuldigen kostet {gold} Gold. Du hast {have}' },
  tr: { 'mood.take': '{town} kasabasını ele geçir: kalan top {guns}, gemi {ships}', 'mood.sore': '{town} (kırgın)', 'mood.hostile': '{town} (kızgın)', 'mood.sorry': 'Özür dile: {gold} altın', 'mood.todo': '{town} kasabasından özür dile: {gold} altın', 'mood.short': 'Özür dilemek {gold} altın. Sende {have} var' },
});
