// The ladders squad's lines (Fighting 09a): its name, and its name with its price for the barracks' bubble. In all nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('ladders', {
  en: { 'ladders.name': 'Ladders', 'ladders.price': '{name} · {n} gold' },
  zh: { 'ladders.name': '云梯队', 'ladders.price': '{name} · {n} 金币' },
  es: { 'ladders.name': 'Escaleras', 'ladders.price': '{name} · {n} de oro' },
  fr: { 'ladders.name': 'Échelles', 'ladders.price': '{name} · {n} or' },
  pt: { 'ladders.name': 'Escadas', 'ladders.price': '{name} · {n} de ouro' },
  ja: { 'ladders.name': 'はしご隊', 'ladders.price': '{name} · {n} ゴールド' },
  ko: { 'ladders.name': '사다리 부대', 'ladders.price': '{name} · {n} 골드' },
  de: { 'ladders.name': 'Leitern', 'ladders.price': '{name} · {n} Gold' },
  tr: { 'ladders.name': 'Merdivenciler', 'ladders.price': '{name} · {n} altın' },
});
