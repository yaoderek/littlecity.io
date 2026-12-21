// The helm's small chart's words (Sea 26): the letter for north, written inside its rim where north lies; (World 16)
// home's name beside its house there and on the map (the glossary's "Home (the first island)"). In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('chart', {
  en: { 'chart.north': 'N', 'chart.home': 'Home' },
  zh: { 'chart.north': '北', 'chart.home': '家园' },
  es: { 'chart.north': 'N', 'chart.home': 'Hogar' },
  fr: { 'chart.north': 'N', 'chart.home': 'Chez nous' },
  pt: { 'chart.north': 'N', 'chart.home': 'Lar' },
  ja: { 'chart.north': '北', 'chart.home': 'ふるさと' },
  ko: { 'chart.north': '북', 'chart.home': '고향' },
  de: { 'chart.north': 'N', 'chart.home': 'Heimat' },
  tr: { 'chart.north': 'K', 'chart.home': 'Yurt' },
});
