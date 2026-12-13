// The spears squad's lines (Fighting 09a): its name, and its name with its price for the barracks' bubble. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('spears', {
  en: { 'spears.name': 'Spears', 'spears.price': '{name} · {n} gold' },
  zh: { 'spears.name': '长矛兵', 'spears.price': '{name} · {n} 金币' },
  es: { 'spears.name': 'Lanceros', 'spears.price': '{name} · {n} de oro' },
  fr: { 'spears.name': 'Piquiers', 'spears.price': '{name} · {n} or' },
  pt: { 'spears.name': 'Lanceiros', 'spears.price': '{name} · {n} de ouro' },
  ja: { 'spears.name': '槍兵', 'spears.price': '{name} · {n} ゴールド' },
  ko: { 'spears.name': '창병', 'spears.price': '{name} · {n} 골드' },
  de: { 'spears.name': 'Speerträger', 'spears.price': '{name} · {n} Gold' },
  tr: { 'spears.name': 'Mızrakçılar', 'spears.price': '{name} · {n} altın' },
});
