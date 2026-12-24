// R takes the helm of the next ship: said once as it is taken. `{ship}` is her name; `next.keys` ends the helm's line of keys.
import { defineLines } from '@/i18n/content';

export default defineLines('next', {
  en: { 'next.took': 'You take the {ship}’s helm', 'next.first': 'You take your first boat’s helm', 'next.keys': 'R next ship' },
  zh: { 'next.took': '你接过了{ship}的舵', 'next.first': '你接过了第一艘船的舵', 'next.keys': 'R 换船' },
  es: { 'next.took': 'Tomas el timón de {ship}', 'next.first': 'Tomas el timón de tu primer barco', 'next.keys': 'R: otro barco' },
  fr: { 'next.took': 'Tu prends la barre : {ship}', 'next.first': 'Tu prends la barre de ton premier bateau', 'next.keys': 'R : autre navire' },
  pt: { 'next.took': 'Você assume o leme: {ship}', 'next.first': 'Você assume o leme do seu primeiro barco', 'next.keys': 'R: outro navio' },
  ja: { 'next.took': '{ship}の舵をとった', 'next.first': '最初の船の舵をとった', 'next.keys': 'R：次の船' },
  ko: { 'next.took': '{ship}의 키를 잡았습니다', 'next.first': '첫 배의 키를 잡았습니다', 'next.keys': 'R: 다음 배' },
  de: { 'next.took': 'Du übernimmst das Ruder: {ship}', 'next.first': 'Du übernimmst das Ruder deines ersten Boots', 'next.keys': 'R: nächstes Schiff' },
  tr: { 'next.took': 'Dümene geçtin: {ship}', 'next.first': 'İlk teknenin dümenine geçtin', 'next.keys': 'R: sıradaki gemi' },
});
