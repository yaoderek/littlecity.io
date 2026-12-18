// (Home 17) Chopping a tree down with the axe by a left-click (./fell.ts): the "Fell a tree" mission's hint. Derek,
// 2026-12-18: "Trees should show an axe icon when you hover over them; if you click them it chops down the tree with the
// axe icon cutting it down." Nine languages.
import { defineLines } from '@/i18n/content';

export default defineLines('fell', {
  en: {
    'fell.hint': 'Hover a tree and click it to chop it down for a Block.',
  },
  zh: {
    'fell.hint': '把鼠标移到一棵树上，点一下就能把它砍倒，换一块方块。',
  },
  es: {
    'fell.hint': 'Pasa el ratón sobre un árbol y haz clic para talarlo por un Bloque.',
  },
  fr: {
    'fell.hint': 'Survole un arbre et clique dessus pour l’abattre contre un Bloc.',
  },
  pt: {
    'fell.hint': 'Passe o mouse sobre uma árvore e clique nela para cortá-la por um Bloco.',
  },
  ja: {
    'fell.hint': '木にカーソルを合わせてクリックすると、切り倒してブロックが1つもらえる。',
  },
  ko: {
    'fell.hint': '나무에 마우스를 올리고 클릭하면 베어서 블록 1개를 얻어요.',
  },
  de: {
    'fell.hint': 'Zeig auf einen Baum und klick ihn an, um ihn für einen Block zu fällen.',
  },
  tr: {
    'fell.hint': 'Fareyle bir ağacın üzerine gel, tıkla ve bir Blok için kes.',
  },
});
