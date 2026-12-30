// The ports' deeds (World 26), in all nine languages: `<port>` the word over the water and its mission ({to}: the port a run goes to),
// `<port>-film` its film's name.
import { defineLines } from '@/i18n/content';

export default defineLines('deeds', {
  en: { 'deeds.kalliste': 'Stay for the evening', 'deeds.kalliste-film': 'Evening at Kalliste', 'deeds.goldacre': 'Take the harvest to {to}' },
  zh: { 'deeds.kalliste': '留下来看夜色', 'deeds.kalliste-film': 'Kalliste 的夜晚', 'deeds.goldacre': '把收成运到{to}' },
  es: { 'deeds.kalliste': 'Quédate hasta la noche', 'deeds.kalliste-film': 'Anochecer en Kalliste', 'deeds.goldacre': 'Lleva la cosecha a {to}' },
  fr: { 'deeds.kalliste': 'Rester pour la soirée', 'deeds.kalliste-film': 'Un soir à Kalliste', 'deeds.goldacre': 'Livrer la récolte : {to}' },
  pt: { 'deeds.kalliste': 'Fique até anoitecer', 'deeds.kalliste-film': 'Anoitecer em Kalliste', 'deeds.goldacre': 'Leve a colheita: {to}' },
  ja: { 'deeds.kalliste': '夕暮れまで過ごす', 'deeds.kalliste-film': 'Kallisteの夕べ', 'deeds.goldacre': '収穫を{to}へ運ぶ' },
  ko: { 'deeds.kalliste': '저녁까지 머물기', 'deeds.kalliste-film': 'Kalliste의 저녁', 'deeds.goldacre': '수확물 나르기: {to}' },
  de: { 'deeds.kalliste': 'Bis zum Abend bleiben', 'deeds.kalliste-film': 'Abend in Kalliste', 'deeds.goldacre': 'Bring die Ernte ans Ziel: {to}' },
  tr: { 'deeds.kalliste': 'Akşama kadar kal', 'deeds.kalliste-film': 'Kalliste’de akşam', 'deeds.goldacre': 'Hasadı ulaştır: {to}' },
});
