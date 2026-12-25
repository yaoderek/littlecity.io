// The towns' acts at sea (Neighbours 03; joining, 05): the words over her pier, and the logbook's stops for a
// town, in all nine languages. (A town's name is a proper name, never translated; a good's name is the shared one.)
import { defineLines } from '@/i18n/content';

export default defineLines('towns', {
  en: { 'towns.hail': 'Talk to {town}', 'towns.join': 'Ask {town} to join you: {gold} gold', 'towns.join-short': 'Not enough gold yet', 'towns.yours': '{town} is with you now!' },
  zh: { 'towns.hail': '和{town}聊聊', 'towns.join': '请{town}加入你：{gold} 金币', 'towns.join-short': '金币还不够', 'towns.yours': '{town}现在和你一起了！' },
  es: { 'towns.hail': 'Hablar con {town}', 'towns.join': 'Pedir a {town} que se una a ti: {gold} de oro', 'towns.join-short': 'Aún no hay oro suficiente', 'towns.yours': '¡{town} ya está contigo!' },
  fr: { 'towns.hail': 'Parler à {town}', 'towns.join': 'Demander à {town} de te rejoindre : {gold} or', 'towns.join-short': 'Pas encore assez d’or', 'towns.yours': '{town} est avec toi maintenant !' },
  pt: { 'towns.hail': 'Falar com {town}', 'towns.join': 'Pedir a {town} que se junte a você: {gold} de ouro', 'towns.join-short': 'Ainda não há ouro suficiente', 'towns.yours': '{town} agora está com você!' },
  ja: { 'towns.hail': '{town}と話す', 'towns.join': '{town}を仲間に誘う：{gold}ゴールド', 'towns.join-short': 'まだゴールドが足りない', 'towns.yours': '{town}が仲間になった！' },
  ko: { 'towns.hail': '{town}와(과) 이야기하기', 'towns.join': '{town}에 함께하자고 하기: {gold} 골드', 'towns.join-short': '아직 골드가 모자라요', 'towns.yours': '{town}, 이제 함께예요!' },
  de: { 'towns.hail': 'Mit {town} reden', 'towns.join': '{town} fragen, ob es zu dir will: {gold} Gold', 'towns.join-short': 'Noch nicht genug Gold', 'towns.yours': '{town} gehört jetzt zu dir!' },
  tr: { 'towns.hail': '{town} ile konuş', 'towns.join': '{town} kasabasına katılmasını teklif et: {gold} altın', 'towns.join-short': 'Henüz yeterli altın yok', 'towns.yours': '{town} artık seninle!' },
});
