// The archers squad's lines (Fighting 09a): its name, and its name with its price for the barracks' bubble. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('archers', {
  en: { 'archers.name': 'Archers', 'archers.price': '{name} · {n} gold' },
  zh: { 'archers.name': '弓手', 'archers.price': '{name} · {n} 金币' },
  es: { 'archers.name': 'Arqueros', 'archers.price': '{name} · {n} de oro' },
  fr: { 'archers.name': 'Archers', 'archers.price': '{name} · {n} or' },
  pt: { 'archers.name': 'Arqueiros', 'archers.price': '{name} · {n} de ouro' },
  ja: { 'archers.name': '弓兵', 'archers.price': '{name} · {n} ゴールド' },
  ko: { 'archers.name': '궁수', 'archers.price': '{name} · {n} 골드' },
  de: { 'archers.name': 'Bogenschützen', 'archers.price': '{name} · {n} Gold' },
  tr: { 'archers.name': 'Okçular', 'archers.price': '{name} · {n} altın' },
});
