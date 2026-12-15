// The towns' acts at sea (Neighbours 03; joining, 05): the words over her pier, and the logbook's stops for a
// town, in all nine languages. (A town's name is a proper name, never translated; a good's name is the shared one.)
import { defineLines } from '@/i18n/content';

export default defineLines('towns', {
  en: { 'towns.hail': 'Hail {town}', 'towns.join': 'Ask {town} to join: {gold} gold', 'towns.join-short': 'Not enough gold yet', 'towns.yours': '{town} is yours', 'towns.mole-relight': 'Relight {light}: {town} joins you' },
  zh: { 'towns.hail': '招呼{town}', 'towns.join': '请{town}加入：{gold} 金币', 'towns.join-short': '金币还不够', 'towns.yours': '{town}归你了', 'towns.mole-relight': '点亮{light}：{town}就会加入你' },
  es: { 'towns.hail': 'Saludar a {town}', 'towns.join': 'Pedir a {town} que se una: {gold} de oro', 'towns.join-short': 'Aún no hay oro suficiente', 'towns.yours': '{town} es tuya', 'towns.mole-relight': 'Reencender {light}: {town} se une a ti' },
  fr: { 'towns.hail': 'Héler {town}', 'towns.join': 'Inviter {town} à se joindre : {gold} or', 'towns.join-short': 'Pas encore assez d’or', 'towns.yours': '{town} est à toi', 'towns.mole-relight': 'Rallumer {light} : {town} te rejoint' },
  pt: { 'towns.hail': 'Saudar {town}', 'towns.join': 'Pedir a {town} que se junte: {gold} de ouro', 'towns.join-short': 'Ainda não há ouro suficiente', 'towns.yours': '{town} é sua', 'towns.mole-relight': 'Reacender {light}: {town} junta-se a si' },
  ja: { 'towns.hail': '{town}に呼びかける', 'towns.join': '{town}に仲間入りを頼む：{gold}ゴールド', 'towns.join-short': 'まだゴールドが足りない', 'towns.yours': '{town}はあなたの町になった', 'towns.mole-relight': '{light}を灯す：{town}が仲間になる' },
  ko: { 'towns.hail': '{town}에 인사하기', 'towns.join': '{town}에 합류 청하기: {gold} 골드', 'towns.join-short': '아직 골드가 모자라요', 'towns.yours': '{town}은(는) 이제 당신의 것', 'towns.mole-relight': '{light} 다시 밝히기: {town}이(가) 합류해요' },
  de: { 'towns.hail': '{town} anrufen', 'towns.join': '{town} um Beitritt bitten: {gold} Gold', 'towns.join-short': 'Noch nicht genug Gold', 'towns.yours': '{town} gehört dir', 'towns.mole-relight': '{light} wieder entzünden: {town} schließt sich dir an' },
  tr: { 'towns.hail': '{town} kasabasına seslen', 'towns.join': '{town} kasabasını katılmaya çağır: {gold} altın', 'towns.join-short': 'Henüz yeterli altın yok', 'towns.yours': '{town} artık senin', 'towns.mole-relight': '{light} yak: {town} sana katılır' },
});
