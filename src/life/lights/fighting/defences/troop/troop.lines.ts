// The troop defence's lines (Fighting 07a): its name and what it does, for the guide. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('troop', {
  en: { 'troop.name': 'Castle troop', 'troop.does': 'Marches from the castle yard to drive raiders back.' },
  zh: { 'troop.name': '城堡卫队', 'troop.does': '从城堡院子出发，把海盗赶回去。' },
  es: { 'troop.name': 'Tropa del castillo', 'troop.does': 'Marcha desde el patio del castillo para hacer retroceder a los saqueadores.' },
  fr: { 'troop.name': 'Troupe du château', 'troop.does': 'Part de la cour du château pour repousser les pillards.' },
  pt: { 'troop.name': 'Tropa do castelo', 'troop.does': 'Marcha do pátio do castelo para expulsar os invasores.' },
  ja: { 'troop.name': '城の兵', 'troop.does': '城の中庭から出て海賊を追い返す。' },
  ko: { 'troop.name': '성의 병사', 'troop.does': '성 마당에서 나가 약탈자를 몰아낸다.' },
  de: { 'troop.name': 'Burgtruppe', 'troop.does': 'Zieht vom Burghof aus und treibt Plünderer zurück.' },
  tr: { 'troop.name': 'Kale birliği', 'troop.does': 'Yağmacıları geri püskürtmek için kale avlusundan yürür.' },
});
