// The towns' acts at sea (Neighbours 03): the words over her pier and Home's, and the logbook's stops for a
// town, in all nine languages. (A town's name is a proper name, never translated; a good's name is the shared one.)
import { defineLines } from '@/i18n/content';

export default defineLines('towns', {
  en: { 'towns.hail': 'Hail {town}', 'towns.take-on': 'Take on {n} {good}', 'towns.give': 'Give {town} her {good}', 'towns.carry': 'Carry {town} her {good}', 'towns.join': 'Ask {town} to join: {gold} gold', 'towns.ask': 'Ask {town} what she needs' },
  zh: { 'towns.hail': '招呼{town}', 'towns.take-on': '装上{n}份{good}', 'towns.give': '把{good}交给{town}', 'towns.carry': '给{town}运去{good}', 'towns.join': '请{town}加入：{gold} 金币', 'towns.ask': '问问{town}需要什么' },
  es: { 'towns.hail': 'Saludar a {town}', 'towns.take-on': 'Cargar {n} de {good}', 'towns.give': 'Dar {good} a {town}', 'towns.carry': 'Llevar {good} a {town}', 'towns.join': 'Pedir a {town} que se una: {gold} de oro', 'towns.ask': 'Preguntar a {town} qué necesita' },
  fr: { 'towns.hail': 'Héler {town}', 'towns.take-on': 'Charger {n} {good}', 'towns.give': 'Livrer à {town} : {good}', 'towns.carry': 'Porter à {town} : {good}', 'towns.join': 'Inviter {town} à se joindre : {gold} or', 'towns.ask': 'Demander à {town} ce qu’il lui faut' },
  pt: { 'towns.hail': 'Saudar {town}', 'towns.take-on': 'Embarcar {n} de {good}', 'towns.give': 'Entregar {good} a {town}', 'towns.carry': 'Levar {good} a {town}', 'towns.join': 'Pedir a {town} que se junte: {gold} de ouro', 'towns.ask': 'Perguntar a {town} do que precisa' },
  ja: { 'towns.hail': '{town}に呼びかける', 'towns.take-on': '{good}を{n}積む', 'towns.give': '{town}に{good}を渡す', 'towns.carry': '{town}へ{good}を運ぶ', 'towns.join': '{town}に仲間入りを頼む：{gold}ゴールド', 'towns.ask': '{town}に何が要るか聞く' },
  ko: { 'towns.hail': '{town}에 인사하기', 'towns.take-on': '{good} {n}개 싣기', 'towns.give': '{town}에 {good} 건네기', 'towns.carry': '{town}에 {good} 실어다 주기', 'towns.join': '{town}에 합류 청하기: {gold} 골드', 'towns.ask': '{town}에 필요한 것 묻기' },
  de: { 'towns.hail': '{town} anrufen', 'towns.take-on': '{n} {good} laden', 'towns.give': '{good} an {town} geben', 'towns.carry': '{good} nach {town} bringen', 'towns.join': '{town} um Beitritt bitten: {gold} Gold', 'towns.ask': '{town} fragen, was sie braucht' },
  tr: { 'towns.hail': '{town} kasabasına seslen', 'towns.take-on': '{n} {good} yükle', 'towns.give': '{town} kasabasına {good} ver', 'towns.carry': '{town} kasabasına {good} götür', 'towns.join': '{town} kasabasını katılmaya çağır: {gold} altın', 'towns.ask': '{town} kasabasına neye ihtiyacı olduğunu sor' },
});
