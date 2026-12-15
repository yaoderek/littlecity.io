// A conquest's title, in all nine languages: said at the top the moment a place is conquered (./conquest.show.ts),
// `name` the place's own name in the chain ("The Colossus", "The Red Fort": ../../lighthouses/chain.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('conquest', {
  en: { 'conquest.title': '{name} conquered' },
  zh: { 'conquest.title': '征服了{name}' },
  es: { 'conquest.title': 'Conquistado: {name}' },
  fr: { 'conquest.title': 'Conquis : {name}' },
  pt: { 'conquest.title': 'Conquistado: {name}' },
  ja: { 'conquest.title': '{name}を征服した' },
  ko: { 'conquest.title': '{name} 정복' },
  de: { 'conquest.title': '{name} erobert' },
  tr: { 'conquest.title': '{name} fethedildi' },
});
