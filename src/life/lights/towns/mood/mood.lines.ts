// A town cross with her (Neighbours 10): its name on the maps, and saying sorry at its pier. (What it says itself: ../voices.)
import { defineLines } from '@/i18n/content';

export default defineLines('mood', {
  en: { 'mood.sore': '{town} (upset)', 'mood.hostile': '{town} (angry)', 'mood.sorry': 'Say sorry: {gold} gold', 'mood.todo': 'Say sorry to {town}: {gold} gold', 'mood.short': 'Saying sorry costs {gold} gold. You have {have}' },
  zh: { 'mood.sore': '{town}（不高兴）', 'mood.hostile': '{town}（愤怒）', 'mood.sorry': '道歉：{gold} 金币', 'mood.todo': '向{town}道歉：{gold} 金币', 'mood.short': '道歉要 {gold} 金币，你有 {have}' },
  es: { 'mood.sore': '{town} (molesto)', 'mood.hostile': '{town} (furioso)', 'mood.sorry': 'Pedir perdón: {gold} de oro', 'mood.todo': 'Pedir perdón a {town}: {gold} de oro', 'mood.short': 'Pedir perdón cuesta {gold} de oro. Tienes {have}' },
  fr: { 'mood.sore': '{town} (vexé)', 'mood.hostile': '{town} (furieux)', 'mood.sorry': 'S’excuser : {gold} or', 'mood.todo': 'S’excuser auprès de {town} : {gold} or', 'mood.short': 'S’excuser coûte {gold} or. Tu en as {have}' },
  pt: { 'mood.sore': '{town} (magoada)', 'mood.hostile': '{town} (furiosa)', 'mood.sorry': 'Pedir desculpa: {gold} de ouro', 'mood.todo': 'Pedir desculpa a {town}: {gold} de ouro', 'mood.short': 'Pedir desculpa custa {gold} de ouro. Você tem {have}' },
  ja: { 'mood.sore': '{town}（ご機嫌ななめ）', 'mood.hostile': '{town}（怒っている）', 'mood.sorry': '謝る：{gold}ゴールド', 'mood.todo': '{town}に謝る：{gold}ゴールド', 'mood.short': '謝るには{gold}ゴールド必要。手持ちは{have}' },
  ko: { 'mood.sore': '{town} (서운함)', 'mood.hostile': '{town} (화남)', 'mood.sorry': '사과하기: {gold} 골드', 'mood.todo': '{town}에 사과하기: {gold} 골드', 'mood.short': '사과하려면 {gold} 골드가 필요해요. 지금 {have} 골드 있어요' },
  de: { 'mood.sore': '{town} (gekränkt)', 'mood.hostile': '{town} (wütend)', 'mood.sorry': 'Entschuldigen: {gold} Gold', 'mood.todo': 'Bei {town} entschuldigen: {gold} Gold', 'mood.short': 'Entschuldigen kostet {gold} Gold. Du hast {have}' },
  tr: { 'mood.sore': '{town} (kırgın)', 'mood.hostile': '{town} (kızgın)', 'mood.sorry': 'Özür dile: {gold} altın', 'mood.todo': '{town} kasabasından özür dile: {gold} altın', 'mood.short': 'Özür dilemek {gold} altın. Sende {have} var' },
});
