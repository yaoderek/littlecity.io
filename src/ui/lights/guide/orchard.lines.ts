// (Slice 04f) The orchard told plainly: how its trees go (one square apart, four of them, on the pale squares). Derek,
// 2026-12-16: "The tutorial step to build an orchard isn't super clear: the fact that you need to place the trees one
// square apart for it to count as an orchard." Four: the orchards fact's ORCHARD_MIN_EMPIRE (src/rules/urban/orchards.fact.ts).
// Nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('orchard', {
  en: {
    'orchard.plant': 'It needs something to sell. Plant four trees on these squares.',
  },
  zh: {
    'orchard.plant': '它需要东西来卖。在这些格子上种四棵树。',
  },
  es: {
    'orchard.plant': 'Necesita algo que vender. Planta cuatro árboles en estas casillas.',
  },
  fr: {
    'orchard.plant': 'Il lui faut de quoi vendre. Plante quatre arbres sur ces cases.',
  },
  pt: {
    'orchard.plant': 'Ela precisa de algo para vender. Plante quatro árvores nestes quadrados.',
  },
  ja: {
    'orchard.plant': '売るものがいる。このマスに木を4本植えよう。',
  },
  ko: {
    'orchard.plant': '팔 것이 필요해요. 이 칸에 나무 네 그루를 심으세요.',
  },
  de: {
    'orchard.plant': 'Er braucht etwas zu verkaufen. Pflanz vier Bäume auf diese Felder.',
  },
  tr: {
    'orchard.plant': 'Satacak bir şey gerek. Bu karelere dört ağaç dik.',
  },
});
