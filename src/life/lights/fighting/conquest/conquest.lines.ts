// A conquest's title, in all nine languages: said at the top the moment a place is conquered (./conquest.show.ts),
// `name` the place's own name in the chain ("The Colossus", "The Red Fort": ../../lighthouses/chain.lines.ts).
// (World 08) A guarded place taken says `conquest.place`, its name its region's ("The Red Gate is yours."); a
// region turned hers says its own `<region>.hers` (src/life/lights/places/regions/<region>.lines.ts).
import { defineLines } from '@/i18n/content';

export default defineLines('conquest', {
  en: { 'conquest.title': '{name} conquered', 'conquest.place': '{name} is yours.' },
  zh: { 'conquest.title': '征服了{name}', 'conquest.place': '{name}归你了。' },
  es: { 'conquest.title': 'Conquistado: {name}', 'conquest.place': '{name} ahora te pertenece.' },
  fr: { 'conquest.title': 'Conquis : {name}', 'conquest.place': '{name} t’appartient.' },
  pt: { 'conquest.title': 'Conquistado: {name}', 'conquest.place': '{name} agora te pertence.' },
  ja: { 'conquest.title': '{name}を征服した', 'conquest.place': '{name}はあなたのものだ。' },
  ko: { 'conquest.title': '{name} 정복', 'conquest.place': '{name}이(가) 이제 당신의 것이다.' },
  de: { 'conquest.title': '{name} erobert', 'conquest.place': '{name} gehört dir.' },
  tr: { 'conquest.title': '{name} fethedildi', 'conquest.place': '{name} artık senin.' },
});
