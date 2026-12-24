// (Slice 04f) The orchard told plainly: how its trees go (one square apart, four of them, on the pale squares). Derek,
// 2026-12-16: "The tutorial step to build an orchard isn't super clear: the fact that you need to place the trees one
// square apart for it to count as an orchard." Four: the orchards fact's ORCHARD_MIN_EMPIRE (src/rules/urban/orchards.fact.ts).
// Nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('orchard', {
  en: {
    'orchard.how': 'Your stall has nothing to sell. Plant an orchard: four Trees, one square apart, on the pale squares. Pick the Tree.',
    'orchard.plant': 'Plant Trees one square apart on the pale squares: four make an orchard.',
  },
  zh: {
    'orchard.how': '你的摊位没东西可卖。种一片果园：在淡色格子上种四棵树，每棵隔一格。拿起树。',
    'orchard.plant': '在淡色格子上种树，每棵隔一格：四棵就是一片果园。',
  },
  es: {
    'orchard.how': 'Tu puesto no tiene nada que vender. Planta un huerto: cuatro Árboles, separados por una casilla, en las casillas pálidas. Toma el Árbol.',
    'orchard.plant': 'Planta Árboles separados por una casilla en las casillas pálidas: cuatro hacen un huerto.',
  },
  fr: {
    'orchard.how': 'Ton étal n’a rien à vendre. Plante un verger : quatre Arbres, à une case d’écart, sur les cases pâles. Prends l’Arbre.',
    'orchard.plant': 'Plante des Arbres à une case d’écart sur les cases pâles : quatre font un verger.',
  },
  pt: {
    'orchard.how': 'Sua barraca não tem nada para vender. Plante um pomar: quatro Árvores, com um quadrado entre elas, nos quadrados claros. Pegue a Árvore.',
    'orchard.plant': 'Plante Árvores com um quadrado entre elas nos quadrados claros: quatro fazem um pomar.',
  },
  ja: {
    'orchard.how': '屋台に売るものがない。果樹園を作ろう：薄いマスに木を4本、1マスずつ空けて植える。木を選ぼう。',
    'orchard.plant': '薄いマスに木を1マスずつ空けて植えよう。4本で果樹園になる。',
  },
  ko: {
    'orchard.how': '노점에 팔 것이 없어요. 과수원을 만드세요: 옅은 칸에 나무 네 그루를 한 칸씩 띄워 심어요. 나무를 고르세요.',
    'orchard.plant': '옅은 칸에 나무를 한 칸씩 띄워 심으세요. 네 그루면 과수원이 돼요.',
  },
  de: {
    'orchard.how': 'Dein Stand hat nichts zu verkaufen. Pflanz einen Obstgarten: vier Bäume, je ein Feld Abstand, auf die hellen Felder. Nimm den Baum.',
    'orchard.plant': 'Pflanz Bäume mit je einem Feld Abstand auf die hellen Felder: vier sind ein Obstgarten.',
  },
  tr: {
    'orchard.how': 'Tezgâhının satacak bir şeyi yok. Bir meyve bahçesi dik: soluk karelere, aralarında birer kare bırakarak dört Ağaç. Ağacı al.',
    'orchard.plant': 'Soluk karelere aralarında birer kare bırakarak Ağaç dik: dört ağaç bir meyve bahçesi eder.',
  },
});
