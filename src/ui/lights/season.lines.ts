// (Slice 04d) The season and the year in the Missions' title line ("Autumn, Year 1"), in all nine languages.
// Derek, 2026-12-16: "Somewhere on one of the bars: Autumn, Year 1 or Winter, Year 1, to keep track of the seasons."
import { defineLines } from '@/i18n/content';

export default defineLines('season', {
  en: {
    'season.spring': 'Spring, Year {n}',
    'season.summer': 'Summer, Year {n}',
    'season.autumn': 'Autumn, Year {n}',
    'season.winter': 'Winter, Year {n}',
  },
  zh: {
    'season.spring': '第{n}年 · 春',
    'season.summer': '第{n}年 · 夏',
    'season.autumn': '第{n}年 · 秋',
    'season.winter': '第{n}年 · 冬',
  },
  es: {
    'season.spring': 'Primavera, año {n}',
    'season.summer': 'Verano, año {n}',
    'season.autumn': 'Otoño, año {n}',
    'season.winter': 'Invierno, año {n}',
  },
  fr: {
    'season.spring': 'Printemps, an {n}',
    'season.summer': 'Été, an {n}',
    'season.autumn': 'Automne, an {n}',
    'season.winter': 'Hiver, an {n}',
  },
  pt: {
    'season.spring': 'Primavera, ano {n}',
    'season.summer': 'Verão, ano {n}',
    'season.autumn': 'Outono, ano {n}',
    'season.winter': 'Inverno, ano {n}',
  },
  ja: {
    'season.spring': '{n}年目・春',
    'season.summer': '{n}年目・夏',
    'season.autumn': '{n}年目・秋',
    'season.winter': '{n}年目・冬',
  },
  ko: {
    'season.spring': '{n}년차 · 봄',
    'season.summer': '{n}년차 · 여름',
    'season.autumn': '{n}년차 · 가을',
    'season.winter': '{n}년차 · 겨울',
  },
  de: {
    'season.spring': 'Frühling, Jahr {n}',
    'season.summer': 'Sommer, Jahr {n}',
    'season.autumn': 'Herbst, Jahr {n}',
    'season.winter': 'Winter, Jahr {n}',
  },
  tr: {
    'season.spring': 'İlkbahar, {n}. yıl',
    'season.summer': 'Yaz, {n}. yıl',
    'season.autumn': 'Sonbahar, {n}. yıl',
    'season.winter': 'Kış, {n}. yıl',
  },
});
