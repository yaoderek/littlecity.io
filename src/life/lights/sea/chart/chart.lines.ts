// The helm's small chart's words (Sea 26): the letter for north, written inside its rim where north lies; (World 16)
// home's name beside its house there and on the map (the glossary's "Home (the first island)"). 
// (Look 04) `open`: a phone's chart's name for a screen reader. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('chart', {
  en: { 'chart.north': 'N', 'chart.home': 'Home', 'chart.open': 'Map' },
  zh: { 'chart.north': '北', 'chart.home': '家园', 'chart.open': '地图' },
  es: { 'chart.north': 'N', 'chart.home': 'Hogar', 'chart.open': 'Mapa' },
  fr: { 'chart.north': 'N', 'chart.home': 'Chez nous', 'chart.open': 'Carte' },
  pt: { 'chart.north': 'N', 'chart.home': 'Lar', 'chart.open': 'Mapa' },
  ja: { 'chart.north': '北', 'chart.home': 'ふるさと', 'chart.open': '地図' },
  ko: { 'chart.north': '북', 'chart.home': '고향', 'chart.open': '지도' },
  de: { 'chart.north': 'N', 'chart.home': 'Heimat', 'chart.open': 'Karte' },
  tr: { 'chart.north': 'K', 'chart.home': 'Yurt', 'chart.open': 'Harita' },
});
